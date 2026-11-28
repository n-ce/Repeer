# 🎲 Repeer

> **Minimalist Discovery at the Palm of Your Hand**

Repeer is a serverless, minimalist music discovery Single Page Application (SPA) built with **Svelte 5** and **Vite TypeScript**, running on **Bun**. Hosted entirely on **GitHub Pages**, Repeer surfaces a distilled, high-signal 2×2 discovery grid connecting moods, curated playlists, and community-harvested songs with direct playback redirection to [ytify](https://ytify.pp.ua).

---

## ✨ Features & Architecture

### 1. The 2×2 Discovery Grid

The initial view is an interactive 2×2 grid:

1. **Mood Square (`1 Mood`):** Displays the active mood with a 2×2 collage thumbnail of top playlists. Starts randomly on every load. Clicking the Mood square opens an interactive **Shelf & Mood Selector** modal that allows switching between all discovered moods (e.g. _Chill, Focus, Workout, Sleep, Energize, Feel good, Party, Romance, Sad, Commute, Gaming, Hanukkah_) or focusing into any specific shelf within the active mood.
2. **Playlist Square (`1 Playlist`):** Highlights an official curated playlist (`RDCLAK5uy_...`), preserving location data of which mood and shelves it was discovered in, rendering multiple shelf chips. Clicking redirects to ytify:
   ```
   https://ytify.pp.ua/?playlist=VLRDCLAK5uy_{cleanId}
   ```
3. **Song Square (`1 Song`):** Highlights a top-ranked, official Audio Track Video (`ATV`), rendering multiple shelf chips and occurrence ranks. Automatically hides gracefully if the active category has no community tracks (e.g. Hanukkah). Clicking redirects to ytify:
   ```
   https://ytify.pp.ua/{firstChar}/{remaining10Chars}
   ```
   _(e.g. `https://ytify.pp.ua/T/UnEJM6W-Fw`, `https://ytify.pp.ua/i/1OatmatkMs`)_
4. **Dice Square (`A Dice`):** An animated 3D dice with realistic pip faces that shuffles and rerolls all squares simultaneously across all available moods.

---

## 🛡️ Invariants & Normalized Data Architecture

Inheriting principles from [PeerMusic](https://github.com/n-ce/PeerMusic) and [Moods-And-Genres-Dataset](https://github.com/n-ce/Moods-And-Genres-Dataset):

1. **Strictly ATV (Audio Track Video) Tracks Only:**
   - Repeer strictly excludes Music Videos (`OMV`). Only tracks where `musicVideoType === 'MUSIC_VIDEO_TYPE_ATV'` are harvested and stored.
2. **Normalized Global Track Dictionary (`public/data/tracks.json`):**
   - Track metadata is deduplicated globally into a normalized key-value dictionary (`Record<string, NormalizedTrack>`).
   - Mood catalogs (`public/data/moods/{slug}.json`) only store lightweight `trackRefs` (`id`, `rank`, `appearances`, `shelves`), eliminating cross-mood redundancy and drastically minimizing payload sizes.
3. **Dynamic Mood Discovery & Shelf "More Click" Community Harvest:**
   - Dynamically discovers active moods from `FEmusic_moods_and_genres`.
   - Traverses each shelf's `moreContentButton` to aggregate curated official playlists (`RDCLAK5uy_`) with preserved multi-shelf/mood locations, and harvests community playlists (`VLPL...`) with a concurrency limit of 2 and 150ms throttle.
4. **Never Fetch Individual Video IDs Directly:**
   - In accordance with parent repository invariants, bulk queries to `/next` or `/player` are strictly avoided. Track metadata is extracted in batch directly from playlist browse responses (`VL<playlistId>`).
5. **Image Proxying via `wsrv.nl`:**
   - Thumbnails are proxied through `wsrv.nl` using **only the `?url` query parameter**:
     ```
     https://wsrv.nl/?url={encodeURIComponent(sourceUrl)}
     ```
   - Source Google User Content URLs retain the `-ra` AVIF 720p format (`=w720-h720-l90-ra`).

---

## 🚀 Quickstart

### Prerequisites

- [Bun](https://bun.sh) (v1.4+)

### Installation

```bash
# Clone the repository
git clone https://github.com/n-ce/Repeer.git
cd Repeer

# Install dependencies
bun install
```

### Running Locally

```bash
# Start Vite development server
bun run dev
```

### Type Check & Build

```bash
# Run svelte-check and build production assets for GitHub Pages
bun run check
bun run build
```

---

## 📡 Scraping Catalogs

```bash
# Scrape a specific mood (e.g. Focus or Chill)
bun run scrape:mood focus

# Batch scrape all moods from YouTube Music rotation
bun run scrape:all
```

The pipeline outputs:

- `public/data/tracks.json` — Global normalized dictionary of all harvested ATV tracks.
- `public/data/moods/{slug}.json` — Per-mood catalogs with shelves, curated playlists, and ranked track references.
- `public/data/moods.json` — Global mood index with metadata, shelf counts, and track counts.
- `public/data/chill.json` — Direct fallback mirror for the Chill catalog.

---

## 🤖 Automated CI/CD & Daily Updates

The repository includes `.github/workflows/update-and-deploy.yml`:

- **Daily Schedule (`0 0 * * *`):** Automatically runs `bun run scrape:all`, commits updated catalogs to `public/data/` with `[skip ci]`, and deploys to GitHub Pages every day at 00:00 UTC.
- **Manual Trigger (`workflow_dispatch`):** Allows triggering a full re-scrape on demand.
- **Push to `main`:** Builds and deploys the latest production web app to GitHub Pages.

---

## 🔗 ytify Redirect Specification

| Entity       | Destination URL Format                                | Example                                                                       |
| :----------- | :---------------------------------------------------- | :---------------------------------------------------------------------------- |
| **Song**     | `https://ytify.pp.ua/{firstChar}/{remaining10Chars}`  | `https://ytify.pp.ua/T/UnEJM6W-Fw`, `https://ytify.pp.ua/i/1OatmatkMs`        |
| **Playlist** | `https://ytify.pp.ua/?playlist=VLRDCLAK5uy_{cleanId}` | `https://ytify.pp.ua/?playlist=VLRDCLAK5uy_kIrhbbaxT9GMhR0hkd-05ydAfaAziKAWQ` |
| **Album**    | `https://ytify.pp.ua/?album={albumId}`                | `https://ytify.pp.ua/?album=MPREb_j14H2cDp0b1`                                |

---

## 📄 License

MIT
