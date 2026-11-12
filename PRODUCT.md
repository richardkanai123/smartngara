# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 16, React 19, Convex, Better Auth, Tailwind v4, shadcn/ui.

## Users

**Primary:** laundry shop admin or store owner running day-to-day operations (orders, machines, staff, couriers).

**Situation:** On the shop floor or back office during a shift; needs live status, queue visibility, and fast actions without marketing noise.

## Product Purpose

Smart Ngara is a laundry POS and operations platform: track orders through wash/dry/ready/dispatch, monitor machine fleet, coordinate staff and couriers.

**Success for admin:** Owner can see what needs attention now, find an order quickly, and act (new order, invite staff, inspect a machine).

## Positioning

Combines a live operational queue with a spatial shop-floor view of machines, not a generic chart-only dashboard.

## Terminology

Orders, machines (idle / working / unavailable), staff on duty, couriers in transit, ready for pickup.

## Constraints

- Admin route is role-gated (`admin`).
- Existing theme tokens (primary blue, sharp radius) stay authoritative unless a deliberate system change is approved.

## Open decisions

- *(Inferred from codebase and user brief, 2026-03-12.)* Full admin navigation routes beyond Dashboard, Invite, and POS home are not yet wired.
