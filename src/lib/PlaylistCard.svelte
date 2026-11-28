<script lang="ts">
    import type { CuratedPlaylist } from "./types";
    import { getThumbnailUrl, getYtifyPlaylistUrl } from "./utils";

    interface Props {
        playlist: CuratedPlaylist | null;
    }

    let { playlist }: Props = $props();

    let thumbUrl = $derived(
        playlist ? getThumbnailUrl(playlist.thumbnailId) : "",
    );
    let ytifyUrl = $derived(
        playlist ? getYtifyPlaylistUrl(playlist.playlistId) : "#",
    );
</script>

<a
    href={ytifyUrl}
    target="_blank"
    rel="noopener noreferrer"
    class="square-card playlist-card"
    title={playlist ? `Open "${playlist.playlistTitle}" on ytify` : "Playlist"}
>
    {#if thumbUrl}
        <img
            src={thumbUrl}
            alt={playlist?.playlistTitle || "Playlist"}
            class="card-bg"
            crossorigin="anonymous"
        />
    {/if}
    <div class="card-overlay"></div>

    <!-- Pinned Top-Left Category Badge Covering Corner -->
    <span class="category-badge playlist-badge">PLAYLIST</span>

    <!-- Top-Right Responsive Collapsing Shelf Cluster -->
    {#if playlist?.shelves && playlist.shelves.length > 0}
        <div class="top-right-meta">
            <div class="shelves-cluster">
                <span
                    class="shelf-pill primary-pill"
                    title={playlist.shelves[0]}
                >
                    {playlist.shelves[0]}
                </span>
                {#if playlist.shelves.length > 1}
                    <span
                        class="shelf-pill extra-pill"
                        title={playlist.shelves.slice(1).join(", ")}
                    >
                        +{playlist.shelves.length - 1}
                    </span>
                {/if}
            </div>
        </div>
    {/if}

    <div class="card-content">
        <h2 class="card-title card-title-clamp">
            {playlist?.playlistTitle || "Loading playlist..."}
        </h2>
        {#if playlist?.subtitle}
            <p class="card-subtitle">{playlist.subtitle}</p>
        {/if}
        <div class="card-meta">
            {#if playlist?.appearances && playlist.appearances > 1}
                <span class="appearances-tag">
                    {playlist.appearances} shelves
                </span>
            {/if}
            <span class="redirect-arrow">ytify &nearr;</span>
        </div>
    </div>
</a>

<style>
    .playlist-card:hover {
        border-color: rgba(56, 189, 248, 0.45);
    }

    .appearances-tag {
        font-size: clamp(0.62rem, 1.6dvw, 0.72rem);
        font-weight: 700;
        color: #38bdf8;
        background: rgba(56, 189, 248, 0.16);
        border: 1px solid rgba(56, 189, 248, 0.28);
        padding: 0.12rem 0.45rem;
        border-radius: 4px;
        letter-spacing: 0.02em;
        white-space: nowrap;
    }
</style>
