import { DefaultSession } from "next-auth";

declare module "next-auth" {
  type AppRole = "ADMIN" | "VENDOR" | "CUSTOMER" | "STAFF";

  interface User {
    role: AppRole;
    vendorId?: string | null;
  }

  interface Session {
    user: {
      id: string;
      role: AppRole;
      vendorId?: string | null;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    uid?: string;
    role?: "ADMIN" | "VENDOR" | "CUSTOMER" | "STAFF";
    vendorId?: string | null;
  }
}
