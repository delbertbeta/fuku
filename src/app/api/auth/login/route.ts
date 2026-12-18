import { NextRequest, NextResponse } from "next/server";
import {
  createPkceChallenge,
  getAppOrigin,
  getOidcConfig,
  getOidcDiscovery,
  OIDC_STATE_COOKIE_KEY,
  randomBase64Url,
  sanitizeRedirectTo,
  signStatePayload,
  STATE_MAX_AGE_SECONDS,
} from "@/lib/auth/oidc";

export async function GET(request: NextRequest) {
  try {
    const cfg = getOidcConfig();
    const discovery = await getOidcDiscovery(cfg.issuer);

    const state = randomBase64Url(32);
    const codeVerifier = randomBase64Url(32);
    const codeChallenge = createPkceChallenge(codeVerifier);
    const redirectTo = sanitizeRedirectTo(
      request.nextUrl.searchParams.get("redirect_to")
    );

    const stateCookie = signStatePayload(
      {
        state,
        codeVerifier,
        redirectTo,
        exp: Math.floor(Date.now() / 1000) + STATE_MAX_AGE_SECONDS,
      },
      cfg.sessionSecret
    );

    const authorizeUrl = new URL(discovery.authorization_endpoint);
    authorizeUrl.searchParams.set("response_type", "code");
    authorizeUrl.searchParams.set("client_id", cfg.clientId);
    authorizeUrl.searchParams.set("redirect_uri", cfg.redirectUri);
    authorizeUrl.searchParams.set("scope", "openid profile email");
    authorizeUrl.searchParams.set("state", state);
    authorizeUrl.searchParams.set("code_challenge", codeChallenge);
    authorizeUrl.searchParams.set("code_challenge_method", "S256");

    const response = NextResponse.redirect(authorizeUrl);
    response.cookies.set(OIDC_STATE_COOKIE_KEY, stateCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: STATE_MAX_AGE_SECONDS,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("OIDC login error:", error);
    return NextResponse.redirect(
      new URL("/login?error=oidc_init_failed", getAppOrigin(request))
    );
  }
}
