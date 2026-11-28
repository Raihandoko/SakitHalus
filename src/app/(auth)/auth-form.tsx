"use client";

import { useActionState } from "react";
import type { AuthState } from "./actions";

export function AuthForm({ action, children, submitLabel, hiddenFields = {} }: { action: (state: AuthState, formData: FormData) => Promise<AuthState>; children: React.ReactNode; submitLabel: string; hiddenFields?: Record<string, string> }) {
  const [state, formAction, pending] = useActionState(action, {});
  return <form action={formAction} className="sh-auth-form">
    {Object.entries(hiddenFields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
    {children}
    {state.error && <p role="alert" className="sh-auth-alert">{state.error}</p>}
    {state.success && <p role="status" className="sh-auth-success">{state.success}</p>}
    <button disabled={pending} className="sh-auth-submit">{pending ? "Memproses…" : submitLabel}<span aria-hidden="true">→</span></button>
  </form>;
}

export function Field({ label, name, type = "text", autoComplete }: { label: string; name: string; type?: string; autoComplete?: string }) {
  return <label className="sh-auth-field">{label}<input name={name} type={type} autoComplete={autoComplete} required /></label>;
}
