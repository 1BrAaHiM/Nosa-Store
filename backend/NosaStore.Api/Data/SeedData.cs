using Microsoft.EntityFrameworkCore;
using NosaStore.Api.Models;

namespace NosaStore.Api.Data;

/// <summary>
/// Fills an empty database with the store categories and the products from the
/// supplied photos. Runs only when no categories exist, so admin edits are never overwritten.
/// Prices are starting values — change them from the admin page.
/// </summary>
public static class SeedData
{
    public static async Task EnsureSeededAsync(AppDbContext db)
    {
        if (await db.Categories.AnyAsync()) return;

        var clothing = new Category { Slug = "clothing", NameEn = "Clothing", NameAr = "ملابس", SortOrder = 1 };
        var accessories = new Category { Slug = "accessories", NameEn = "Accessories", NameAr = "إكسسوارات", SortOrder = 2 };
        var other = new Category { Slug = "other", NameEn = "Beauty & More", NameAr = "عناية ومنتجات أخرى", SortOrder = 3 };
        db.Categories.AddRange(clothing, accessories, other);

        const string clothingSizes = "S,M,L,XL";

        Product P(Category c, string img, string en, string ar, string dEn, string dAr, decimal price,
            decimal? oldPrice = null, string sizes = "", string colors = "", int stock = 20, bool featured = false) => new()
        {
            Category = c,
            NameEn = en,
            NameAr = ar,
            DescriptionEn = dEn,
            DescriptionAr = dAr,
            Price = price,
            OldPrice = oldPrice,
            Sizes = sizes,
            Colors = colors,
            Stock = stock,
            IsFeatured = featured,
            Images = new() { new ProductImage { Url = $"/media/products/{img}.jpg", SortOrder = 0 } }
        };

        db.Products.AddRange(
            P(clothing, "polo-knit-sweaters", "Embroidered Knit Sweater", "سويتر تريكو مطرز",
                "Soft crew-neck knit with a small embroidered logo. Available in eight colors.",
                "سويتر تريكو ناعم برقبة دائرية ولوجو مطرز صغير. متوفر بثمانية ألوان.",
                650, 800, clothingSizes, "White,Pink,Orange,Yellow,Teal,Black,Sky Blue,Navy", 40, true),
            P(clothing, "layered-knit-black", "Layered Knit Pullover – Black", "بلوفر تريكو بطبقات – أسود",
                "Black knit pullover with a built-in red shirt layer at the collar and hem.",
                "بلوفر تريكو أسود بقميص أحمر ظاهر عند الياقة والأطراف.",
                850, null, clothingSizes, "", 15, true),
            P(clothing, "layered-knit-ivory", "Layered Knit Pullover – Ivory", "بلوفر تريكو بطبقات – أوف وايت",
                "Ivory knit pullover with a built-in red shirt layer at the collar and hem.",
                "بلوفر تريكو أوف وايت بقميص أحمر ظاهر عند الياقة والأطراف.",
                850, null, clothingSizes, "", 15),
            P(clothing, "plaid-overshirt-sand", "Plaid Overshirt – Sand", "شميز كاروهات – بيج",
                "Brushed plaid overshirt in sand and grey tones. Wear open over a turtleneck.",
                "شميز كاروهات بدرجات البيج والرمادي، مثالي مفتوح فوق بادي برقبة.",
                950, 1150, clothingSizes, "", 12, true),
            P(clothing, "plaid-overshirt-forest", "Plaid Overshirt – Forest", "شميز كاروهات – أخضر",
                "Brushed plaid overshirt in deep green and black.",
                "شميز كاروهات بدرجات الأخضر الغامق والأسود.",
                950, null, clothingSizes, "", 12),
            P(clothing, "cropped-trench-mocha", "Cropped Trench Jacket – Mocha", "جاكيت ترنش قصير – موكا",
                "Double-breasted cropped trench with a high collar and gathered hem.",
                "جاكيت ترنش قصير بصفين زراير وياقة عالية وأطراف مكشكشة.",
                1250, null, clothingSizes, "", 10, true),
            P(clothing, "cropped-trench-sand", "Cropped Trench Jacket – Sand", "جاكيت ترنش قصير – بيج",
                "Double-breasted cropped trench in a light sand tone.",
                "جاكيت ترنش قصير بصفين زراير بلون بيج فاتح.",
                1250, null, clothingSizes, "", 10),
            P(clothing, "ribbed-top-barrel-jeans", "Ribbed Top & Barrel Jeans", "بادي مضلع مع جينز باريل",
                "Fitted chocolate ribbed top paired with relaxed barrel-leg jeans.",
                "بادي مضلع بني محدد مع جينز واسع بقصة باريل.",
                1100, null, clothingSizes, "", 10),
            P(clothing, "varsity-racer-set", "Varsity Racer Tracksuit", "طقم رياضي فارسيتي",
                "Zip hoodie and wide-leg pants with bold red racing panels.",
                "هودي بسوستة وبنطلون واسع بخطوط حمراء جريئة.",
                1400, 1600, clothingSizes, "", 8),
            P(clothing, "script-hoodie-set", "Script Hoodie Lounge Set", "طقم هودي بكتابة",
                "Cosy white hoodie and joggers with embroidered script lettering.",
                "طقم هودي وبنطلون أبيض مريح بكتابة مطرزة.",
                1300, null, clothingSizes, "", 8),

            P(accessories, "zircon-line-hoops", "Zircon Line Hoops", "حلق هوب بالزركون",
                "Gold-tone stainless steel hoops lined with sparkling zircon. Tarnish resistant.",
                "حلق ستانلس ستيل ذهبي مرصع بالزركون، لا يصدأ ولا يتغير لونه.",
                280, null, "", "", 30, true),
            P(accessories, "butterfly-baguette-huggies", "Butterfly Baguette Huggies", "حلق فراشة باجيت",
                "Small huggie earrings with baguette stones and a butterfly charm. Stainless steel.",
                "حلق صغير بأحجار باجيت ودلاية فراشة، ستانلس ستيل.",
                260, null, "", "", 30),
            P(accessories, "butterfly-chain-drops", "Butterfly Chain Drops", "حلق فراشة بسلاسل",
                "Gold butterfly studs with delicate chain and bead drops. Stainless steel.",
                "حلق فراشة ذهبي بسلاسل رفيعة وكرات متدلية، ستانلس ستيل.",
                240, null, "", "", 30),
            P(accessories, "golden-coin-drops", "Golden Coin Drops", "حلق عملة ذهبي",
                "Huggie hoops with hammered gold coin drops. Stainless steel.",
                "حلق هوب صغير بدلاية عملة ذهبية، ستانلس ستيل.",
                240, null, "", "", 30),
            P(accessories, "golden-sun-necklace", "Golden Sun Pendant Necklace", "سلسلة الشمس الذهبية",
                "Fine gold-tone chain with a zircon-studded sun pendant.",
                "سلسلة ذهبية رفيعة بدلاية شمس مرصعة بالزركون.",
                350, 420, "", "", 25, true),
            P(accessories, "solitaire-cushion-ring", "Solitaire Cushion Ring", "خاتم سوليتير",
                "Statement cushion-cut zircon ring on a gold-tone band.",
                "خاتم بحجر زركون كبير على حلقة ذهبية.",
                300, null, "16,17,18,19", "", 25),

            P(other, "arm-hammer-ultra-max", "Arm & Hammer Ultra Max Deodorant", "مزيل عرق آرم آند هامر ألترا ماكس",
                "Unscented solid antiperspirant, 73 g. Original imported product.",
                "مزيل عرق صلب بدون رائحة، 73 جم. منتج مستورد أصلي.",
                320, null, "", "", 40)
        );

        await db.SaveChangesAsync();
    }
}
