"use server";

import { CredentialsSignin } from "next-auth";
import { signIn } from "@/auth";
import { texts } from "@/lib/texts";

export type LoginState = { error: string; username: string } | undefined;

export async function login(_state: LoginState, formData: FormData): Promise<LoginState> {
  try {
    await signIn("credentials", formData);
  } catch (error) {
    if (error instanceof CredentialsSignin) {
      return { error: texts.prihlaseni.chyba, username: String(formData.get("username") ?? "") };
    }
    throw error;
  }
}
