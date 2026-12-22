using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using NosaStore.Api.Data;
using NosaStore.Api.Dtos;
using NosaStore.Api.Models;
using NosaStore.Api.Options;

namespace NosaStore.Api.Services;

public class OrderValidationException : Exception
{
    public OrderValidationException(string message) : base(message) { }
}

public class OrderService
{
    private readonly AppDbContext _db;
    private readonly StoreOptions _store;
    private readonly IWhatsAppNotifier _notifier;
    private readonly ILogger<OrderService> _logger;

    public OrderService(AppDbContext db, IOptions<StoreOptions> store, IWhatsAppNotifier notifier, ILogger<OrderService> logger)
    {
        _db = db;
        _store = store.Value;
        _notifier = notifier;
        _logger = logger;
    }

    /// <summary>
    /// Creates the order using prices from the database (never trusting prices sent by the browser),
    /// checks options and stock, saves it, and prepares the WhatsApp message.
    /// </summary>
    public async Task<CreateOrderResultDto> CreateAsync(CreateOrderDto dto, CancellationToken ct = default)
    {
        var storePhone = WhatsAppMessageBuilder.NormalizePhone(_store.WhatsAppNumber, _store.DefaultCountryCode);
        if (storePhone.Length < 10)
            throw new InvalidOperationException("Store:WhatsAppNumber is not configured.");

        var phoneDigits = WhatsAppMessageBuilder.NormalizePhone(dto.Phone, _store.DefaultCountryCode);
        if (phoneDigits.Length is < 10 or > 15)
            throw new OrderValidationException("Please enter a valid phone number.");

        // Merge duplicate lines (same product + size + color).
        var lines = dto.Items
            .GroupBy(i => (i.ProductId, Size: (i.Size ?? "").Trim(), Color: (i.Color ?? "").Trim()))
            .Select(g => (g.Key.ProductId, g.Key.Size, g.Key.Color, Quantity: g.Sum(x => x.Quantity)))
            .ToList();

        var ids = lines.Select(l => l.ProductId).Distinct().ToList();

        await using var tx = await _db.Database.BeginTransactionAsync(ct);

        var products = await _db.Products.Where(p => ids.Contains(p.Id)).ToDictionaryAsync(p => p.Id, ct);

        var order = new Order
        {
            CustomerName = dto.CustomerName.Trim(),
            Phone = WhatsAppMessageBuilder.ToAsciiDigits(dto.Phone.Trim()),
            City = dto.City.Trim(),
            Address = dto.Address.Trim(),
            Notes = (dto.Notes ?? "").Trim(),
            Language = dto.Language == "ar" ? "ar" : "en",
            OrderNumber = await GenerateOrderNumberAsync(ct)
        };

        foreach (var line in lines)
        {
            if (!products.TryGetValue(line.ProductId, out var product) || !product.IsActive)
                throw new OrderValidationException("One of the products in your cart is no longer available. Please refresh your cart.");

            var name = product.NameEn;
            if (line.Quantity < 1 || line.Quantity > _store.MaxQuantityPerItem)
                throw new OrderValidationException($"Quantity for \"{name}\" must be between 1 and {_store.MaxQuantityPerItem}.");

            var sizes = Mapping.SplitList(product.Sizes);
            if (sizes.Length > 0 && !sizes.Contains(line.Size, StringComparer.OrdinalIgnoreCase))
                throw new OrderValidationException($"Please choose a size for \"{name}\".");
            if (sizes.Length == 0 && line.Size.Length > 0)
                throw new OrderValidationException($"\"{name}\" has no size options.");

            var colors = Mapping.SplitList(product.Colors);
            if (colors.Length > 0 && !colors.Contains(line.Color, StringComparer.OrdinalIgnoreCase))
                throw new OrderValidationException($"Please choose a color for \"{name}\".");
            if (colors.Length == 0 && line.Color.Length > 0)
                throw new OrderValidationException($"\"{name}\" has no color options.");

            if (product.Stock < line.Quantity)
                throw new OrderValidationException(product.Stock == 0
                    ? $"\"{name}\" is sold out."
                    : $"Only {product.Stock} left of \"{name}\".");

            product.Stock -= line.Quantity;

            order.Items.Add(new OrderItem
            {
                ProductId = product.Id,
                ProductNameEn = product.NameEn,
                ProductNameAr = product.NameAr,
                UnitPrice = product.Price,
                Quantity = line.Quantity,
                Size = sizes.FirstOrDefault(s => s.Equals(line.Size, StringComparison.OrdinalIgnoreCase)) ?? "",
                Color = colors.FirstOrDefault(c => c.Equals(line.Color, StringComparison.OrdinalIgnoreCase)) ?? "",
                LineTotal = product.Price * line.Quantity
            });
        }

        order.Subtotal = order.Items.Sum(i => i.LineTotal);
        order.DeliveryFee = CalculateDeliveryFee(order.Subtotal, _store);
        order.Total = order.Subtotal + order.DeliveryFee;
        order.WhatsAppMessage = WhatsAppMessageBuilder.BuildOrderMessage(order, _store.Name, _store.Currency);

        _db.Orders.Add(order);
        await _db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);

        _logger.LogInformation("Order {OrderNumber} created, total {Total}", order.OrderNumber, order.Total);

        // Optional owner notification; never blocks or fails the order.
        _ = _notifier.NotifyNewOrderAsync(order);

        return new CreateOrderResultDto(
            order.OrderNumber,
            order.Total,
            WhatsAppMessageBuilder.BuildWhatsAppUrl(storePhone, order.WhatsAppMessage),
            order.WhatsAppMessage);
    }

    public static decimal CalculateDeliveryFee(decimal subtotal, StoreOptions store)
    {
        if (store.DeliveryFee <= 0) return 0;
        if (store.FreeDeliveryFrom > 0 && subtotal >= store.FreeDeliveryFrom) return 0;
        return store.DeliveryFee;
    }

    private async Task<string> GenerateOrderNumberAsync(CancellationToken ct)
    {
        const string alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        for (var attempt = 0; attempt < 10; attempt++)
        {
            var code = new string(Enumerable.Range(0, 5).Select(_ => alphabet[RandomNumberGenerator.GetInt32(alphabet.Length)]).ToArray());
            var number = $"NOSA-{DateTime.UtcNow:yyMMdd}-{code}";
            if (!await _db.Orders.AnyAsync(o => o.OrderNumber == number, ct)) return number;
        }
        throw new InvalidOperationException("Could not generate a unique order number.");
    }
}
