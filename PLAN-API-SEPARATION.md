# Plan: Pemisahan API & Dashboard dari Website Utama

## Context

Saat ini website portfolio (Nuxt 3) menyajikan dua hal sekaligus dalam satu codebase:

1. **Website publik** — halaman portfolio (`pages/`, `components/`)
2. **API** — Nitro server routes di `server/api/` yang melayani:
   - **Content API**: data statis dari `data/*.json` (projects, skills, experiences, education, certifications, stats)
   - **Integration API**: proxy pihak ketiga yang memegang kredensial rahasia (Spotify, WakaTime, GitHub, RapidAPI currency)

Rencana: pisahkan API menjadi service/repo mandiri, dan buat dashboard sebagai aplikasi terpisah. Website utama menjadi konsumen API murni.

**Keputusan arsitektur (sudah disepakati):**
Integrasi pihak ketiga (Spotify, WakaTime, GitHub, currency) **wajib tetap di API service**, bukan direct dari website/dashboard, karena:
- Semuanya memegang kredensial rahasia (client secret, refresh token, API key) yang tidak boleh keluar ke browser
- Spotify butuh token refresh flow + token caching (hanya bisa di server)
- Caching terpusat (WakaTime 1 jam, GitHub 1 jam, Spotify 15 detik) melayani website + dashboard sekaligus
- Rate limit pihak ketiga dikontrol di satu pintu

---

## Target Arsitektur

```
┌──────────────────┐     ┌──────────────────┐
│  Website Utama   │     │    Dashboard     │
│  (Nuxt 3, ini)   │     │  (app baru)      │
└────────┬─────────┘     └────────┬─────────┘
         │                        │
         └──────────┬─────────────┘
                    │ HTTPS + CORS
                    ▼
         ┌─────────────────────┐
         │    API Service      │
         │  (repo/app baru)    │
         ├─────────────────────┤
         │ Content endpoints   │──► data/*.json (di-copy)
         │ Integration proxy   │──► Spotify / WakaTime /
         │                     │    GitHub / RapidAPI
         └─────────────────────┘
```

---

## Fase 1: Buat API Service Baru

### 1.1 Tentukan stack

Rekomendasi: **Nitro standalone** (server engine yang sama dengan Nuxt, tanpa bagian frontend).
- Handler yang ada di `server/api/` bisa dipindah hampir tanpa perubahan (`defineEventHandler`, `defineCachedEventHandler`, `getQuery`, `createError` semua dari h3/Nitro)
- Output: Node server yang bisa di-deploy di mana saja (VPS, Docker, serverless)
- Scaffold: `npm create nitro@latest portfolio-api` atau buat manual dengan `nitropack`

Alternatif jika ingin lebih ringan: Hono/Express/Fastify — tapi handler harus ditulis ulang. **Tidak direkomendasikan** karena membuang keuntungan reuse.

### 1.2 Struktur repo API baru

```
portfolio-api/
├── nitro.config.ts
├── package.json
├── .env.example
├── data/                    # copy dari website utama
│   ├── projects.json
│   ├── skills.json
│   ├── experiences.json
│   ├── education.json
│   ├── certifications.json
│   └── types.ts
├── routes/                  # Nitro standalone pakai routes/ bukan server/api/
│   ├── projects/index.get.ts
│   ├── projects/[slug]/readme.get.ts
│   ├── skills/index.get.ts
│   ├── experiences/index.get.ts
│   ├── education/index.get.ts
│   ├── certifications/index.get.ts
│   ├── stats.get.ts
│   ├── github-contributions.get.ts
│   ├── spotify.get.ts
│   ├── wakatime.get.ts
│   └── tools/currency.get.ts
└── middleware/
    └── cors.ts              # baru, lihat 1.4
```

### 1.3 File yang dipindah (copy → adaptasi)

Dari `server/api/` di project ini ke `routes/` di API service:

