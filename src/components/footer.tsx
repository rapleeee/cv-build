import Link from "next/link";

const footerLinks = [
  { label: "Fitur", href: "#features" },
  { label: "Proses", href: "#proses" },
  { label: "FAQ", href: "#faq" },
  { label: "Mulai", href: "/builder" },
];

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-10 text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-12">
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-slate-700">MentoraxPesat CV Builder</p>
          <p className="max-w-md text-xs text-slate-400">
            Bangun resume profesional yang siap kirim dengan pengalaman penyusunan yang nyaman dan terarah.
          </p>
          <p className="text-xs">© {new Date().getFullYear()} MentoraxPesat. All rights reserved.</p>
        </div>
        <nav className="flex flex-wrap gap-3 text-xs font-medium">
          {footerLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="rounded-full border border-slate-200 px-3 py-1.5 text-slate-500 transition hover:border-slate-900 hover:text-slate-900"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
