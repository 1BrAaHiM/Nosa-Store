using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NosaStore.Api.Data;
using NosaStore.Api.Dtos;
using NosaStore.Api.Models;
using NosaStore.Api.Security;

namespace NosaStore.Api.Controllers;

[ApiController]
[Route("api/products")]
public class ProductsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ProductsController(AppDbContext db) => _db = db;

    /// <summary>Public catalogue. Filters: category slug, search text, featured, sort (newest|price-asc|price-desc).</summary>
    [HttpGet]
    public async Task<ActionResult<List<ProductDto>>> List(
        [FromQuery] string? category,
        [FromQuery] string? search,
        [FromQuery] bool? featured,
        [FromQuery] string? sort,
        CancellationToken ct)
    {
        var query = _db.Products.AsNoTracking()
            .Include(p => p.Category)
            .Include(p => p.Images)
            .Where(p => p.IsActive);

        if (!string.IsNullOrWhiteSpace(category))
            query = query.Where(p => p.Category!.Slug == category);

        if (featured == true)
            query = query.Where(p => p.IsFeatured);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(p =>
                p.NameEn.ToLower().Contains(term) || p.NameAr.Contains(term) ||
                p.DescriptionEn.ToLower().Contains(term) || p.DescriptionAr.Contains(term));
        }

        query = sort switch
        {
            "price-asc" => query.OrderBy(p => p.Price),
            "price-desc" => query.OrderByDescending(p => p.Price),
            _ => query.OrderByDescending(p => p.IsFeatured).ThenByDescending(p => p.CreatedAt).ThenBy(p => p.Id)
        };

        var items = await query.ToListAsync(ct);
        return items.Select(p => p.ToDto()).ToList();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProductDto>> Get(int id, CancellationToken ct)
    {
        var product = await _db.Products.AsNoTracking()
            .Include(p => p.Category).Include(p => p.Images)
            .FirstOrDefaultAsync(p => p.Id == id && p.IsActive, ct);
        return product is null ? NotFound(new { message = "Product not found." }) : product.ToDto();
    }

    // ---------- Admin ----------

    /// <summary>All products including hidden ones.</summary>
    [AdminKey]
    [HttpGet("admin/all")]
    public async Task<ActionResult<List<ProductDto>>> AdminList(CancellationToken ct)
    {
        var items = await _db.Products.AsNoTracking()
            .Include(p => p.Category).Include(p => p.Images)
            .OrderByDescending(p => p.CreatedAt).ThenByDescending(p => p.Id)
            .ToListAsync(ct);
        return items.Select(p => p.ToDto()).ToList();
    }

    [AdminKey]
    [HttpPost]
    public async Task<ActionResult<ProductDto>> Create(ProductUpsertDto dto, CancellationToken ct)
    {
        if (!await _db.Categories.AnyAsync(c => c.Id == dto.CategoryId, ct))
            return BadRequest(new { message = "Category does not exist." });

        var product = new Product();
        Apply(product, dto);
        _db.Products.Add(product);
        await _db.SaveChangesAsync(ct);

        await _db.Entry(product).Reference(p => p.Category).LoadAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = product.Id }, product.ToDto());
    }

    [AdminKey]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<ProductDto>> Update(int id, ProductUpsertDto dto, CancellationToken ct)
    {
        var product = await _db.Products.Include(p => p.Images).Include(p => p.Category).FirstOrDefaultAsync(p => p.Id == id, ct);
        if (product is null) return NotFound(new { message = "Product not found." });
        if (!await _db.Categories.AnyAsync(c => c.Id == dto.CategoryId, ct))
            return BadRequest(new { message = "Category does not exist." });

        _db.ProductImages.RemoveRange(product.Images);
        product.Images.Clear();
        Apply(product, dto);
        await _db.SaveChangesAsync(ct);

        await _db.Entry(product).Reference(p => p.Category).LoadAsync(ct);
        return product.ToDto();
    }

    /// <summary>Removes the product. If it already appears in orders it is hidden instead, so order history stays intact.</summary>
    [AdminKey]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var product = await _db.Products.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (product is null) return NotFound(new { message = "Product not found." });

        if (await _db.OrderItems.AnyAsync(i => i.ProductId == id, ct))
        {
            product.IsActive = false;
            await _db.SaveChangesAsync(ct);
            return Ok(new { hidden = true, message = "Product has orders, so it was hidden instead of deleted." });
        }

        _db.Products.Remove(product);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    private static void Apply(Product p, ProductUpsertDto dto)
    {
        p.NameEn = dto.NameEn.Trim();
        p.NameAr = dto.NameAr.Trim();
        p.DescriptionEn = dto.DescriptionEn.Trim();
        p.DescriptionAr = dto.DescriptionAr.Trim();
        p.Price = dto.Price;
        p.OldPrice = dto.OldPrice is > 0 ? dto.OldPrice : null;
        p.CategoryId = dto.CategoryId;
        p.Sizes = Mapping.JoinList(dto.Sizes);
        p.Colors = Mapping.JoinList(dto.Colors);
        p.Stock = dto.Stock;
        p.IsFeatured = dto.IsFeatured;
        p.IsActive = dto.IsActive;
        p.Images = dto.Images
            .Where(u => !string.IsNullOrWhiteSpace(u))
            .Select((u, i) => new ProductImage { Url = u.Trim(), SortOrder = i })
            .ToList();
    }
}
