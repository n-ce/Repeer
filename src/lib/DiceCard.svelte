<script lang="ts">
    interface Props {
        isRolling: boolean;
        onRoll: () => void;
    }

    let { isRolling, onRoll }: Props = $props();

    let rollValue = $state(4);
    let internalSpin = $state(false);

    function handleClick() {
        if (isRolling || internalSpin) return;
        internalSpin = true;
        rollValue = Math.floor(Math.random() * 6) + 1;
        onRoll();
        setTimeout(() => {
            internalSpin = false;
        }, 600);
    }
</script>

<div
    role="button"
    tabindex="0"
    class="square-card dice-card {internalSpin || isRolling ? 'rolling' : ''}"
    onclick={handleClick}
    onkeydown={(e) => (e.key === "Enter" || e.key === " ") && handleClick()}
    title="Click to roll / randomize!"
>
    <div class="dice-bg-glow"></div>

    <!-- Pinned Top-Left Category Badge Covering Corner -->
    <span class="category-badge dice-badge">DICE</span>

    <!-- Top-Right Roll Hint -->
    <div class="top-right-meta">
        <span class="roll-hint">Roll Dice</span>
    </div>

    <div class="dice-stage">
        <div class="dice-box {internalSpin || isRolling ? 'animating' : ''}">
            <div class="dice-face face-pips pips-{rollValue}">
                {#each Array(rollValue) as _, i}
                    <span class="pip pip-{i + 1}"></span>
                {/each}
            </div>
        </div>
    </div>

    <div class="card-content">
        <h2 class="card-title">Reroll Everything</h2>
        <p class="card-action-hint">Tap to shuffle mood, playlist & song</p>
    </div>
</div>

<style>
    .dice-card {
        background: radial-gradient(
            circle at 50% 35%,
            #2a1b4e 0%,
            #110d21 65%,
            #08060f 100%
        );
        justify-content: space-between;
    }

    .dice-card:hover {
        box-shadow: 0 14px 32px -8px rgba(234, 88, 12, 0.45);
        border-color: rgba(249, 115, 22, 0.5);
    }

    .dice-card:focus-visible {
        outline: 2px solid #f97316;
    }

    .dice-bg-glow {
        position: absolute;
        inset: 0;
        background: radial-gradient(
            circle at 50% 45%,
            rgba(249, 115, 22, 0.18),
            transparent 70%
        );
        pointer-events: none;
    }

    .roll-hint {
        font-size: clamp(0.55rem, 1.3dvh, 0.65rem);
        font-weight: 700;
        padding: 0.12rem clamp(0.35rem, 0.8dvw, 0.5rem);
        border-radius: 9999px;
        background: rgba(0, 0, 0, 0.65);
        color: #fdba74;
        border: 1px solid rgba(249, 115, 22, 0.3);
        letter-spacing: 0.02em;
        white-space: nowrap;
    }

    .dice-stage {
        position: relative;
        z-index: 2;
        display: flex;
        justify-content: center;
        align-items: center;
        flex: 1;
        margin: 0;
        perspective: 600px;
    }

    .dice-box {
        width: clamp(40px, 8.5dvh, 60px);
        height: clamp(40px, 8.5dvh, 60px);
        background: linear-gradient(135deg, #ffffff 0%, #e2e8f0 100%);
        border-radius: clamp(7px, 1.6dvh, 11px);
        box-shadow:
            0 10px 20px -3px rgba(0, 0, 0, 0.65),
            inset 0 2px 4px rgba(255, 255, 255, 0.9),
            inset 0 -3px 6px rgba(0, 0, 0, 0.25);
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.2s ease;
    }

    .dice-card:hover .dice-box {
        transform: rotate(8deg) scale(1.05);
    }

    .dice-box.animating {
        animation: rollDice 0.6s cubic-bezier(0.2, 0.8, 0.3, 1.2) forwards;
    }

    @keyframes rollDice {
        0% {
            transform: rotate(0deg) scale(1);
        }
        30% {
            transform: rotate(180deg) scale(0.85);
        }
        70% {
            transform: rotate(340deg) scale(1.15);
        }
        100% {
            transform: rotate(360deg) scale(1);
        }
    }

    .dice-face {
        width: clamp(30px, 6.5dvh, 44px);
        height: clamp(30px, 6.5dvh, 44px);
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        grid-template-rows: repeat(3, 1fr);
        align-items: center;
        justify-items: center;
    }

    .pip {
        width: clamp(5px, 1.1dvh, 7.5px);
        height: clamp(5px, 1.1dvh, 7.5px);
        background: #0f172a;
        border-radius: 50%;
        box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.5);
    }

    .pips-1 .pip-1 {
        grid-column: 2;
        grid-row: 2;
    }
    .pips-2 .pip-1 {
        grid-column: 1;
        grid-row: 1;
    }
    .pips-2 .pip-2 {
        grid-column: 3;
        grid-row: 3;
    }
    .pips-3 .pip-1 {
        grid-column: 1;
        grid-row: 1;
    }
    .pips-3 .pip-2 {
        grid-column: 2;
        grid-row: 2;
    }
    .pips-3 .pip-3 {
        grid-column: 3;
        grid-row: 3;
    }
    .pips-4 .pip-1 {
        grid-column: 1;
        grid-row: 1;
    }
    .pips-4 .pip-2 {
        grid-column: 3;
        grid-row: 1;
    }
    .pips-4 .pip-3 {
        grid-column: 1;
        grid-row: 3;
    }
    .pips-4 .pip-4 {
        grid-column: 3;
        grid-row: 3;
    }
    .pips-5 .pip-1 {
        grid-column: 1;
        grid-row: 1;
    }
    .pips-5 .pip-2 {
        grid-column: 3;
        grid-row: 1;
    }
    .pips-5 .pip-3 {
        grid-column: 2;
        grid-row: 2;
    }
    .pips-5 .pip-4 {
        grid-column: 1;
        grid-row: 3;
    }
    .pips-5 .pip-5 {
        grid-column: 3;
        grid-row: 3;
    }
    .pips-6 .pip-1 {
        grid-column: 1;
        grid-row: 1;
    }
    .pips-6 .pip-2 {
        grid-column: 3;
        grid-row: 1;
    }
    .pips-6 .pip-3 {
        grid-column: 1;
        grid-row: 2;
    }
    .pips-6 .pip-4 {
        grid-column: 3;
        grid-row: 2;
    }
    .pips-6 .pip-5 {
        grid-column: 1;
        grid-row: 3;
    }
    .pips-6 .pip-6 {
        grid-column: 3;
        grid-row: 3;
    }
</style>
