# CV Builder

ATS-friendly CV builder built with Next.js 15, React 19, Tailwind CSS v4, and shadcn-inspired components.

## Development

```bash
npm install
npm run dev
```

App runs on [http://localhost:3000](http://localhost:3000).

## Supabase Setup

1. **Create a Supabase project** at [supabase.com](https://supabase.com/).
2. In the project settings copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `Anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - (optional for admin tasks) `Service role` key → `SUPABASE_SERVICE_ROLE_KEY`
3. Duplicate `.env.example` to `.env.local` and fill the values.
4. Restart the dev server after changing env variables.

### Recommended database schema

```sql
-- resumes table stores the root document per user
create table public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  title text default 'CV',
  data jsonb not null,
  score jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create unique index resumes_user_id_idx on public.resumes(user_id);

alter table public.resumes
  enable row level security;

create policy "Users can read their resumes" on public.resumes
  for select using (auth.uid() = user_id);

create policy "Users can insert their resumes" on public.resumes
  for insert with check (auth.uid() = user_id);

create policy "Users can update their resumes" on public.resumes
  for update using (auth.uid() = user_id);

-- version history per user
create table public.resume_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  data jsonb not null,
  score jsonb,
  label text,
  created_at timestamptz default now()
);

alter table public.resume_versions enable row level security;

create policy "Users manage their versions" on public.resume_versions
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- simple analytics log
create table public.resume_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  type text not null,
  metadata jsonb,
  created_at timestamptz default now()
);

alter table public.resume_events enable row level security;

create policy "Users log events" on public.resume_events
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
```

You can store the entire CV form state in the `data` JSONB column, or normalise it across tables if you need advanced querying. The optional `score` column keeps the latest scan result so users can track peningkatan kualitas CV.

### Auth email templates

In Supabase dashboard → Authentication → Templates, customise the confirmation email (optional).

## Supabase helpers in this project

- `src/lib/supabase/client.ts` – browser client factory for client components.
- `src/lib/supabase/server.ts` – server client factory with cookie helpers for server actions/route handlers.
- `src/lib/supabase/session.ts` – convenience helpers to read the authenticated user on the server.

## Auth screens

- `/login` – email/password sign-in.
- `/register` – sign-up page with email confirmation redirect to `/login`.

Both pages use the Supabase browser client and tie into the multi-step builder at `/builder` after successful login.

## Fitur utama

- Builder multi-step dengan auto-save ke Supabase dan indikator status penyimpanan.
- Simpan riwayat versi CV, bandingkan perubahan, dan pulihkan kapan saja.
- Penilaian otomatis (scan CV) dengan skor per-aspek, analisis kecocokan job description, dan tips perbaikan.
- Download PDF ATS-friendly yang konsisten dengan preview.
- Logging event dasar (`resume_saved`, `resume_scored`, `resume_downloaded`, dll.) untuk bahan analitik lanjutan.
