using System.Globalization;
using System.Text;
using NosaStore.Api.Models;

namespace NosaStore.Api.Services;

/// <summary>Builds the order text and the wa.me link that opens WhatsApp with the message ready to send.</summary>
public static class WhatsAppMessageBuilder
{
    /// <summary>
    /// Converts a phone number to the digits-only international format WhatsApp expects.
    /// "01129939015" -> "201129939015", "+20 112 993 9015" -> "201129939015", "00201129939015" -> "201129939015".
    /// </summary>
    public static string NormalizePhone(string phone, string defaultCountryCode = "20")
    {
        if (string.IsNullOrWhiteSpace(phone)) return "";
        var trimmed = phone.Trim();
        var hasPlus = trimmed.StartsWith('+');
        var digits = new string(trimmed.Where(char.IsDigit).Select(ToAsciiDigit).ToArray());

        if (hasPlus) return digits;
        if (digits.StartsWith("00")) return digits[2..];
        if (digits.StartsWith(defaultCountryCode) && digits.Length > 10) return digits;
        if (digits.StartsWith('0')) return defaultCountryCode + digits[1..];
        return digits;
    }

    /// <summary>Converts Arabic-Indic digits to 0-9 and keeps everything else, e.g. "٠١٠ 12" -> "010 12".</summary>
    public static string ToAsciiDigits(string value) =>
        new(value.Select(c => char.IsDigit(c) ? ToAsciiDigit(c) : c).ToArray());

    // Accept Arabic-Indic digits typed on Arabic keyboards.
    private static char ToAsciiDigit(char c)
    {
        var value = (int)char.GetNumericValue(c);
        return value is >= 0 and <= 9 ? (char)('0' + value) : c;
    }

    public static string FormatMoney(decimal amount, string currency, string lang)
    {
        var number = amount % 1 == 0
            ? amount.ToString("#,0", CultureInfo.InvariantCulture)
            : amount.ToString("#,0.00", CultureInfo.InvariantCulture);
        var symbol = lang == "ar" && currency == "EGP" ? "ج.م" : currency;
        return $"{number} {symbol}";
    }

    public static string BuildOrderMessage(Order order, string storeName, string currency)
    {
        var ar = order.Language == "ar";
        var sb = new StringBuilder();

        sb.AppendLine(ar ? $"🛍️ طلب جديد من موقع {storeName}" : $"🛍️ New order from {storeName} website");
        sb.AppendLine(ar ? $"رقم الطلب: {order.OrderNumber}" : $"Order no: {order.OrderNumber}");
        sb.AppendLine();
        sb.AppendLine(ar ? "👤 بيانات العميل" : "👤 Customer");
        sb.AppendLine(ar ? $"الاسم: {order.CustomerName}" : $"Name: {order.CustomerName}");
        sb.AppendLine(ar ? $"الموبايل: {order.Phone}" : $"Phone: {order.Phone}");
        sb.AppendLine(ar ? $"المدينة: {order.City}" : $"City: {order.City}");
        sb.AppendLine(ar ? $"العنوان: {order.Address}" : $"Address: {order.Address}");
        sb.AppendLine();
        sb.AppendLine(ar ? "📦 المنتجات" : "📦 Items");

        var n = 1;
        foreach (var item in order.Items)
        {
            var name = ar ? item.ProductNameAr : item.ProductNameEn;
            var options = new List<string>();
            if (!string.IsNullOrEmpty(item.Size)) options.Add((ar ? "المقاس: " : "Size: ") + item.Size);
            if (!string.IsNullOrEmpty(item.Color)) options.Add((ar ? "اللون: " : "Color: ") + item.Color);
            var optionText = options.Count > 0 ? $" ({string.Join(", ", options)})" : "";
            sb.AppendLine($"{n}. {name}{optionText}");
            sb.AppendLine($"   {item.Quantity} × {FormatMoney(item.UnitPrice, currency, order.Language)} = {FormatMoney(item.LineTotal, currency, order.Language)}");
            n++;
        }

        sb.AppendLine();
        sb.AppendLine((ar ? "المجموع: " : "Subtotal: ") + FormatMoney(order.Subtotal, currency, order.Language));
        sb.AppendLine((ar ? "التوصيل: " : "Delivery: ") + (order.DeliveryFee > 0
            ? FormatMoney(order.DeliveryFee, currency, order.Language)
            : ar ? "يتم تأكيده على واتساب" : "to be confirmed on WhatsApp"));
        sb.AppendLine((ar ? "💰 الإجمالي: " : "💰 Total: ") + FormatMoney(order.Total, currency, order.Language));

        if (!string.IsNullOrWhiteSpace(order.Notes))
        {
            sb.AppendLine();
            sb.AppendLine((ar ? "📝 ملاحظات: " : "📝 Notes: ") + order.Notes);
        }

        sb.AppendLine();
        sb.Append(ar ? "برجاء تأكيد الطلب 🙏" : "Please confirm my order 🙏");
        return sb.ToString();
    }

    public static string BuildWhatsAppUrl(string storePhoneInternational, string message) =>
        $"https://wa.me/{storePhoneInternational}?text={Uri.EscapeDataString(message)}";
}
