import { compare } from "bcryptjs";
import { Prisma } from "@prisma/client";
import { getServerSession, type NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { cache } from "react";
import { db } from "@/lib/db";
import { loginSchema } from "@/lib/validation";

const dummyHash = "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6Ttxd4jG1JgmFH6gb0rUtR650jtTu";

export const authOptions: NextAuthOptions = {
  pages: { signIn: "/masuk" },
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  providers: [Credentials({
    name: "SIPEDA",
    credentials: { email: { label: "Email", type: "email" }, password: { label: "Kata sandi", type: "password" } },
    async authorize(credentials) {
      const parsed = loginSchema.safeParse(credentials);
      if (!parsed.success) return null;
      let user;
      try {
        user = await db.user.findUnique({ where: { email: parsed.data.email } });
      } catch (error) {
        const code = error instanceof Prisma.PrismaClientKnownRequestError ? error.code
          : error instanceof Prisma.PrismaClientInitializationError ? error.errorCode : undefined;
        // NextAuth v4 sends errors from authorize in a URL. Keep database details on the server.
        console.error("[SIPEDA] Pemeriksaan akun gagal:", code ?? "DB_ERROR");
        throw new Error("SipedaDatabaseUnavailable");
      }
      const cocok = await compare(parsed.data.password, user?.passwordHash ?? dummyHash);
      if (!user || !cocok) return null;
      return { id: user.id, name: user.nama, email: user.email, role: user.role };
    },
  })],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.role = user.role;
      return token;
    },
    session({ session, token }) {
      if (session.user && token.sub && token.role) {
        session.user.id = token.sub;
        session.user.role = token.role;
      }
      return session;
    },
  },
};

export const currentUser = cache(async () => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  return db.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, nama: true, email: true, role: true },
  });
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof currentUser>>>;
export const petugas = (role: CurrentUser["role"]) => role === "PETUGAS_WARKAH" || role === "ADMIN";
