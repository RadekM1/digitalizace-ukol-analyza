"use server";

import { CredentialsSignin } from "next-auth";
import { signIn } from "@/auth";

export type LoginState = { error: string; username: string } | undefined;

export async function login(_state: LoginState, formData: FormData): Promise<LoginState> {
  try {
    await signIn("credentials", formData);
  } catch (error) {
    if (error instanceof CredentialsSignin) {
      return { error: "Nesprávné uživatelské jméno nebo heslo.", username: String(formData.get("username") ?? "") };
    }
    throw error;
  }
}
