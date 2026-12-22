using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NosaStore.Api.Data;
using NosaStore.Api.Dtos;
using NosaStore.Api.Models;
using NosaStore.Api.Security;

namespace NosaStore.Api.Controllers;

[ApiController]
[Route("api/categories")]
public class CategoriesController : ControllerBase
{
    private readonly AppDbContext _db;

    public CategoriesController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<List<CategoryDto>> List(CancellationToken ct) =>
        await _db.Categories.AsNoTracking()
            .OrderBy(c => c.SortOrder).ThenBy(c => c.Id)
            .Select(c => new CategoryDto(c.Id, c.Slug, c.NameEn, c.NameAr, c.SortOrder, c.Products.Count(p => p.IsActive)))
            .ToListAsync(ct);

    [AdminKey]
    [HttpPost]
    public async Task<ActionResult<CategoryDto>> Create(CategoryUpsertDto dto, CancellationToken ct)
    {
        if (await _db.Categories.AnyAsync(c => c.Slug == dto.Slug, ct))
            return Conflict(new { message = "A category with this link name already exists." });

        var c = new Category { Slug = dto.Slug, NameEn = dto.NameEn.Trim(), NameAr = dto.NameAr.Trim(), SortOrder = dto.SortOrder };
        _db.Categories.Add(c);
        await _db.SaveChangesAsync(ct);
        return new CategoryDto(c.Id, c.Slug, c.NameEn, c.NameAr, c.SortOrder, 0);
    }

    [AdminKey]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<CategoryDto>> Update(int id, CategoryUpsertDto dto, CancellationToken ct)
    {
        var c = await _db.Categories.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (c is null) return NotFound(new { message = "Category not found." });
        if (await _db.Categories.AnyAsync(x => x.Slug == dto.Slug && x.Id != id, ct))
            return Conflict(new { message = "A category with this link name already exists." });

        c.Slug = dto.Slug;
        c.NameEn = dto.NameEn.Trim();
        c.NameAr = dto.NameAr.Trim();
        c.SortOrder = dto.SortOrder;
        await _db.SaveChangesAsync(ct);
        var count = await _db.Products.CountAsync(p => p.CategoryId == id && p.IsActive, ct);
        return new CategoryDto(c.Id, c.Slug, c.NameEn, c.NameAr, c.SortOrder, count);
    }

    [AdminKey]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var c = await _db.Categories.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (c is null) return NotFound(new { message = "Category not found." });
        if (await _db.Products.AnyAsync(p => p.CategoryId == id, ct))
            return Conflict(new { message = "Move or delete the products in this category first." });

        _db.Categories.Remove(c);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }
}
