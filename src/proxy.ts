import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";



const publicRoutes = ["/login", "/register", "/reset-password"]

export function proxy(request: NextRequest) {
    const sessionCookie = getSessionCookie(request, {
        cookiePrefix: "smartngara-auth",
    });

    if (!sessionCookie && !publicRoutes.includes(request.nextUrl.pathname)) {
        return NextResponse.redirect(new URL("/login", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!.*\\..*|_next|api/auth).+)"],
};