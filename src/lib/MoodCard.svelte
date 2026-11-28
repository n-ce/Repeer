<script lang="ts">
    import { getThumbnailUrl } from "./utils";

    interface Props {
        moodTitle: string;
        thumbnailId?: string;
        topThumbnails?: string[];
        activeShelf: string | null;
        totalShelves: number;
        onClick: () => void;
    }

    let {
        moodTitle,
        thumbnailId,
        topThumbnails = [],
        activeShelf,
        totalShelves,
        onClick,
    }: Props = $props();

    let collageThumbs = $derived.by(() => {
        if (topThumbnails && topThumbnails.length >= 4) {
            return topThumbnails.slice(0, 4);
        }
        return [];
    });

    let singleThumb = $derived(
        thumbnailId
            ? getThumbnailUrl(thumbnailId)
            : topThumbnails[0]
              ? getThumbnailUrl(topThumbnails[0])
              : "",
    );
</script>

<div
    role="button"
    tabindex="0"
    class="square-card mood-card"
    onclick={onClick}
    onkeydown={(e) => (e.key === "Enter" || e.key === " ") && onClick()}
    title="Click to select a shelf"
>
    <!-- Background: 4-Grid Thumbnail Collage or Single Cover -->
    {#if collageThumbs.length === 4}
        <div class="mood-collage-bg">
            {#each collageThumbs as thumb}
                <img
                    src={getThumbnailUrl(thumb)}
                    alt=""
                    class="collage-cell"
                    crossorigin="anonymous"
                />
            {/each}
        </div>
    {:else if singleThumb}
        <img
            src={singleThumb}
            alt={moodTitle}
            class="card-bg"
            crossorigin="anonymous"
        />
    {/if}

    <div class="card-overlay"></div>

    <!-- Pinned Top-Left Category Badge Covering Corner -->
    <span class="category-badge mood-badge">MOOD</span>

    <!-- Top-Right Shelves Indicator -->
    <div class="top-right-meta">
        <span class="sub-pill">
            {activeShelf ? activeShelf : `${totalShelves} shelves`}
        </span>
    </div>

    <div class="card-content">
        <h2 class="card-title card-title-lg">{moodTitle}</h2>
        <p class="card-action-hint">
            {#if activeShelf}
                Filter: <span class="highlight">{activeShelf}</span> (click to change)
            {:else}
                Click to explore shelves &rarr;
            {/if}
        </p>
    </div>
</div>

<style>
    .highlight {
        color: #f472b6;
        font-weight: 700;
    }
</style>
