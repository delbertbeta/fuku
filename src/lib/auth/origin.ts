function tryParseOrigin(value: string | undefined | null): string | null {
  if (!value) return null;
  try {
    return new URL(value.trim()).origin;
  } catch {
    return null;
  }
}

export function getAppOrigin(request: Request): string {
  const fromRedirectUri = tryParseOrigin(process.env.OIDC_REDIRECT_URI);
  if (fromRedirectUri) return fromRedirectUri;

  const fromPublicUrl = tryParseOrigin(process.env.NEXT_PUBLIC_APP_URL);
  if (fromPublicUrl) return fromPublicUrl;

  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  if (forwardedHost) {
    const forwardedProto =
      request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
      "https";
    const fromForwarded = tryParseOrigin(`${forwardedProto}://${forwardedHost}`);
    if (fromForwarded) return fromForwarded;
  }

  return new URL(request.url).origin;
}
