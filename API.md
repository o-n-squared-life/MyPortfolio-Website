# API Documentation

Dokumentasi REST API untuk website portfolio. Semua endpoint bersifat **read-only** (GET) dan tidak memerlukan autentikasi. Data konten berasal dari file JSON statis di `data/`, sedangkan data integrasi diambil dari API pihak ketiga pada saat request (dengan caching).

**Base URL (development):** `http://localhost:3000`
**Base URL (production):** `https://ababil.is-not-a.dev`

---

## Daftar Endpoint

| Endpoint | Deskripsi | Sumber Data | Cache |
|---|---|---|---|
| `GET /api/projects` | Daftar semua proyek | `data/projects.json` | — |
| `GET /api/projects/:slug/readme` | README proyek dari GitHub | GitHub API | 6 jam |
| `GET /api/skills` | Daftar skill/teknologi | `data/skills.json` | — |
| `GET /api/experiences` | Daftar pengalaman kerja | `data/experiences.json` | — |
| `GET /api/education` | Daftar pendidikan | `data/education.json` | — |
| `GET /api/certifications` | Daftar sertifikasi | `data/certifications.json` | — |
| `GET /api/stats` | Jumlah data tiap koleksi | semua file `data/` | — |
| `GET /api/github-contributions` | Kalender kontribusi GitHub | GitHub GraphQL API | 1 jam |
| `GET /api/spotify` | Lagu yang sedang diputar | Spotify API | 15 detik |
| `GET /api/wakatime` | Statistik coding 30 hari | WakaTime API | 1 jam |
| `GET /api/tools/currency` | Konversi mata uang | RapidAPI | — |

---

## Content API (data statis)

### `GET /api/projects`

Mengembalikan array seluruh proyek.

**Response `200 OK` — `Project[]`**

```json
[
  {
    "id": 11,
    "slug": "linux-on-web",
    "name": "Linux On Web",
    "link": "https://linux-on-web.vercel.app/",
    "repo_link": "https://github.com/zuckdorsey/blug-exercise-v2",
    "date": "2025",
    "image": "https://res.cloudinary.com/.../image.png",
    "image_ext": "png",
    "technos": ["NPM", "Vercel", "Vue.js"],
    "type": ["web"],
    "content_en": "An interactive educational platform...",
    "content_id": null
  }
]
```

**Schema `Project`**

| Field | Tipe | Nullable | Keterangan |
|---|---|---|---|
| `id` | `number` | — | ID unik proyek |
| `slug` | `string` | — | Slug URL (dipakai di `/projects/:slug`) |
| `name` | `string` | — | Nama proyek |
| `link` | `string` | — | URL live demo; string kosong `""` jika tidak ada |
| `repo_link` | `string` | — | URL repositori; `"closed"` jika closed-source, `""` jika tidak ada |
| `date` | `string` | — | Tahun pembuatan, mis. `"2025"` |
| `image` | `string` | — | URL gambar thumbnail (Cloudinary) |
| `image_ext` | `string` | — | Ekstensi gambar, mis. `"png"` |
| `technos` | `string[]` | — | Nama teknologi (merujuk ke `title` di `/api/skills`) |
| `type` | `ProjectType[]` | — | Kategori proyek (lihat enum di bawah) |
| `content_en` | `string` | ✔ | Deskripsi bahasa Inggris |
| `content_id` | `string \| null` | ✔ | Deskripsi bahasa Indonesia; `null` jika belum diterjemahkan |

**Enum `ProjectType`**

```
featured | game | web | scripting | desktop
```

> Catatan: data saat ini mengandung typo `"destkop"` pada salah satu entri — konsumen API sebaiknya mentoleransi nilai di luar enum.

---

### `GET /api/projects/:slug/readme`

Mengambil README repositori GitHub proyek sebagai markdown mentah. `:slug` dapat berupa `slug` atau `id` proyek.

**Response `200 OK`**

```json
{
  "source": "github",
  "repo": "zuckdorsey/blug-exercise-v2",
  "markdown": "# Linux On Web\n..."
}
```

| Field | Tipe | Keterangan |
|---|---|---|
| `source` | `"github"` | Sumber konten README |
| `repo` | `string` | Pasangan `owner/repo` di GitHub |
| `markdown` | `string` | Isi README (markdown mentah) |

**Error**

