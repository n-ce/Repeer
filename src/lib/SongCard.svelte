<script lang="ts">
    import type { ATVTrack } from "./types";
    import { getThumbnailUrl, getYtifySongUrl } from "./utils";

    interface Props {
        song: ATVTrack | null;
    }

    let { song }: Props = $props();

    let thumbUrl = $derived(song ? getThumbnailUrl(song.thumbnailId) : "");
    let ytifyUrl = $derived(song ? getYtifySongUrl(song.id) : "#");
</script>

<a
    href={ytifyUrl}
    target="_blank"
    rel="noopener noreferrer"
    class="square-card song-card"
    title={song ? `Play "${song.title}" on ytify` : "Song"}
>
    {#if thumbUrl}
        <img
            src={thumbUrl}
            alt={song?.title || "Song"}
            class="card-bg"
            crossorigin="anonymous"
        />
    {/if}
    <div class="card-overlay"></div>

    <!-- Pinned Top-Left Category Badge Covering Corner -->
    <span class="category-badge song-badge">SONG</span>

    <!-- Top-Right Responsive Collapsing Shelf Cluster -->
    {#if song?.shelves && song.shelves.length > 0}
        <div class="top-right-meta">
            <div class="shelves-cluster">
                <span class="shelf-pill primary-pill" title={song.shelves[0]}>
                    {song.shelves[0]}
                </span>
                {#if song.shelves.length > 1}
                    <span
                        class="shelf-pill extra-pill"
                        title={song.shelves.slice(1).join(", ")}
                    >
                        +{song.shelves.length - 1}
                    </span>
                {/if}
            </div>
        </div>
    {/if}

    <div class="card-content">
        <h2 class="card-title card-title-clamp">
            {song?.title || "Loading song..."}
        </h2>
        <p class="card-artist">{song?.author || "Unknown artist"}</p>

        {#if song?.albumTitle}
            <p class="card-album">{song.albumTitle}</p>
        {/if}

        <div class="card-meta">
            <div class="tags-cluster">
                {#if song?.rank}
                    <span class="rank-tag">#{song.rank}</span>
                {/if}
                {#if song?.durationStr}
                    <span class="duration-tag">{song.durationStr}</span>
                {/if}
                {#if song?.appearances && song.appearances > 1}
                    <span class="appearances-tag">
                        {song.appearances}p
                    </span>
                {/if}
            </div>
            <span class="redirect-arrow">ytify &nearr;</span>
        </div>
    </div>
</a>

<style>
    .song-card:hover {
        border-color: rgba(34, 197, 94, 0.45);
    }

    .rank-tag {
        font-size: clamp(0.6rem, 1.5dvw, 0.72rem);
        font-weight: 800;
        color: #4ade80;
        background: rgba(34, 197, 94, 0.16);
        border: 1px solid rgba(34, 197, 94, 0.3);
        padding: 0.12rem 0.4rem;
        border-radius: 4px;
        letter-spacing: 0.02em;
        white-space: nowrap;
    }

    .duration-tag,
    .appearances-tag {
        font-size: clamp(0.6rem, 1.5dvw, 0.72rem);
        font-weight: 600;
        color: #cbd5e1;
        background: rgba(0, 0, 0, 0.6);
        border: 1px solid rgba(255, 255, 255, 0.12);
        padding: 0.12rem 0.4rem;
        border-radius: 4px;
        white-space: nowrap;
    }
</style>
