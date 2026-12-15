# BeJeweled — online store

Next.js 16 storefront + Sanity (products, orders, admin panel at `/studio`), Razorpay and Cash on Delivery payments, Resend emails, hosted on Vercel.

## How it works

| Who | What | Where |
| --- | --- | --- |
| Customer | Browses, adds to cart, checks out (pay online or COD), gets an email | `/`, `/shop`, `/product/…`, `/cart`, `/checkout` |
| Owner | Adds/edits/deletes products, sets price and stock, sees and ships orders, edits store settings | `/studio` |
| Site | Takes stock out the moment an order is placed, puts it back if an online payment is abandoned (after 30 min) or the owner cancels | `lib/orders.ts` |

**Stock rules**
- COD order → stock goes down immediately, order is *Confirmed*.
- Online order → stock is held while the customer pays. Paid → *Confirmed*. Closed the payment window or didn't pay in 30 minutes → stock comes back and the order is *Cancelled*.
- Two customers can never buy the same last piece: stock updates are checked against the latest version of the product.
- Owner restocks by typing the new total in **Stock** and publishing.
- Owner cancels an order with the **Cancel order & restock** button on the order (refund online payments from the Razorpay dashboard).

## Customer features

Shop with filters (collection, category, price, in stock) and sorting · search with live suggestions · product carousel with zoom ·
ring/bangle sizes with stock per size · size guide · wishlist · recently viewed · reviews with star ratings (owner approves) ·
PIN-code delivery estimate · back-in-stock email alerts · coupons · gift wrap and gift note · Razorpay or Cash on Delivery ·
order confirmation, shipped and delivered emails · order tracking page · optional account (email code login, order history,
saved addresses) · WhatsApp chat button · share buttons · SEO (sitemap, product rich results).

**Privacy:** orders, reviews, customers, login codes and back-in-stock requests are stored with a dot in their document id
(`order.…`, `review.…`), which Sanity never serves without a token, so customer details are not publicly readable even though
the product dataset is public.

## Owner guide (admin panel)

Open `https://YOUR-SITE/studio` and log in with the Sanity account the owner was invited with.

- **Products → +** to add a product. Fill the name, click *Generate* for the web address, set price, stock, collection, category, at least one photo, then **Publish**.
- **Low stock** lists products with 2 or fewer pieces.
- **Orders to pack** lists confirmed orders. When shipped, set status to *Shipped*, add the courier/tracking number, **Publish**.
- **Sizes**: for rings, bangles etc., add sizes on the product, each with its own stock. The single Stock field hides itself.
- **Reviews to approve**: open a review, switch on *Show on website*, Publish.
- **Coupons**: create a code, choose % or ₹ off, optional minimum order, cap, expiry, usage limit, once per customer. *Show in the announcement bar* advertises it at the top of the site.
- **Back-in-stock requests**: customers waiting for a sold-out piece. They are emailed automatically when you restock.
- **Store settings**: owner email (gets a copy of every order), contact details shown on the site, shipping fee, free-shipping threshold, COD on/off, COD fee and limit, announcement bar.
- To delete a product: open it → ⋯ menu → Delete. Past orders keep their own copy of the name and price.

## Developer setup

```bash
npm install
cp .env.example .env.local   # then fill the values
npm run dev                  # http://localhost:3000 and http://localhost:3000/studio
```

## Launch checklist

1. **Sanity**: create an *Editor* API token → `SANITY_API_WRITE_TOKEN`. In sanity.io/manage → API → CORS origins, add the live site URL (with credentials allowed) so `/studio` works there. Invite the owner under Members.
   Add a webhook (API → Webhooks → Create): URL `https://YOUR-SITE/api/sanity/webhook`, dataset `production`, trigger on Create + Update,
   filter `_type in ["order", "product", "review", "coupon", "siteSettings"]`, HTTP method POST, add header `x-webhook-secret` = your `SANITY_WEBHOOK_SECRET`.
2. **Vercel**: import the GitHub repo, add every variable from `.env.example`, deploy. Add the domain under Settings → Domains.
3. **Domain**: buy one (e.g. `bejeweled.in`). Point it to Vercel.
4. **Resend**: add and verify the domain (DNS records), then set `EMAIL_FROM` to an address on it.
5. **Razorpay**: complete KYC, switch to live keys, add the webhook (see `.env.example`).
6. Fill **Store settings** in the admin panel; give every product a stock number.
7. Place one test order of each kind (COD and online with Razorpay test mode) and check the emails and stock.

## Monthly maintenance

- `npm outdated` and update Next.js / Sanity patch versions, then `npm run build`.
- Check Vercel logs for `[checkout]`, `[verify]`, `[webhook]`, `[email]` errors.
- Look for orders in *Needs attention* in the admin panel.
