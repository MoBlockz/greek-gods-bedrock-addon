# Greek Gods: The Big Three (Minecraft Bedrock Add-on)

A Minecraft Bedrock Edition add-on (targeting **1.21.90 – 1.26.71+**, stable `@minecraft/server` `2.0.0` & `@minecraft/server-ui` `2.0.0` — **no experimental toggles required**) adding **Zeus**, **Poseidon**, and **Hades** as live power-casting God NPCs plus a rolled blessing & trial-unlock progression system for players.

## Features

- **The Big Three God NPCs** (`greek_gods:zeus`, `greek_gods:poseidon`, `greek_gods:hades`) plus Hades's loyal **Underworld Shade** (`greek_gods:underworld_shade`)
  - Custom 64×64 pixel-art skins, humanoid geometry, walk/look/idle animations, and colored spawn eggs.
  - Rare natural biome spawns (mountains for Zeus, beaches for Poseidon, nether/mesa for Hades), or summon anytime via the Oracle menu or `/greek:summon`.
  - NPCs emit divine particles, regenerate health, retaliate if struck, and actively cast their signature elemental powers at nearby hostile monsters.
- **Roll & Unlock System**
  - **Oracle of Olympus** (`greek_gods:olympus_oracle`): Right-click to roll a random Big Three god (1/3 each):
    - **Rare Blessing (70%)**: Unlocks the god's 2 base abilities immediately. Ascend to **Full Blessing** by casting abilities 5 times (Mastery) OR presenting a Sacred Offering to your God NPC.
    - **Full Blessing (30%)**: Immediately unlocks Tiers 1–3 (Base + Full powers).
    - **Tier 4 Signature Power (Interaction-Locked)**: Locked even on Full rolls until you interact with your God NPC and complete their live 3-stage elemental trial (or present their signature tribute), then claim the power from the God!
  - **Divine Conduit** (`greek_gods:divine_conduit`): Right-click to cast the selected ability; **Sneak + Right-click** to cycle unlocked abilities; shows a live ActionBar HUD while held.

## Abilities

| God | Base (Rare & Full) | Full Tier | Tier 4 (God Trial Locked) |
| --- | --- | --- | --- |
| **Zeus** | Small Storm, Skyward Leap | Tempest Wrath | **Master Bolt** (aimed lightning beam!) |
| **Poseidon** | Tidal Surge, Abyssal Dash | Earthshaker Slam | **Maelstrom Vortex** (swirling whirlpool) |
| **Hades** | Soul Wisp, Shadow Step | Legion of the Dead | **Underworld Rift** (Tartarus soul-fire fissure) |

### Passive Blessings
- **Zeus**: Jump Boost & fall protection (Slow Falling).
- **Poseidon**: Water Breathing & Speed II in water/rain.
- **Hades**: Fire Resistance & Night Vision.

### God NPC Offerings & Tributes
- **Zeus**: Ascend Offering: `3 Gold Ingots` or `1 Lightning Rod` | Trial Tribute: `1 Lightning Rod`
- **Poseidon**: Ascend Offering: `3 Raw Cod`, `2 Prismarine Shards`, or `1 Water Bucket` | Trial Tribute: `1 Heart of the Sea` or `1 Prismarine Shard`
- **Hades**: Ascend Offering: `4 Bones` or `3 Gold Ingots` | Trial Tribute: `1 Obsidian` or `4 Bones`

## Commands
- `/greek:kit` — Give Oracle of Olympus & Divine Conduit
- `/greek:menu` — Open the Oracle menu
- `/greek:roll` — Roll a random Big Three blessing
- `/greek:summon` — Summon a random Big Three God NPC nearby
- `/greek:reset` — Clear your current blessing

## Recipes (Crafting Table, Shapeless)
- **Oracle of Olympus**: `Gold Ingot` + `Lapis Lazuli` + `Feather`
- **Divine Conduit**: `Gold Ingot` + `Stick` + `Amethyst Shard`

## Installation
1. **Easy import (`.mcaddon`)**: Double-click `dist/GreekGodsBigThree.mcaddon` to import both packs in one step. Enable both the Behavior Pack and Resource Pack on your world.
2. **Standalone `.mcpack` files**: Import both `dist/GreekGodsBigThree_BP.mcpack` (Behavior Pack) and `dist/GreekGodsBigThree_RP.mcpack` (Resource Pack), then enable both on your world.
3. **Dev folder sync (Windows)**: Run:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\install-to-bedrock.ps1
   ```
4. **Rebuild & validate**: Run:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\build-mcaddon.ps1
   ```
