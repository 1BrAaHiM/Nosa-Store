using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using NosaStore.Api.Dtos;
using NosaStore.Api.Options;
using NosaStore.Api.Security;
using NosaStore.Api.Services;

namespace NosaStore.Api.Controllers;

[ApiController]
[Route("api")]
public class StoreController : ControllerBase
{
    private static readonly Dictionary<string, string> AllowedImageTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        [".jpg"] = "image/jpeg",
        [".jpeg"] = "image/jpeg",
        [".png"] = "image/png",
        [".webp"] = "image/webp"
    };

    private const long MaxUploadBytes = 8 * 1024 * 1024;

    private readonly StoreOptions _store;
    private readonly IWebHostEnvironment _env;

    public StoreController(IOptions<StoreOptions> store, IWebHostEnvironment env)
    {
        _store = store.Value;
        _env = env;
    }

    [HttpGet("store")]
    public StoreInfoDto Info() => new(
        _store.Name,
        WhatsAppMessageBuilder.NormalizePhone(_store.WhatsAppNumber, _store.DefaultCountryCode),
        _store.Currency,
        _store.DeliveryFee,
        _store.FreeDeliveryFrom,
        _store.MaxQuantityPerItem);

    [HttpGet("health")]
    public IActionResult Health() => Ok(new { status = "ok", time = DateTime.UtcNow });

    /// <summary>Checks an admin key (used by the admin page to sign in).</summary>
    [AdminKey]
    [HttpGet("admin/verify")]
    public IActionResult Verify() => Ok(new { ok = true });

    /// <summary>Uploads a product photo and returns its public URL.</summary>
    [AdminKey]
    [HttpPost("uploads")]
    [RequestSizeLimit(MaxUploadBytes + 1024 * 64)]
    public async Task<IActionResult> Upload(IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0) return BadRequest(new { message = "No file received." });
        if (file.Length > MaxUploadBytes) return BadRequest(new { message = "Image must be 8 MB or smaller." });

        var ext = Path.GetExtension(file.FileName);
        if (!AllowedImageTypes.ContainsKey(ext)) return BadRequest(new { message = "Only JPG, PNG or WEBP images are allowed." });

        // Check the real file signature, not just the name.
        await using (var peek = file.OpenReadStream())
        {
            var header = new byte[12];
            var read = await peek.ReadAsync(header, ct);
            if (!IsImage(header.AsSpan(0, read))) return BadRequest(new { message = "This file is not a valid image." });
        }

        var folder = Path.Combine(_env.ContentRootPath, "storage", "uploads");
        Directory.CreateDirectory(folder);
        var name = $"{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid():N}{ext.ToLowerInvariant()}";
        var path = Path.Combine(folder, name);

        await using (var output = System.IO.File.Create(path))
        {
            await file.CopyToAsync(output, ct);
        }

        return Ok(new { url = $"/media/uploads/{name}" });
    }

    private static bool IsImage(ReadOnlySpan<byte> h)
    {
        if (h.Length >= 3 && h[0] == 0xFF && h[1] == 0xD8 && h[2] == 0xFF) return true; // JPEG
        if (h.Length >= 8 && h[0] == 0x89 && h[1] == 0x50 && h[2] == 0x4E && h[3] == 0x47) return true; // PNG
        if (h.Length >= 12 && h[0] == 0x52 && h[1] == 0x49 && h[2] == 0x46 && h[3] == 0x46 &&
            h[8] == 0x57 && h[9] == 0x45 && h[10] == 0x42 && h[11] == 0x50) return true; // WEBP
        return false;
    }
}
