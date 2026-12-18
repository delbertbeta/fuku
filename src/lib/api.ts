export async function apiFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const response = await fetch(input, init);
  if (response.status === 401 && typeof window !== "undefined") {
    const target = `${window.location.pathname}${window.location.search}`;
    const loginUrl =
      target && target !== "/"
        ? `/api/auth/login?redirect_to=${encodeURIComponent(target)}`
        : "/api/auth/login";
    window.location.href = loginUrl;
    return new Promise<Response>(() => {});
  }
  return response;
}
