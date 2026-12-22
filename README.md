# Greek Gods: The Big Three (Minecraft Bedrock Add-on — v1.5.0)

A Minecraft Bedrock Edition add-on (targeting **1.21.90 – 1.26.71+**, stable `@minecraft/server` `2.0.0` & `@minecraft/server-ui` `2.0.0` — **no experimental toggles required**) adding **Zeus**, **Poseidon**, and **Hades** as live power-casting God NPCs, a floating **Mount Olympus** sanctuary in the clouds, a weighted blessing & trial-unlock progression system, Creative God/Tier & XP pickers, and **12 undroppable custom move items**.

## What's New in v1.5.0
- **Mount Olympus Sky Sanctuary (Y=200)**:
  - Builds lag-free above the clouds via `system.runJob` + `BlockVolume` / `fillBlocks` with a sculpted cloud island, grand quartz/gold acropolis, fluted colonnade, south golden archway with braziers, four laurel groves, and an open sky-oculus beacon beam.
  - **Three Dedicated Sanctuaries with Resident God NPCs**:
    - **North — Zeus's Sky Dais**: Elevated gold & quartz dais with lightning rods and braziers.
    - **West — Poseidon's Tidal Sanctuary**: Sunken prismarine pool with glowing sea lantern floor and aqua throne.
    - **East — Hades's Underworld Alcove**: Blackstone, obsidian & crying obsidian dais with soul campfires and soul lanterns.
    - Resident gods stay tethered near their thrones so they never wander off the clouds.
  - **Travel, Return & Safe Sky-Diving**: Summon or visit Olympus and return to Earth from the **Oracle menu** or `/greek:olympus` & `/greek:return`. Jumping off the clouds grants automatic **Slow Falling**, and Creative players can relocate/rebuild Olympus via `/greek:olympus_rebuild` or the Oracle menu.

## Highlights from v1.1.0–v1.4.0
- **Unique & Rarest Zeus (v1.4.0)**: Only 1 player per world can hold Zeus (`10%` roll vs `45%` Poseidon / `45%` Hades; `50/50` when claimed), with Creative transfer confirmation and clean multiplayer manifests.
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
- `/greek:olympus` — Summon Mount Olympus in the clouds and teleport there
- `/greek:return` — Return from Mount Olympus to your previous location
- `/greek:olympus_rebuild` — Rebuild Mount Olympus above your current location (Creative mode only)

## Installation
1. **iPad Download Page**: https://moblockz.github.io/greek-gods-bedrock-addon/
2. **Standalone `.mcpack` files**: Import both `dist/greek_gods_mod.2_BP.mcpack` and `dist/greek_gods_mod.2_RP.mcpack`, then enable both on your world.
3. **Combined `.mcaddon`**: Double-click/tap `dist/greek_gods_mod.2.mcaddon` to import both packs in one step.
4. **Dev folder sync (Windows)**: Run `powershell -ExecutionPolicy Bypass -File .\scripts\install-to-bedrock.ps1`
5. **Rebuild & validate**: Run `powershell -ExecutionPolicy Bypass -File .\scripts\build-mcaddon.ps1`
