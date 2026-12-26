import type { Role } from "@/lib/types";

declare module "next-auth" {
  interface User {
    id: string;
    username: string;
    role: Role;
    accessToken: string;
    accessTokenExpires: number;
  }
  interface Session {
    user: { id: string; name?: string | null; username: string; role: Role };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    username: string;
    role: Role;
    /** Stays in the encrypted, HTTP-only cookie. Never copied to the session. */
    accessToken: string;
    accessTokenExpires: number;
  }
}
