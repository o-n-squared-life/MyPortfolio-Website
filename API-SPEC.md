# API Service — Spesifikasi

Dokumen ini adalah spesifikasi lengkap untuk membangun **API service mandiri** (terpisah dari website manapun). Bersifat self-contained: dapat dieksekusi oleh agent/developer lain tanpa konteks tambahan.

---

## 1. Ringkasan

REST API read-only yang melayani dua jenis data:

1. **Content API** — data portfolio statis dari file JSON (projects, skills, experiences, education, certifications, stats)
2. **Integration API** — proxy ke API pihak ketiga yang memegang kredensial rahasia (Spotify, WakaTime, GitHub, RapidAPI)

Semua endpoint `GET`, tanpa autentikasi (data publik). Kredensial pihak ketiga hanya hidup di server.

### Stack

- **Nitro standalone** (`nitropack`) — server engine, output Node.js
- Runtime: **Bun** atau Node.js 18+
- Data: file JSON statis di `data/` (tidak ada database)
- Cache: `defineCachedEventHandler` (layer Nitro) untuk endpoint integrasi

### Struktur Repo

```
portfolio-api/
├── nitro.config.ts
├── package.json
├── .env.example
├── data/
│   ├── projects.json
│   ├── skills.json
│   ├── experiences.json
│   ├── education.json
│   └── certifications.json
├── routes/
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
    └── cors.ts
```

---

## 2. Environment Variables

`.env.example`:

```bash
# Integrasi pihak ketiga (semua opsional — endpoint terkait error 500 jika kosong)
GITHUB_TOKEN=                # GitHub PAT, untuk GraphQL contributions + README fetch
SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
SPOTIFY_REFRESH_TOKEN=
WAKATIME_API_KEY=
RAPIDAPI_KEY=                # atau CURRENCY_RAPIDAPI_KEY, untuk konversi mata uang

# CORS: daftar origin yang diizinkan, dipisah koma
CORS_ORIGINS=http://localhost:3000

# Server
PORT=3001
```

---

## 3. CORS Middleware

`middleware/cors.ts` — berlaku untuk semua route:

```
Aturan:
1. Baca env CORS_ORIGINS, split by koma, trim
2. Jika request punya header Origin yang cocok salah satu entry:
   - Access-Control-Allow-Origin: <origin yang match>   (JANGAN "*")
   - Vary: Origin
   - Access-Control-Allow-Methods: GET, OPTIONS
   - Access-Control-Allow-Headers: Content-Type, Authorization
3. Jika method OPTIONS (preflight): respond 204 kosong, stop
4. Origin tidak cocok / tidak ada: tidak set header CORS, request tetap diproses
   (data publik — non-browser client seperti curl tidak terpengaruh)
```

---

## 4. Content API

Masing-masing handler membaca file JSON dari `data/` dan mengembalikannya apa adanya:

```ts
import projects from '../data/projects.json';
export default defineEventHandler(() => projects);
```

### 4.1 `GET /api/projects`

**Response `200` — `Project[]`**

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

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | `number` | ID unik |
| `slug` | `string` | Slug URL |
| `name` | `string` | Nama proyek |
| `link` | `string` | URL live demo; `""` jika tidak ada |
| `repo_link` | `string` | URL repo; `"closed"` jika closed-source; `""` jika tidak ada |
| `date` | `string` | Tahun, mis. `"2025"` |
| `image` | `string` | URL thumbnail |
| `image_ext` | `string` | Ekstensi gambar |
| `technos` | `string[]` | Nama teknologi (ref `Skill.title`) |
| `type` | `ProjectType[]` | Enum: `featured` \| `game` \| `web` \| `scripting` \| `desktop` |
| `content_en` | `string` | Deskripsi EN |
| `content_id` | `string \| null` | Deskripsi ID; `null` jika belum ada terjemahan |

### 4.2 `GET /api/skills`

**Response `200` — `Skill[]`**

