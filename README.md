# Greek Gods: The Big Three (Minecraft Bedrock Add-on — v1.2.0)

A Minecraft Bedrock Edition add-on (targeting **1.21.90 – 1.26.71+**, stable `@minecraft/server` `2.0.0` & `@minecraft/server-ui` `2.0.0` — **no experimental toggles required**) adding **Zeus**, **Poseidon**, and **Hades** as live power-casting God NPCs, a rolled blessing & trial-unlock progression system, Creative God/Tier & XP pickers, and **12 undroppable custom move items**.

## What's New in v1.2.0
- **Undroppable Mod Items**: The Oracle of Olympus and all 12 move items are locked with `ItemLockMode.inventory` and `keepOnDeath = true` (rearrange freely in your hotbar, but can't drop, craft away, or lose them on death).
- **Lethal Tempest Wrath Storm**: Unleashes **5 devastating storm waves** over ~4.5s (20-block radius) that strike every other player and non-protected entity with lightning while granting the caster full immunity (**Resistance V + Fire Resistance**).
- **XP-Level Scaling on Lightning**:
  - **Small Storm**: `6 + round(XP * 0.5)` (`6` at Lv 0 → `31` at Lv 50)
  - **Master Bolt**: `12 + round(XP * 1.2)` direct (`12` → `72`) / `8 + round(XP * 0.7)` splash (`8` → `43`)
  - **Tempest Wrath**: `25 + XP * 2` per bolt (`25` → `125`/bolt across 5 waves!)
  - Live XP level and damage readout shown in the ActionBar when holding Zeus lightning moves.
- **Creative XP Level Picker (0–50)**: Open the Oracle menu in Creative mode or run `/greek:xp` to drag a slider from level `0` to `50`.

## Earlier Highlights (v1.1.0)
- **12 Dedicated Move Items** (sceptre removed) with unique 16×16 pixel-art icons and live cooldown HUD.
- **Creative God & Tier Picker**: Choose Zeus, Poseidon, or Hades and pick Rare (2 moves), Full (3 moves), or Full + Trial Mastered (all 4 moves) via the Oracle or `/greek:choose`.
- **Huge Tidal Surge & Upgraded FX**: Poseidon's **Tidal Surge** is a towering 13-block-long, 5-block-wide rolling ocean wave with temporary self-cleaning water crest blocks.

## Abilities & Move Items

| God | Base (Rare & Full) | Full Tier | Tier 4 (God Trial Locked) |
| --- | --- | --- | --- |
| **Zeus** | Small Storm (XP-scaled), Skyward Leap | Tempest Wrath (lethal 5-wave storm, XP-scaled!) | **Master Bolt** (aimed beam, XP-scaled!) |
| **Poseidon** | Tidal Surge (massive rolling wave!), Abyssal Dash | Earthshaker Slam | **Maelstrom Vortex** (towering waterspout) |
| **Hades** | Soul Wisp, Shadow Step | Legion of the Dead | **Underworld Rift** (Tartarus soul-fire fissure) |

### Commands
- `/greek:kit` — Give Oracle of Olympus & restore unlocked move items
- `/greek:menu` — Open the Oracle of Olympus menu
- `/greek:choose` — Choose any god & tier directly (Creative mode only)
- `/greek:xp` — Set XP level from 0 to 50 to boost lightning (Creative mode only)
- `/greek:roll` — Roll a random Big Three blessing
- `/greek:summon` — Summon a random Big Three God NPC nearby
- `/greek:reset` — Clear your current blessing and move items

## Recipe (Crafting Table, Shapeless)
- **Oracle of Olympus**: `Gold Ingot` + `Lapis Lazuli` + `Feather`

## Installation
1. **iPad Download Page**: https://ty-robb.github.io/greek-gods-bedrock-addon/
2. **Standalone `.mcpack` files**: Import both `dist/greek_gods_mod.2_BP.mcpack` and `dist/greek_gods_mod.2_RP.mcpack`, then enable both on your world.
3. **Combined `.mcaddon`**: Double-click/tap `dist/greek_gods_mod.2.mcaddon` to import both packs in one step.
4. **Dev folder sync (Windows)**: Run `powershell -ExecutionPolicy Bypass -File .\scripts\install-to-bedrock.ps1`
5. **Rebuild & validate**: Run `powershell -ExecutionPolicy Bypass -File .\scripts\build-mcaddon.ps1`
