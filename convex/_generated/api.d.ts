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
import type * as http from "../http.js";
import type * as lib_authHelpers from "../lib/authHelpers.js";
import type * as schemas_clients from "../schemas/clients.js";
import type * as schemas_counters from "../schemas/counters.js";
import type * as schemas_couriers from "../schemas/couriers.js";
import type * as schemas_deliveries from "../schemas/deliveries.js";
import type * as schemas_invites from "../schemas/invites.js";
import type * as schemas_invoices from "../schemas/invoices.js";
import type * as schemas_notifications from "../schemas/notifications.js";
import type * as schemas_orders from "../schemas/orders.js";
import type * as schemas_racks from "../schemas/racks.js";
import type * as schemas_staff from "../schemas/staff.js";
import type * as schemas_transactions from "../schemas/transactions.js";
import type * as schemas_userRoles from "../schemas/userRoles.js";
import type * as userRoles from "../userRoles.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  http: typeof http;
  "lib/authHelpers": typeof lib_authHelpers;
  "schemas/clients": typeof schemas_clients;
  "schemas/counters": typeof schemas_counters;
  "schemas/couriers": typeof schemas_couriers;
  "schemas/deliveries": typeof schemas_deliveries;
  "schemas/invites": typeof schemas_invites;
  "schemas/invoices": typeof schemas_invoices;
  "schemas/notifications": typeof schemas_notifications;
  "schemas/orders": typeof schemas_orders;
  "schemas/racks": typeof schemas_racks;
  "schemas/staff": typeof schemas_staff;
  "schemas/transactions": typeof schemas_transactions;
  "schemas/userRoles": typeof schemas_userRoles;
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
