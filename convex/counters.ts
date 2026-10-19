import { defineTable } from "convex/server";
import { v } from "convex/values";

export const counters = defineTable({
    key: v.string(),
    seq: v.number(),
    updatedAt: v.number(),
}).index("by_key", ["key"]);
