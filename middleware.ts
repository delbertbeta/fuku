import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getAppOrigin } from "@/lib/auth/origin";

const publicRoutes = ["/login"];

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = request.cookies.get("session");

  const isPublicRoute = publicRoutes.some((route) =>
    pathname.startsWith(route)
  );

  if (isPublicRoute) {
    return NextResponse.next();
  }

  if (!session) {
    const loginUrl = new URL("/api/auth/login", getAppOrigin(request));
    if (pathname !== "/") {
      loginUrl.searchParams.set("redirect_to", `${pathname}${search}`);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|icon.png|apple-icon.png).*)",
  ],
};
