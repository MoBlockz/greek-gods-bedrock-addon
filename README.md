# Greek Gods: The Big Three (Minecraft Bedrock Add-on — v1.4.0)

A Minecraft Bedrock Edition add-on (targeting **1.21.90 – 1.26.71+**, stable `@minecraft/server` `2.0.0` & `@minecraft/server-ui` `2.0.0` — **no experimental toggles required**) adding **Zeus**, **Poseidon**, and **Hades** as live power-casting God NPCs, a weighted blessing & trial-unlock progression system, Creative God/Tier & XP pickers, and **12 undroppable custom move items**.

## What's New in v1.4.0
- **Unique & Rarest Zeus**:
  - **Only 1 player** in the world can hold **Zeus** at a time (persisted via world dynamic property and reconciled on join).
  - Weighted Oracle roll odds: **Zeus 10% (rarest)**, **Poseidon 45%**, **Hades 45%** (when Zeus is already held by another player, Zeus is locked out and rolls split **50% Poseidon / 50% Hades**).
  - World broadcasts announce when someone claims or relinquishes Zeus; Creative mode displays who holds Zeus and shows a confirmation prompt before transferring Zeus away from another player.
- **Cleaner Multiplayer Manifests & Loop Guards**: Removed `"product_type": "addon"` from both manifests and guarded periodic passive/lock loops against transient join/leave errors.

## Highlights from v1.1.0–v1.3.0
- **Reference-Based Big Three Skins (v1.3.0)**: Custom 64×64 skins with 3D overlays for Zeus, Poseidon, and Hades.
- **Undroppable Mod Items (v1.2.0)**: Oracle of Olympus + all 12 move items locked with `ItemLockMode.inventory` and `keepOnDeath = true`.
- **Lethal Tempest Wrath Storm (v1.2.0)**: 5 storm waves over ~4.5s (20-block radius) that kill any other player or non-protected entity while keeping the caster immune (**Resistance V + Fire Resistance**).
- **XP-Level Scaling on Lightning (v1.2.0)**: Small Storm (`6 + round(XP * 0.5)`), Master Bolt (`12 + round(XP * 1.2)` direct / `8 + round(XP * 0.7)` splash), Tempest Wrath (`25 + XP * 2` per bolt).
- **Creative Pickers & 12 Move Items**: Choose God & Tier (`/greek:choose`), XP Level 0–50 (`/greek:xp`), and huge self-cleaning 13×5 rolling **Tidal Surge** wave.

### Commands
- `/greek:kit` — Give Oracle of Olympus & restore unlocked move items
- `/greek:menu` — Open the Oracle of Olympus menu
- `/greek:choose` — Choose any god & tier directly (Creative mode only)
- `/greek:xp` — Set XP level from 0 to 50 to boost lightning (Creative mode only)
- `/greek:roll` — Roll a weighted Big Three blessing
- `/greek:summon` — Summon a random Big Three God NPC nearby
- `/greek:reset` — Clear your current blessing and move items

## Installation
1. **iPad Download Page**: https://ty-robb.github.io/greek-gods-bedrock-addon/
2. **Standalone `.mcpack` files**: Import both `dist/greek_gods_mod.2_BP.mcpack` and `dist/greek_gods_mod.2_RP.mcpack`, then enable both on your world.
3. **Combined `.mcaddon`**: Double-click/tap `dist/greek_gods_mod.2.mcaddon` to import both packs in one step.
4. **Dev folder sync (Windows)**: Run `powershell -ExecutionPolicy Bypass -File .\scripts\install-to-bedrock.ps1`
5. **Rebuild & validate**: Run `powershell -ExecutionPolicy Bypass -File .\scripts\build-mcaddon.ps1`
