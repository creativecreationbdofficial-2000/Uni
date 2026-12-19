# UniBrella

A responsive umbrella storefront starter for Bangladesh, built as a static site for Cloudflare Workers.

## Current scope
- Brand: UniBrella
- Six editable product categories (Category 01–06)
- Product search, category filtering, product cards and a local order-list/cart
- No online payment gateway or checkout integration
- Demo products, descriptions and prices are placeholders to be replaced with real inventory

## Run locally
Open `public/index.html` in a browser, or run a local static server from the repository root.

## Cloudflare Workers deployment
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Build output is generated in `dist/` and served using the static assets configuration in `wrangler.jsonc`.
- No secrets, API keys, payment credentials or environment variables are required for this demo.

## Before launch
Replace sample products/prices with actual inventory, add business contact details and delivery/return policies, and connect a real order-management backend if online order submission is needed.
