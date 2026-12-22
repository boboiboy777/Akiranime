import NextAuth from "next-auth/next";
import CredentialsProvider from "next-auth/providers/credentials";
import prisma from "@/libs/prisma";
import bcrypt from "bcryptjs";

export const authOption = {
    providers: [
        CredentialsProvider({
            name: "Email dan Password",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" },
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) return null;
                const user = await prisma.user.findUnique({
                    where: { email: credentials.email.trim().toLowerCase() },
                });
                if (!user) return null;
                const valid = await bcrypt.compare(credentials.password, user.password);
                if (!valid) return null;
                return { id: String(user.id), name: user.name, email: user.email, image: user.image };
            },
        }),
    ],
    session: { strategy: "jwt" },
    pages: { signIn: "/login" },
    secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOption);

export { handler as GET, handler as POST };
