# NOSA STORE

Online store for clothing, accessories and other products.
**Backend:** ASP.NET Core 8 Web API + SQLite · **Frontend:** Angular 19 · **Languages:** English / Arabic (RTL).

Customers don't need an account. When they confirm an order:

1. The order is checked on the server (real prices, sizes/colors, stock) and saved.
2. A full order message (items, sizes, colors, quantities, totals, customer name/phone/address) is written for them.
3. WhatsApp opens with that message ready to send to the store number **01129939015** (+20 112 993 9015).
4. If WhatsApp doesn't open, the order page has a "Send order on WhatsApp" button and a "Copy message" button.
5. Every order also shows in the admin page, so nothing is lost even if the customer never presses send.

---

## 1. What you need installed

| Tool | Version | Download |
|------|---------|----------|
| .NET SDK | 8.0 | https://dotnet.microsoft.com/download/dotnet/8.0 |
| Node.js | 20 or 22 (LTS) | https://nodejs.org |

## 2. Run it on your computer

Open **two** terminals.

**Terminal 1 — backend**

```bash
cd backend/NosaStore.Api
dotnet run
```

The API starts at http://localhost:5080. On first start it creates the database
(`App_Data/nosa-store.db`) and fills it with 17 products from your photos.

**Terminal 2 — website**

```bash
cd frontend
npm install
npm start
```

The website opens at http://localhost:4200 (calls to `/api` and `/media` are forwarded to the backend).

## 3. Store admin (adding products, seeing orders)

Go to **http://localhost:4200/admin** (or the "Store admin" link in the footer).

- Development admin key: `nosa-dev-admin-key-2026` (set in `appsettings.Development.json`).
- **Orders:** see every order, change status (New → Confirmed → Shipped → Delivered / Cancelled),
  open a WhatsApp chat with the customer, copy the order text. Cancelling puts the items back in stock.
- **Products:** add / edit / hide / delete products, upload photos (JPG, PNG, WEBP up to 8 MB),
  set English + Arabic name and description, price, old price (shows "Sale"), sizes, colors, stock, featured.
- **Categories:** add / rename / reorder categories.

> Starting prices in the sample products are placeholders — change them from the admin page.

## 4. Settings

All settings are in `backend/NosaStore.Api/appsettings.json`:

| Setting | Meaning |
|---------|---------|
| `Store:WhatsAppNumber` | Number that receives the orders. `01129939015` or `+201129939015` both work. |
| `Store:DeliveryFee` | Flat delivery fee in EGP. `0` = "Delivery confirmed on WhatsApp". |
| `Store:FreeDeliveryFrom` | Free delivery when the order reaches this amount. `0` = off. |
| `Store:MaxQuantityPerItem` | Max pieces of one product per order. |
| `Admin:ApiKey` | **Secret** admin key (at least 12 characters). Empty = admin page disabled. |
| `Cors:AllowedOrigins` | Only needed if the website is hosted on a different domain from the API. |

Any setting can also be given as an environment variable using `__`, e.g. `Admin__ApiKey=...`
(recommended for the admin key so it's not stored in a file).

## 5. Put it online (production)

```bash
# 1) build the website straight into the backend's wwwroot folder
cd frontend
npm install
npm run build

# 2) publish the backend (now also serving the website)
cd ../backend/NosaStore.Api
dotnet publish -c Release -o ../../publish
```

Copy the `publish` folder to your server and run it:

```bash
# Linux
export ASPNETCORE_ENVIRONMENT=Production
export Admin__ApiKey="choose-a-long-secret-key"
export ASPNETCORE_URLS="http://0.0.0.0:8080"
dotnet NosaStore.Api.dll
```

On Windows / IIS install the ".NET 8 Hosting Bundle" and point the site at the `publish` folder;
set `Admin__ApiKey` in the site's environment variables.

Works on any host that runs .NET 8 (a VPS, Azure App Service, Railway, Render, IIS…). Put it behind HTTPS.

**Back up** these two things regularly — they are your data:
- `App_Data/nosa-store.db` (products, categories, orders)
- `storage/uploads/` (photos you upload from the admin page)

## 6. Optional: fully automatic WhatsApp notifications

By default the customer's WhatsApp opens with the order ready and they press send — this needs no
setup and no Meta account. If you also want the **server** to message the store number automatically
on every order, use Meta's official WhatsApp Cloud API:

1. Create a Meta developer app with WhatsApp, and note the **Phone number ID** and a **permanent access token**.
2. Create and get approval for a message template, e.g. `new_order`, with body:
   `New order {{1}} from {{2}} — total {{3}}. Check the admin page.`
3. Set in `appsettings.json` (or environment variables):

```json
"WhatsAppCloud": {
  "Enabled": true,
  "AccessToken": "…",
  "PhoneNumberId": "…",
  "TemplateName": "new_order",
  "TemplateLanguage": "en"
}
```

Meta only allows free-text business messages within 24 h of the recipient writing to you, which is why a
template is used. If this notification fails it is only logged — the customer's order is never affected.

## 7. Tests

```bash
cd backend
dotnet test
```

Covers: phone number conversion (incl. Arabic digits), the WhatsApp message contents and link,
server-side prices on orders, required size check, and that adding products needs the admin key.

## 8. Project layout

```
backend/
  NosaStore.Api/
    Controllers/       Products, Categories, Orders, Store (info, uploads, admin check)
    Services/          OrderService (pricing, stock), WhatsAppMessageBuilder, WhatsAppNotifier
    Data/              AppDbContext, SeedData (17 starter products)
    Security/          AdminKey filter (X-Admin-Key header)
    storage/products/  Product photos (served at /media/products/…)
    storage/uploads/   Photos uploaded from admin (served at /media/uploads/…)
    wwwroot/           Built website goes here (npm run build)
  NosaStore.Tests/     xUnit tests
frontend/
  src/app/core/        API, cart, translations (EN/AR), admin key
  src/app/pages/       Home, Shop, Product, Bag, Checkout, Order received
  src/app/admin/       Orders, Products, Product form, Categories
  src/styles.scss      Design system (colors, fonts, components)
```

## API summary

| Method | Path | Who |
|--------|------|-----|
| GET | `/api/store` | public |
| GET | `/api/categories` | public |
| GET | `/api/products?category=&search=&featured=&sort=` | public |
| GET | `/api/products/{id}` | public |
| POST | `/api/orders` | public (10 per minute per visitor) |
| GET | `/api/admin/verify` | admin |
| GET | `/api/products/admin/all` | admin |
| POST / PUT / DELETE | `/api/products[/{id}]` | admin |
| POST / PUT / DELETE | `/api/categories[/{id}]` | admin |
| POST | `/api/uploads` (multipart `file`) | admin |
| GET | `/api/orders?status=` | admin |
| PATCH | `/api/orders/{id}/status` | admin |

Admin requests send the key in the `X-Admin-Key` header. Swagger UI is at http://localhost:5080/swagger in development.
