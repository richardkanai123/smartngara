import { defineSchema } from "convex/server";
import type { Doc } from "./_generated/dataModel";
import { clients } from "./clients";
import { counters } from "./counters";
import { couriers } from "./couriers";
import { deliveries } from "./deliveries";
import { invites } from "./invites";
import { invoices } from "./invoices";
import { notifications } from "./notifications";
import { orders } from "./orders";
import { racks } from "./racks";
import { staff } from "./staff";
import { staffShifts } from "./staffShifts";
import { transactions } from "./transactions";
import { machines } from "./machines";
import { userRoles } from "./userRoles";


export default defineSchema({
	userRoles,
	invites,
	clients,
	staff,
	staffShifts,
	couriers,
	counters,
	machines,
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
export type StaffShift = Doc<"staffShifts">;
export type Courier = Doc<"couriers">;
export type Counter = Doc<"counters">;
export type Machine = Doc<"machines">;
export type Order = Doc<"orders">;
export type Rack = Doc<"racks">;
export type Delivery = Doc<"deliveries">;
export type Notification = Doc<"notifications">;
export type Invoice = Doc<"invoices">;
export type Transaction = Doc<"transactions">;
