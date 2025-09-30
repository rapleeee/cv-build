"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect");
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!supabase) {
      setError("Konfigurasi Supabase belum tersedia. Tambahkan env lebih dulu.");
      return;
    }
    setLoading(true);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (signInError) {
      setError(signInError.message);
      return;
    }

    router.push(redirectTarget || "/builder");
    router.refresh();
  }

  async function handleGoogleSignIn() {
    setError(null);
    if (!supabase) {
      setError("Konfigurasi Supabase belum tersedia. Tambahkan env lebih dulu.");
      return;
    }

    setOauthLoading(true);
    const redirectParam = redirectTarget
      ? `?redirect=${encodeURIComponent(redirectTarget)}`
      : "";

    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback${redirectParam}`,
      },
    });

    if (oauthError) {
      setError(oauthError.message);
    }

    setOauthLoading(false);
  }

  return (
    <div className="flex min-h-[calc(100vh-80px)] items-center justify-center bg-slate-50 px-6 py-16">
      <Card className="w-full max-w-md border-slate-200">
        <CardHeader>
          <CardTitle className="text-2xl font-semibold text-slate-900">
            Masuk
          </CardTitle>
          <CardDescription>
            Masuk untuk mulai membuat CV profesionalmu.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="kamu@email.com"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Kata sandi</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
            {error && <p className="text-sm text-rose-600">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading || oauthLoading}>
              {loading ? "Memproses..." : "Masuk"}
            </Button>
          </form>
          <div className="mt-4">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleGoogleSignIn}
              disabled={oauthLoading || loading}
            >
              {oauthLoading ? "Menghubungkan..." : "Masuk dengan Google"}
            </Button>
          </div>
          <p className="mt-6 text-center text-sm text-slate-500">
            Belum punya akun?{" "}
            <a
              href={
                redirectTarget
                  ? `/register?redirect=${encodeURIComponent(redirectTarget)}`
                  : "/register"
              }
              className="font-medium text-slate-900 underline"
            >
              Daftar sekarang
            </a>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
