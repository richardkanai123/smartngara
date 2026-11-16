"use client";

import { ReactNode } from "react";
import { ConvexReactClient } from "convex/react";
import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { authClient } from "@/lib/auth-client";
import { OnboardingGate } from "@/components/onboarding/onboarding-gate";
import { StaffShiftBootstrap } from "@/components/staff/staff-shift-bootstrap";

const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export function ConvexClientProvider({
    children,
    initialToken,
}: {
    children: ReactNode;
    initialToken?: string | null;
}) {
    return (
        <ConvexBetterAuthProvider
            client={convex}
            authClient={authClient}
            initialToken={initialToken}
        >
            <StaffShiftBootstrap />
            <OnboardingGate>{children}</OnboardingGate>
        </ConvexBetterAuthProvider>
    );
}