| File sumber | Perubahan yang diperlukan |
|---|---|
| `projects/index.get.ts` | Path import `~/data/...` → relatif (`../data/...` atau alias baru) |
| `projects/[slug]/readme.get.ts` | Sama (import path saja) |
| `skills/index.get.ts` | Import path |
| `experiences/index.get.ts` | Import path |
| `education/index.get.ts` | Import path |
| `certifications/index.get.ts` | Import path |
| `stats.get.ts` | Import path |
| `github-contributions.ts` → rename `github-contributions.get.ts` | Import path; **perbaiki bug**: catch block me-`return createError(...)` bukan `throw` — error tidak pernah jadi HTTP error |
| `spotify.ts` → rename `spotify.get.ts` | Hampir tidak berubah; pertimbangkan ganti in-memory cache dengan Nitro storage agar konsisten |
| `wakatime.ts` → rename `wakatime.get.ts` | Tidak berubah |
| `tools/currency.ts` | Tidak berubah |

Juga copy seluruh `data/` (JSON + `types.ts`). Sumber data tetap file statis — tidak ada database.

### 1.4 CORS middleware (baru)

File: `middleware/cors.ts` di API service.

```
Aturan:
- Baca allowed origins dari env: CORS_ORIGINS=https://ababil.is-not-a.dev,https://dashboard.example.com,http://localhost:3000
- Untuk request dengan Origin yang cocok → set:
    Access-Control-Allow-Origin: <origin yang match>   (jangan "*" — nanti ada endpoint dashboard)
    Vary: Origin
    Access-Control-Allow-Methods: GET, OPTIONS
    Access-Control-Allow-Headers: Content-Type, Authorization
- OPTIONS preflight → respond 204 langsung
- Origin tidak cocok → tidak set header (browser yang menolak), request tetap diproses (data publik)
```

### 1.5 Environment variables API service

`.env.example`:
```
GITHUB_TOKEN=
SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
SPOTIFY_REFRESH_TOKEN=
WAKATIME_API_KEY=
RAPIDAPI_KEY=            # atau CURRENCY_RAPIDAPI_KEY
CORS_ORIGINS=https://ababil.is-not-a.dev,http://localhost:3000
PORT=3001
```

### 1.6 Perbaikan data sekalian (opsional tapi murah)

Sudah terdokumentasi di `API.md` sebagai anomali:
- `data/projects.json`: typo `"destkop"` → `"desktop"` (proyek Flappy Bird)
- `data/certifications.json`: duplikat `id: 2` — beri id unik
- Karena data akan di-copy ke repo baru, perbaiki di sana dan di website utama sampai website utama berhenti menyajikan API

---

## Fase 2: Ubah Website Utama Menjadi Konsumen API

### 2.1 Hapus bagian server dari website

Setelah API service live:
- Hapus seluruh `server/api/` dari project ini
- Hapus `data/*.json` hanya jika tidak ada komponen yang mengimpor langsung — **cek dulu**: beberapa komponen mungkin mengimpor `data/` langsung di client/server side (grep `from '~/data` / `from '../data` / `data/projects` di `components/`, `pages/`, `composables/`). Jika ada, ubah menjadi fetch dari API.

### 2.2 Runtime config untuk base URL API

`nuxt.config.ts`:
```ts
runtimeConfig: {
  public: {
    apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:3001'
  }
}
```

`.env` website: `NUXT_PUBLIC_API_BASE=https://api.ababil.is-not-a.dev` (atau subdomain/path yang dipilih)

### 2.3 Ubah semua pemanggilan fetch internal

Cari semua `$fetch('/api/...')` dan `useFetch('/api/...')` di `components/`, `pages/`, `composables/`, lalu ganti base-nya:

```ts
const { public: { apiBase } } = useRuntimeConfig()
const { data } = await useFetch(`${apiBase}/api/projects`)
```

Buat composable pembantu agar tidak mengulang, mis. `composables/useApi.ts`:
```ts
export const useApi = <T>(path: string, opts = {}) => {
  const { public: { apiBase } } = useRuntimeConfig()
  return useFetch<T>(`${apiBase}${path}`, opts)
}
```

