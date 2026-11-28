<script lang="ts">
    import type { ShelfInfo, MoodMeta } from "./types";

    interface Props {
        isOpen: boolean;
        activeMoodSlug: string;
        moodTitle: string;
        availableMoods: MoodMeta[];
        shelves: ShelfInfo[];
        activeShelf: string | null;
        onSelectMood: (moodSlug: string) => void;
        onSelect: (shelfTitle: string | null) => void;
        onClose: () => void;
    }

    let {
        isOpen,
        activeMoodSlug,
        moodTitle,
        availableMoods = [],
        shelves = [],
        activeShelf,
        onSelectMood,
        onSelect,
        onClose,
    }: Props = $props();

    function handleKeydown(e: KeyboardEvent) {
        if (e.key === "Escape") {
            onClose();
        }
    }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if isOpen}
    <div
        class="modal-backdrop"
        onclick={onClose}
        onkeydown={(e) => (e.key === "Enter" || e.key === " ") && onClose()}
        role="button"
        tabindex="0"
        aria-label="Close modal overlay"
    >
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <div
            class="modal-panel"
            onclick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            tabindex="-1"
            aria-labelledby="shelf-modal-title"
        >
            <div class="modal-header">
                <div>
                    <span class="modal-eyebrow">
                        Explore &bull; {availableMoods.length} Moods
                    </span>
                    <h3 id="shelf-modal-title" class="modal-title">
                        {moodTitle} Shelves
                    </h3>
                </div>
                <button
                    class="close-btn"
                    onclick={onClose}
                    aria-label="Close modal"
                >
                    &times;
                </button>
            </div>

            <!-- Mood Selector Chips: Wraps down to next line (No horizontal scroll) -->
            {#if availableMoods.length > 1}
                <div class="mood-chips-section">
                    <span class="chips-eyebrow">Select Mood</span>
                    <div class="mood-chips-wrap">
                        {#each availableMoods as mood}
                            <button
                                type="button"
                                class="mood-chip {activeMoodSlug === mood.slug
                                    ? 'active'
                                    : ''}"
                                onclick={() => onSelectMood(mood.slug)}
                                title="{mood.title} ({mood.shelfCount} shelves)"
                            >
                                {mood.title}
                            </button>
                        {/each}
                    </div>
                </div>
            {/if}

            <div class="shelf-list">
                <button
                    class="shelf-item {!activeShelf ? 'active' : ''}"
                    onclick={() => {
                        onSelect(null);
                        onClose();
                    }}
                >
                    <div class="shelf-info">
                        <span class="shelf-name">All {moodTitle} Shelves</span>
                        <span class="shelf-counts">
                            Combined aggregated pool &bull; All shelves
                        </span>
                    </div>
                    {#if !activeShelf}
                        <span class="check-icon">&#10003;</span>
                    {/if}
                </button>

                {#each shelves as shelf}
                    <button
                        class="shelf-item {activeShelf === shelf.title
                            ? 'active'
                            : ''}"
                        onclick={() => {
                            onSelect(shelf.title);
                            onClose();
                        }}
                    >
                        <div class="shelf-info">
                            <span class="shelf-name">{shelf.title}</span>
                            <span class="shelf-counts">
                                {shelf.playlistCount} curated playlists &bull; {shelf.songCount}
                                ATV tracks
                            </span>
                        </div>
                        {#if activeShelf === shelf.title}
                            <span class="check-icon">&#10003;</span>
                        {/if}
                    </button>
                {/each}
            </div>
        </div>
    </div>
{/if}

<style>
    .modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 50;
        background: rgba(0, 0, 0, 0.78);
        backdrop-filter: blur(10px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: clamp(0.5rem, 2dvh, 1.5rem) clamp(0.5rem, 2dvw, 1.5rem);
        width: 100dvw;
        height: 100dvh;
        max-width: 100dvw;
        max-height: 100dvh;
        box-sizing: border-box;
        overflow: hidden;
        animation: fadeIn 0.18s ease-out;
    }

    @keyframes fadeIn {
        from {
            opacity: 0;
        }
        to {
            opacity: 1;
        }
    }

    .modal-panel {
        background: #14151a;
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 10px;
        width: min(520px, calc(100dvw - 1.5rem));
        max-width: calc(100dvw - 1.5rem);
        max-height: min(84dvh, 680px);
        height: auto;
        display: flex;
        flex-direction: column;
        box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.85);
        overflow: hidden;
        animation: scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        box-sizing: border-box;
    }

    @keyframes scaleIn {
        from {
            transform: scale(0.96);
            opacity: 0;
        }
        to {
            transform: scale(1);
            opacity: 1;
        }
    }

    .modal-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        padding: clamp(0.85rem, 1.8dvh, 1.25rem) clamp(0.85rem, 2dvw, 1.25rem)
            clamp(0.65rem, 1.2dvh, 0.85rem);
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        flex-shrink: 0;
    }

    .modal-eyebrow {
        font-size: 0.7rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #c084fc;
    }

    .modal-title {
        margin: 0.15rem 0 0 0;
        font-size: clamp(1.15rem, 3dvw, 1.35rem);
        font-weight: 800;
        color: #ffffff;
        letter-spacing: -0.015em;
    }

    .close-btn {
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.1);
        color: #f1f5f9;
        font-size: 1.4rem;
        line-height: 1;
        width: 32px;
        height: 32px;
        border-radius: 6px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition:
            background 0.15s,
            color 0.15s;
        flex-shrink: 0;
    }

    .close-btn:hover {
        background: rgba(255, 255, 255, 0.18);
        color: #ffffff;
    }

    /* Mood Chips Section: Wrapping to next line naturally without horizontal scroll */
    .mood-chips-section {
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
        padding: clamp(0.45rem, 1dvh, 0.65rem) clamp(0.75rem, 2dvw, 1.25rem);
        background: rgba(255, 255, 255, 0.02);
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        flex-shrink: 0;
        box-sizing: border-box;
    }

    .chips-eyebrow {
        font-size: 0.65rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.07em;
        color: #94a3b8;
    }

    .mood-chips-wrap {
        display: flex;
        flex-wrap: wrap; /* Naturally collapses/wraps down to next line */
        gap: clamp(0.2rem, 0.7dvh, 0.35rem);
        width: 100%;
    }

    .mood-chip {
        font-size: clamp(0.68rem, 1.4dvh, 0.76rem);
        font-weight: 700;
        color: #94a3b8;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 9999px;
        padding: clamp(0.18rem, 0.5dvh, 0.28rem) clamp(0.5rem, 1.2dvw, 0.65rem);
        cursor: pointer;
        transition: all 0.15s ease;
        white-space: nowrap;
        line-height: 1.2;
    }

    .mood-chip:hover {
        color: #f1f5f9;
        background: rgba(255, 255, 255, 0.1);
        border-color: rgba(255, 255, 255, 0.2);
    }

    .mood-chip.active {
        color: #ffffff;
        background: rgba(192, 132, 252, 0.25);
        border-color: rgba(192, 132, 252, 0.6);
        box-shadow: 0 0 10px rgba(192, 132, 252, 0.2);
    }

    .shelf-list {
        padding: clamp(0.4rem, 1dvh, 0.65rem);
        overflow-y: auto;
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
    }

    .shelf-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: clamp(0.55rem, 1.2dvh, 0.75rem) clamp(0.65rem, 2dvw, 0.9rem);
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 6px;
        cursor: pointer;
        text-align: left;
        transition:
            background 0.15s,
            border-color 0.15s,
            transform 0.15s;
        width: 100%;
        box-sizing: border-box;
    }

    .shelf-item:hover {
        background: rgba(255, 255, 255, 0.09);
        border-color: rgba(255, 255, 255, 0.2);
        transform: translateX(2px);
    }

    .shelf-item.active {
        background: rgba(168, 85, 247, 0.2);
        border-color: rgba(168, 85, 247, 0.5);
    }

    .shelf-info {
        display: flex;
        flex-direction: column;
        gap: 0.15rem;
        min-width: 0;
        flex: 1;
    }

    .shelf-name {
        font-size: clamp(0.84rem, 2dvw, 0.92rem);
        font-weight: 700;
        color: #ffffff;
        letter-spacing: -0.01em;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .shelf-counts {
        font-size: clamp(0.68rem, 1.6dvw, 0.75rem);
        font-weight: 500;
        color: #cbd5e1;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .check-icon {
        font-size: 1rem;
        font-weight: 800;
        color: #c084fc;
        margin-left: 0.6rem;
        flex-shrink: 0;
    }
</style>
