# Passmark — Multi-Tenant Loyalty Card Platform

Passmark lets small businesses issue Apple Wallet and Google Wallet loyalty cards (`stamp`, `points`, `tier`, `prepaid`, `membership`, `multipass`, and `coupon`) with zero app downloads for customers and a fast PIN-authenticated PWA scanner for staff, styled in a flat solid **Obsidian Black (`#0B0B0B`) & Velvet Crimson Red (`#8E1B24`)** design system with `#FAF4F2` high-contrast typography and zero gradients or soft blur shadows.

## Stack & Architecture

- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 + `motion` + `vite-plugin-pwa`
- **Backend**: Express (`server.ts`) with Zod input validation, HMAC-signed session tokens, `crypto.scrypt` staff PIN hashing, Apple Wallet `.pass.json` & Google Wallet JWT pass generation, and Stripe Checkout REST integration
- **Database Schema**: `db/schema.sql` contains the exact provided PostgreSQL 15+ schema verbatim (Row-Level Security `SET app.org_id = '<uuid>'`, `plans`, `plan_entitlements`, `org_entitlement_bool`, `org_entitlement_int`, `downgrade_custom_layouts`, `post_ledger_entry`, `ledger_entries`, `card_designs`, `card_design_versions`, `daily_stats`, `data_requests`, `bookings`, `products`, `orders`, `gift_cards`, `app_profiles`, `app_links`, `news_posts`, etc.). Because hosted Cloud SQL was declined in this preview workspace, `server/store.ts` mirrors every table, enum, column, entitlement check, downgrade trigger, and append-only ledger rule in `.data/passmark-v2-store.json` seeded with **Roast & Crumb**.

## Setup & Environment Variables

```bash
npm install
npm run dev
```

| Variable | Purpose |
| --- | --- |
| `PORT` | Express server port (default `3000`) |
| `APP_URL` | Public URL used for QR join links, Apple pass web service URL, and Stripe redirects |
| `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD` | PostgreSQL 15+ connection using a non-owner role after loading `psql -f db/schema.sql` |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Optional live Stripe Checkout sessions for shop items and billing |
| `APPLE_PASS_TYPE_ID`, `APPLE_TEAM_ID` | Optional Apple Wallet pass signing identifiers |
| `GOOGLE_WALLET_ISSUER_ID`, `GOOGLE_WALLET_SERVICE_ACCOUNT_JSON` | Optional Google Wallet service account signing |

## Schema Verification (`db/schema.sql`)

`db/schema.sql` is an exact, unmodified copy of the provided SQL schema (`1,444` lines, zero table or column renames).

## What to Test Manually

1. **Marketing Site**: Switch all 7 card layouts in *"Pick a card to see it work"*, export PNG / Print HTML / 9:16 IG Story QR posters, toggle Monthly/Yearly pricing (driven by `plans` & `plan_entitlements`: Free / Starter / Growth / Scale), open the 10-question FAQ accordion, "Ask us" bubble, and Cookie Preferences panel.
2. **Onboarding Wizard**: Click *"Start for free"*, select an industry + `design_templates` preset, customize colors and owner PIN, publish your business org, and download its counter QR poster.
3. **Merchant Dashboard**:
   - **Home**: Check `daily_stats` hatched/solid SVG chart and audit activity.
   - **Card Designer & Billing**: Try **Custom Mode** on Growth (blocked with Scale Upgrade Prompt); upgrade to Scale in **Billing**, publish a Custom design version, click **Apply to existing cards** (confirmation modal), then downgrade back to Growth to confirm `layout_mode` reverts to `'template'` while preserving `layout_config`.
   - **Customers**: Export GDPR bundle and Erase PII via `data_requests`.
   - **Campaigns**: Create and dispatch a campaign to confirm opted-out members are skipped in `message_deliveries`.
4. **Staff Scanner PWA**: Unlock with PIN `1234` (Owner), `2345` (Manager), or `4567` (Barista), select `PM-RC-1042`, issue a stamp, click **Replay Last Key (Test Idempotency)** to confirm duplicate protection, and click **Undo** to append a negative `reversal` ledger row.
5. **Customer Join & Web Card**: Open **Customer Join View**, test joining with referral code `CLARA8` and consent toggles, open the Web Card to download `.pass.json`, submit a rating, and buy a shop gift card.

