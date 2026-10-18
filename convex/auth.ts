import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { components } from "./_generated/api";
import { DataModel } from "./_generated/dataModel";
import { query } from "./_generated/server";
import { betterAuth } from "better-auth/minimal";
import authConfig from "./auth.config";
import { usernameClient } from "better-auth/client/plugins";
import { nextCookies } from "better-auth/next-js";
import { haveIBeenPwned } from "better-auth/plugins"

// The component client has methods needed for integrating Convex with Better Auth,
// as well as helper methods for general use.
export const authComponent = createClient<DataModel>(components.betterAuth);

export const createAuth = (ctx: GenericCtx<DataModel>) => {
    return betterAuth({
        appName: "SmartNgara",
        secret: process.env.BETTER_AUTH_SECRET,
        baseURL: process.env.BETTER_AUTH_URL,
        database: authComponent.adapter(ctx),
        // Configure simple, non-verified email/password to get started
        emailAndPassword: {
            enabled: true,
            minPasswordLength: 6,
            requireEmailVerification: false,
            autoSignIn: true,
            revokeSessionsOnPasswordReset: true,

        },
        rateLimit: {
            enabled: true,
            maxRequests: 10,
            timeWindow: "1m",
        },


        user: {
            additionalFields: {
                phoneNumber: {
                    type: "string",
                    required: false,
                    input: true
                },
            }
        },


        advanced: {
            cookiePrefix: "smartngara-auth",
        },
        plugins: [
            haveIBeenPwned(),
            usernameClient(),
            convex({ authConfig }),
            nextCookies()
        ]

    })
}


export type User = Awaited<ReturnType<typeof authComponent.getAuthUser>>

export const getCurrentUser = query({
    args: {},
    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();
        return identity;
    },
});