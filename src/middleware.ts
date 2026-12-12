import NextAuth from "next-auth";
import authConfig from "@/lib/auth.config";

// Schuetzt /dashboard: Nicht eingeloggte User werden auf /login weitergeleitet.
export default NextAuth(authConfig).auth((req) => {
  if (!req.auth && req.nextUrl.pathname.startsWith("/dashboard")) {
    const url = new URL("/login", req.nextUrl.origin);
    url.searchParams.set("next", req.nextUrl.pathname);
    return Response.redirect(url);
  }
});

export const config = {
  matcher: ["/dashboard/:path*"],
};
