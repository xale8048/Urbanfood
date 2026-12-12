import type { NextAuthConfig } from "next-auth";

// Edge-sichere Konfiguration fuer den Middleware-Einsatz.
// Credentials-Provider (braucht bcrypt/Prisma) wird in auth.ts ergaenzt.
export default {
  pages: {
    signIn: "/login",
  },
  session: { strategy: "jwt" },
  providers: [],
} satisfies NextAuthConfig;
