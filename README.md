# Smart Ngara

**Smart Ngara** is a laundry operations and point-of-sale web app for running a garment-care shop from intake through billing and handoff. Staff and admins use a single admin workspace to take counter orders, track production, stage laundry on racks and machines, coordinate courier runs, and collect payment.

## Features

- **Counter order intake** — Register walk-in or existing customers, capture line items, optional ironing, weight, and shop notes; assign handling staff and an optional staging rack at drop-off.
- **Order operations** — Progress orders through intake, machine processing, rack staging, ready-for-pickup, and customer handoff (or delivery legs when logistics are enabled).
- **Invoicing** — Issue invoices from the order with unit-priced line items and split fees (processing, ironing, pickup, delivery); print invoice documents; edit, cancel, and record cash or M-Pesa payments. Ready-for-pickup and courier dispatch require an issued invoice; handoff requires the invoice paid in full.
- **Machine fleet** — View washer/dryer status, assign orders to idle machines, and monitor fleet summary tiles in admin.
- **Rack staging** — Assign and clear staging racks independent of billing; rack slots sync with rack availability in the shop.
- **Deliveries** — Admin list of delivery runs with filters and summary metrics; courier pickup and return dispatch tied to orders that require logistics.
- **Payments** — Invoice payment records stored as transactions linked to orders and invoices.
- **People and access** — Staff roster, on-duty shifts, courier roster, customer profiles, and invite-based signup with role-gated admin routes.
- **Operations dashboard** — Live pipeline summaries (orders in process, ready, out for delivery) and shop activity on the admin home page.

Additional admin sections (reports, settings) are present in navigation; some surfaces are still lightweight placeholders.

## Tech stack

| Layer | Choices |
| --- | --- |
| Frontend | [Next.js](https://nextjs.org) (App Router), React 19, Tailwind CSS v4, shadcn/ui |
| Backend & data | [Convex](https://convex.dev) (queries, mutations, real-time sync) |
| Auth | Better Auth via `@convex-dev/better-auth` |
| Tables & UI utilities | [TanStack Table](https://tanstack.com/table), Biome (lint/format) |
| Tooling | [Bun](https://bun.sh) for install and scripts |

## Project layout

- `src/app/` — Next.js routes (`/admin/*` for the laundry POS, auth and marketing home).
- `src/components/admin/` — Admin shell, orders, invoices, machines, racks, deliveries, and dashboard UI.
- `convex/` — Schema, auth integration, and server functions (`lib/orders`, `lib/invoices`, `lib/deliveries`, etc.).

## Getting started

### Prerequisites

- [Bun](https://bun.sh)
- A [Convex](https://convex.dev) project (for `NEXT_PUBLIC_CONVEX_URL` and related env vars used by the app and Better Auth)

### Install

```bash
bun install
```

### Development

Run the Convex backend and Next.js app (typically in two terminals):

```bash
bunx convex dev
```

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000). Admin tools live under `/admin` after signing in with an authorized account.

Regenerate Convex types after schema or function changes:

```bash
bun run convex:codegen
```

### Build & production

```bash
bun run build
bun run start
```

### Quality

```bash
bun run lint
bun run format
```

## Agent & contributor notes

See [AGENTS.md](./AGENTS.md) for package-manager conventions (Bun only, no `npm`/`npx`) and Next.js version-specific guidance maintained by the dev toolchain.