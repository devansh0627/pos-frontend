import { useState } from "react";
import { useSession } from "../session/context";

export default function StaffSignIn() {
  const { signIn } = useSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const result = await signIn(form.get("username"), form.get("password"));
      if (result === "invalid") setError("Incorrect username or password.");
      if (result === "csrf") setError("The security token was rejected. Try signing in again.");
    } catch {
      setError("Could not complete sign-in. Check the connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="pos-shell min-h-screen px-4 py-12 sm:py-16">
      <div className="pos-surface mx-auto max-w-md p-5 sm:p-8">
        <h1 className="pos-title">Staff sign-in</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="pos-label">
            Username
            <input name="username" autoComplete="username" required className="pos-input mt-1 font-normal" />
          </label>
          <label className="pos-label">
            Password
            <input name="password" type="password" autoComplete="current-password" required className="pos-input mt-1 font-normal" />
          </label>
          {error && <p role="alert" className="pos-feedback pos-error">{error}</p>}
          <button type="submit" disabled={pending} className="pos-button w-full">
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}
