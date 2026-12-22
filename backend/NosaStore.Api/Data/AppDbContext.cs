using Microsoft.EntityFrameworkCore;
using NosaStore.Api.Models;

namespace NosaStore.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<ProductImage> ProductImages => Set<ProductImage>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        // SQLite cannot sort/compare decimals natively; store money as REAL.
        b.Entity<Product>().Property(p => p.Price).HasConversion<double>();
        b.Entity<Product>().Property(p => p.OldPrice).HasConversion<double?>();
        b.Entity<Order>().Property(p => p.Subtotal).HasConversion<double>();
        b.Entity<Order>().Property(p => p.DeliveryFee).HasConversion<double>();
        b.Entity<Order>().Property(p => p.Total).HasConversion<double>();
        b.Entity<OrderItem>().Property(p => p.UnitPrice).HasConversion<double>();
        b.Entity<OrderItem>().Property(p => p.LineTotal).HasConversion<double>();

        b.Entity<Order>().Property(o => o.Status).HasConversion<string>();

        // SQLite loses DateTimeKind; mark stored times as UTC so the browser shows correct local times.
        var utc = new Microsoft.EntityFrameworkCore.Storage.ValueConversion.ValueConverter<DateTime, DateTime>(
            v => v.ToUniversalTime(), v => DateTime.SpecifyKind(v, DateTimeKind.Utc));
        b.Entity<Order>().Property(o => o.CreatedAt).HasConversion(utc);
        b.Entity<Product>().Property(p => p.CreatedAt).HasConversion(utc);

        b.Entity<Category>().HasIndex(c => c.Slug).IsUnique();
        b.Entity<Order>().HasIndex(o => o.OrderNumber).IsUnique();

        b.Entity<Product>()
            .HasOne(p => p.Category)
            .WithMany(c => c.Products)
            .HasForeignKey(p => p.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);

        b.Entity<ProductImage>()
            .HasOne<Product>()
            .WithMany(p => p.Images)
            .HasForeignKey(i => i.ProductId)
            .OnDelete(DeleteBehavior.Cascade);

        b.Entity<OrderItem>()
            .HasOne<Order>()
            .WithMany(o => o.Items)
            .HasForeignKey(i => i.OrderId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