| Status | Kondisi | Body |
|---|---|---|
| `400` | Slug tidak diberikan | `{ "message": "Missing project slug" }` |
| `404` | Proyek tidak ditemukan, closed-source, README kosong, atau GitHub gagal | `{ "message": "...", "data": { "source": "none" } }` |

Jika menerima `404` dengan `source: "none"`, frontend jatuh kembali ke konten lokal (`content_en`/`content_id`).

---

### `GET /api/skills`

Mengembalikan array seluruh skill/teknologi.

**Response `200 OK` — `Skill[]`**

```json
[
  {
    "id": 29,
    "title": "Vue.js",
    "type": "framework",
    "url": "https://vuejs.com",
    "icon": "skill-icons:vuejs-light"
  }
]
```

**Schema `Skill`**

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | `number` | ID unik skill |
| `title` | `string` | Nama teknologi (direferensikan oleh `Project.technos`) |
| `type` | `TechnoType` | Kategori teknologi (lihat enum) |
| `url` | `string` | URL situs resmi |
| `icon` | `string` | Nama ikon (format Iconify, mis. `skill-icons:vuejs-light`) |

**Enum `TechnoType`**

```
language | framework | library | database | development-tool | devops | CMS
```

---

### `GET /api/experiences`

Mengembalikan array pengalaman kerja.

**Response `200 OK` — `Experience[]`**

```json
[
  {
    "id": 1,
    "company": "PT Erka Solution Group",
    "company_url": "https://erka.co.id",
    "position": "Backend Software Developer",
    "start_date": "2024",
    "end_date": "2025",
    "type": "apprenticeship",
    "technologies": ["GitHub", "Laravel", "Php", "Git", "JavaScript"],
    "content_en": "I worked as a Backend Software Developer...",
    "content_id": "Saya bekerja sebagai Backend Software Developer..."
  }
]
```

**Schema `Experience`**

| Field | Tipe | Nullable | Keterangan |
|---|---|---|---|
| `id` | `number` | — | ID unik |
| `company` | `string` | — | Nama perusahaan |
| `company_url` | `string \| null` | ✔ | Website perusahaan |
| `position` | `string` | — | Jabatan |
| `start_date` | `string` | — | Tahun mulai, mis. `"2024"` |
| `end_date` | `string` | — | Tahun selesai, atau `"Present"` |
| `type` | `string` | — | Jenis pekerjaan: `apprenticeship`, `internship`, `job`, `freelance` |
| `technologies` | `string[]` | — | Teknologi yang digunakan |
| `content_en` | `string` | — | Deskripsi bahasa Inggris |
| `content_id` | `string` | — | Deskripsi bahasa Indonesia |

---

### `GET /api/education`

Mengembalikan array riwayat pendidikan.

**Response `200 OK` — `Education[]`**

```json
[
  {
    "id": 1,
    "institution": "State Polytechnic of Batam",
    "website": "https://www.polibatam.ac.id",
    "degree": "Robotic Engineering",
    "start_date": "2025",
    "end_date": "2029",
    "location": "Batam, Indonesia",
    "content_en": "I am currently pursuing a Bachelor's degree...",
    "content_id": "Saya sedang menempuh pendidikan..."
  }
]
```

**Schema `Education`**

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | `number` | ID unik |
| `institution` | `string` | Nama institusi |
| `website` | `string` | URL situs institusi |
| `degree` | `string` | Jurusan/gelar |
| `start_date` | `string` | Tahun mulai |
| `end_date` | `string` | Tahun selesai, atau `"Present"` |
| `location` | `string` | Lokasi |
| `content_en` | `string` | Deskripsi bahasa Inggris |
| `content_id` | `string` | Deskripsi bahasa Indonesia |

---

### `GET /api/certifications`

Mengembalikan array sertifikasi.

**Response `200 OK` — `Certification[]`**

```json
[
  {
    "id": 6,
    "title": "Rest API (Intermediate) Certificate",
    "website": "https://www.hackerrank.com/certificates/a37fe25e4404",
    "date": "February 2024",
    "icon": "tabler:brand-hackerrank",
    "badge_alt": "Rest API (Intermediate) Certificate",
    "description": "Completed a certification program focused on...",
    "skills": "RESTful architecture principles | HTTP methods and status codes | ..."
  }
]
```

