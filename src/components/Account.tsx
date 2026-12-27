"use client";
import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const auth = url && key ? createClient(url, key).auth : null;
export default function Account({
  identify,
}: {
  identify: (id: string) => void;
}) {
  const [email, set] = useState("");
  const [show, open] = useState(false);
  const [msg, notify] = useState("");
  useEffect(() => {
    if (!auth) return;
    const { data } = auth.onAuthStateChange((_, session) => {
      identify(session?.user.id ?? "guest");
      set(session?.user.email ?? "");
    });
    return () => data.subscription.unsubscribe();
  }, [identify]);
  if (!auth) return <small>Guest mode</small>;
  if (email) return <button onClick={() => auth?.signOut()}>Sign out</button>;
  return (
    <div className="relative">
      <button onClick={() => open(!show)}>Sign in</button>
      {show && (
        <form
          className="panel absolute right-0 top-10 z-10 w-64"
          onSubmit={async (e) => {
            e.preventDefault();
            const address = String(new FormData(e.currentTarget).get("email"));
            const result = await auth?.signInWithOtp({
              email: address,
              options: { emailRedirectTo: window.location.origin },
            });
            notify(
              result?.error?.message ?? "Check your email for a sign-in link.",
            );
          }}
        >
          <input
            required
            type="email"
            name="email"
            placeholder="Email"
            aria-label="Email"
          />
          <button className="outline">Send link</button>
          <p role="status">{msg}</p>
        </form>
      )}
    </div>
  );
}
