"use client";

import { CircleAlert, LockKeyhole } from "lucide-react";
import { useActionState } from "react";
import { login } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm({ redirectTo }: { redirectTo: string }) {
  const [state, formAction, pending] = useActionState(login, undefined);
  return (
    <Card className="w-full max-w-sm py-8 shadow-sm [--card-spacing:--spacing(8)]">
      <CardHeader className="justify-items-center text-center">
        <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-highlight text-(--series-1)">
          <LockKeyhole className="size-5" />
        </div>
        <CardTitle className="text-xl font-semibold">Přihlášení</CardTitle>
        <CardDescription>Papyra – analýza prodejů 2021–2026</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="flex flex-col gap-5">
          <input type="hidden" name="redirectTo" value={redirectTo} />
          <div className="flex flex-col gap-2">
            <Label htmlFor="username">Uživatelské jméno</Label>
            <Input
              id="username"
              name="username"
              autoComplete="username"
              defaultValue={state?.username}
              required
              autoFocus
              className="h-10"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Heslo</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              aria-invalid={state ? true : undefined}
              className="h-10"
            />
          </div>
          {state && (
            <p role="alert" className="flex items-center gap-2 text-sm text-critical">
              <CircleAlert className="size-4 shrink-0" />
              {state.error}
            </p>
          )}
          <Button type="submit" disabled={pending} className="mt-1 h-10 w-full">
            {pending ? "Přihlašuji…" : "Přihlásit se"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
