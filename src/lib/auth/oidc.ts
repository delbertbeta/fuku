import crypto from "crypto";
export { getAppOrigin } from "./origin";

export const OIDC_STATE_COOKIE_KEY = "fuku_oidc_state";
export const STATE_MAX_AGE_SECONDS = 60 * 5;

export interface OidcDiscovery {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  userinfo_endpoint: string;
}

export interface OidcStatePayload {
  state: string;
  codeVerifier: string;
  redirectTo: string;
  exp: number;
}

export interface OidcUserInfo {
  sub: string;
  email: string;
  username?: string;
  nickname?: string;
}

export interface OidcConfig {
  issuer: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  sessionSecret: string;
}

function requireEnv(name: string): string {
  const val = process.env[name]?.trim();
  if (!val) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return val;
}

export function getOidcConfig(): OidcConfig {
  return {
    issuer: requireEnv("OIDC_ISSUER").replace(/\/+$/, ""),
    clientId: requireEnv("OIDC_CLIENT_ID"),
    clientSecret: requireEnv("OIDC_CLIENT_SECRET"),
    redirectUri: requireEnv("OIDC_REDIRECT_URI"),
    sessionSecret: requireEnv("SESSION_SECRET"),
  };
}

let cachedDiscovery: { issuer: string; promise: Promise<OidcDiscovery> } | null =
  null;

export async function getOidcDiscovery(issuer: string): Promise<OidcDiscovery> {
  const normalized = issuer.replace(/\/+$/, "");
  if (cachedDiscovery && cachedDiscovery.issuer === normalized) {
    return cachedDiscovery.promise;
  }

  const promise = (async () => {
    const res = await fetch(`${normalized}/.well-known/openid-configuration`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`OIDC discovery failed with status ${res.status}`);
    }
    const doc = (await res.json()) as Partial<OidcDiscovery>;
    if (
      !doc.authorization_endpoint ||
      !doc.token_endpoint ||
      !doc.userinfo_endpoint
    ) {
      throw new Error("OIDC discovery document missing required endpoints");
    }
    return {
      issuer: doc.issuer || normalized,
      authorization_endpoint: doc.authorization_endpoint,
      token_endpoint: doc.token_endpoint,
      userinfo_endpoint: doc.userinfo_endpoint,
    };
  })().catch((err) => {
    if (cachedDiscovery?.issuer === normalized) {
      cachedDiscovery = null;
    }
    throw err;
  });

  cachedDiscovery = { issuer: normalized, promise };
  return promise;
}

export function randomBase64Url(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function createPkceChallenge(verifier: string): string {
  return crypto.createHash("sha256").update(verifier).digest("base64url");
}

function signString(data: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(data).digest("base64url");
}

export function signStatePayload(
  payload: OidcStatePayload,
  secret: string
): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  return `${body}.${signString(body, secret)}`;
}

export function verifyStatePayload(
  token: string | undefined,
  secret: string,
  nowMs = Date.now()
): OidcStatePayload | null {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0 || dot !== token.lastIndexOf(".")) return null;

  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = signString(body, secret);

  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(body, "base64url").toString("utf8")
    ) as OidcStatePayload;
    if (
      typeof parsed?.exp !== "number" ||
      parsed.exp <= Math.floor(nowMs / 1000)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

export function sanitizeRedirectTo(raw: string | null | undefined): string {
  if (!raw) return "/";
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    trimmed.startsWith("/login") ||
    trimmed.startsWith("/api/auth")
  ) {
    return "/";
  }
  return trimmed;
}

export async function exchangeCodeForUserInfo(
  cfg: OidcConfig,
  code: string,
  codeVerifier: string
): Promise<OidcUserInfo> {
  const discovery = await getOidcDiscovery(cfg.issuer);

  const tokenBody = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: cfg.redirectUri,
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    code_verifier: codeVerifier,
  });

  const tokenRes = await fetch(discovery.token_endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: tokenBody.toString(),
    cache: "no-store",
  });
  if (!tokenRes.ok) {
    const text = await tokenRes.text().catch(() => "");
    throw new Error(`OIDC token exchange failed (${tokenRes.status}): ${text}`);
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    throw new Error("OIDC token response missing access_token");
  }

  const userRes = await fetch(discovery.userinfo_endpoint, {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });
  if (!userRes.ok) {
    const text = await userRes.text().catch(() => "");
    throw new Error(`OIDC userinfo request failed (${userRes.status}): ${text}`);
  }

  const info = (await userRes.json()) as {
    sub?: string;
    email?: string;
    preferred_username?: string;
    nickname?: string;
  };
  if (!info.sub) {
    throw new Error("OIDC userinfo missing sub");
  }

  const email =
    info.email?.trim().toLowerCase() || `${info.sub}@sso.local`;
  return {
    sub: info.sub,
    email,
    username: info.preferred_username,
    nickname: info.nickname,
  };
}
