"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { buttonStyles } from "@/components/ui/button-variants";

export function SignOutButton() {
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [loading, setLoading] = useState(false);

  const handleSignOut = async () => {
    if (!supabase) return;
    setLoading(true);
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
    setLoading(false);
  };

  return (
    <button
      type="button"
      onClick={handleSignOut}
      className={buttonStyles({ variant: "ghost", className: "text-slate-600 hover:text-slate-900" })}
      disabled={loading || !supabase}
    >
      {loading ? "Keluar..." : "Keluar"}
    </button>
  );
}
