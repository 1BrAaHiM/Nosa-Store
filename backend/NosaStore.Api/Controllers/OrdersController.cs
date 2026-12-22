using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using NosaStore.Api.Data;
using NosaStore.Api.Dtos;
using NosaStore.Api.Models;
using NosaStore.Api.Security;
using NosaStore.Api.Services;

namespace NosaStore.Api.Controllers;

[ApiController]
[Route("api/orders")]
public class OrdersController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly OrderService _orders;

    public OrdersController(AppDbContext db, OrderService orders)
    {
        _db = db;
        _orders = orders;
    }

    /// <summary>Places an order (no account needed) and returns the WhatsApp link with the prepared message.</summary>
    [HttpPost]
    [EnableRateLimiting("orders")]
    public async Task<ActionResult<CreateOrderResultDto>> Create(CreateOrderDto dto, CancellationToken ct)
    {
        try
        {
            var result = await _orders.CreateAsync(dto, ct);
            return Ok(result);
        }
        catch (OrderValidationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // ---------- Admin ----------

    [AdminKey]
    [HttpGet]
    public async Task<List<OrderDto>> List([FromQuery] OrderStatus? status, CancellationToken ct)
    {
        var query = _db.Orders.AsNoTracking().Include(o => o.Items).AsQueryable();
        if (status.HasValue) query = query.Where(o => o.Status == status.Value);
        var orders = await query.OrderByDescending(o => o.CreatedAt).ThenByDescending(o => o.Id).Take(500).ToListAsync(ct);
        return orders.Select(o => o.ToDto()).ToList();
    }

    [AdminKey]
    [HttpPatch("{id:int}/status")]
    public async Task<ActionResult<OrderDto>> UpdateStatus(int id, UpdateOrderStatusDto dto, CancellationToken ct)
    {
        var order = await _db.Orders.Include(o => o.Items).FirstOrDefaultAsync(o => o.Id == id, ct);
        if (order is null) return NotFound(new { message = "Order not found." });

        // Put items back in stock when an order is cancelled (and take them again if it is re-opened).
        if (order.Status != OrderStatus.Cancelled && dto.Status == OrderStatus.Cancelled)
            await AdjustStock(order, +1, ct);
        else if (order.Status == OrderStatus.Cancelled && dto.Status != OrderStatus.Cancelled)
            await AdjustStock(order, -1, ct);

        order.Status = dto.Status;
        await _db.SaveChangesAsync(ct);
        return order.ToDto();
    }

    private async Task AdjustStock(Order order, int direction, CancellationToken ct)
    {
        var ids = order.Items.Select(i => i.ProductId).Distinct().ToList();
        var products = await _db.Products.Where(p => ids.Contains(p.Id)).ToListAsync(ct);
        foreach (var item in order.Items)
        {
            var p = products.FirstOrDefault(x => x.Id == item.ProductId);
            if (p is not null) p.Stock = Math.Max(0, p.Stock + direction * item.Quantity);
        }
    }
}