```json
[
  { "id": 29, "title": "Vue.js", "type": "framework", "url": "https://vuejs.com", "icon": "skill-icons:vuejs-light" }
]
```

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | `number` | ID unik |
| `title` | `string` | Nama teknologi |
| `type` | `TechnoType` | Enum: `language` \| `framework` \| `library` \| `database` \| `development-tool` \| `devops` \| `CMS` |
| `url` | `string` | Situs resmi |
| `icon` | `string` | Nama ikon format Iconify (`prefix:name`) |

### 4.3 `GET /api/experiences`

**Response `200` — `Experience[]`**

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | `number` | ID unik |
| `company` | `string` | Nama perusahaan |
| `company_url` | `string \| null` | Website perusahaan |
| `position` | `string` | Jabatan |
| `start_date` | `string` | Tahun mulai |
| `end_date` | `string` | Tahun selesai atau `"Present"` |
| `type` | `string` | `apprenticeship` \| `internship` \| `job` \| `freelance` |
| `technologies` | `string[]` | Teknologi yang dipakai |
| `content_en` | `string` | Deskripsi EN |
| `content_id` | `string` | Deskripsi ID |

### 4.4 `GET /api/education`

**Response `200` — `Education[]`**

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | `number` | ID unik |
| `institution` | `string` | Nama institusi |
| `website` | `string` | URL institusi |
| `degree` | `string` | Jurusan/gelar |
| `start_date` | `string` | Tahun mulai |
| `end_date` | `string` | Tahun selesai atau `"Present"` |
| `location` | `string` | Lokasi |
| `content_en` | `string` | Deskripsi EN |
| `content_id` | `string` | Deskripsi ID |

### 4.5 `GET /api/certifications`

**Response `200` — `Certification[]`**

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | `number` | ID unik |
| `title` | `string` | Nama sertifikat |
| `website` | `string` | URL verifikasi |
| `date` | `string` | Tanggal terbit (format bebas: `"February 2024"`, `"2026"`) |
| `icon` | `string` | Ikon penerbit (Iconify) |
| `badge_alt` | `string` | Teks alt badge |
| `description` | `string` | Deskripsi |
| `skills` | `string` | Skill terkait, dipisah `" \| "` |

### 4.6 `GET /api/stats`

Jumlah entri tiap koleksi.

**Response `200`**

```json
{ "projects": 11, "skills": 31, "experiences": 2, "education": 3, "certifications": 7 }
```

---

## 5. Integration API

### 5.1 `GET /api/projects/:slug/readme`

Ambil README dari repo GitHub proyek sebagai markdown mentah. **Cache 6 jam**, key: `project-readme:<slug>`.

`:slug` bisa berupa `slug` atau `id` proyek.

**Logika:**
1. Cari proyek di `data/projects.json` berdasarkan slug/id → tidak ada: `404`
2. Parse `repo_link` dengan regex `github\.com\/([^/]+\/[^/?#]+)` → hasil `owner/repo`. Strip `.git` / trailing slash. Bukan GitHub / `"closed"` / kosong: `404` dengan `data.source = "none"`
3. Fetch `https://api.github.com/repos/{owner}/{repo}/readme` dengan header:
   - `Accept: application/vnd.github.raw+json`
   - `User-Agent: portfolio-api`
   - `X-GitHub-Api-Version: 2022-11-28`
   - `Authorization: Bearer <GITHUB_TOKEN>` (hanya jika env ada)
   - `redirect: 'follow'` (menangani repo rename)
4. Response tidak OK / body kosong: `404` dengan `data.source = "none"`

**Response `200`**

```json
{ "source": "github", "repo": "zuckdorsey/blug-exercise-v2", "markdown": "# Linux On Web\n..." }
```

**Error:** `400` slug hilang · `404` proyek tidak ada / closed-source / README kosong / GitHub gagal (selalu sertakan `data: { "source": "none" }`)

### 5.2 `GET /api/github-contributions?username=<user>`

