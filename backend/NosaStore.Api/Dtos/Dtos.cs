using System.ComponentModel.DataAnnotations;
using NosaStore.Api.Models;

namespace NosaStore.Api.Dtos;

public record CategoryDto(int Id, string Slug, string NameEn, string NameAr, int SortOrder, int ProductCount);

public record ProductDto(
    int Id,
    string NameEn,
    string NameAr,
    string DescriptionEn,
    string DescriptionAr,
    decimal Price,
    decimal? OldPrice,
    int CategoryId,
    string CategorySlug,
    string[] Sizes,
    string[] Colors,
    int Stock,
    bool IsFeatured,
    bool IsActive,
    string[] Images,
    DateTime CreatedAt);

public class ProductUpsertDto
{
    [Required, StringLength(150, MinimumLength = 2)]
    public string NameEn { get; set; } = "";

    [Required, StringLength(150, MinimumLength = 2)]
    public string NameAr { get; set; } = "";

    [StringLength(2000)]
    public string DescriptionEn { get; set; } = "";

    [StringLength(2000)]
    public string DescriptionAr { get; set; } = "";

    [Range(0.01, 1_000_000)]
    public decimal Price { get; set; }

    [Range(0, 1_000_000)]
    public decimal? OldPrice { get; set; }

    [Range(1, int.MaxValue)]
    public int CategoryId { get; set; }

    public List<string> Sizes { get; set; } = new();
    public List<string> Colors { get; set; } = new();

    [Range(0, 100_000)]
    public int Stock { get; set; }

    public bool IsFeatured { get; set; }
    public bool IsActive { get; set; } = true;

    [MinLength(1, ErrorMessage = "Add at least one image.")]
    public List<string> Images { get; set; } = new();
}

public class CategoryUpsertDto
{
    [Required, StringLength(60, MinimumLength = 2), RegularExpression("^[a-z0-9-]+$", ErrorMessage = "Use lowercase letters, numbers and dashes.")]
    public string Slug { get; set; } = "";

    [Required, StringLength(80, MinimumLength = 2)]
    public string NameEn { get; set; } = "";

    [Required, StringLength(80, MinimumLength = 2)]
    public string NameAr { get; set; } = "";

    public int SortOrder { get; set; }
}

public class CreateOrderItemDto
{
    [Range(1, int.MaxValue)]
    public int ProductId { get; set; }

    [Range(1, 1000)]
    public int Quantity { get; set; }

    [StringLength(40)]
    public string? Size { get; set; }

    [StringLength(40)]
    public string? Color { get; set; }
}

public class CreateOrderDto
{
    [Required, StringLength(100, MinimumLength = 2)]
    public string CustomerName { get; set; } = "";

    [Required, StringLength(20, MinimumLength = 8)]
    public string Phone { get; set; } = "";

    [Required, StringLength(80, MinimumLength = 2)]
    public string City { get; set; } = "";

    [Required, StringLength(300, MinimumLength = 5)]
    public string Address { get; set; } = "";

    [StringLength(500)]
    public string? Notes { get; set; }

    [RegularExpression("^(en|ar)$")]
    public string Language { get; set; } = "en";

    [MinLength(1, ErrorMessage = "Your cart is empty.")]
    public List<CreateOrderItemDto> Items { get; set; } = new();
}

public record OrderItemDto(int ProductId, string ProductNameEn, string ProductNameAr, decimal UnitPrice, int Quantity, string Size, string Color, decimal LineTotal);

public record OrderDto(
    int Id,
    string OrderNumber,
    string CustomerName,
    string Phone,
    string City,
    string Address,
    string Notes,
    string Language,
    decimal Subtotal,
    decimal DeliveryFee,
    decimal Total,
    string Status,
    DateTime CreatedAt,
    List<OrderItemDto> Items,
    string WhatsAppMessage);

public record CreateOrderResultDto(string OrderNumber, decimal Total, string WhatsAppUrl, string Message);

public class UpdateOrderStatusDto
{
    [Required]
    public OrderStatus Status { get; set; }
}

public record StoreInfoDto(string Name, string WhatsAppNumber, string Currency, decimal DeliveryFee, decimal FreeDeliveryFrom, int MaxQuantityPerItem);

public static class Mapping
{
    public static string[] SplitList(string value) =>
        string.IsNullOrWhiteSpace(value)
            ? Array.Empty<string>()
            : value.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

    public static string JoinList(IEnumerable<string> values) =>
        string.Join(',', values.Select(v => v.Replace(",", " ").Trim()).Where(v => v.Length > 0).Distinct(StringComparer.OrdinalIgnoreCase));

    public static ProductDto ToDto(this Product p) => new(
        p.Id, p.NameEn, p.NameAr, p.DescriptionEn, p.DescriptionAr, p.Price, p.OldPrice,
        p.CategoryId, p.Category?.Slug ?? "",
        SplitList(p.Sizes), SplitList(p.Colors), p.Stock, p.IsFeatured, p.IsActive,
        p.Images.OrderBy(i => i.SortOrder).Select(i => i.Url).ToArray(), p.CreatedAt);

    public static OrderDto ToDto(this Order o) => new(
        o.Id, o.OrderNumber, o.CustomerName, o.Phone, o.City, o.Address, o.Notes, o.Language,
        o.Subtotal, o.DeliveryFee, o.Total, o.Status.ToString(), o.CreatedAt,
        o.Items.Select(i => new OrderItemDto(i.ProductId, i.ProductNameEn, i.ProductNameAr, i.UnitPrice, i.Quantity, i.Size, i.Color, i.LineTotal)).ToList(),
        o.WhatsAppMessage);
}
