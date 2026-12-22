# Greek Gods: The Big Three (Minecraft Bedrock Add-on — v1.1.0)

A Minecraft Bedrock Edition add-on (targeting **1.21.90 – 1.26.71+**, stable `@minecraft/server` `2.0.0` & `@minecraft/server-ui` `2.0.0` — **no experimental toggles required**) adding **Zeus**, **Poseidon**, and **Hades** as live power-casting God NPCs, a rolled blessing & trial-unlock progression system, Creative God & Tier selection, and **12 dedicated move items**.

## What's New in v1.1.0
- **12 Dedicated Move Items**: Replaced the old Divine Conduit sceptre with 12 individual move items (each with its own custom 16×16 icon and cooldown ActionBar HUD).
- **Creative God & Tier Chooser**: In Creative mode, open the Oracle of Olympus (or run `/greek:choose`) to pick **Zeus**, **Poseidon**, or **Hades** and choose **Rare (2 moves)**, **Full (3 moves)**, or **Full + Trial Mastered (all 4 moves)**. Creative players can also use any move item directly from the Creative inventory!
- **Huge Tidal Surge & Upgraded FX**: Poseidon's **Tidal Surge** is now a towering **13-block-long, 5-block-wide rolling ocean wave** with temporary self-cleaning water crest blocks, dense seafoam, roar shockwaves, and heavy knockback! Small Storm, Skyward Leap, Abyssal Dash, Earthshaker Slam, Maelstrom Vortex, Soul Wisp, and Shadow Step also got bigger visual effects.

## Features
- **The Big Three God NPCs** (`greek_gods:zeus`, `greek_gods:poseidon`, `greek_gods:hades`) plus Hades's loyal **Underworld Shade** (`greek_gods:underworld_shade`)
  - Custom 64×64 skins, humanoid geometry, walk/look/idle animations, spawn eggs, rare natural spawns, and `/greek:summon`.
  - NPCs emit ambient particles, regenerate health, retaliate if struck, and actively cast powers at nearby hostile monsters.
- **Roll & Unlock System**
  - **Oracle of Olympus** (`greek_gods:olympus_oracle`): Right-click to roll a random god (1/3 each):
    - **Rare Blessing (70%)**: 2 base move items immediately. Ascend to **Full** by casting 5 times or bringing a Sacred Offering to your God NPC.
    - **Full Blessing (30%)**: 3 move items immediately.
    - **Tier 4 Signature Move Item**: Locked even on Full rolls until you talk to your God NPC and complete their live 3-stage elemental trial (~8s) or present their signature tribute.
  - Your inventory automatically stays synced with your unlocked move items whenever you roll, pick in Creative, ascend, claim a trial move, or reset.

## Abilities & Move Items

| God | Base (Rare & Full) | Full Tier | Tier 4 (God Trial Locked) |
| --- | --- | --- | --- |
| **Zeus** | Small Storm, Skyward Leap | Tempest Wrath | **Master Bolt** (aimed lightning beam!) |
| **Poseidon** | Tidal Surge (massive rolling wave!), Abyssal Dash | Earthshaker Slam | **Maelstrom Vortex** (towering waterspout) |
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
- `/greek:kit` — Give Oracle of Olympus & restore unlocked move items
- `/greek:menu` — Open the Oracle of Olympus menu
- `/greek:choose` — Choose any god & tier directly (Creative mode only)
- `/greek:roll` — Roll a random Big Three blessing
- `/greek:summon` — Summon a random Big Three God NPC nearby
- `/greek:reset` — Clear your current blessing and move items

## Recipe (Crafting Table, Shapeless)
- **Oracle of Olympus**: `Gold Ingot` + `Lapis Lazuli` + `Feather`

## Installation
1. **iPad Download Page**: https://ty-robb.github.io/greek-gods-bedrock-addon/
2. **Standalone `.mcpack` files**: Import both `dist/GreekGodsBigThree_v1.1.0_BP.mcpack` and `dist/GreekGodsBigThree_v1.1.0_RP.mcpack`, then enable both on your world.
3. **Combined `.mcaddon`**: Double-click/tap `dist/GreekGodsBigThree_v1.1.0.mcaddon` to import both packs in one step.
4. **Dev folder sync (Windows)**: Run `powershell -ExecutionPolicy Bypass -File .\scripts\install-to-bedrock.ps1`
5. **Rebuild & validate**: Run `powershell -ExecutionPolicy Bypass -File .\scripts\build-mcaddon.ps1`
