namespace NosaStore.Api.Options;

public class StoreOptions
{
    public const string Section = "Store";

    public string Name { get; set; } = "NOSA STORE";

    /// <summary>The store's WhatsApp number. Local Egyptian format (01xxxxxxxxx) or international (+20...) both work.</summary>
    public string WhatsAppNumber { get; set; } = "";

    /// <summary>Default country calling code used when the number is written in local format.</summary>
    public string DefaultCountryCode { get; set; } = "20";

    public string Currency { get; set; } = "EGP";

    /// <summary>Flat delivery fee added to every order. 0 = "confirmed on WhatsApp".</summary>
    public decimal DeliveryFee { get; set; }

    /// <summary>Orders with a subtotal at or above this get free delivery. 0 = disabled.</summary>
    public decimal FreeDeliveryFrom { get; set; }

    public int MaxQuantityPerItem { get; set; } = 20;
}

public class AdminOptions
{
    public const string Section = "Admin";

    /// <summary>Secret key needed for every admin action (adding products, viewing orders...).</summary>
    public string ApiKey { get; set; } = "";
}

/// <summary>
/// Optional: automatic notification to the store owner through the official WhatsApp Cloud API (Meta).
/// When disabled the customer's WhatsApp opens with the order message ready to send.
/// </summary>
public class WhatsAppCloudOptions
{
    public const string Section = "WhatsAppCloud";

    public bool Enabled { get; set; }
    public string AccessToken { get; set; } = "";
    public string PhoneNumberId { get; set; } = "";
    public string ApiVersion { get; set; } = "v21.0";

    /// <summary>
    /// Approved template name. Meta only allows free text inside a 24h customer window, so a template
    /// is the reliable way to notify the owner. Template body should have 3 variables:
    /// {{1}} order number, {{2}} customer name, {{3}} total.
    /// Leave empty to send a plain text message instead.
    /// </summary>
    public string TemplateName { get; set; } = "";
    public string TemplateLanguage { get; set; } = "en";
}
