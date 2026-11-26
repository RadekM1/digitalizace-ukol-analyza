import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";

const envSchema = z.object({ AUTH_USERNAME: z.string().min(1), AUTH_PASSWORD: z.string().min(1) });
const credentialsSchema = z.object({ username: z.string(), password: z.string() });

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: { username: {}, password: {} },
      authorize(rawCredentials) {
        const env = envSchema.parse(process.env);
        const credentials = credentialsSchema.safeParse(rawCredentials);
        if (
          !credentials.success ||
          credentials.data.username !== env.AUTH_USERNAME ||
          credentials.data.password !== env.AUTH_PASSWORD
        ) {
          return null;
        }
        return { id: credentials.data.username, name: credentials.data.username };
      },
    }),
  ],
  pages: { signIn: "/login" },
  callbacks: { authorized: ({ auth }) => Boolean(auth) },
});
