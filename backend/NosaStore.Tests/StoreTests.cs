using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using NosaStore.Api.Models;
using NosaStore.Api.Services;
using Xunit;

namespace NosaStore.Tests;

public class WhatsAppMessageTests
{
    [Theory]
    [InlineData("01129939015", "201129939015")]
    [InlineData("+20 112 993 9015", "201129939015")]
    [InlineData("00201129939015", "201129939015")]
    [InlineData("201129939015", "201129939015")]
    [InlineData("٠١١٢٩٩٣٩٠١٥", "201129939015")]
    public void Store_number_is_converted_for_WhatsApp(string input, string expected)
    {
        Assert.Equal(expected, WhatsAppMessageBuilder.NormalizePhone(input, "20"));
    }

    [Fact]
    public void Message_lists_items_options_and_total()
    {
        var order = new Order
        {
            OrderNumber = "NOSA-261108-ABCDE",
            CustomerName = "Mona",
            Phone = "01000000000",
            City = "Cairo",
            Address = "12 Street",
            Language = "en",
            Subtotal = 1300,
            Total = 1300,
            Items =
            {
                new OrderItem { ProductNameEn = "Embroidered Knit Sweater", ProductNameAr = "سويتر", UnitPrice = 650, Quantity = 2, Size = "M", Color = "Black", LineTotal = 1300 }
            }
        };

        var message = WhatsAppMessageBuilder.BuildOrderMessage(order, "NOSA STORE", "EGP");

        Assert.Contains("NOSA-261108-ABCDE", message);
        Assert.Contains("Embroidered Knit Sweater (Size: M, Color: Black)", message);
        Assert.Contains("2 × 650 EGP = 1,300 EGP", message);
        Assert.Contains("Total: 1,300 EGP", message);
    }

    [Fact]
    public void WhatsApp_link_targets_store_number()
    {
        var url = WhatsAppMessageBuilder.BuildWhatsAppUrl("201129939015", "Hi there");
        Assert.Equal("https://wa.me/201129939015?text=Hi%20there", url);
    }
}

public class ApiTests : IClassFixture<ApiTests.Factory>
{
    public class Factory : WebApplicationFactory<Program>
    {
        private readonly string _root = Path.Combine(Path.GetTempPath(), "nosa-tests-" + Guid.NewGuid().ToString("N"));

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            Directory.CreateDirectory(_root);
            builder.UseEnvironment("Development");
            builder.UseSetting("ConnectionStrings:Default", $"Data Source={Path.Combine(_root, "test.db")}");
            builder.UseSetting("Admin:ApiKey", "test-admin-key-123456");
        }
    }

    private readonly Factory _factory;
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    public ApiTests(Factory factory) => _factory = factory;

    private async Task<JsonElement> FirstProduct(HttpClient client, Func<JsonElement, bool> predicate)
    {
        var products = await client.GetFromJsonAsync<JsonElement>("/api/products");
        return products.EnumerateArray().First(predicate);
    }

    [Fact]
    public async Task Order_uses_server_prices_and_returns_whatsapp_link()
    {
        var client = _factory.CreateClient();
        var ring = await FirstProduct(client, p => p.GetProperty("nameEn").GetString() == "Golden Sun Pendant Necklace");
        var price = ring.GetProperty("price").GetDecimal();

        var response = await client.PostAsJsonAsync("/api/orders", new
        {
            customerName = "Test Buyer",
            phone = "01012345678",
            city = "Cairo",
            address = "5 Nile Street, Zamalek",
            language = "en",
            items = new[] { new { productId = ring.GetProperty("id").GetInt32(), quantity = 2 } }
        });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>(Json);
        Assert.Equal(price * 2, body.GetProperty("total").GetDecimal());
        Assert.StartsWith("https://wa.me/201129939015?text=", body.GetProperty("whatsAppUrl").GetString());
        Assert.Contains("Test Buyer", body.GetProperty("message").GetString());
    }

    [Fact]
    public async Task Order_without_required_size_is_rejected()
    {
        var client = _factory.CreateClient();
        var sweater = await FirstProduct(client, p => p.GetProperty("sizes").GetArrayLength() > 0);

        var response = await client.PostAsJsonAsync("/api/orders", new
        {
            customerName = "Test Buyer",
            phone = "01012345678",
            city = "Cairo",
            address = "5 Nile Street, Zamalek",
            items = new[] { new { productId = sweater.GetProperty("id").GetInt32(), quantity = 1 } }
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Adding_products_requires_admin_key()
    {
        var client = _factory.CreateClient();
        var product = new
        {
            nameEn = "Pearl Hair Clip",
            nameAr = "توكة لؤلؤ",
            price = 150,
            categoryId = 2,
            stock = 5,
            images = new[] { "/media/products/golden-coin-drops.jpg" }
        };

        var denied = await client.PostAsJsonAsync("/api/products", product);
        Assert.Equal(HttpStatusCode.Unauthorized, denied.StatusCode);

        var request = new HttpRequestMessage(HttpMethod.Post, "/api/products") { Content = JsonContent.Create(product) };
        request.Headers.Add("X-Admin-Key", "test-admin-key-123456");
        var created = await client.SendAsync(request);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);

        var products = await client.GetFromJsonAsync<JsonElement>("/api/products?search=pearl");
        Assert.Equal(1, products.GetArrayLength());
    }
}
