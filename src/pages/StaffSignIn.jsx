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
    <main className="mx-auto mt-16 max-w-md rounded-xl bg-white p-6 shadow">
      <h1 className="mb-6 text-2xl font-bold">Staff sign-in</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          Username
          <input name="username" autoComplete="username" required className="mt-1 w-full rounded border p-2" />
        </label>
        <label className="block">
          Password
          <input name="password" type="password" autoComplete="current-password" required className="mt-1 w-full rounded border p-2" />
        </label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button type="submit" disabled={pending} className="rounded bg-indigo-700 px-4 py-2 text-white disabled:opacity-60">
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
