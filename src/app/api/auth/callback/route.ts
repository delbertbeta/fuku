import { NextRequest, NextResponse } from "next/server";
import {
  createSession,
  findOrCreateUserByOidc,
  SESSION_DURATION_HOURS,
} from "@/lib/auth";
import {
  exchangeCodeForUserInfo,
  getOidcConfig,
  OIDC_STATE_COOKIE_KEY,
  sanitizeRedirectTo,
  timingSafeStringEqual,
  verifyStatePayload,
} from "@/lib/auth/oidc";

export async function GET(request: NextRequest) {
  const clearStateCookie = (res: NextResponse) => {
    res.cookies.set(OIDC_STATE_COOKIE_KEY, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 0,
      path: "/",
    });
    return res;
  };

  let appOrigin = request.nextUrl.origin;

  try {
    const cfg = getOidcConfig();
    appOrigin = new URL(cfg.redirectUri).origin;

    const error = request.nextUrl.searchParams.get("error");
    const code = request.nextUrl.searchParams.get("code");
    const state = request.nextUrl.searchParams.get("state");

    if (error || !code || !state) {
      return clearStateCookie(
        NextResponse.redirect(new URL("/login?error=oidc_denied", appOrigin))
      );
    }

    const stored = verifyStatePayload(
      request.cookies.get(OIDC_STATE_COOKIE_KEY)?.value,
      cfg.sessionSecret
    );
    if (!stored || !timingSafeStringEqual(stored.state, state)) {
      return clearStateCookie(
        NextResponse.redirect(new URL("/login?error=invalid_state", appOrigin))
      );
    }

    const userInfo = await exchangeCodeForUserInfo(
      cfg,
      code,
      stored.codeVerifier
    );
    const user = await findOrCreateUserByOidc({
      sub: userInfo.sub,
      email: userInfo.email,
    });
    const session = await createSession(user.id, SESSION_DURATION_HOURS);

    const response = NextResponse.redirect(
      new URL(sanitizeRedirectTo(stored.redirectTo), appOrigin)
    );
    clearStateCookie(response);
    response.cookies.set("session", session.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: SESSION_DURATION_HOURS * 60 * 60,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("OIDC callback error:", error);
    return clearStateCookie(
      NextResponse.redirect(new URL("/login?error=oidc_failed", appOrigin))
    );
  }
}
