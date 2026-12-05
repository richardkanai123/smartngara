/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as clients from "../clients.js";
import type * as counters from "../counters.js";
import type * as couriers from "../couriers.js";
import type * as deliveries from "../deliveries.js";
import type * as http from "../http.js";
import type * as invites from "../invites.js";
import type * as invoices from "../invoices.js";
import type * as lib_adminDashboard from "../lib/adminDashboard.js";
import type * as lib_authHelpers from "../lib/authHelpers.js";
import type * as lib_clientHelpers from "../lib/clientHelpers.js";
import type * as lib_clients from "../lib/clients.js";
import type * as lib_deliveries from "../lib/deliveries.js";
import type * as lib_deliveryHelpers from "../lib/deliveryHelpers.js";
import type * as lib_deliveryStatus from "../lib/deliveryStatus.js";
import type * as lib_invites from "../lib/invites.js";
import type * as lib_invoiceHelpers from "../lib/invoiceHelpers.js";
import type * as lib_invoices from "../lib/invoices.js";
import type * as lib_machineOrder from "../lib/machineOrder.js";
import type * as lib_machines from "../lib/machines.js";
import type * as lib_onboarding from "../lib/onboarding.js";
import type * as lib_orderMaintenance from "../lib/orderMaintenance.js";
import type * as lib_orderStatus from "../lib/orderStatus.js";
import type * as lib_orders from "../lib/orders.js";
import type * as lib_racks from "../lib/racks.js";
import type * as lib_shiftHelpers from "../lib/shiftHelpers.js";
import type * as lib_shifts from "../lib/shifts.js";
import type * as lib_signup from "../lib/signup.js";
import type * as lib_staff from "../lib/staff.js";
import type * as lib_userRoles from "../lib/userRoles.js";
import type * as machines from "../machines.js";
import type * as notifications from "../notifications.js";
import type * as orders from "../orders.js";
import type * as racks from "../racks.js";
import type * as staff from "../staff.js";
import type * as staffShifts from "../staffShifts.js";
import type * as transactions from "../transactions.js";
import type * as userRoles from "../userRoles.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  clients: typeof clients;
  counters: typeof counters;
  couriers: typeof couriers;
  deliveries: typeof deliveries;
  http: typeof http;
  invites: typeof invites;
  invoices: typeof invoices;
  "lib/adminDashboard": typeof lib_adminDashboard;
  "lib/authHelpers": typeof lib_authHelpers;
  "lib/clientHelpers": typeof lib_clientHelpers;
  "lib/clients": typeof lib_clients;
  "lib/deliveries": typeof lib_deliveries;
  "lib/deliveryHelpers": typeof lib_deliveryHelpers;
  "lib/deliveryStatus": typeof lib_deliveryStatus;
  "lib/invites": typeof lib_invites;
  "lib/invoiceHelpers": typeof lib_invoiceHelpers;
  "lib/invoices": typeof lib_invoices;
  "lib/machineOrder": typeof lib_machineOrder;
  "lib/machines": typeof lib_machines;
  "lib/onboarding": typeof lib_onboarding;
  "lib/orderMaintenance": typeof lib_orderMaintenance;
  "lib/orderStatus": typeof lib_orderStatus;
  "lib/orders": typeof lib_orders;
  "lib/racks": typeof lib_racks;
  "lib/shiftHelpers": typeof lib_shiftHelpers;
  "lib/shifts": typeof lib_shifts;
  "lib/signup": typeof lib_signup;
  "lib/staff": typeof lib_staff;
  "lib/userRoles": typeof lib_userRoles;
  machines: typeof machines;
  notifications: typeof notifications;
  orders: typeof orders;
  racks: typeof racks;
  staff: typeof staff;
  staffShifts: typeof staffShifts;
  transactions: typeof transactions;
  userRoles: typeof userRoles;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  betterAuth: import("@convex-dev/better-auth/_generated/component.js").ComponentApi<"betterAuth">;
};
