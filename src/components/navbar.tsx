import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { buttonStyles } from "@/components/ui/button-variants";
import { SignOutButton } from "@/components/sign-out-button";

type NavbarProps = {
  user?: User | null;
};

export function Navbar({ user }: NavbarProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6 sm:h-20 sm:px-12">
        <Link href="/" className="text-lg font-semibold tracking-tight text-slate-900">
          CV Builder
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
          <Link href="/#features" className="transition hover:text-slate-900">
            Fitur
          </Link>
          <Link href="/#proses" className="transition hover:text-slate-900">
            Proses
          </Link>
          <Link href="/#faq" className="transition hover:text-slate-900">
            FAQ
          </Link>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          {user ? (
            <>
              <span className="hidden text-sm text-slate-500 sm:inline">
                {user.email}
              </span>
              <Link
                href="/builder"
                className={buttonStyles({
                  variant: "default",
                })}
              >
                Buka CV
              </Link>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={buttonStyles({
                  variant: "ghost",
                  className: "text-slate-600 hover:text-slate-900",
                })}
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className={buttonStyles({ variant: "outline" })}
              >
                Daftar
              </Link>
              <Link
                href="/builder"
                className={buttonStyles({ variant: "default" })}
              >
                Mulai Buat CV
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
