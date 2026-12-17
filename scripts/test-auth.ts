import assert from "node:assert/strict";
import {
  createPkceChallenge,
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

console.log("All fuku OIDC auth tests passed!");
