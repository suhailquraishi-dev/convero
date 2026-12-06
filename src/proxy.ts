import { NextResponse, type NextRequest } from "next/server";

/**
 * Every Convero address is lowercase. A link typed or shared with capitals (/JPG-to-PNG) gets one
 * permanent redirect to the lowercase address, which then answers or returns 404 as usual.
 * Only paths with a capital letter and no file extension reach this function.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const lower = pathname.toLowerCase();
  if (lower === pathname) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = lower;
  return NextResponse.redirect(url, 308);
}

export const config = {
  matcher: ["/((?!_next/|api/)[^.]*[A-Z][^.]*)"],
};
