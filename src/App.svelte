<script lang="ts">
    import { onMount } from "svelte";
    import type {
        CuratedPlaylist,
        ATVTrack,
        MoodCatalog,
        MoodMeta,
        NormalizedTrack,
        TrackRef,
    } from "./lib/types";
    import MoodCard from "./lib/MoodCard.svelte";
    import PlaylistCard from "./lib/PlaylistCard.svelte";
    import SongCard from "./lib/SongCard.svelte";
    import DiceCard from "./lib/DiceCard.svelte";
    import ShelfSelectorModal from "./lib/ShelfSelectorModal.svelte";

    let availableMoods = $state<MoodMeta[]>([]);
    let tracksDict = $state<Record<string, NormalizedTrack>>({});
    let catalog = $state<MoodCatalog | null>(null);
    let activeMoodSlug = $state<string>("chill");
    let activeShelf = $state<string | null>(null);
    let currentPlaylist = $state<CuratedPlaylist | null>(null);
    let currentSong = $state<ATVTrack | null>(null);
    let isRolling = $state<boolean>(false);
    let isShelfModalOpen = $state<boolean>(false);
    let loading = $state<boolean>(true);
    let error = $state<string | null>(null);

    // In-memory cache for mood catalogs to avoid redundant network requests
    const catalogsCache = new Map<string, MoodCatalog>();

    function resolveTrack(ref: TrackRef): ATVTrack {
        const meta = tracksDict[ref.id] || {
            title: "Unknown Song",
            author: "Unknown Artist",
            thumbnailId: ref.id,
        };
        return {
            id: ref.id,
            title: meta.title,
            author: meta.author,
            authorId: meta.authorId,
            artists: meta.artists,
            albumTitle: meta.albumTitle,
            albumId: meta.albumId,
            thumbnailId: meta.thumbnailId || ref.id,
            durationStr: meta.durationStr,
            appearances: ref.appearances,
            shelves: ref.shelves,
            rank: ref.rank,
        };
    }

    // Top 4 most appearing playlists for the Mood square 2x2 collage
    let topMoodThumbnails = $derived.by(() => {
        if (!catalog || !catalog.playlists) return [];
        return catalog.playlists.slice(0, 4).map((p) => p.thumbnailId);
    });

    // All active tracks resolved for the active mood
    let activeTracks = $derived.by(() => {
        if (!catalog) return [];
        if (catalog.trackRefs && catalog.trackRefs.length > 0) {
            return catalog.trackRefs.map(resolveTrack);
        }
        if (catalog.tracks && catalog.tracks.length > 0) {
            return catalog.tracks;
        }
        return [];
    });

    // Available playlists filtered by active shelf
    let filteredPlaylists = $derived.by(() => {
        if (!catalog) return [];
        if (!activeShelf) return catalog.playlists;
        return catalog.playlists.filter((p) =>
            p.shelves.includes(activeShelf!),
        );
    });

    // Available tracks filtered by active shelf
    let filteredTracks = $derived.by(() => {
        if (!catalog) return [];
        if (!activeShelf) return activeTracks;
        return activeTracks.filter((t) => t.shelves.includes(activeShelf!));
    });

    function pickRandomItem<T>(arr: T[]): T | null {
        if (!arr || arr.length === 0) return null;
        const index = Math.floor(Math.random() * arr.length);
        return arr[index];
    }

    async function loadMoodCatalog(slug: string): Promise<MoodCatalog> {
        if (catalogsCache.has(slug)) {
            return catalogsCache.get(slug)!;
        }
        const res = await fetch(`./data/moods/${slug}.json`);
        if (!res.ok) {
            throw new Error(
                `Failed to load mood catalog "${slug}": HTTP ${res.status}`,
            );
        }
        const data: MoodCatalog = await res.json();
        catalogsCache.set(slug, data);
        return data;
    }

    async function switchMood(slug: string) {
        if (activeMoodSlug === slug && catalog) return;
        try {
            loading = true;
            activeMoodSlug = slug;
            activeShelf = null;
            const data = await loadMoodCatalog(slug);
            catalog = data;

            currentPlaylist = pickRandomItem(data.playlists) || null;
            const resolved = (data.trackRefs || []).map(resolveTrack);
            currentSong = pickRandomItem(resolved) || null;
        } catch (err: any) {
            console.error(err);
            error = err.message || `Error loading mood data for ${slug}`;
        } finally {
            loading = false;
        }
    }

    async function reroll() {
        if (isRolling) return;
        isRolling = true;

        try {
            // Dice rerolls across all available moods in public/data/moods.json
            let targetSlug = activeMoodSlug;
            if (availableMoods.length > 1) {
                const otherMoods = availableMoods.filter(
                    (m) => m.slug !== activeMoodSlug,
                );
                const chosen = pickRandomItem(
                    otherMoods.length > 0 ? otherMoods : availableMoods,
                );
                if (chosen) targetSlug = chosen.slug;
            }

            let targetCatalog = catalog;
            if (targetSlug !== activeMoodSlug || !targetCatalog) {
                targetCatalog = await loadMoodCatalog(targetSlug);
                activeMoodSlug = targetSlug;
                catalog = targetCatalog;
                activeShelf = null;
            }

            setTimeout(() => {
                const pPool =
                    activeShelf && targetCatalog
                        ? targetCatalog.playlists.filter((p) =>
                              p.shelves.includes(activeShelf!),
                          )
                        : targetCatalog?.playlists || [];

                const allResolved = (targetCatalog?.trackRefs || []).map(
                    resolveTrack,
                );
                const sPool = activeShelf
                    ? allResolved.filter((t) =>
                          t.shelves.includes(activeShelf!),
                      )
                    : allResolved;

                currentPlaylist = pickRandomItem(
                    pPool.length > 0 ? pPool : targetCatalog?.playlists || [],
                );
                currentSong = pickRandomItem(sPool) || null;
                isRolling = false;
            }, 300);
        } catch (err: any) {
            console.error("Reroll error:", err);
            isRolling = false;
        }
    }

    function handleSelectShelf(shelf: string | null) {
        activeShelf = shelf;
        const pPool =
            shelf && catalog
                ? catalog.playlists.filter((p) => p.shelves.includes(shelf))
                : catalog?.playlists || [];
        const sPool = shelf ? filteredTracks : activeTracks;

        currentPlaylist = pickRandomItem(
            pPool.length > 0 ? pPool : catalog?.playlists || [],
        );
        currentSong = pickRandomItem(sPool) || null;
    }

    onMount(async () => {
        try {
            loading = true;

            // 1. Fetch available moods index
            const moodsRes = await fetch("./data/moods.json");
            if (moodsRes.ok) {
                availableMoods = await moodsRes.json();
            }

            // 2. Fetch normalized tracks database
            const tracksRes = await fetch("./data/tracks.json");
            if (tracksRes.ok) {
                tracksDict = await tracksRes.json();
            }

            // 3. Determine initial mood randomly from all available moods
            const initialMood = pickRandomItem(availableMoods);
            const initialSlug = initialMood?.slug || "chill";
            activeMoodSlug = initialSlug;

            // 4. Fetch initial mood catalog
            const data = await loadMoodCatalog(initialSlug);
            catalog = data;

            currentPlaylist = data.playlists?.[0] || null;
            const resolved = (data.trackRefs || []).map(resolveTrack);
            currentSong = pickRandomItem(resolved) || null;
        } catch (err: any) {
            console.error(err);
            error = err.message || "Error loading discovery data";
        } finally {
            loading = false;
        }
    });