Kalender kontribusi GitHub via GraphQL API. **Cache 1 jam**, key: `github-<username>`.

**Logika:**
1. Query param `username` wajib → `400` jika kosong
2. `GITHUB_TOKEN` wajib → `500` jika kosong
3. POST ke `https://api.github.com/graphql`, header `Authorization: Bearer <token>`, body query `contributionsCollection { contributionCalendar { totalContributions, weeks { contributionDays { date, contributionCount, contributionLevel } } } }`
4. `errors` di response → `500`. `data.user` null → `404`
5. Transformasi: `contributionLevel` (`NONE`..`FOURTH_QUARTILE`) → `level` integer `0`–`4` (index dalam array `['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE']`)

**Response `200`**

```json
{
  "weeks": [ { "days": [ { "date": "2025-08-03", "count": 5, "level": 2 } ] } ],
  "total": 1234
}
```

> ⚠️ Error harus di-**`throw`** (`throw createError(...)`), bukan di-return — implementasi lama me-return error object sehingga HTTP status salah.

### 5.3 `GET /api/spotify`

Lagu yang sedang diputar. **Cache in-memory 15 detik**.

**Logika:**
1. Return cache jika umur < 15 detik
2. Access token: ambil dari Nitro storage (`useStorage('spotify')`, key `access_token` + `token_expiry`). Jika tidak ada / expired → POST `https://accounts.spotify.com/api/token`:
   - Header `Authorization: Basic base64(CLIENT_ID:CLIENT_SECRET)`, `Content-Type: application/x-www-form-urlencoded`
   - Body `grant_type=refresh_token&refresh_token=<SPOTIFY_REFRESH_TOKEN>`
   - Simpan `access_token` + `token_expiry = Date.now() + expires_in*1000` ke storage
3. GET `https://api.spotify.com/v1/me/player/currently-playing`, header `Authorization: Bearer <access_token>`
4. Response `204` / tidak ada `item` → `{ "isPlaying": false }`
5. Sukses → mapping field di bawah, simpan ke cache
6. Error apapun → response `200` dengan `{ "error": ..., "isPlaying": false }` (jangan throw — widget frontend harus degradasi dengan halus)

**Response `200` — memutar**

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

| Field | Sumber Spotify | Keterangan |
|---|---|---|
| `isPlaying` | `is_playing` | — |
| `songUrl` | `item.external_urls.spotify` | — |
| `title` | `item.name` | — |
| `artist` | `item.artists[].name` | digabung `", "` |
| `album` | `item.album.name` | — |
| `albumImageUrl` | `item.album.images[0].url` | resolusi terbesar |
| `progress` | `progress_ms` | ms |
| `duration` | `item.duration_ms` | ms |

**Response `200` — idle:** `{ "isPlaying": false }`

### 5.4 `GET /api/wakatime`

Statistik coding 30 hari. **Cache 1 jam**, key tunggal `wakatime-stats`. Passthrough mentah dari WakaTime API.

**Logika:**
1. `WAKATIME_API_KEY` kosong → `500`
2. GET `https://wakatime.com/api/v1/users/birdfromhell/stats/last_30_days`, header `Authorization: Basic base64(API_KEY)` (API key sebagai username basic auth, password kosong)
3. Return response mentah

