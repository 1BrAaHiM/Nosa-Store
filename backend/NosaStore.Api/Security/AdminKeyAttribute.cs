using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Extensions.Options;
using NosaStore.Api.Options;

namespace NosaStore.Api.Security;

/// <summary>
/// Protects store-management endpoints. The caller must send the secret from Admin:ApiKey
/// in the "X-Admin-Key" header. There are no customer accounts in this store.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public class AdminKeyAttribute : Attribute, IAuthorizationFilter
{
    public const string HeaderName = "X-Admin-Key";

    public void OnAuthorization(AuthorizationFilterContext context)
    {
        var options = context.HttpContext.RequestServices.GetRequiredService<IOptions<AdminOptions>>().Value;

        if (string.IsNullOrWhiteSpace(options.ApiKey) || options.ApiKey.Length < 12)
        {
            context.Result = new ObjectResult(new { message = "Admin key is not configured on the server (Admin:ApiKey, at least 12 characters)." })
            { StatusCode = StatusCodes.Status503ServiceUnavailable };
            return;
        }

        var supplied = context.HttpContext.Request.Headers[HeaderName].ToString();
        if (!FixedTimeEquals(supplied, options.ApiKey))
        {
            context.Result = new UnauthorizedObjectResult(new { message = "Wrong admin key." });
        }
    }

    private static bool FixedTimeEquals(string a, string b)
    {
        var ha = SHA256.HashData(Encoding.UTF8.GetBytes(a));
        var hb = SHA256.HashData(Encoding.UTF8.GetBytes(b));
        return CryptographicOperations.FixedTimeEquals(ha, hb);
    }
}
