"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { inviteStaff, type InviteState } from "./actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} aria-busy={pending}>
      {pending ? <><span className="spinner" aria-hidden /> Creating…</> : "Create account"}
    </Button>
  );
}

export function InviteStaff() {
  const [state, action] = useActionState<InviteState, FormData>(inviteStaff, null);
  return (
    <div className="panel">
      <h2 style={{ marginTop: 0 }}>Add a team member</h2>
      <p>Create a staff or candidate account. Share the one-time password shown after; they change it after signing in.</p>
      {state?.error && <div className="notice err" role="alert">{state.error}</div>}
      {state?.ok && (
        <div className="notice ok" role="status">
          Account created for <strong>{state.ok}</strong>. One-time password:{" "}
          <code>{state.tempPassword}</code> — copy it now; it is shown only once.
        </div>
      )}
      <form className="form" action={action}>
        <div className="form two">
          <label>Full name<input name="full_name" maxLength={120} required /></label>
          <label>Email<input type="email" name="email" maxLength={254} required /></label>
        </div>
        <label>
          Role
          <select name="role" defaultValue="admin">
            <option value="admin">Admin (staff)</option>
            <option value="super_admin">Super admin</option>
            <option value="user">Candidate</option>
          </select>
        </label>
        <div><Submit /></div>
      </form>
    </div>
  );
}
