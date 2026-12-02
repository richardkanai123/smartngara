import { mutation, query } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { requireRole } from "./authHelpers";
import { releaseOrderFromMachine } from "./machineOrder";
import { v } from "convex/values";

function appendUnique<T>(list: readonly T[] | undefined, value: T): T[] {
    const base = list ? [...list] : [];
    if (base.includes(value)) return base;
    return [...base, value];
}

export const listMachinesForAdmin = query({
    args: {},
    handler: async (ctx) => {
        await requireRole(ctx, ["admin", "staff"]);
        const machines = await ctx.db.query("machines").collect();
        const machineRows = await Promise.all(
            machines.map(async (m) => {
                const currentOrder = m.currentOrderId
                    ? await ctx.db.get(m.currentOrderId)
                    : null;
                return {
                    id: m._id,
                    title: m.title,
                    description: m.description,
                    status: m.status,
                    maxWeight: m.maxWeight,
                    currentOrderId: m.currentOrderId ?? null,
                    currentOrderNumber: currentOrder?.orderNumber ?? null,
                    handledOrderCount: m.handledOrders?.length ?? 0,
                    updatedAt: m._creationTime,
                };
            }),
        );
        return {
            machines: machineRows,
            counts: {
                idle: machines.filter((m) => m.status === "idle").length,
                working: machines.filter((m) => m.status === "working").length,
                unavailable: machines.filter((m) => m.status === "unavailable").length,
            },
        };
    },
});

export const listMachines = query({
    args: {
        status: v.optional(
            v.union(
                v.literal("idle"),
                v.literal("working"),
                v.literal("unavailable"),
            ),
        ),
    },
    handler: async (ctx, args) => {
        await requireRole(ctx, ["admin", "staff"]);
        const status = args.status;
        if (status !== undefined) {
            return await ctx.db
                .query("machines")
                .withIndex("by_status", (q) => q.eq("status", status))
                .collect();
        }
        return await ctx.db.query("machines").collect();
    },
});

export const getMachineActiveOrderForAdmin = query({
    args: {
        machineId: v.id("machines"),
    },
    handler: async (ctx, args) => {
        await requireRole(ctx, ["admin", "staff"]);

        const machine = await ctx.db.get(args.machineId);
        if (!machine) return null;

        if (!machine.currentOrderId) {
            return {
                machineId: args.machineId,
                order: null,
            };
        }

        const order = await ctx.db.get(machine.currentOrderId);
        if (!order) {
            return {
                machineId: args.machineId,
                order: null,
            };
        }

        return {
            machineId: args.machineId,
            order: {
                id: order._id,
                orderNumber: order.orderNumber,
                status: order.status,
                updatedAt: order.updatedAt,
            },
        };
    },
});

export const listIdleMachines = query({
    args: {},
    handler: async (ctx) => {
        await requireRole(ctx, ["admin", "staff"]);
        const idle = await ctx.db
            .query("machines")
            .withIndex("by_status", (q) => q.eq("status", "idle"))
            .collect();
        return idle.filter((m) => m.currentOrderId === undefined);
    },
});

export const createMachine = mutation({
    args: {
        title: v.string(),
        description: v.string(),
        maxWeight: v.number(),
    },
    handler: async (ctx, args) => {
        await requireRole(ctx, ["admin"]);
        const title = args.title.trim();
        if (!title) throw new Error("Title is required");

        const existing = await ctx.db
            .query("machines")
            .withIndex("by_title", (q) => q.eq("title", title))
            .first();
        if (existing) throw new Error("A machine with this title already exists");

        return await ctx.db.insert("machines", {
            title,
            description: args.description.trim(),
            status: "idle",
            maxWeight: args.maxWeight,
        });
    },
});

