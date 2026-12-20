import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "./prisma";
import { loginSchema } from "./validators";

const UNKNOWN_ADMIN_HASH = "$2b$12$cfGWkhAUaZz1e1hdSP2ghuctQCj5tzCo5kCCt5LiCRtaEkZk25q.K";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 7 * 24 * 60 * 60 },
  pages: { signIn: "/admin/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        const input = loginSchema.safeParse(credentials);
        if (!input.success) return null;
        const admin = await prisma.admin.findUnique({
          where: { email: input.data.email },
        });
        const matches = await bcrypt.compare(
          input.data.password,
          admin?.passwordHash ?? UNKNOWN_ADMIN_HASH,
        );
        return admin && matches ? { id: admin.id } : null;
      },
    }),
  ],
  callbacks: {
    session({ session, token }) {
      session.user.id = token.sub ?? "";
      return session;
    },
  },
});