**Schema `Certification`**

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | `number` | ID unik (catatan: data saat ini memiliki duplikasi `id: 2`) |
| `title` | `string` | Nama sertifikat |
| `website` | `string` | URL verifikasi sertifikat |
| `date` | `string` | Tanggal terbit (format bebas, mis. `"February 2024"` atau `"2026"`) |
| `icon` | `string` | Nama ikon penerbit (format Iconify) |
| `badge_alt` | `string` | Teks alt untuk badge |
| `description` | `string` | Deskripsi sertifikat |
| `skills` | `string` | Daftar skill, dipisahkan dengan `" \| "` |

---

### `GET /api/stats`

Mengembalikan jumlah entri tiap koleksi konten.

**Response `200 OK`**

```json
{
  "projects": 11,
  "skills": 31,
  "experiences": 2,
  "education": 3,
  "certifications": 7
}
```

| Field | Tipe | Keterangan |
|---|---|---|
| `projects` | `number` | Jumlah proyek |
| `skills` | `number` | Jumlah skill |
| `experiences` | `number` | Jumlah pengalaman kerja |
| `education` | `number` | Jumlah pendidikan |
| `certifications` | `number` | Jumlah sertifikasi |

---

## Integration API (data pihak ketiga)

### `GET /api/github-contributions`

Kalender kontribusi GitHub seorang user. **Cached 1 jam** per username.

**Query params**

| Param | Wajib | Default | Keterangan |
|---|---|---|---|
| `username` | ✔ | — | Username GitHub |

**Response `200 OK`**

```json
{
  "weeks": [
    {
      "days": [
        { "date": "2025-08-03", "count": 5, "level": 2 }
      ]
    }
  ],
  "total": 1234
}
```

| Field | Tipe | Keterangan |
|---|---|---|
| `weeks[].days[].date` | `string` | Tanggal (ISO `YYYY-MM-DD`) |
| `weeks[].days[].count` | `number` | Jumlah kontribusi hari itu |
| `weeks[].days[].level` | `number` | Intensitas `0`–`4` (0 = tidak ada kontribusi) |
| `total` | `number` | Total kontribusi dalam setahun terakhir |

**Error:** `400` (username hilang), `404` (user tidak ditemukan), `500` (token tidak dikonfigurasi / error GitHub API).

Memerlukan env: `GITHUB_TOKEN`.

---

### `GET /api/spotify`

Lagu yang sedang diputar di Spotify. **Cached 15 detik** (in-memory).

**Response `200 OK` — sedang memutar**

```json
{
  "isPlaying": true,
  "songUrl": "https://open.spotify.com/track/...",
  "title": "Song Title",
  "artist": "Artist One, Artist Two",
  "album": "Album Name",
  "albumImageUrl": "https://i.scdn.co/image/...",
  "progress": 45230,
  "duration": 210000
}
```

| Field | Tipe | Keterangan |
|---|---|---|
| `isPlaying` | `boolean` | Apakah sedang memutar |
| `songUrl` | `string` | URL track di Spotify |
| `title` | `string` | Judul lagu |
| `artist` | `string` | Nama artis (digabung dengan `", "`) |
| `album` | `string` | Nama album |
| `albumImageUrl` | `string` | URL cover album (resolusi terbesar) |
| `progress` | `number` | Progres pemutaran (ms) |
| `duration` | `number` | Durasi lagu (ms) |

**Response `200 OK` — tidak memutar**

```json
{ "isPlaying": false }
```

**Response error (tetap `200`)**

```json
{ "error": "Failed to fetch Spotify data", "message": "...", "isPlaying": false }
```

Memerlukan env: `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REFRESH_TOKEN`.

---

### `GET /api/wakatime`

Statistik coding 30 hari terakhir dari WakaTime. **Cached 1 jam**. Response diteruskan mentah (passthrough) dari WakaTime API.

