import { defineSchema } from "convex/server";
import type { Doc } from "./_generated/dataModel";
import { clients } from "./schemas/clients";
import { counters } from "./schemas/counters";
import { couriers } from "./schemas/couriers";
import { deliveries } from "./schemas/deliveries";
import { invites } from "./schemas/invites";
import { invoices } from "./schemas/invoices";
import { notifications } from "./schemas/notifications";
import { orders } from "./schemas/orders";
import { racks } from "./schemas/racks";
import { staff } from "./schemas/staff";
import { transactions } from "./schemas/transactions";
import { userRoles } from "./schemas/userRoles";

export default defineSchema({
	userRoles,
	invites,
	clients,
	staff,
	couriers,
	counters,
	orders,
	racks,
	deliveries,
	notifications,
	invoices,
	transactions,
});

export type UserRole = Doc<"userRoles">;
export type Invite = Doc<"invites">;
export type Client = Doc<"clients">;
export type Staff = Doc<"staff">;
export type Courier = Doc<"couriers">;
export type Counter = Doc<"counters">;
export type Order = Doc<"orders">;
export type Rack = Doc<"racks">;
export type Delivery = Doc<"deliveries">;
export type Notification = Doc<"notifications">;
export type Invoice = Doc<"invoices">;
export type Transaction = Doc<"transactions">;
