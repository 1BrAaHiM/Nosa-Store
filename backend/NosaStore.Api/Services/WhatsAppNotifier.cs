using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.Extensions.Options;
using NosaStore.Api.Models;
using NosaStore.Api.Options;

namespace NosaStore.Api.Services;

public interface IWhatsAppNotifier
{
    Task NotifyNewOrderAsync(Order order);
}

/// <summary>
/// Sends an automatic "new order" WhatsApp message to the store number through Meta's
/// official WhatsApp Cloud API. Only active when WhatsAppCloud:Enabled = true.
/// Failures are logged and never affect the customer's order.
/// </summary>
public class WhatsAppCloudNotifier : IWhatsAppNotifier
{
    private readonly HttpClient _http;
    private readonly WhatsAppCloudOptions _cloud;
    private readonly StoreOptions _store;
    private readonly ILogger<WhatsAppCloudNotifier> _logger;

    public WhatsAppCloudNotifier(HttpClient http, IOptions<WhatsAppCloudOptions> cloud, IOptions<StoreOptions> store, ILogger<WhatsAppCloudNotifier> logger)
    {
        _http = http;
        _cloud = cloud.Value;
        _store = store.Value;
        _logger = logger;
    }

    public async Task NotifyNewOrderAsync(Order order)
    {
        if (!_cloud.Enabled) return;
        if (string.IsNullOrWhiteSpace(_cloud.AccessToken) || string.IsNullOrWhiteSpace(_cloud.PhoneNumberId))
        {
            _logger.LogWarning("WhatsApp Cloud API is enabled but AccessToken / PhoneNumberId are missing.");
            return;
        }

        try
        {
            var to = WhatsAppMessageBuilder.NormalizePhone(_store.WhatsAppNumber, _store.DefaultCountryCode);
            object payload = string.IsNullOrWhiteSpace(_cloud.TemplateName)
                ? new
                {
                    messaging_product = "whatsapp",
                    to,
                    type = "text",
                    text = new { body = order.WhatsAppMessage }
                }
                : new
                {
                    messaging_product = "whatsapp",
                    to,
                    type = "template",
                    template = new
                    {
                        name = _cloud.TemplateName,
                        language = new { code = _cloud.TemplateLanguage },
                        components = new object[]
                        {
                            new
                            {
                                type = "body",
                                parameters = new object[]
                                {
                                    new { type = "text", text = order.OrderNumber },
                                    new { type = "text", text = order.CustomerName },
                                    new { type = "text", text = WhatsAppMessageBuilder.FormatMoney(order.Total, _store.Currency, _cloud.TemplateLanguage.StartsWith("ar") ? "ar" : "en") }
                                }
                            }
                        }
                    }
                };

            using var request = new HttpRequestMessage(HttpMethod.Post, $"https://graph.facebook.com/{_cloud.ApiVersion}/{_cloud.PhoneNumberId}/messages")
            {
                Content = JsonContent.Create(payload)
            };
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _cloud.AccessToken);

            using var response = await _http.SendAsync(request);
            if (!response.IsSuccessStatusCode)
            {
                var body = await response.Content.ReadAsStringAsync();
                _logger.LogError("WhatsApp notification for {OrderNumber} failed [{Status}]: {Body}", order.OrderNumber, (int)response.StatusCode, body);
            }
            else
            {
                _logger.LogInformation("WhatsApp notification sent for {OrderNumber}", order.OrderNumber);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "WhatsApp notification for {OrderNumber} threw an error", order.OrderNumber);
        }
    }
}