**Response `200 OK`** — mengikuti [WakaTime Stats API](https://wakatime.com/developers#stats), ringkasannya:

```json
{
  "data": {
    "total_seconds": 123456.78,
    "human_readable_total": "34 hrs 17 mins",
    "daily_average": 4115.2,
    "human_readable_daily_average": "1 hr 8 mins",
    "languages": [
      { "name": "TypeScript", "total_seconds": 56789, "percent": 45.9 }
    ],
    "editors": [
      { "name": "VS Code", "total_seconds": 100000, "percent": 81.0 }
    ],
    "operating_systems": [
      { "name": "Linux", "total_seconds": 123456, "percent": 100.0 }
    ],
    "categories": [
      { "name": "Coding", "total_seconds": 123456, "percent": 100.0 }
    ],
    "best_day": { "date": "2026-08-01", "total_seconds": 23456 },
    "range": {
      "start": "2026-07-09",
      "end": "2026-08-07",
      "text": "last 30 days"
    }
  }
}
```

| Field utama | Tipe | Keterangan |
|---|---|---|
| `data.total_seconds` | `number` | Total waktu coding (detik) |
| `data.human_readable_total` | `string` | Total dalam format mudah dibaca |
| `data.daily_average` | `number` | Rata-rata harian (detik) |
| `data.languages[]` | `object[]` | Breakdown per bahasa (`name`, `total_seconds`, `percent`, dll.) |
| `data.editors[]` | `object[]` | Breakdown per editor |
| `data.operating_systems[]` | `object[]` | Breakdown per OS |
| `data.best_day` | `object` | Hari paling produktif |
| `data.range` | `object` | Rentang tanggal statistik |

**Error:** `500` jika `WAKATIME_API_KEY` tidak dikonfigurasi atau request gagal.

Memerlukan env: `WAKATIME_API_KEY`. Username saat ini di-hardcode: `birdfromhell`.

---

### `GET /api/tools/currency`

Konversi mata uang via RapidAPI (endpoint internal untuk fitur "System Tools").

**Query params**

| Param | Wajib | Default | Keterangan |
|---|---|---|---|
| `from` | — | `USD` | Kode mata uang asal (ISO 4217) |
| `to` | — | `EUR` | Kode mata uang tujuan |
| `amount` | — | `750` | Jumlah yang dikonversi |

**Response `200 OK`**

```json
{
  "success": true,
  "query": { "from": "USD", "to": "EUR", "amount": 750 },
  "info": { "timestamp": 1754697600, "rate": 0.9234 },
  "result": 692.55,
  "formatted": "€692.55"
}
```

Field response (selain `formatted`) diteruskan mentah dari API upstream dan dapat berbeda; `formatted` selalu ditambahkan:

| Field | Tipe | Keterangan |
|---|---|---|
| `result` | `number` | Hasil konversi (angka mentah) |
| `formatted` | `string \| null` | Hasil terformat mata uang (locale `en-US`), `null` jika `result` bukan angka |

**Error:** `405` (method bukan GET), `500` (API key tidak dikonfigurasi / upstream gagal).

Memerlukan env: `RAPIDAPI_KEY` atau `CURRENCY_RAPIDAPI_KEY`.

---

## Catatan Umum

- **Format error** mengikuti standar h3/Nitro: `{ "statusCode", "statusMessage"?, "message", "data"? }`.
- **Tanggal & periode** pada data konten disimpan sebagai string bebas (`"2024"`, `"Present"`, `"February 2024"`) — bukan ISO date. Konsumen tidak boleh mengasumsikan format tertentu.
- **Konten multibahasa** menggunakan suffix `_en` / `_id`. Field `_id` bisa `null` jika terjemahan belum tersedia.
- **Ikon** menggunakan format [Iconify](https://iconify.design/) (`prefix:name`), dirender lewat komponen ikon Nuxt UI / Icon.
- **Caching** diterapkan di layer Nitro (`defineCachedEventHandler`) untuk endpoint integrasi; endpoint konten statis membaca langsung dari JSON yang di-bundle saat build.

## Environment Variables

| Variabel | Digunakan oleh |
|---|---|
| `GITHUB_TOKEN` | `/api/github-contributions`, `/api/projects/:slug/readme` (opsional untuk readme) |
| `SPOTIFY_CLIENT_ID` | `/api/spotify` |
| `SPOTIFY_CLIENT_SECRET` | `/api/spotify` |
| `SPOTIFY_REFRESH_TOKEN` | `/api/spotify` |
| `WAKATIME_API_KEY` | `/api/wakatime` |
| `RAPIDAPI_KEY` / `CURRENCY_RAPIDAPI_KEY` | `/api/tools/currency` |
| `NUXT_PUBLIC_RESUME_URL` | frontend (bukan API) |
