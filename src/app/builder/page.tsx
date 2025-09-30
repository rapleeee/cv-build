import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CVBuilder } from "@/components/cv-builder";
import { getServerUser } from "@/lib/supabase/session";

export default async function BuilderPage() {
  const user = await getServerUser();

  if (!user) {
    redirect("/login?redirect=/builder");
  }

  return (
    <div className="bg-slate-50 pb-24">
      <section className="bg-white/60 py-16">
        <div className="mx-auto w-full max-w-6xl px-6 sm:px-12">
          <Badge variant="outline">CV Builder</Badge>
          <h1 className="mt-4 max-w-2xl text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
            Lengkapi CV-mu langkah demi langkah.
          </h1>
          <p className="mt-4 max-w-3xl text-lg text-slate-600">
            Isi informasi penting, lihat hasilnya secara real-time, dan simpan untuk diunduh sebagai PDF setelah login.
          </p>
          <Card className="mt-8 border-slate-200 bg-white/80 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-base font-semibold text-slate-900">
                Tips cepat sebelum mulai
              </CardTitle>
              <CardDescription>
                Siapkan data utama seperti ringkasan profesional, pengalaman kerja dengan pencapaian, pendidikan, dan skill utama.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
              <p>• Gunakan angka dan persentase untuk menonjolkan hasil kerjamu.</p>
              <p>• Prioritaskan pengalaman terbaru dan relevan lebih dulu.</p>
              <p>• Sertakan link portfolio, GitHub, atau LinkedIn jika ada.</p>
              <p>• Review grammar dan konsistensi bahasa di setiap langkah.</p>
            </CardContent>
          </Card>
        </div>
      </section>
      <section className="mt-12">
        <div className="mx-auto w-full max-w-6xl px-6 sm:px-12">
          <CVBuilder />
        </div>
      </section>
    </div>
  );
}