export const updateMachine = mutation({
    args: {
        machineId: v.id("machines"),
        title: v.optional(v.string()),
        description: v.optional(v.string()),
        status: v.optional(
            v.union(
                v.literal("idle"),
                v.literal("working"),
                v.literal("unavailable"),
            ),
        ),
    },
    handler: async (ctx, args) => {
        await requireRole(ctx, ["admin", "staff"]);
        const machine = await ctx.db.get(args.machineId);
        if (!machine) throw new Error("Machine not found");

        if (args.title !== undefined) {
            const title = args.title.trim();
            if (!title) throw new Error("Title is required");
            const duplicate = await ctx.db
                .query("machines")
                .withIndex("by_title", (q) => q.eq("title", title))
                .first();
            if (duplicate && duplicate._id !== args.machineId) {
                throw new Error("A machine with this title already exists");
            }
        }

        if (args.status === "unavailable" && machine.currentOrderId) {
            throw new Error("Unassign the current order before marking unavailable");
        }
        if (args.status === "idle" && machine.currentOrderId) {
            throw new Error("Unassign the current order before setting idle");
        }
        if (
            args.status === "working" &&
            !machine.currentOrderId &&
            machine.status !== "working"
        ) {
            throw new Error("Assign an order before setting status to working");
        }

        const patch: Record<string, unknown> = {};
        if (args.title !== undefined) patch.title = args.title.trim();
        if (args.description !== undefined) {
            patch.description = args.description.trim();
        }
        if (args.status !== undefined) patch.status = args.status;

        await ctx.db.patch(args.machineId, patch);
        return args.machineId;
    },
});

export const assignOrderToMachine = mutation({
    args: {
        machineId: v.id("machines"),
        orderId: v.id("orders"),
    },
    handler: async (ctx, args) => {
        await requireRole(ctx, ["admin", "staff"]);

        const machine = await ctx.db.get(args.machineId);
        if (!machine) throw new Error("Machine not found");
        if (machine.status === "unavailable") {
            throw new Error("Machine is unavailable");
        }
        if (machine.currentOrderId) {
            throw new Error("Machine already has an active order");
        }
        if (machine.status !== "idle") {
            throw new Error("Machine must be idle to assign an order");
        }

        const order = await ctx.db.get(args.orderId);
        if (!order) throw new Error("Order not found");
        if (order.status === "cancelled" || order.status === "delivered") {
            throw new Error("Cannot assign a closed order");
        }
        if (order.machineId) {
            throw new Error("Order is already assigned to a machine");
        }
        if (
            order.status !== "pending" &&
            order.status !== "processing"
        ) {
            throw new Error(
                "Only orders in intake or production can be assigned to a machine",
            );
        }

        await ctx.db.patch(args.machineId, {
            currentOrderId: args.orderId,
            status: "working",
            handledOrders: appendUnique(machine.handledOrders, args.orderId),
        });
        await ctx.db.patch(args.orderId, {
            machineId: args.machineId,
            status: order.status === "pending" ? "processing" : order.status,
            updatedAt: Date.now(),
        });

        return { machineId: args.machineId, orderId: args.orderId };
    },
});

export const unassignOrderFromMachine = mutation({
    args: {
        machineId: v.id("machines"),
    },
    handler: async (ctx, args) => {
        await requireRole(ctx, ["admin", "staff"]);

        const machine = await ctx.db.get(args.machineId);
        if (!machine) throw new Error("Machine not found");
        if (!machine.currentOrderId) {
            throw new Error("Machine has no assigned order");
        }

        const orderId = machine.currentOrderId;
        const order = await ctx.db.get(orderId);
        if (!order) {
            await ctx.db.patch(args.machineId, {
                currentOrderId: undefined,
                status: "idle",
            });
            return args.machineId;
        }

        if (order.machineId !== args.machineId) {
            await ctx.db.patch(args.machineId, {
                currentOrderId: undefined,
                status: "idle",
            });
            return args.machineId;
        }

        await releaseOrderFromMachine(ctx, order);

        return args.machineId;
    },
});

export const deleteMachine = mutation({
    args: {
        machineId: v.id("machines"),
    },
    handler: async (ctx, args) => {
        await requireRole(ctx, ["admin"]);
        const machine = await ctx.db.get(args.machineId);
        if (!machine) throw new Error("Machine not found");
        if (machine.currentOrderId) {
            throw new Error("Cannot delete a machine with an assigned order");
        }
        await ctx.db.delete(args.machineId);
        return args.machineId;
    },
});
