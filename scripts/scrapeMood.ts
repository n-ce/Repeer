import { writeFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import type {
  ArtistCredit,
  CuratedPlaylist,
  MoodCatalog,
  MoodLocation,
  MoodMeta,
  NormalizedTrack,
  ShelfInfo,
  TrackRef,
} from "../src/lib/types.ts";
import { extractThumbnailId } from "../src/lib/utils.ts";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";
const API_KEY = "AIzaSyC9XL3ZjWddXya6X74dJoCTL-WEYFDNX30";
const CLIENT_VERSION = "1.20261020.10.00";

// Fallback known moods from YouTube Music in case discovery fails
export const KNOWN_MOODS: Record<string, { title: string; params: string }> = {
  chill: {
    title: "Chill",
    params: "ggMPOg1uX1JOQWZFeDByc2Jm",
  },
  commute: {
    title: "Commute",
    params: "ggMPOg1uX044Z2o5WERLckpU",
  },
  energize: {
    title: "Energize",
    params: "ggMPOg1uX2lRZUZiMnNrQnJW",
  },
  "feel-good": {
    title: "Feel good",
    params: "ggMPOg1uXzZQbDB5eThLRTQ3",
  },
  focus: {
    title: "Focus",
    params: "ggMPOg1uX0NvNGNhWThMYWRh",
  },
  gaming: {
    title: "Gaming",
    params: "ggMPOg1uX3NmUVV4Vzl3WGQ0",
  },
  hanukkah: {
    title: "Hanukkah",
    params: "ggMPOg1uX1hOSERQSk00VWpo",
  },
  party: {
    title: "Party",
    params: "ggMPOg1uX0pmQ0s2V0JRclZs",
  },
  romance: {
    title: "Romance",
    params: "ggMPOg1uX0FzQ2FhZWtUY211",
  },
  sad: {
    title: "Sad",
    params: "ggMPOg1uX0JLQ0gySWZKZVY1",
  },
  sleep: {
    title: "Sleep",
    params: "ggMPOg1uX1MxaFQ3Z0JMZkN4",
  },
  workout: {
    title: "Workout",
    params: "ggMPOg1uX09LWkhnTjRGRUJh",
  },
};

export async function innertubeBrowse(
  browseId: string,
  params?: string,
): Promise<any> {
  const browseUrl = `https://music.youtube.com/youtubei/v1/browse?key=${API_KEY}&prettyPrint=false`;

  const body: any = {
    context: {
      client: {
        clientName: "WEB_REMIX",
        clientVersion: CLIENT_VERSION,
        hl: "en",
        gl: "US",
      },
    },
    browseId,
  };
  if (params) {
    body.params = params;
  }

  const res = await fetch(browseUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": USER_AGENT,
      Origin: "https://music.youtube.com",
      Referer: "https://music.youtube.com/moods_and_genres",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(
      `Innertube request failed: ${res.status} ${res.statusText}`,
    );
  }
  return await res.json();
}

/**
 * Dynamically discover all moods from FEmusic_moods_and_genres
 */
export async function discoverMoods(): Promise<
  Array<{ title: string; slug: string; params: string }>
> {
  try {
    const data = await innertubeBrowse("FEmusic_moods_and_genres");
    const sections =
      data?.contents?.singleColumnBrowseResultsRenderer?.tabs?.[0]?.tabRenderer
        ?.content?.sectionListRenderer?.contents || [];

    const moodsGrid = sections[0]?.gridRenderer;
    const items = moodsGrid?.items || [];
    const discovered: Array<{ title: string; slug: string; params: string }> =
      [];

    for (const it of items) {
      const btn = it.musicNavigationButtonRenderer;
      const title = btn?.buttonText?.runs?.[0]?.text?.trim();
      const params = btn?.clickCommand?.browseEndpoint?.params;
      if (title && params) {
        const slug = title.toLowerCase().replace(/[\s_]+/g, "-");
        discovered.push({ title, slug, params });
      }
    }

    if (discovered.length > 0) {
      return discovered;
    }
  } catch (err: any) {
    console.warn(
      `Dynamic mood discovery failed: ${err.message}. Using known moods fallback.`,
    );
  }

  return Object.entries(KNOWN_MOODS).map(([slug, info]) => ({
    title: info.title,
    slug,
    params: info.params,
  }));
}

function extractArtistsAndAlbum(
  col1Runs: any[],
  col2Runs: any[],
): {
  author: string;
  authorId?: string;
  artists: ArtistCredit[];
  albumTitle?: string;
  albumId?: string;
} {
  const artists: ArtistCredit[] = [];
  for (const r of col1Runs) {
    const text = r.text?.trim();
    if (!text || ["•", ",", "&", "feat.", "ft."].includes(text)) continue;
    const browseId = r.navigationEndpoint?.browseEndpoint?.browseId;
    const pageType =
      r.navigationEndpoint?.browseEndpoint
        ?.browseEndpointContextSupportedConfigs
        ?.browseEndpointContextMusicConfig?.pageType;

    if (
      pageType === "MUSIC_PAGE_TYPE_ALBUM" ||
      browseId?.startsWith("MPREb") ||
      browseId?.startsWith("OLAK")
    ) {
      continue;
    }

    if (
      pageType === "MUSIC_PAGE_TYPE_ARTIST" ||
      browseId?.startsWith("UC") ||
      (!browseId && artists.length === 0)
    ) {
      artists.push({ name: text, id: browseId });
    } else if (!browseId && text.length > 0 && !text.includes("•")) {
      artists.push({ name: text });
    }
  }

  const author =
    artists.map((a) => a.name).join(", ") ||
    col1Runs
      .map((x: any) => x.text)
      .join("")
      .trim();
  const authorId = artists.find((a) => a.id)?.id;

  let albumTitle: string | undefined;
  let albumId: string | undefined;

  const albumRunCol2 =
    col2Runs.find(
      (x: any) =>
        x.navigationEndpoint?.browseEndpoint
          ?.browseEndpointContextSupportedConfigs
          ?.browseEndpointContextMusicConfig?.pageType ===
          "MUSIC_PAGE_TYPE_ALBUM" ||
        x.navigationEndpoint?.browseEndpoint?.browseId?.startsWith("MPREb") ||
        x.navigationEndpoint?.browseEndpoint?.browseId?.startsWith("OLAK"),
    ) ||
    (col2Runs.length > 0 && col2Runs[0].text?.trim() ? col2Runs[0] : undefined);

  if (albumRunCol2) {
    albumTitle = albumRunCol2.text?.trim();
    albumId = albumRunCol2.navigationEndpoint?.browseEndpoint?.browseId;
  }

  return { author, authorId, artists, albumTitle, albumId };
}

interface HarvestedTrack {
  id: string;
  meta: NormalizedTrack;
}

async function fetchPlaylistTracks(
  playlistId: string,
): Promise<{ tracks: HarvestedTrack[]; playlistThumbnailId?: string }> {
  const browseId = playlistId.startsWith("VL") ? playlistId : `VL${playlistId}`;
  try {
    const json = await innertubeBrowse(browseId);
    const shelf =
      json?.contents?.twoColumnBrowseResultsRenderer?.secondaryContents
        ?.sectionListRenderer?.contents?.[0]?.musicPlaylistShelfRenderer ||
      json?.contents?.singleColumnBrowseResultsRenderer?.tabs?.[0]?.tabRenderer
        ?.content?.sectionListRenderer?.contents?.[0]
        ?.musicPlaylistShelfRenderer;

    const header =
      json?.contents?.twoColumnBrowseResultsRenderer?.tabs?.[0]?.tabRenderer
        ?.content?.sectionListRenderer?.contents?.[0]
        ?.musicResponsiveHeaderRenderer ||
      json?.header?.musicDetailHeaderRenderer ||
      json?.header?.musicResponsiveHeaderRenderer;

    const headerThumbs =
      header?.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails ||
      header?.thumbnailRenderer?.musicThumbnailRenderer?.thumbnail?.thumbnails;
    const headerThumbUrl =
      headerThumbs?.[headerThumbs.length - 1]?.url || headerThumbs?.[0]?.url;
    const playlistThumbnailId = extractThumbnailId(headerThumbUrl);

    const rawContents = shelf?.contents || [];
    const tracks: HarvestedTrack[] = [];

    for (const item of rawContents) {
      const r = item.musicResponsiveListItemRenderer;
      if (!r) continue;

      const rawVideoId =
        r.playlistItemData?.videoId ||
        r.flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer?.text
          ?.runs?.[0]?.navigationEndpoint?.watchEndpoint?.videoId;
      if (!rawVideoId) continue;
      const videoId = rawVideoId.trim();

      // Check strictly for ATV (Audio Track Video)
      const watchCfg =
        r.flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer?.text
          ?.runs?.[0]?.navigationEndpoint?.watchEndpoint
          ?.watchEndpointMusicSupportedConfigs?.watchEndpointMusicConfig ||
        r.overlay?.musicItemThumbnailOverlayRenderer?.content
          ?.musicPlayButtonRenderer?.playNavigationEndpoint?.watchEndpoint
          ?.watchEndpointMusicSupportedConfigs?.watchEndpointMusicConfig ||
        r.navigationEndpoint?.watchEndpoint?.watchEndpointMusicSupportedConfigs
          ?.watchEndpointMusicConfig;

      const isSong = watchCfg?.musicVideoType === "MUSIC_VIDEO_TYPE_ATV";
      if (!isSong) {
        continue;
      }

      const title =
        r.flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs?.[0]?.text?.trim() ||
        "";

      const col1Runs: any[] =
        r.flexColumns?.[1]?.musicResponsiveListItemFlexColumnRenderer?.text
          ?.runs || [];
      const col2Runs: any[] =
        r.flexColumns?.[2]?.musicResponsiveListItemFlexColumnRenderer?.text
          ?.runs || [];

      const { author, authorId, artists, albumTitle, albumId } =
        extractArtistsAndAlbum(col1Runs, col2Runs);

      const durationStr =
        r.fixedColumns?.[0]?.musicResponsiveListItemFixedColumnRenderer?.text?.runs?.[0]?.text?.trim() ||
        "";

      const thumbs =
        r.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails ||
        r.thumbnailRenderer?.musicThumbnailRenderer?.thumbnail?.thumbnails;
      const thumbUrl = thumbs?.[thumbs.length - 1]?.url || thumbs?.[0]?.url;
      const thumbnailId = extractThumbnailId(thumbUrl) || videoId;

      tracks.push({
        id: videoId,
        meta: {
          title,
          author,
          authorId,
          artists,
          albumTitle,
          albumId,
          thumbnailId,
          durationStr,
        },
      });
    }

    return { tracks, playlistThumbnailId };
  } catch (err: any) {
    console.warn(`  Warning fetching tracks for ${playlistId}: ${err.message}`);
    return { tracks: [] };
  }
}

/**
 * Concurrency helper with throttling
 */
async function mapConcurrent<T, R>(
  items: T[],
  fn: (item: T) => Promise<R>,
  concurrency = 2,
  delayMs = 150,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let idx = 0;

  async function worker() {
    while (idx < items.length) {
      const cur = idx++;
      if (delayMs > 0) {
        await new Promise((r) => setTimeout(r, delayMs));
      }
      results[cur] = await fn(items[cur]);
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    () => worker(),
  );
  await Promise.all(workers);
  return results;
}

export function loadGlobalTracks(): Record<string, NormalizedTrack> {
  const tracksPath = resolve(process.cwd(), "public/data/tracks.json");
  if (existsSync(tracksPath)) {
    try {
      const content = readFileSync(tracksPath, "utf-8");
      return JSON.parse(content);
    } catch {
      return {};
    }
  }
  return {};
}

export function saveGlobalTracks(
  tracks: Record<string, NormalizedTrack>,
): void {
  const outDir = resolve(process.cwd(), "public/data");
  mkdirSync(outDir, { recursive: true });
  const tracksPath = resolve(outDir, "tracks.json");
  writeFileSync(tracksPath, JSON.stringify(tracks, null, 2), "utf-8");
}

export function loadMoodsIndex(): MoodMeta[] {
  const indexFile = resolve(process.cwd(), "public/data/moods.json");
  if (existsSync(indexFile)) {
    try {
      return JSON.parse(readFileSync(indexFile, "utf-8"));
    } catch {
      return [];
    }
  }
  return [];
}

export function saveMoodsIndex(index: MoodMeta[]): void {
  const outDir = resolve(process.cwd(), "public/data");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    resolve(outDir, "moods.json"),
    JSON.stringify(index, null, 2),
    "utf-8",
  );
}

export interface ScrapeResult {
  catalog: MoodCatalog;
  tracksDict: Record<string, NormalizedTrack>;
}

export async function scrapeMood(
  moodSlug: string,
  moodMeta?: { title: string; params: string },
  existingTracks?: Record<string, NormalizedTrack>,
): Promise<ScrapeResult> {
  const slug = moodSlug.toLowerCase();
  let info = moodMeta || KNOWN_MOODS[slug];

  if (!info) {
    const discovered = await discoverMoods();
    const found = discovered.find((m) => m.slug === slug);
    if (found) {
      info = { title: found.title, params: found.params };
    } else {
      throw new Error(`Unknown mood: ${moodSlug}`);
    }
  }

  console.log(`\n======================================================`);
  console.log(`  Scraping Mood: ${info.title} (${slug})`);
  console.log(`======================================================`);

  const categoryJson = await innertubeBrowse(
    "FEmusic_moods_and_genres_category",
    info.params,
  );

  const sections =
    categoryJson?.contents?.singleColumnBrowseResultsRenderer?.tabs?.[0]
      ?.tabRenderer?.content?.sectionListRenderer?.contents || [];

  const playlistMap = new Map<string, CuratedPlaylist>();
  const trackRefMap = new Map<
    string,
    { appearances: number; shelves: string[] }
  >();
  const tracksDict: Record<string, NormalizedTrack> =
    existingTracks || loadGlobalTracks();
  const shelfStats = new Map<
    string,
    { playlistCount: number; songCount: number; thumbnailId?: string }
  >();

  let moodThumbnailId = "";

  for (let sIdx = 0; sIdx < sections.length; sIdx++) {
    const sec = sections[sIdx];
    const shelf = sec.musicCarouselShelfRenderer || sec.gridRenderer;
    if (!shelf) continue;

    const header =
      shelf.header?.musicCarouselShelfBasicHeaderRenderer ||
      shelf.header?.gridHeaderRenderer;
    const shelfTitle = header?.title?.runs?.[0]?.text?.trim();
    if (!shelfTitle) continue;

    const lower = shelfTitle.toLowerCase();
    if (["songs", "music videos", "videos", "albums"].includes(lower)) continue;

    const moreBtn =
      header?.moreContentButton?.buttonRenderer?.navigationEndpoint
        ?.browseEndpoint;

    console.log(`\n[Shelf ${sIdx + 1}/${sections.length}] "${shelfTitle}"`);
    console.log(`  Has More Button: ${!!moreBtn}`);

    const communityPlaylistIds: string[] = [];

    if (moreBtn?.params) {
      try {
        const moreJson = await innertubeBrowse(
          moreBtn.browseId || "FEmusic_moods_and_genres_category",
          moreBtn.params,
        );
        const moreSections =
          moreJson?.contents?.singleColumnBrowseResultsRenderer?.tabs?.[0]
            ?.tabRenderer?.content?.sectionListRenderer?.contents || [];

        for (const mSec of moreSections) {
          const mGrid = mSec.gridRenderer;
          const mShelf = mSec.musicCarouselShelfRenderer;
          const target = mGrid || mShelf;
          const subTitle =
            target?.header?.gridHeaderRenderer?.title?.runs?.[0]?.text?.trim() ||
            target?.header?.musicCarouselShelfBasicHeaderRenderer?.title?.runs?.[0]?.text?.trim() ||
            "";

          const items = target?.items || target?.contents || [];

          for (const it of items) {
            const r = it.musicTwoRowItemRenderer;
            if (!r) continue;

            const pTitle =
              r.title?.runs?.[0]?.text?.trim() || "Untitled Playlist";
            const sub = r.subtitle?.runs
              ?.map((x: any) => x.text)
              .join("")
              .trim();
            const rawNav =
              r.navigationEndpoint?.watchPlaylistEndpoint?.playlistId ||
              r.navigationEndpoint?.browseEndpoint?.browseId ||
              r.menu?.menuRenderer?.items?.find(
                (i: any) =>
                  i?.menuNavigationItemRenderer?.navigationEndpoint
                    ?.watchPlaylistEndpoint,
              )?.menuNavigationItemRenderer?.navigationEndpoint
                ?.watchPlaylistEndpoint?.playlistId;

            if (!rawNav) continue;

            const thumbs =
              r.thumbnailRenderer?.musicThumbnailRenderer?.thumbnail
                ?.thumbnails ||
              r.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails;
            const thumbUrl =
              thumbs?.[thumbs.length - 1]?.url || thumbs?.[0]?.url;
            const thumbId = extractThumbnailId(thumbUrl);

            if (rawNav.includes("RDCLAK5uy_")) {
              const pid = rawNav.replace(/^VL/, "");
              if (!moodThumbnailId && thumbId) moodThumbnailId = thumbId;

              const location: MoodLocation = {
                mood: slug,
                shelf: shelfTitle,
              };

              if (!playlistMap.has(pid)) {
                playlistMap.set(pid, {
                  playlistId: pid,
                  playlistTitle: pTitle,
                  thumbnailId: thumbId,
                  subtitle: sub,
                  appearances: 1,
                  shelves: [shelfTitle],
                  locations: [location],
                });
              } else {
                const ex = playlistMap.get(pid)!;
                ex.appearances += 1;
                if (!ex.shelves.includes(shelfTitle))
                  ex.shelves.push(shelfTitle);
                if (!ex.locations.some((l) => l.shelf === shelfTitle)) {
                  ex.locations.push(location);
                }
              }
            } else if (rawNav.startsWith("PL") || rawNav.startsWith("VLPL")) {
              const cleanCommunityId = rawNav.replace(/^VL/, "");
              if (!communityPlaylistIds.includes(cleanCommunityId)) {
                communityPlaylistIds.push(cleanCommunityId);
              }
            }
          }
        }
      } catch (mErr: any) {
        console.warn(
          `  Warning fetching more for "${shelfTitle}": ${mErr.message}`,
        );
      }
    }

    // Also collect any curated playlists present on the initial shelf carousel
    const shelfItems = shelf.contents || shelf.items || [];
    for (const it of shelfItems) {
      const r = it.musicTwoRowItemRenderer;
      if (!r) continue;
      const pTitle = r.title?.runs?.[0]?.text?.trim() || "";
      const rawNav =
        r.navigationEndpoint?.watchPlaylistEndpoint?.playlistId ||
        r.navigationEndpoint?.browseEndpoint?.browseId;
      if (!rawNav || !rawNav.includes("RDCLAK5uy_")) continue;

      const pid = rawNav.replace(/^VL/, "");
      const thumbs =
        r.thumbnailRenderer?.musicThumbnailRenderer?.thumbnail?.thumbnails ||
        r.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails;
      const thumbUrl = thumbs?.[thumbs.length - 1]?.url || thumbs?.[0]?.url;
      const thumbId = extractThumbnailId(thumbUrl);
      if (!moodThumbnailId && thumbId) moodThumbnailId = thumbId;

      const location: MoodLocation = {
        mood: slug,
        shelf: shelfTitle,
      };

      if (!playlistMap.has(pid)) {
        playlistMap.set(pid, {
          playlistId: pid,
          playlistTitle: pTitle,
          thumbnailId: thumbId,
          subtitle: r.subtitle?.runs
            ?.map((x: any) => x.text)
            .join("")
            .trim(),
          appearances: 1,
          shelves: [shelfTitle],
          locations: [location],
        });
      } else {
        const ex = playlistMap.get(pid)!;
        if (!ex.shelves.includes(shelfTitle)) {
          ex.appearances += 1;
          ex.shelves.push(shelfTitle);
          ex.locations.push(location);
        }
      }
    }

    console.log(`  Community playlists found: ${communityPlaylistIds.length}`);

    // Harvest ATV tracks from top community playlists (sample 5 playlists per shelf)
    const communitySample = communityPlaylistIds.slice(0, 5);
    let shelfSongsHarvested = 0;

    // Concurrently fetch playlists with limit 2 and 150ms sleep
    const playlistResults = await mapConcurrent(
      communitySample,
      async (cPid) => fetchPlaylistTracks(cPid),
      2,
      150,
    );

    for (const res of playlistResults) {
      if (!shelfStats.has(shelfTitle)) {
        shelfStats.set(shelfTitle, {
          playlistCount: 0,
          songCount: 0,
          thumbnailId: res.playlistThumbnailId,
        });
      }

      for (const track of res.tracks) {
        shelfSongsHarvested++;
        tracksDict[track.id] = track.meta;

        if (!trackRefMap.has(track.id)) {
          trackRefMap.set(track.id, {
            appearances: 1,
            shelves: [shelfTitle],
          });
        } else {
          const ex = trackRefMap.get(track.id)!;
          ex.appearances += 1;
          if (!ex.shelves.includes(shelfTitle)) {
            ex.shelves.push(shelfTitle);
          }
        }
      }
    }

    const curStat = shelfStats.get(shelfTitle) || {
      playlistCount: 0,
      songCount: 0,
    };
    curStat.songCount += shelfSongsHarvested;
    const shelfPlaylistsCount = Array.from(playlistMap.values()).filter((p) =>
      p.shelves.includes(shelfTitle),
    ).length;
    curStat.playlistCount = shelfPlaylistsCount;
    shelfStats.set(shelfTitle, curStat);

    console.log(
      `  Shelf "${shelfTitle}" summary: ${shelfPlaylistsCount} curated playlists, ${shelfSongsHarvested} harvested ATV tracks`,
    );
  }

  // Sort track references by appearances descending
  const sortedTrackRefs: TrackRef[] = Array.from(trackRefMap.entries())
    .map(([id, info]) => ({
      id,
      rank: 0,
      appearances: info.appearances,
      shelves: info.shelves,
    }))
    .sort((a, b) => b.appearances - a.appearances);

  sortedTrackRefs.forEach((t, idx) => {
    t.rank = idx + 1;
  });

  // Sort curated playlists by appearances descending
  const sortedPlaylists = Array.from(playlistMap.values()).sort(
    (a, b) => b.appearances - a.appearances,
  );

  const shelves: ShelfInfo[] = Array.from(shelfStats.entries()).map(
    ([title, stat]) => ({
      title,
      playlistCount: stat.playlistCount,
      songCount: stat.songCount,
      thumbnailId: stat.thumbnailId,
    }),
  );

  const catalog: MoodCatalog = {
    moodSlug: slug,
    moodTitle: info.title,
    thumbnailId: moodThumbnailId || sortedPlaylists[0]?.thumbnailId || "",
    scrapedAt: new Date().toISOString(),
    shelves,
    playlists: sortedPlaylists,
    trackRefs: sortedTrackRefs,
  };

  return { catalog, tracksDict };
}

export function saveMoodData(result: ScrapeResult): void {
  const { catalog, tracksDict } = result;
  const mood = catalog.moodSlug;

  const outDir = resolve(process.cwd(), "public/data");
  const moodsOutDir = resolve(outDir, "moods");
  mkdirSync(moodsOutDir, { recursive: true });

  // 1. Save normalized tracks dictionary
  saveGlobalTracks(tracksDict);

  // 2. Save mood catalog (with trackRefs)
  const moodFile = resolve(moodsOutDir, `${mood}.json`);
  writeFileSync(moodFile, JSON.stringify(catalog, null, 2), "utf-8");

  // If chill, mirror to public/data/chill.json
  if (mood === "chill") {
    writeFileSync(
      resolve(outDir, "chill.json"),
      JSON.stringify(catalog, null, 2),
      "utf-8",
    );
  }

  // 3. Update moods index in public/data/moods.json
  const existingIndex = loadMoodsIndex();
  const meta: MoodMeta = {
    slug: mood,
    title: catalog.moodTitle,
    thumbnailId: catalog.thumbnailId,
    shelfCount: catalog.shelves.length,
    playlistCount: catalog.playlists.length,
    trackCount: catalog.trackRefs.length,
  };

  const idx = existingIndex.findIndex((m) => m.slug === mood);
  if (idx >= 0) {
    existingIndex[idx] = meta;
  } else {
    existingIndex.push(meta);
  }

  saveMoodsIndex(existingIndex);

  console.log(`\nSaved data for "${catalog.moodTitle}":`);
  console.log(`  - Mood Catalog: ${moodFile}`);
  console.log(
    `  - Tracks Dictionary: ${resolve(outDir, "tracks.json")} (${Object.keys(tracksDict).length} total tracks)`,
  );
  console.log(
    `  - Moods Index: ${resolve(outDir, "moods.json")} (${existingIndex.length} moods indexed)`,
  );
}

async function main() {
  const moodArg = (process.argv[2] || "chill").toLowerCase();
  const result = await scrapeMood(moodArg);

  console.log(`\n======================================================`);
  console.log(`  Scraping complete for ${result.catalog.moodTitle}!`);
  console.log(`  Curated Playlists: ${result.catalog.playlists.length}`);
  console.log(`  ATV Track References: ${result.catalog.trackRefs.length}`);
  console.log(`  Shelves: ${result.catalog.shelves.length}`);
  console.log(`======================================================`);

  saveMoodData(result);
}

if (import.meta.main) {
  main().catch((err) => {
    console.error("Fatal scraping error:", err);
    process.exit(1);
  });
}
