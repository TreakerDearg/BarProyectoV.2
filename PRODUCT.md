# Bartender Desktop - Product Truth

## What It Is
Desktop and web operations console for bar, kitchen, and floor staff. It connects real-time POS orders, table sessions, reservations, recipes, inventory, dynamic pricing, and staff attendance over a shared Node/Express/MongoDB and Socket.IO backend.

## Audience and Operating Context
- **Floor and bar staff (`bartender`, `waiter`, `kitchen`, `cashier`):** Need live shift awareness (active orders, station load, table availability, low-stock warnings) at a glance during service under dim bar lighting.
- **Managers and owners (`admin`, `manager`):** Need accurate daily cash vs. multi-day revenue trends, real profit margin based on product costs, payment method splits, inventory valuation, and staff attendance.

## Core Capabilities (Verified in Codebase)
- Live order tracking by station (`food` / `drink`) and preparation timestamps (`startedAt`, `readyAt`, `createdAt`, `updatedAt`).
- Table state management (`available`, `occupied`, `reserved`, `maintenance`) and reservations (`pending`, `confirmed`, `seated`, `completed`, `cancelled`, `no-show`).
- Inventory stock tracking with `cost`, `stock`, `minStock`, `sector` (`bar`, `kitchen`, `general`), and `location`.
- Payment processing (`cash`, `transfer`, `card`, `qr`, `wallet`, `split`) and manual/dynamic discounts.
- Role-based access control (`permissions.ts`, `accessControl.ts`) and staff check-in/check-out attendance (`/attendance/today`).
