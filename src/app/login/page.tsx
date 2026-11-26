import type { Metadata } from "next";
import { z } from "zod";
import { LoginForm } from "@/components/login-form";
import { texts } from "@/lib/texts";

export const metadata: Metadata = { title: texts.prihlaseni.titulekStranky };

const loginSearchParamsSchema = z.object({ callbackUrl: z.string().catch("/") });

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { callbackUrl } = loginSearchParamsSchema.parse(await searchParams);
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <LoginForm redirectTo={callbackUrl} texts={texts.prihlaseni} />
    </main>
  );
}
