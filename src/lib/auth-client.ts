import { createAuthClient } from "better-auth/react";
import { convexClient } from "@convex-dev/better-auth/client/plugins";
import { nextCookies } from "better-auth/next-js";
import { inferAdditionalFields, usernameClient } from "better-auth/client/plugins";
import type { createAuth } from "@convex/auth";

export const authClient = createAuthClient({
    plugins: [
        inferAdditionalFields<ReturnType<typeof createAuth>>(),
        convexClient(), usernameClient(), nextCookies()],
});