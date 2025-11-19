import { NextResponse } from "next/server";

export function middleware() {
  // For now, just pass through all requests
  // The core authentication fixes in server actions should handle the redirect issue
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico).*)"],
};
