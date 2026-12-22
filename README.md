# Greek Gods: The Big Three (Minecraft Bedrock Add-on — v1.3.0)

A Minecraft Bedrock Edition add-on (targeting **1.21.90 – 1.26.71+**, stable `@minecraft/server` `2.0.0` & `@minecraft/server-ui` `2.0.0` — **no experimental toggles required**) adding **Zeus**, **Poseidon**, and **Hades** as live power-casting God NPCs, a rolled blessing & trial-unlock progression system, Creative God/Tier & XP pickers, and **12 undroppable custom move items**.

## What's New in v1.3.0
- **Redesigned Big Three God Skins** matching your reference images (64×64 with 3D overlay layers):
  - **Zeus**: Bronzed muscular torso, shaggy silver-white hair & beard, cyan-white glowing eyes, diagonal white-and-gold checkered sash, golden belt w/ cyan buckle gem, ornate gold pauldron & bracers w/ cyan gems on left arm, gold cuff on right arm, white Olympian leggings w/ sky-blue stripes & gold bands, and dark brown sandals.
  - **Poseidon**: Sun-bronzed chest, windswept silver-grey hair & long flowing beard, pure-white glowing eyes, jade-emerald sleeves w/ bare bronzed shoulders & hands, and swirling diagonal turquoise/ocean-blue/deep-navy/seafoam water vortex legs.
  - **Hades**: Pale bone 3-prong spiked crown, jet-black shadow hair, ashen grey spectral skull face w/ 4 dark hollow void eyes, dark oxblood shoulder mantle w/ gold clasp & hanging sash, tattered pale ash V-shroud down the back, asymmetric sleeves, gold right armband, obsidian gauntlets w/ silver wrist studs, and charcoal robes w/ maroon inner slit & gold right-hip trim.

## Highlights from v1.1.0–v1.2.0
- **Undroppable Mod Items**: Oracle of Olympus + all 12 move items locked with `ItemLockMode.inventory` and `keepOnDeath = true`.
- **Lethal Tempest Wrath Storm**: 5 storm waves over ~4.5s (20-block radius) that kill any other player or non-protected entity while keeping the caster immune (**Resistance V + Fire Resistance**).
- **XP-Level Scaling on Lightning**: Small Storm (`6 + round(XP * 0.5)`), Master Bolt (`12 + round(XP * 1.2)` direct / `8 + round(XP * 0.7)` splash), Tempest Wrath (`25 + XP * 2` per bolt).
- **Creative Pickers**: Choose God & Tier (`/greek:choose`) and XP Level 0–50 (`/greek:xp`) directly from the Oracle menu in Creative mode.
- **12 Dedicated Move Items & Huge Tidal Surge**: Sceptre removed; Poseidon's **Tidal Surge** is a 13-block-long, 5-block-wide rolling ocean wave with temporary self-cleaning water crest blocks.

### Commands
- `/greek:kit` — Give Oracle of Olympus & restore unlocked move items
- `/greek:menu` — Open the Oracle of Olympus menu
- `/greek:choose` — Choose any god & tier directly (Creative mode only)
- `/greek:xp` — Set XP level from 0 to 50 to boost lightning (Creative mode only)
- `/greek:roll` — Roll a random Big Three blessing
- `/greek:summon` — Summon a random Big Three God NPC nearby
- `/greek:reset` — Clear your current blessing and move items

## Installation
1. **iPad Download Page**: https://ty-robb.github.io/greek-gods-bedrock-addon/
2. **Standalone `.mcpack` files**: Import both `dist/greek_gods_mod.2_BP.mcpack` and `dist/greek_gods_mod.2_RP.mcpack`, then enable both on your world.
3. **Combined `.mcaddon`**: Double-click/tap `dist/greek_gods_mod.2.mcaddon` to import both packs in one step.
4. **Dev folder sync (Windows)**: Run `powershell -ExecutionPolicy Bypass -File .\scripts\install-to-bedrock.ps1`
5. **Rebuild & validate**: Run `powershell -ExecutionPolicy Bypass -File .\scripts\build-mcaddon.ps1`