**Response `200`** — mengikuti [WakaTime Stats API](https://wakatime.com/developers#stats):

```json
{
  "data": {
    "total_seconds": 123456.78,
    "human_readable_total": "34 hrs 17 mins",
    "daily_average": 4115.2,
    "human_readable_daily_average": "1 hr 8 mins",
    "languages": [ { "name": "TypeScript", "total_seconds": 56789, "percent": 45.9 } ],
    "editors": [ { "name": "VS Code", "total_seconds": 100000, "percent": 81.0 } ],
    "operating_systems": [ { "name": "Linux", "total_seconds": 123456, "percent": 100.0 } ],
    "categories": [ { "name": "Coding", "total_seconds": 123456, "percent": 100.0 } ],
    "best_day": { "date": "2026-08-01", "total_seconds": 23456 },
    "range": { "start": "2026-07-09", "end": "2026-08-07", "text": "last 30 days" }
  }
}
```

Username WakaTime dijadikan konstanta/config: `birdfromhell`.

### 5.5 `GET /api/tools/currency?from=&to=&amount=`

Konversi mata uang via RapidAPI. Tanpa cache.

**Query params:** `from` (default `USD`) · `to` (default `EUR`) · `amount` (default `750`)

**Logika:**
1. Method bukan GET → `405`
2. API key dari `RAPIDAPI_KEY` atau `CURRENCY_RAPIDAPI_KEY`; kosong → `500`
3. GET `https://currency-conversion-and-exchange-rates.p.rapidapi.com/convert?from=&to=&amount=`, header `x-rapidapi-key` + `x-rapidapi-host: currency-conversion-and-exchange-rates.p.rapidapi.com`
4. Tambahkan field `formatted`: jika `result` numerik → `new Intl.NumberFormat('en-US', { style: 'currency', currency: to }).format(result)`; jika tidak → `null`
5. Upstream error → teruskan status code-nya

**Response `200`**

```json
{
  "success": true,
  "query": { "from": "USD", "to": "EUR", "amount": 750 },
  "info": { "timestamp": 1754697600, "rate": 0.9234 },
  "result": 692.55,
  "formatted": "€692.55"
}
```

(Field selain `formatted` diteruskan mentah dari upstream dan dapat berbeda bentuk.)

---

## 6. Konvensi Umum

- **Format error** (h3/Nitro): `{ "statusCode": number, "statusMessage"?: string, "message": string, "data"?: any }`
- **Tanggal/periode** pada content API adalah string bebas (`"2024"`, `"Present"`, `"February 2024"`) — bukan ISO date
- **Multibahasa**: suffix `_en` / `_id`; `_id` boleh `null`
- **Ikon**: format Iconify `prefix:name`
- **Semua endpoint publik** — tidak ada auth layer saat ini
- **Cache ringkasan:**

| Endpoint | Cache |
|---|---|
| content (projects, skills, dst.) | tidak ada (file statis di-bundle saat build) |
| `projects/:slug/readme` | 6 jam |
| `github-contributions` | 1 jam per username |
| `spotify` | 15 detik (in-memory) |
| `wakatime` | 1 jam |
| `tools/currency` | tidak ada |

---

## 7. Verifikasi

Jalankan server (`port 3001`), lalu:

```bash
# Content API
curl http://localhost:3001/api/projects | jq length        # > 0
curl http://localhost:3001/api/skills | jq length
curl http://localhost:3001/api/experiences | jq length
curl http://localhost:3001/api/education | jq length
curl http://localhost:3001/api/certifications | jq length
curl http://localhost:3001/api/stats                        # object 5 key

# Integration API (butuh env terisi)
curl "http://localhost:3001/api/github-contributions?username=zuckdorsey" | jq '.total'
curl http://localhost:3001/api/spotify                      # { isPlaying: ... }
curl http://localhost:3001/api/wakatime | jq '.data.human_readable_total'
curl "http://localhost:3001/api/tools/currency?from=USD&to=IDR&amount=100" | jq '.formatted'
curl http://localhost:3001/api/projects/linux-on-web/readme | jq -r '.source'   # github | 404 none

# CORS
curl -i -H "Origin: http://localhost:3000" http://localhost:3001/api/projects | grep -i access-control-allow-origin
curl -i -X OPTIONS -H "Origin: http://localhost:3000" -H "Access-Control-Request-Method: GET" http://localhost:3001/api/projects   # 204

# Error handling
curl -i http://localhost:3001/api/github-contributions      # 400 (username wajib)
curl -i http://localhost:3001/api/projects/tidak-ada/readme # 404
```
