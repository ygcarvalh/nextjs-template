"use client";

import { UserX } from "lucide-react";
import { useActionState, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deactivateAccount } from "@/features/settings/server/settings-actions";
import { fill } from "@/i18n/fill";
import { useDictionary } from "@/i18n/provider";
import { initialState } from "@/lib/form-state";

export function DeactivateAccount({ email }: { email: string }) {
  const t = useDictionary();
  const [state, formAction, isPending] = useActionState(deactivateAccount, initialState);
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const confirmId = useId();
  const passwordId = useId();
  const errorId = useId();

  return (
    <form action={formAction} className="max-w-sm space-y-4">
      <div className="space-y-2">
        <Label htmlFor={confirmId}>{fill(t.settings.confirmEmailLabel, { email })}</Label>
        <Input
          id={confirmId}
          name="confirmation"
          value={typed}
          autoComplete="off"
          onChange={(event) => setTyped(event.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={passwordId}>{t.settings.currentPassword}</Label>
        <Input
          id={passwordId}
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          aria-describedby={state.error ? errorId : undefined}
          aria-invalid={state.error ? true : undefined}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>

      {state.error ? (
        <p id={errorId} role="alert" className="text-destructive text-sm">
          {state.error}
        </p>
      ) : null}

      <Button
        type="submit"
        variant="destructive"
        disabled={typed !== email || password === "" || isPending}
      >
        <UserX data-icon="inline-start" aria-hidden />
        {t.settings.deactivate}
      </Button>
    </form>
  );
}
