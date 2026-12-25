# Talla demo store

A fictional UAE beauty brand. 40 products, English and Arabic, works on GitHub Pages with no server.
**Demo store. No real orders or payments.**

## Put it online
1. Create a repository and push everything in this folder to `main` (use git or GitHub Desktop; the browser upload stops at 100 files).
2. Settings, Pages, Deploy from a branch, `main`, `/ (root)`.
3. Open `https://YOUR-NAME.github.io/REPO-NAME/`. Any repository name works.

To try it on your computer: `python3 -m http.server` in this folder, then open http://localhost:8000. Opening the files directly will not work, because browsers block the data files.

## Connect the chat
Paste the widget script into **`chat-widget.html`**. That one file loads on every page, just before `</body>`.

Every chat button calls `openChat(productId)`. "Order in chat" calls `openChat(productId, 'order')`. To pass the product into your widget, define `window.tallaChat` in the same file (the example is inside it). It receives:

| Field | Example |
| --- | --- |
| `intent` | `ask`, `order` or `help` |
| `message` | "I'd like to order 1 x Velvet Matte Lipstick, shade Henna, 3.5 g (TL-301)." |
| `product` | id, name, price_aed, url |
| `variant` | sku, shade, size, in_stock |
| `quantity`, `lang`, `page` | `1`, `en`, page address |

Until a widget is connected, the buttons show the message that would be sent.

## What to give the agent
| File | Answers |
| --- | --- |
| `products.json` | Prices, shades, sizes, stock per variant, full ingredient lists, what each product contains and does not, allergens, vegan, pregnancy, warnings, how to use, warranty, and ready answers in both languages (`faq`) |
| `ingredients.json` | What each of the ingredients is, what it does, safety notes, which products use it |
| `policies.json` | Delivery per emirate, cut-off, free delivery, returns, refunds, warranty, codes, support hours |
| `agent/catalog.json` | One flat row per shade and size, with full links and a JPG image |
| `agent/knowledge.en.md`, `agent/knowledge.ar.md` | Everything about every product as plain text |
| `demo-orders.json` | Six sample orders for tracking (order number plus mobile) |

## Change something
Edit `products.json` or `policies.json`, then run `python3 tools/build.py` and `python3 tools/build_agent.py`. On GitHub, the included action does it for you after each push. It also unpacks any `.zip` you upload to the top folder, so you can update many files in one go. If you never run it, prices in the bag change but the pages do not.

## Try these
- Codes: `AHLAN10` (AED 150+, not on sale items), `GLOW30` (AED 250+), `SHIPFREE` (AED 100+), `SUMMER15` (expired on purpose)
- Tracking: `TL-900101` with `0500000001`, up to `TL-900106` with `0500000006`
- Sold out: Overnight Lip Mask, Ward Attar Roll-on, and some shades
- Checkout: "Fill in sample details", then approve or decline the pretend payment. Card details are never asked for.
- Privacy page: deletes all demo data and resets stock in your browser

## Notes
- Product photos are original 3D renders. The formulas are sample data and have not been safety assessed.
- Pages carry `noindex`, so search engines should not list the fake shop. Remove that line in `tools/build.py` if you want it listed. If your agent's crawler skips `noindex` pages, give it the JSON files.
- Font: Readex Pro, SIL Open Font License (`assets/fonts/OFL.txt`).
