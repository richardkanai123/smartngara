import type { GenericMutationCtx } from "convex/server";
import type { DataModel, Doc, Id } from "../_generated/dataModel";

function appendUnique<T>(list: readonly T[] | undefined, value: T): T[] {
	const base = list ? [...list] : [];
	if (base.includes(value)) return base;
	return [...base, value];
}

/** Clears the active machine assignment and records machine history on the order. */
export async function releaseOrderFromMachine(
	ctx: GenericMutationCtx<DataModel>,
	order: Doc<"orders">,
): Promise<Id<"machines"> | null> {
	if (!order.machineId) return null;

	const machineId = order.machineId;
	const machine = await ctx.db.get(machineId);
	const now = Date.now();

	if (!machine) {
		await ctx.db.patch(order._id, { machineId: undefined, updatedAt: now });
		return machineId;
	}

	const processedMachineIds = appendUnique<Id<"machines">>(
		order.processedMachineIds,
		machineId,
	);

	await ctx.db.patch(order._id, {
		machineId: undefined,
		processedMachineIds,
		updatedAt: now,
	});
	await ctx.db.patch(machineId, {
		currentOrderId: undefined,
		status: "idle",
	});

	return machineId;
}