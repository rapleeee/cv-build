import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button-variants";
import { Badge } from "@/components/ui/badge";

const builderHighlights = [
  {
    title: "Profil Profesional",
    subtitle: "Ringkas tapi kuat",
    description:
      "Mulai dengan identitas dan ringkasan profesional yang otomatis dirapikan agar sesuai standar ATS.",
  },
  {
    title: "Riwayat & Pendidikan",
    subtitle: "Struktur kronologis",
    description:
      "Isi pengalaman kerja, proyek, dan pendidikan dengan template terarah sehingga mudah dibaca mesin dan perekrut.",
  },
  {
    title: "Skill & Tambahan",
    subtitle: "Sorotan keterampilan",
    description:
      "Gunakan katalog skill, sertifikasi, serta bahasa yang terformat rapi dan tersusun per kategori.",
  },
];

type FAQItemProps = {
  question: string;
  answer: string;
};

function FAQItem({ question, answer }: FAQItemProps) {
  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">{question}</h3>
      <p className="text-sm text-slate-600">{answer}</p>
    </div>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <main className="flex flex-col">
        <section className="relative isolate overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 px-6 py-24 text-white sm:px-12 lg:px-16">
          <div className="mx-auto flex max-w-5xl flex-col gap-10 text-center lg:max-w-6xl lg:flex-row lg:items-center lg:text-left">
            <div className="flex-1 space-y-6">
              <Badge className="self-center bg-white/10 text-white lg:self-start">
                CV Builder ATS Friendly
              </Badge>
              <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
                Bangun CV profesional dalam hitungan menit.
              </h1>
              <p className="text-lg text-slate-200">
                Susun resume yang lolos ATS dengan alur bertahap, preview real-time, dan format yang konsisten.
                Simpan, edit, dan unduh kapan pun kamu butuh.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link href="/builder" className={buttonStyles({ size: "lg" })}>
                  Mulai Buat CV
                </Link>
                <Link
                  href="#features"
                  className={buttonStyles({
                    variant: "outline",
                    size: "lg",
                    className: "bg-white/10 text-white hover:bg-white/20 hover:text-white",
                  })}
                >
                  Lihat Contoh CV
                </Link>
              </div>
              <p className="text-sm text-slate-300">
                Tanpa biaya saat beta. Unduh PDF membutuhkan akun untuk menyimpan progresmu.
              </p>
            </div>
            <div className="flex-1">
              <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur">
                <p className="text-left text-sm uppercase tracking-[0.2em] text-slate-200">
                  Preview Instan
                </p>
                <p className="mt-4 text-2xl font-semibold text-white">
                  &ldquo;Dengan CV Builder ini aku bisa langsung fokus pada isi, formatnya otomatis rapi.&rdquo;
                </p>
                <p className="mt-6 text-sm text-slate-300">
                  — Rafi, Product Designer
                </p>
              </div>
            </div>
          </div>
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,_rgba(148,163,184,0.45),_transparent_60%)]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-slate-900 to-transparent" />
        </section>

        <section
          id="proses"
          className="mx-auto w-full max-w-6xl scroll-mt-28 px-6 py-20 sm:px-12"
        >
          <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-start">
            <div className="space-y-4">
              <h2 className="text-3xl font-semibold tracking-tight">
                Alur terarah seperti timeline kariermu.
              </h2>
              <p className="text-lg text-slate-600">
                Ikuti proses bertahap dari overview hingga detail akhir. Setiap langkah disederhanakan agar kamu tidak melewatkan informasi penting.
              </p>
            </div>
            <Card className="bg-white/70 backdrop-blur">
              <CardHeader>
                <CardTitle>Bagaimana sistem ini membantu?</CardTitle>
                <CardDescription>
                  Kami merancang builder ini dengan pola UX yang familiar sehingga kamu tinggal mengisi tanpa pusing.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-3 text-sm text-slate-600">
                  <li>• Validasi realtime untuk memastikan format tetap konsisten.</li>
                  <li>• Struktur ATS yang menonjolkan kata kunci dan metrik.</li>
                  <li>• Simpan histori sehingga mudah diperbarui kapan saja.</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </section>

        <section id="features" className="bg-white py-20">
          <div className="mx-auto w-full max-w-6xl scroll-mt-28 px-6 sm:px-12">
            <div className="mb-12 max-w-3xl">
              <h2 className="text-3xl font-semibold text-slate-900">
                Semua yang kamu butuhkan untuk CV unggul.
              </h2>
              <p className="mt-3 text-lg text-slate-600">
                Template kami memadukan struktur ATS dengan sentuhan visual yang profesional. Tinggal isi, cek, dan siap kirim.
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {builderHighlights.map((item) => (
                <Card
                  key={item.title}
                  className="flex h-full flex-col border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <CardHeader className="space-y-2">
                    <CardTitle className="text-xl font-semibold text-slate-900">
                      {item.title}
                    </CardTitle>
                    <CardDescription className="text-slate-500">
                      {item.subtitle}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col justify-between">
                    <p className="text-sm text-slate-600">{item.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="bg-slate-50 py-20">
          <div className="mx-auto flex w-full max-w-5xl scroll-mt-28 flex-col gap-10 px-6 sm:px-12">
            <div className="space-y-3">
              <h2 className="text-3xl font-semibold text-slate-900">
                Pertanyaan yang sering ditanyakan.
              </h2>
              <p className="text-lg text-slate-600">
                Jawaban singkat agar kamu bisa fokus menyusun CV terbaikmu.
              </p>
            </div>
            <div className="space-y-6">
              <FAQItem
                question="Apakah CV ini pasti lolos ATS?"
                answer="Format kami mengikuti struktur ATS dan menggunakan hierarchy teks standar. Hasil akhir tetap bergantung pada kata kunci dan relevansi isi yang kamu masukkan."
              />
              <FAQItem
                question="Apakah harus membayar?"
                answer="Selama fase beta kamu bisa membuat dan mengedit CV gratis. Fitur unduh PDF dan penyimpanan memerlukan akun gratis agar progres tersinkron."
              />
              <FAQItem
                question="Bisakah mengedit CV yang sudah ada?"
                answer="Ya. Setelah login, semua data tersimpan sesuai akunmu sehingga kamu bisa memperbarui kapan aja tanpa mulai dari awal."
              />
            </div>
          </div>
        </section>

        <section className="bg-gradient-to-b from-white to-slate-100 py-20">
          <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-8 rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-lg sm:px-12">
            <Badge variant="outline" className="bg-slate-100 text-slate-700">
              Siap Mulai?
            </Badge>
            <div className="space-y-4">
              <h2 className="text-3xl font-semibold text-slate-900">
                Mulai tulis CV terbaikmu sekarang juga.
              </h2>
              <p className="text-lg text-slate-600">
                Isi data satu per satu, simpan progresmu di akun MentoraxPesat, dan unduh PDF dalam hitungan detik.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/builder" className={buttonStyles({ size: "lg" })}>
                Buka CV Builder
              </Link>
              <Link
                href="#proses"
                className={buttonStyles({ variant: "ghost", size: "lg", className: "text-slate-700 hover:text-slate-900" })}
              >
                Pelajari prosesnya
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
