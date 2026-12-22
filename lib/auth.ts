import bcrypt from "bcryptjs";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { visitor, withinLimit } from "./limit";
import { prisma } from "./prisma";
import { loginSchema } from "./validators";

declare module "next-auth" {
  interface User {
    version?: number;
  }
}

const UNKNOWN_PERSON_HASH = "$2b$12$cfGWkhAUaZz1e1hdSP2ghuctQCj5tzCo5kCCt5LiCRtaEkZk25q.K";

class Refused extends CredentialsSignin {
  constructor(public code: "limit" | "suspended") {
    super();
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 7 * 24 * 60 * 60 },
  pages: { signIn: "/sign-in" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        const input = loginSchema.safeParse(credentials);
        if (!input.success) return null;
        const { email, password } = input.data;
        const address = await visitor();
        if (!(await withinLimit("login", address, 400, 15)) || !(await withinLimit("login", `${address} ${email}`, 10, 15)))
          throw new Refused("limit");
        const person = await prisma.person.findUnique({ where: { email } });
        const matches = await bcrypt.compare(password, person?.passwordHash ?? UNKNOWN_PERSON_HASH);
        if (!person || !matches) return null;
        if (person.suspendedAt) throw new Refused("suspended");
        return { id: person.id, version: person.sessionVersion };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.version = user.version;
      return token;
    },
  },
});
