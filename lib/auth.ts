import bcrypt from "bcryptjs";
import NextAuth, { CredentialsSignin, type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { visitor, withinLimit } from "./limit";
import { prisma } from "./prisma";
import { loginSchema } from "./validators";

declare module "next-auth" {
  interface User {
    version?: number;
  }
  interface Session {
    version: number;
    user: { id: string } & DefaultSession["user"];
  }
}

const UNKNOWN_ADMIN_HASH = "$2b$12$cfGWkhAUaZz1e1hdSP2ghuctQCj5tzCo5kCCt5LiCRtaEkZk25q.K";

class TooManyAttempts extends CredentialsSignin {
  code = "limit";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 7 * 24 * 60 * 60 },
  pages: { signIn: "/admin/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        const input = loginSchema.safeParse(credentials);
        if (!input.success) return null;
        const { email, password } = input.data;
        const address = await visitor();
        if (!(await withinLimit("login", address, 40, 15)) || !(await withinLimit("login", `${address} ${email}`, 10, 15)))
          throw new TooManyAttempts();
        const admin = await prisma.admin.findUnique({ where: { email } });
        const matches = await bcrypt.compare(password, admin?.passwordHash ?? UNKNOWN_ADMIN_HASH);
        return admin && matches ? { id: admin.id, version: admin.sessionVersion } : null;
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.version = user.version;
      return token;
    },
    session({ session, token }) {
      session.user.id = token.sub ?? "";
      session.version = typeof token.version === "number" ? token.version : 0;
      return session;
    },
  },
});
