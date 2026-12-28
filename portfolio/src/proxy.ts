import { NextResponse, type NextRequest } from "next/server";
import { isLocale, preferredLocale } from "@/i18n/config";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isLocale(pathname.split("/")[1])) return;
  const url = request.nextUrl.clone();
  const lang = preferredLocale(request.headers.get("accept-language"));
  url.pathname = `/${lang}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next|admin|api|.*\\..*).*)"],
};
