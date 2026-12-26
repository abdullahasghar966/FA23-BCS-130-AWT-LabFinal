import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { apiFetch } from "./api";

/** Reads the expiry time (in ms) from the API's access token. */
function expiryOf(jwt: string) {
  return JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString()).exp * 1000;
}

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: 60 * 60 }, // The API token also lasts one hour.
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        let res: Response;
        try {
          res = await apiFetch("/auth/login", {
            method: "POST",
            body: JSON.stringify({ username: credentials?.username, password: credentials?.password }),
          });
        } catch {
          throw new Error("ServiceUnavailable");
        }
        if (res.status === 401 || res.status === 422) return null;
        if (!res.ok) throw new Error("ServiceUnavailable");

        const { accessToken, user } = await res.json();
        return {
          id: String(user.id),
          name: user.name,
          username: user.username,
          role: user.role,
          accessToken,
          accessTokenExpires: expiryOf(accessToken),
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.username = user.username;
        token.role = user.role;
        token.accessToken = user.accessToken;
        token.accessTokenExpires = user.accessTokenExpires;
      }
      return token;
    },
    session({ session, token }) {
      session.user = { id: token.id, name: token.name, username: token.username, role: token.role };
      return session;
    },
  },
};