Endpoint yang dipakai website (dari struktur saat ini): `/api/projects`, `/api/projects/:slug/readme`, `/api/skills`, `/api/experiences`, `/api/education`, `/api/certifications`, `/api/stats`, `/api/github-contributions`, `/api/spotify`, `/api/wakatime`, `/api/tools/currency`.

### 2.4 Env vars website setelah pemisahan

Website utama hanya butuh:
```
NUXT_PUBLIC_API_BASE=
NUXT_PUBLIC_RESUME_URL=
```
Semua kredensial pihak ketiga pindah ke API service.

---

## Fase 3: Dashboard (Aplikasi Baru)

Dashboard adalah konsumen kedua API. Detail UI di luar scope plan ini; yang penting untuk API service:

- Tambahkan origin dashboard ke `CORS_ORIGINS`
- Dashboard memanggil endpoint yang sama, dengan `apiBase` yang sama
- **Nanti**, jika dashboard butuh operasi tulis (edit `data/*.json`) atau statistik privat, tambahkan auth (mis. header `Authorization: Bearer <token>` + validasi di middleware API). Saat ini semua endpoint read-only publik — jangan tambahkan auth dulu.

---

## Fase 4: Deployment & Migrasi Bertahap

Urutan yang aman (zero-downtime):

1. **Deploy API service** di host/subdomain baru (mis. `api.ababil.is-not-a.dev`), dengan `CORS_ORIGINS` berisi domain produksi website + localhost
2. **Verifikasi API**: hit semua endpoint, bandingkan response dengan endpoint lama
3. **Update website utama**: set `NUXT_PUBLIC_API_BASE` ke URL API baru, deploy
4. **Verifikasi website**: semua section (Projects, NowPlaying, CodingStats, GitHub graph, SystemTools) bekerja via API baru
5. **Hapus `server/api/`** dari website utama (PR terpisah)
6. **Buat dashboard** kapan pun siap — API sudah siap melayani

---

## Daftar Endpoint Final (referensi, detail schema ada di API.md)

| Endpoint | Sumber | Cache | Auth |
|---|---|---|---|
| `GET /api/projects` | data/projects.json | — | publik |
| `GET /api/projects/:slug/readme` | GitHub API | 6 jam | publik |
| `GET /api/skills` | data/skills.json | — | publik |
| `GET /api/experiences` | data/experiences.json | — | publik |
| `GET /api/education` | data/education.json | — | publik |
| `GET /api/certifications` | data/certifications.json | — | publik |
| `GET /api/stats` | semua data/*.json | — | publik |
| `GET /api/github-contributions?username=` | GitHub GraphQL | 1 jam | publik (butuh GITHUB_TOKEN di server) |
| `GET /api/spotify` | Spotify API | 15 detik | publik (kredensial di server) |
| `GET /api/wakatime` | WakaTime API | 1 jam | publik (API key di server) |
| `GET /api/tools/currency?from=&to=&amount=` | RapidAPI | — | publik (API key di server) |

Schema lengkap tiap response: lihat `API.md`.

---

## Verifikasi End-to-End

Setelah tiap fase:

1. **API service lokal**: `bun run dev` (port 3001), lalu:
   - `curl http://localhost:3001/api/projects | jq length`
   - `curl http://localhost:3001/api/stats`
   - `curl "http://localhost:3001/api/github-contributions?username=zuckdorsey"`
   - `curl http://localhost:3001/api/spotify` → `{ isPlaying: ... }`
   - `curl http://localhost:3001/api/wakatime | jq '.data.human_readable_total'`
   - CORS test: `curl -H "Origin: http://localhost:3000" -i http://localhost:3001/api/projects` → cek header `access-control-allow-origin`
2. **Website dengan API terpisah**: set `NUXT_PUBLIC_API_BASE=http://localhost:3001`, `bun run dev`, buka situs — periksa Projects, CodingStats (WakaTime), NowPlaying (Spotify), kontribusi GitHub, dan konverter mata uang semua terisi
3. **Produksi**: setelah deploy, ulangi pengecekan di domain live + cek Network tab tidak ada CORS error