</script>

<main class="page-container">
    <header class="app-header">
        <div class="header-content">
            <div class="logo-area">
                <h1 class="logo-title">Repeer</h1>
                <p class="logo-subtitle">
                    Minimalist Discovery at the Palm of Your Hand
                </p>
            </div>
            {#if catalog}
                <div
                    class="status-badge"
                    title="{catalog.playlists.length} playlists, {catalog
                        .trackRefs?.length ||
                        catalog.tracks?.length ||
                        0} ATV tracks across {availableMoods.length} moods"
                >
                    <span class="pulse-dot"></span>
                    <span>
                        {catalog.moodTitle} &bull; {catalog.shelves.length} Shelves
                    </span>
                </div>
            {/if}
        </div>
    </header>

    {#if loading && !catalog}
        <div class="center-state">
            <div class="spinner"></div>
            <p class="loading-text">Loading discovery catalog...</p>
        </div>
    {:else if error && !catalog}
        <div class="center-state error-state">
            <p class="error-msg">{error}</p>
            <button class="retry-btn" onclick={() => window.location.reload()}>
                Retry
            </button>
        </div>
    {:else if catalog}
        <div class="grid-wrapper">
            <div class="grid-2x2" class:no-song={!currentSong}>
                <!-- 1. Mood Square with 4-Playlist Grid Collage -->
                <MoodCard
                    moodTitle={catalog.moodTitle}
                    thumbnailId={catalog.thumbnailId}
                    topThumbnails={topMoodThumbnails}
                    {activeShelf}
                    totalShelves={catalog.shelves.length}
                    onClick={() => (isShelfModalOpen = true)}
                />

                <!-- 2. Playlist Square -->
                <PlaylistCard playlist={currentPlaylist} />

                <!-- 3. Song Square (Hidden when currentSong is null) -->
                {#if currentSong}
                    <SongCard song={currentSong} />
                {/if}

                <!-- 4. Dice Square -->
                <DiceCard {isRolling} onRoll={reroll} />
            </div>

            <div class="info-bar">
                <p class="instruction">
                    Click any card to listen on <span class="accent-link">
                        ytify
                    </span> &bull; Click Mood to change shelf &bull; Click Dice to
                    roll
                </p>
            </div>
        </div>
    {/if}

    <footer class="app-footer">
        <p>
            Powered by community-harvested ATV tracks &bull; Hosted on GitHub
            Pages &bull; Redirects to <a
                href="https://ytify.pp.ua"
                target="_blank"
                rel="noopener noreferrer"
            >
                ytify.pp.ua
            </a>
        </p>
    </footer>
</main>

{#if catalog}
    <ShelfSelectorModal
        isOpen={isShelfModalOpen}
        {activeMoodSlug}
        moodTitle={catalog.moodTitle}
        {availableMoods}
        shelves={catalog.shelves}
        {activeShelf}
        onSelectMood={switchMood}
        onSelect={handleSelectShelf}
        onClose={() => (isShelfModalOpen = false)}
    />
{/if}

<style>
    .page-container {
        width: 100dvw;
        max-width: 100dvw;
        height: 100dvh;
        max-height: 100dvh;
        margin: 0 auto;
        padding: clamp(0.35rem, 1.2dvh, 0.85rem) clamp(0.5rem, 2dvw, 1rem);
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        align-items: center;
        overflow: hidden; /* Avoid any form of page scrolling */
        box-sizing: border-box;
    }

    .app-header {
        width: 100%;
        max-width: min(
            860px,
            calc(
                min(35dvh, calc((100dvw - 2.5rem) / 2)) * 2 +
                    clamp(0.35rem, 1dvh, 0.65rem)
            )
        );
        margin-bottom: clamp(0.15rem, 0.6dvh, 0.45rem);
        flex-shrink: 0;
    }

    .header-content {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: nowrap;
        gap: 0.5rem;
    }

    .logo-area {
        display: flex;
        flex-direction: column;
        min-width: 0;
    }

    .logo-title {
        font-size: clamp(1.25rem, 3.2dvh, 1.75rem);
        font-weight: 800;
        letter-spacing: -0.04em;
        background: linear-gradient(135deg, #ffffff 30%, #a855f7 100%);
        background-clip: text;
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        line-height: 1.1;
    }

    .logo-subtitle {
        font-size: clamp(0.65rem, 1.5dvh, 0.78rem);
        color: #94a3b8;
        font-weight: 500;
        margin-top: 0.15rem;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .status-badge {
        display: flex;
        align-items: center;
        gap: 0.4rem;
        padding: 0.25rem 0.6rem;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 20px;
        font-size: clamp(0.62rem, 1.4dvh, 0.72rem);
        font-weight: 600;
        color: #cbd5e1;
        white-space: nowrap;
        flex-shrink: 0;
    }

    .pulse-dot {
        width: 7px;
        height: 7px;
        background: #22c55e;
        border-radius: 50%;
        box-shadow: 0 0 8px #22c55e;
        animation: pulse 2s infinite;
    }

    @keyframes pulse {
        0%,
        100% {
            opacity: 1;
            transform: scale(1);
        }
        50% {
            opacity: 0.4;
            transform: scale(0.85);
        }
    }

    .grid-wrapper {
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        flex: 1;
        min-height: 0;
        width: 100%;
        overflow: hidden; /* Avoid any form of scrolling */
    }

    .grid-2x2 {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, auto));
        grid-template-rows: repeat(2, minmax(0, auto));
        gap: clamp(0.35rem, 1dvh, 0.65rem);
        justify-content: center;
        align-content: center;
        margin: auto;
        overflow: hidden; /* Avoid any form of scrolling */
    }

    /* When Song square is hidden, Dice card spans full width */
    .grid-2x2.no-song {
        grid-template-columns: repeat(2, minmax(0, auto));
        grid-template-rows: auto auto;
    }

    .grid-2x2.no-song :global(.dice-card) {
        grid-column: span 2;
        height: min(35dvh, calc((100dvw - 2.5rem) / 2));
        width: calc(
            min(35dvh, calc((100dvw - 2.5rem) / 2)) * 2 +
                clamp(0.35rem, 1dvh, 0.65rem)
        );
        aspect-ratio: auto;
    }

    .info-bar {
        text-align: center;
        padding: clamp(0.1rem, 0.35dvh, 0.25rem);
        flex-shrink: 0;
        width: 100%;
    }

    .instruction {
        font-size: clamp(0.62rem, 1.4dvh, 0.74rem);
        color: #64748b;
        font-weight: 500;
        margin: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .accent-link {
        color: #38bdf8;
        font-weight: 600;
    }

    .app-footer {
        text-align: center;
        padding: clamp(0.1rem, 0.4dvh, 0.3rem) 0;
        font-size: clamp(0.6rem, 1.3dvh, 0.68rem);
        color: #475569;
        flex-shrink: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        width: 100%;
    }

    .app-footer a {
        color: #94a3b8;
        text-decoration: underline;
        text-underline-offset: 2px;
    }

    .app-footer a:hover {
        color: #f1f5f9;
    }

    .center-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 50vh;
        gap: 1rem;
    }

    .spinner {
        width: 36px;
        height: 36px;
        border: 3px solid rgba(255, 255, 255, 0.1);
        border-top-color: #a855f7;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
        to {
            transform: rotate(360deg);
        }
    }

    .loading-text {
        font-size: 0.9rem;
        color: #94a3b8;
        font-weight: 500;
    }

    .error-msg {
        color: #f87171;
        font-size: 0.95rem;
    }

    .retry-btn {
        padding: 0.5rem 1.25rem;
        background: #27272a;
        color: #f1f5f9;
        border: 1px solid rgba(255, 255, 255, 0.15);
        border-radius: 6px;
        font-size: 0.85rem;
        font-weight: 600;
        cursor: pointer;
    }

    .retry-btn:hover {
        background: #3f3f46;
    }

    @media (max-width: 480px) {
        .page-container {
            padding: clamp(0.25rem, 0.8dvh, 0.65rem)
                clamp(0.35rem, 1.5dvw, 0.6rem);
        }

        .header-content {
            gap: 0.35rem;
        }

        .status-badge {
            font-size: 0.62rem;
            padding: 0.15rem 0.45rem;
        }
    }
</style>
