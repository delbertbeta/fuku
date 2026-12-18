import assert from "node:assert/strict";
import {
  createPkceChallenge,
  getAppOrigin,
  sanitizeRedirectTo,
  signStatePayload,
  verifyStatePayload,
} from "../src/lib/auth/oidc";

const secret = "test-session-secret-at-least-32-chars";
const nowMs = 1_700_000_000_000;

// 1. State signing & verification
const token = signStatePayload(
  {
    state: "abc123",
    codeVerifier: "verifier123",
    redirectTo: "/clothing",
    exp: Math.floor(nowMs / 1000) + 300,
  },
  secret
);
const parsed = verifyStatePayload(token, secret, nowMs);
assert.equal(parsed?.state, "abc123");
assert.equal(parsed?.redirectTo, "/clothing");
assert.equal(verifyStatePayload(token, "wrong-secret", nowMs), null);
assert.equal(verifyStatePayload(token, secret, nowMs + 301_000), null);

// 2. PKCE S256 (RFC 7636 Appendix B test vector)
assert.equal(
  createPkceChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"),
  "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"
);

// 3. Redirect sanitization
assert.equal(sanitizeRedirectTo("/outfits?tab=1"), "/outfits?tab=1");
assert.equal(sanitizeRedirectTo("https://evil.example.com"), "/");
assert.equal(sanitizeRedirectTo("//evil.example.com"), "/");
assert.equal(sanitizeRedirectTo("/login"), "/");
assert.equal(sanitizeRedirectTo("/api/auth/login"), "/");
assert.equal(sanitizeRedirectTo("/api/auth/callback?code=1"), "/");

// 4. Proxy-safe app origin resolution
const prevRedirect = process.env.OIDC_REDIRECT_URI;
const prevPublic = process.env.NEXT_PUBLIC_APP_URL;
try {
  process.env.OIDC_REDIRECT_URI = "https://fuku.delbertbeta.life/api/auth/callback";
  assert.equal(
    getAppOrigin(new Request("http://localhost:3000/clothing")),
    "https://fuku.delbertbeta.life"
  );

  delete process.env.OIDC_REDIRECT_URI;
  process.env.NEXT_PUBLIC_APP_URL = "https://public.example.com/sub";
  assert.equal(
    getAppOrigin(new Request("http://localhost:3000/clothing")),
    "https://public.example.com"
  );

  delete process.env.NEXT_PUBLIC_APP_URL;
  assert.equal(
    getAppOrigin(
      new Request("http://localhost:3000/clothing", {
        headers: {
          "x-forwarded-proto": "https",
          "x-forwarded-host": "proxy.example.com",
        },
      })
    ),
    "https://proxy.example.com"
  );

  assert.equal(
    getAppOrigin(new Request("http://localhost:3000/clothing")),
    "http://localhost:3000"
  );
} finally {
  if (prevRedirect !== undefined) process.env.OIDC_REDIRECT_URI = prevRedirect;
  else delete process.env.OIDC_REDIRECT_URI;
  if (prevPublic !== undefined) process.env.NEXT_PUBLIC_APP_URL = prevPublic;
  else delete process.env.NEXT_PUBLIC_APP_URL;
}

console.log("All fuku OIDC auth tests passed!");
