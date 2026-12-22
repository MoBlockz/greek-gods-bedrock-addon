import { BlockPermutation, BlockVolume, system, world } from "@minecraft/server";
import { GODS } from "./godsData.js";
import { isCreative } from "./playerState.js";
import { safePlaySound, safeSpawnParticle } from "./powers.js";

const OLYMPUS_LOC_KEY = "greek_gods:olympus_loc";
const RETURN_LOC_KEY = "greek_gods:return_loc";
const OLYMPUS_Y = 200;
const OLYMPUS_RESIDENT_TAG = "greek_gods:olympus_resident";

const THRONE_OFFSETS = {
  zeus: { dx: 0.5, dy: 3, dz: -11.5 },
  poseidon: { dx: -11.5, dy: 2, dz: 0.5 },
  hades: { dx: 11.5, dy: 2, dz: 0.5 }
};

const ARRIVAL_OFFSET = { dx: 0.5, dy: 1, dz: 20.5 };
const ARRIVAL_LOOK_OFFSET = { dx: 0.5, dy: 3, dz: -10 };

let isBuildingOlympus = false;
const permCache = new Map();

function isOverworldDim(dim) {
  return Boolean(dim && (dim.id === "minecraft:overworld" || dim.id === "overworld"));
}

function getOverworld() {
  return world.getDimension("overworld");
}

function resolveBlock(blockId) {
  if (permCache.has(blockId)) return permCache.get(blockId);
  try {
    const perm = BlockPermutation.resolve(blockId);
    permCache.set(blockId, perm);
    return perm;
  } catch {
    const fallback = BlockPermutation.resolve("minecraft:quartz_block");
    permCache.set(blockId, fallback);
    return fallback;
  }
}

function fillBox(dim, cx, cy, cz, x1, y1, z1, x2, y2, z2, blockId) {
  try {
    const minX = Math.min(x1, x2);
    const minY = Math.min(y1, y2);
    const minZ = Math.min(z1, z2);
    const maxX = Math.max(x1, x2);
    const maxY = Math.max(y1, y2);
    const maxZ = Math.max(z1, z2);
    const vol = new BlockVolume(
      { x: cx + minX, y: cy + minY, z: cz + minZ },
      { x: cx + maxX, y: cy + maxY, z: cz + maxZ }
    );
    dim.fillBlocks(vol, resolveBlock(blockId), { ignoreChunkBoundErrors: true });
  } catch {
    // Ignore unloaded chunk or transient block-placement errors.
  }
}

function setSingleBlock(dim, cx, cy, cz, dx, dy, dz, blockId) {
  fillBox(dim, cx, cy, cz, dx, dy, dz, dx, dy, dz, blockId);
}

function showOlympusTitle(player) {
  try {
    player.onScreenDisplay.setTitle("\u00a76\u00a7lMOUNT OLYMPUS", {
      subtitle: "\u00a77Sanctuary of the Big Three",
      fadeInDuration: 10,
      stayDuration: 50,
      fadeOutDuration: 20
    });
  } catch {
    // Ignore transient HUD errors.
  }
}

function saveReturnLocation(player) {
  try {
    const payload = {
      x: player.location.x,
      y: player.location.y,
      z: player.location.z,
      dimensionId: player.dimension.id
    };
    player.setDynamicProperty(RETURN_LOC_KEY, JSON.stringify(payload));
  } catch {
    // Ignore transient persistence errors.
  }
}

function getThroneWorldPos(loc, godId) {
  const offset = THRONE_OFFSETS[godId] ?? { dx: 0.5, dy: 1, dz: 0.5 };
  return {
    x: loc.x + offset.dx,
    y: loc.y + offset.dy,
    z: loc.z + offset.dz
  };
}

export function getOlympusLocation() {
  try {
    const raw = world.getDynamicProperty(OLYMPUS_LOC_KEY);
    if (typeof raw === "string" && raw.length > 0) {
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        parsed.built === true &&
        typeof parsed.x === "number" &&
        typeof parsed.y === "number" &&
        typeof parsed.z === "number"
      ) {
        return {
          x: Math.floor(parsed.x),
          y: Math.floor(parsed.y),
          z: Math.floor(parsed.z),
          built: true
        };
      }
    }
  } catch {
    // Ignore malformed dynamic property.
  }
  return null;
}

export function isPlayerAtOlympus(player) {
  const loc = getOlympusLocation();
  if (!loc || !player || !player.isValid) return false;
  if (!isOverworldDim(player.dimension)) return false;

  const dx = player.location.x - loc.x;
  const dz = player.location.z - loc.z;
  const hDist = Math.sqrt(dx * dx + dz * dz);
  return hDist <= 36 && player.location.y >= loc.y - 10;
}

export function ensureOlympusResidents(dimension, loc) {
  if (!dimension || !loc) return;
  const center = { x: loc.x + 0.5, y: loc.y + 2, z: loc.z + 0.5 };

  for (const godId of ["zeus", "poseidon", "hades"]) {
    const god = GODS[godId];
    if (!god) continue;

    let existing = [];
    try {
      existing = dimension.getEntities({
        type: god.entityId,
        location: center,
        maxDistance: 36,
        tags: [OLYMPUS_RESIDENT_TAG]
      });
    } catch {
      existing = [];
    }

    if (existing.length > 0) {
      for (const ent of existing) {
        if (ent.isValid && ent.nameTag !== god.displayTag) {
          ent.nameTag = god.displayTag;
        }
      }
      continue;
    }

    const pos = getThroneWorldPos(loc, godId);
    try {
      const entity = dimension.spawnEntity(god.entityId, pos);
      entity.nameTag = god.displayTag;
      entity.addTag(OLYMPUS_RESIDENT_TAG);
      entity.addTag(`greek_gods:resident_${godId}`);
      try {
        entity.teleport(pos, { facingLocation: center });
      } catch {
        // Ignore facing adjust failures.
      }
    } catch {
      // Ignore if chunks are still loading.
    }
  }
}

export function keepOlympusResidentOnThrone(entity, godId) {
  if (!entity || !entity.isValid) return;
  try {
    if (!entity.hasTag(OLYMPUS_RESIDENT_TAG)) return;
  } catch {
    return;
  }

  const loc = getOlympusLocation();
  if (!loc || !isOverworldDim(entity.dimension)) return;

  const home = getThroneWorldPos(loc, godId);
  const dx = entity.location.x - home.x;
  const dz = entity.location.z - home.z;
  const hDist = Math.sqrt(dx * dx + dz * dz);
  if (hDist > 8.5 || entity.location.y < loc.y - 1) {
    try {
      entity.teleport(home, {
        facingLocation: { x: loc.x + 0.5, y: loc.y + 2, z: loc.z + 0.5 }
      });
    } catch {
      // Ignore teleport failures.
    }
  }
}

function updateBuildProgress(initiator, percent, label) {
  if (!initiator || !initiator.isValid) return;
  try {
    initiator.onScreenDisplay.setActionBar(`\u00a76[Olympus]\u00a7r ${label} \u00a7e(${percent}%)`);
  } catch {
    // Ignore transient HUD errors.
  }
}

function* buildOlympusGenerator(dim, cx, cy, cz, initiator) {
  try {
    // Stage 1: Clear sky space in vertical slices.
    updateBuildProgress(initiator, 5, "Clearing the heavens...");
    for (let dy = 0; dy <= 22; dy += 4) {
      fillBox(dim, cx, cy, cz, -22, dy, -22, 22, Math.min(22, dy + 3), 24, "minecraft:air");
      yield;
    }

    // Stage 2: Sculpted floating cloud island beneath Olympus.
    updateBuildProgress(initiator, 20, "Shaping cloud island...");
    fillBox(dim, cx, cy, cz, -20, -1, -20, 20, -1, 21, "minecraft:white_concrete");
    fillBox(dim, cx, cy, cz, -22, -1, -14, -21, -1, 14, "minecraft:white_wool");
    fillBox(dim, cx, cy, cz, 21, -1, -14, 22, -1, 14, "minecraft:white_wool");
    fillBox(dim, cx, cy, cz, -14, -1, -22, 14, -1, -21, "minecraft:white_wool");
    fillBox(dim, cx, cy, cz, -14, -1, 22, 14, -1, 23, "minecraft:white_wool");
    yield;

    fillBox(dim, cx, cy, cz, -18, -2, -18, 18, -2, 19, "minecraft:white_wool");
    fillBox(dim, cx, cy, cz, -20, -2, -14, -19, -2, -10, "minecraft:snow");
    fillBox(dim, cx, cy, cz, -20, -2, 10, -19, -2, 14, "minecraft:snow");
    fillBox(dim, cx, cy, cz, 19, -2, -14, 20, -2, -10, "minecraft:snow");
    fillBox(dim, cx, cy, cz, 19, -2, 10, 20, -2, 14, "minecraft:snow");
    yield;

    fillBox(dim, cx, cy, cz, -15, -3, -15, 15, -3, 16, "minecraft:white_concrete");
    yield;
    fillBox(dim, cx, cy, cz, -11, -4, -11, 11, -4, 12, "minecraft:white_wool");
    yield;
    fillBox(dim, cx, cy, cz, -7, -5, -7, 7, -5, 8, "minecraft:snow");
    fillBox(dim, cx, cy, cz, -3, -6, -3, 3, -6, 4, "minecraft:white_wool");
    yield;

    // Stage 3: Grand Marble Acropolis Floor & Beacon Medallion.
    updateBuildProgress(initiator, 35, "Laying marble acropolis...");
    fillBox(dim, cx, cy, cz, -17, 0, -17, 17, 0, 17, "minecraft:smooth_quartz");
    fillBox(dim, cx, cy, cz, -17, 0, -17, 17, 0, -17, "minecraft:gold_block");
    fillBox(dim, cx, cy, cz, -17, 0, 17, 17, 0, 17, "minecraft:gold_block");
    fillBox(dim, cx, cy, cz, -17, 0, -17, -17, 0, 17, "minecraft:gold_block");
    fillBox(dim, cx, cy, cz, 17, 0, -17, 17, 0, 17, "minecraft:gold_block");
    fillBox(dim, cx, cy, cz, -14, 0, -14, 14, 0, 14, "minecraft:quartz_block");

    // North-South & East-West ceremonial walkways.
    fillBox(dim, cx, cy, cz, -2, 0, -14, 2, 0, 17, "minecraft:chiseled_quartz_block");
    fillBox(dim, cx, cy, cz, -1, 0, -14, 1, 0, 17, "minecraft:gold_block");
    fillBox(dim, cx, cy, cz, 0, 0, -14, 0, 0, 17, "minecraft:sea_lantern");

    fillBox(dim, cx, cy, cz, -14, 0, -2, 14, 0, 2, "minecraft:chiseled_quartz_block");
    fillBox(dim, cx, cy, cz, -14, 0, -1, 14, 0, 1, "minecraft:gold_block");
    fillBox(dim, cx, cy, cz, -14, 0, 0, 14, 0, 0, "minecraft:sea_lantern");

    // Center Beacon medallion (shines straight through the roof oculus).
    fillBox(dim, cx, cy, cz, -1, -1, -1, 1, -1, 1, "minecraft:gold_block");
    fillBox(dim, cx, cy, cz, -2, 0, -2, 2, 0, 2, "minecraft:gold_block");
    fillBox(dim, cx, cy, cz, -1, 0, -1, 1, 0, 1, "minecraft:sea_lantern");
    setSingleBlock(dim, cx, cy, cz, 0, 0, 0, "minecraft:beacon");

    // South Arrival Terrace.
    fillBox(dim, cx, cy, cz, -5, 0, 18, 5, 0, 22, "minecraft:smooth_quartz");
    fillBox(dim, cx, cy, cz, -5, 0, 18, -5, 0, 22, "minecraft:gold_block");
    fillBox(dim, cx, cy, cz, 5, 0, 18, 5, 0, 22, "minecraft:gold_block");
    fillBox(dim, cx, cy, cz, -5, 0, 22, 5, 0, 22, "minecraft:gold_block");
    fillBox(dim, cx, cy, cz, 0, 0, 18, 0, 0, 21, "minecraft:sea_lantern");
    yield;

    // Stage 4: South Golden Archway & Perimeter Colonnade.
    updateBuildProgress(initiator, 50, "Raising Olympian columns...");
    for (const sx of [-5, 5]) {
      setSingleBlock(dim, cx, cy, cz, sx, 1, 17, "minecraft:chiseled_quartz_block");
      fillBox(dim, cx, cy, cz, sx, 2, 17, sx, 8, 17, "minecraft:quartz_pillar");
      setSingleBlock(dim, cx, cy, cz, sx, 9, 17, "minecraft:chiseled_quartz_block");
      setSingleBlock(dim, cx, cy, cz, sx, 12, 17, "minecraft:campfire");
      setSingleBlock(dim, cx, cy, cz, sx, 1, 22, "minecraft:gold_block");
      setSingleBlock(dim, cx, cy, cz, sx, 2, 22, "minecraft:campfire");
    }
    fillBox(dim, cx, cy, cz, -5, 10, 17, 5, 10, 17, "minecraft:gold_block");
    fillBox(dim, cx, cy, cz, -6, 11, 17, 6, 11, 17, "minecraft:smooth_quartz");

    const columnCoords = [];
    for (const dz of [-15, -10, -5, 0, 5, 10, 15]) {
      columnCoords.push([-15, dz]);
      columnCoords.push([15, dz]);
    }
    for (const dx of [-10, -5, 5, 10]) {
      columnCoords.push([dx, -15]);
      columnCoords.push([dx, 15]);
    }
    columnCoords.push([0, -15]);

    for (let i = 0; i < columnCoords.length; i++) {
      const [colX, colZ] = columnCoords[i];
      setSingleBlock(dim, cx, cy, cz, colX, 1, colZ, "minecraft:chiseled_quartz_block");
      fillBox(dim, cx, cy, cz, colX, 2, colZ, colX, 8, colZ, "minecraft:quartz_pillar");
      setSingleBlock(dim, cx, cy, cz, colX, 9, colZ, "minecraft:chiseled_quartz_block");
      if (i % 2 === 0) {
        const lx = colX === -15 ? colX + 1 : colX === 15 ? colX - 1 : colX;
        const lz = colZ === -15 ? colZ + 1 : colZ === 15 ? colZ - 1 : colZ;
        setSingleBlock(dim, cx, cy, cz, lx, 1, lz, "minecraft:lantern");
      }
    }
    yield;

    // Outer low marble balustrade rails.
    fillBox(dim, cx, cy, cz, -16, 1, -16, -16, 1, -6, "minecraft:chiseled_quartz_block");
    fillBox(dim, cx, cy, cz, -16, 1, 6, -16, 1, 16, "minecraft:chiseled_quartz_block");
    fillBox(dim, cx, cy, cz, 16, 1, -16, 16, 1, -6, "minecraft:chiseled_quartz_block");
    fillBox(dim, cx, cy, cz, 16, 1, 6, 16, 1, 16, "minecraft:chiseled_quartz_block");
    fillBox(dim, cx, cy, cz, -16, 1, -16, 16, 1, -16, "minecraft:chiseled_quartz_block");
    fillBox(dim, cx, cy, cz, -16, 1, 16, -6, 1, 16, "minecraft:chiseled_quartz_block");
    fillBox(dim, cx, cy, cz, 6, 1, 16, 16, 1, 16, "minecraft:chiseled_quartz_block");
    yield;

    // Stage 5: Golden Architrave & Stepped Temple Roof with Open Sky Oculus.
    updateBuildProgress(initiator, 65, "Crowning the Parthenon roof...");
    fillBox(dim, cx, cy, cz, -16, 10, -16, 16, 10, 16, "minecraft:gold_block");
    fillBox(dim, cx, cy, cz, -14, 10, -14, 14, 10, 14, "minecraft:air");
    fillBox(dim, cx, cy, cz, -15, 10, -15, -15, 10, 15, "minecraft:sea_lantern");
    fillBox(dim, cx, cy, cz, 15, 10, -15, 15, 10, 15, "minecraft:sea_lantern");
    fillBox(dim, cx, cy, cz, -15, 10, -15, 15, 10, -15, "minecraft:sea_lantern");
    fillBox(dim, cx, cy, cz, -15, 10, 15, 15, 10, 15, "minecraft:sea_lantern");
    yield;

    fillBox(dim, cx, cy, cz, -16, 11, -16, 16, 11, 16, "minecraft:smooth_quartz");
    fillBox(dim, cx, cy, cz, -14, 12, -14, 14, 12, 14, "minecraft:quartz_block");
    fillBox(dim, cx, cy, cz, -11, 13, -11, 11, 13, 11, "minecraft:smooth_quartz");
    fillBox(dim, cx, cy, cz, -8, 14, -8, 8, 14, 8, "minecraft:gold_block");

    // Open Central Sky Oculus & glowing rim.
    fillBox(dim, cx, cy, cz, -4, 11, -4, 4, 15, 4, "minecraft:air");
    fillBox(dim, cx, cy, cz, -5, 14, -5, -5, 14, 5, "minecraft:sea_lantern");
    fillBox(dim, cx, cy, cz, 5, 14, -5, 5, 14, 5, "minecraft:sea_lantern");
    fillBox(dim, cx, cy, cz, -5, 14, -5, 5, 14, -5, "minecraft:sea_lantern");
    fillBox(dim, cx, cy, cz, -5, 14, 5, 5, 14, 5, "minecraft:sea_lantern");
    yield;

    // Stage 6: Zeus's North Sky Dais.
    updateBuildProgress(initiator, 75, "Forging Zeus's Sky Dais...");
    fillBox(dim, cx, cy, cz, -5, 1, -14, 5, 1, -9, "minecraft:smooth_quartz");
    fillBox(dim, cx, cy, cz, -5, 1, -9, 5, 1, -9, "minecraft:gold_block");
    fillBox(dim, cx, cy, cz, -1, 1, -10, 1, 1, -10, "minecraft:sea_lantern");

    fillBox(dim, cx, cy, cz, -3, 2, -14, 3, 2, -11, "minecraft:gold_block");
    setSingleBlock(dim, cx, cy, cz, 0, 2, -12, "minecraft:sea_lantern");

    // Zeus throne.
    fillBox(dim, cx, cy, cz, -1, 3, -14, 1, 5, -14, "minecraft:gold_block");
    setSingleBlock(dim, cx, cy, cz, 0, 6, -14, "minecraft:sea_lantern");
    setSingleBlock(dim, cx, cy, cz, 0, 3, -13, "minecraft:chiseled_quartz_block");
    setSingleBlock(dim, cx, cy, cz, -1, 3, -13, "minecraft:gold_block");
    setSingleBlock(dim, cx, cy, cz, 1, 3, -13, "minecraft:gold_block");

    for (const zx of [-4, 4]) {
      setSingleBlock(dim, cx, cy, cz, zx, 2, -10, "minecraft:chiseled_quartz_block");
      setSingleBlock(dim, cx, cy, cz, zx, 3, -10, "minecraft:lightning_rod");
      setSingleBlock(dim, cx, cy, cz, zx, 2, -13, "minecraft:campfire");
    }
    yield;

    // Stage 7: Poseidon's West Tidal Sanctuary.
    updateBuildProgress(initiator, 84, "Filling Poseidon's Tidal Sanctuary...");
    fillBox(dim, cx, cy, cz, -14, -1, -5, -8, -1, 5, "minecraft:prismarine_bricks");
    fillBox(dim, cx, cy, cz, -11, -1, -4, -11, -1, 4, "minecraft:sea_lantern");
    fillBox(dim, cx, cy, cz, -14, 0, -5, -8, 0, 5, "minecraft:prismarine_bricks");
    fillBox(dim, cx, cy, cz, -13, 0, -4, -9, 0, 4, "minecraft:water");
    fillBox(dim, cx, cy, cz, -9, 0, -1, -8, 0, 1, "minecraft:prismarine_bricks");

    // Poseidon throne island.
    fillBox(dim, cx, cy, cz, -13, 0, -1, -11, 1, 1, "minecraft:dark_prismarine");
    setSingleBlock(dim, cx, cy, cz, -12, 1, 0, "minecraft:sea_lantern");
    fillBox(dim, cx, cy, cz, -13, 2, -1, -13, 4, 1, "minecraft:dark_prismarine");
    setSingleBlock(dim, cx, cy, cz, -13, 5, 0, "minecraft:sea_lantern");
    setSingleBlock(dim, cx, cy, cz, -12, 2, 0, "minecraft:prismarine_bricks");

    for (const pz of [-4, 4]) {
      fillBox(dim, cx, cy, cz, -13, 1, pz, -13, 4, pz, "minecraft:prismarine_bricks");
      setSingleBlock(dim, cx, cy, cz, -13, 5, pz, "minecraft:sea_lantern");
    }
    yield;

    // Stage 8: Hades's East Underworld Alcove.
    updateBuildProgress(initiator, 91, "Carving Hades's Underworld Alcove...");
    fillBox(dim, cx, cy, cz, 8, 0, -5, 14, 0, 5, "minecraft:polished_blackstone_bricks");
    setSingleBlock(dim, cx, cy, cz, 8, 0, -5, "minecraft:crying_obsidian");
    setSingleBlock(dim, cx, cy, cz, 8, 0, 5, "minecraft:crying_obsidian");
    setSingleBlock(dim, cx, cy, cz, 14, 0, -5, "minecraft:crying_obsidian");
    setSingleBlock(dim, cx, cy, cz, 14, 0, 5, "minecraft:crying_obsidian");

    fillBox(dim, cx, cy, cz, 10, 1, -3, 14, 1, 3, "minecraft:obsidian");
    fillBox(dim, cx, cy, cz, 10, 1, -2, 10, 1, 2, "minecraft:crying_obsidian");

    // Hades throne.
    fillBox(dim, cx, cy, cz, 13, 2, -1, 13, 4, 1, "minecraft:obsidian");
    setSingleBlock(dim, cx, cy, cz, 13, 5, 0, "minecraft:crying_obsidian");
    setSingleBlock(dim, cx, cy, cz, 12, 2, 0, "minecraft:polished_blackstone_bricks");

    for (const hz of [-3, 3]) {
      setSingleBlock(dim, cx, cy, cz, 10, 2, hz, "minecraft:soul_campfire");
    }
    for (const hz of [-4, 4]) {
      fillBox(dim, cx, cy, cz, 13, 1, hz, 13, 4, hz, "minecraft:polished_blackstone_bricks");
      setSingleBlock(dim, cx, cy, cz, 13, 5, hz, "minecraft:soul_lantern");
    }
    yield;

    // Stage 9: Four Olympian Laurel Groves.
    updateBuildProgress(initiator, 96, "Planting laurel groves...");
    const groves = [
      [-10, -10],
      [10, -10],
      [-10, 10],
      [10, 10]
    ];
    for (const [gx, gz] of groves) {
      fillBox(dim, cx, cy, cz, gx - 1, 0, gz - 1, gx + 1, 0, gz + 1, "minecraft:grass_block");
      fillBox(dim, cx, cy, cz, gx, 1, gz, gx, 3, gz, "minecraft:oak_log");
      fillBox(dim, cx, cy, cz, gx - 1, 3, gz - 1, gx + 1, 3, gz + 1, "minecraft:oak_leaves");
      setSingleBlock(dim, cx, cy, cz, gx, 4, gz, "minecraft:oak_leaves");
      const lx = gx + (gx < 0 ? 1 : -1);
      const lz = gz + (gz < 0 ? 1 : -1);
      setSingleBlock(dim, cx, cy, cz, lx, 1, lz, "minecraft:lantern");
    }
    yield;

    // Stage 10: Persist Olympus location, summon resident gods, and announce.
    const loc = { x: cx, y: cy, z: cz, built: true };
    try {
      world.setDynamicProperty(OLYMPUS_LOC_KEY, JSON.stringify(loc));
    } catch {
      // Ignore persistence error.
    }

    ensureOlympusResidents(dim, loc);

    const arrivalPos = { x: cx + ARRIVAL_OFFSET.dx, y: cy + ARRIVAL_OFFSET.dy, z: cz + ARRIVAL_OFFSET.dz };
    safePlaySound(dim, "ambient.weather.thunder", arrivalPos, { volume: 1.0, pitch: 0.95 });
    safePlaySound(dim, "random.levelup", arrivalPos, { volume: 1.0, pitch: 1.2 });
    safeSpawnParticle(dim, "minecraft:totem_particle", {
      x: arrivalPos.x,
      y: arrivalPos.y + 1.5,
      z: arrivalPos.z
    });
    safeSpawnParticle(dim, "minecraft:endrod", {
      x: cx + 0.5,
      y: cy + 3,
      z: cz + 0.5
    });

    if (initiator && initiator.isValid) {
      updateBuildProgress(initiator, 100, "Mount Olympus is complete!");
      showOlympusTitle(initiator);
    }

    try {
      world.sendMessage(
        `\u00a76\u00a7l[OLYMPUS]\u00a7r Mount Olympus has risen above the clouds at \u00a7e(${cx}, ${cy}, ${cz})\u00a7r! Use the Oracle or \u00a7f/greek:olympus\u00a7r to visit.`
      );
    } catch {
      // Ignore broadcast errors.
    }
  } finally {
    isBuildingOlympus = false;
  }
}

function startOlympusBuild(player) {
  if (isBuildingOlympus) {
    player.sendMessage("\u00a76[Olympus]\u00a7r Mount Olympus is already being raised! Please wait a moment.");
    return;
  }

  isBuildingOlympus = true;
  const overworld = getOverworld();
  const cx = isOverworldDim(player.dimension) ? Math.floor(player.location.x) : 0;
  const cz = isOverworldDim(player.dimension) ? Math.floor(player.location.z) - 20 : -20;
  const cy = OLYMPUS_Y;

  const arrivalPos = { x: cx + ARRIVAL_OFFSET.dx, y: cy + ARRIVAL_OFFSET.dy, z: cz + ARRIVAL_OFFSET.dz };
  const lookPos = { x: cx + ARRIVAL_LOOK_OFFSET.dx, y: cy + ARRIVAL_LOOK_OFFSET.dy, z: cz + ARRIVAL_LOOK_OFFSET.dz };

  try {
    player.addEffect("slow_falling", 220, { amplifier: 0, showParticles: false });
    player.addEffect("resistance", 120, { amplifier: 4, showParticles: false });
    player.teleport(arrivalPos, { dimension: overworld, facingLocation: lookPos });
  } catch {
    // Ignore transient teleport issues.
  }

  system.runTimeout(() => {
    try {
      // Ensure immediate safe terrace under player while chunks finish streaming in.
      fillBox(overworld, cx, cy, cz, -5, 0, 18, 5, 0, 22, "minecraft:smooth_quartz");
      fillBox(overworld, cx, cy, cz, -5, 1, 18, 5, 4, 22, "minecraft:air");
      if (player.isValid && isOverworldDim(player.dimension) && player.location.y < cy - 2) {
        try {
          player.teleport(arrivalPos, { dimension: overworld, facingLocation: lookPos });
        } catch {
          // Ignore teleport retry failures.
        }
      }
      system.runJob(buildOlympusGenerator(overworld, cx, cy, cz, player));
    } catch {
      isBuildingOlympus = false;
      if (player.isValid) {
        player.sendMessage("\u00a7c[Olympus]\u00a7r Failed to raise Mount Olympus. Try again in a moment.");
      }
    }
  }, 20);
}

export function travelToOlympus(player) {
  if (!player || !player.isValid) return;
  if (isBuildingOlympus) {
    player.sendMessage("\u00a76[Olympus]\u00a7r Mount Olympus is currently rising above the clouds. Wait a second and try again!");
    return;
  }

  if (!isPlayerAtOlympus(player)) {
    saveReturnLocation(player);
  }

  const loc = getOlympusLocation();
  if (!loc) {
    player.sendMessage("\u00a76[Olympus]\u00a7r Summoning Mount Olympus above the clouds...");
    startOlympusBuild(player);
    return;
  }

  const overworld = getOverworld();
  const arrivalPos = {
    x: loc.x + ARRIVAL_OFFSET.dx,
    y: loc.y + ARRIVAL_OFFSET.dy,
    z: loc.z + ARRIVAL_OFFSET.dz
  };
  const lookPos = {
    x: loc.x + ARRIVAL_LOOK_OFFSET.dx,
    y: loc.y + ARRIVAL_LOOK_OFFSET.dy,
    z: loc.z + ARRIVAL_LOOK_OFFSET.dz
  };

  try {
    player.addEffect("slow_falling", 80, { amplifier: 0, showParticles: false });
    player.teleport(arrivalPos, { dimension: overworld, facingLocation: lookPos });
  } catch {
    player.sendMessage("\u00a7c[Olympus]\u00a7r Could not teleport to Mount Olympus right now.");
    return;
  }

  safePlaySound(overworld, "random.levelup", arrivalPos, { volume: 1.0, pitch: 1.25 });
  showOlympusTitle(player);
  player.sendMessage("\u00a76[Olympus]\u00a7r Welcome to \u00a7lMount Olympus\u00a7r! Use the Oracle or \u00a7f/greek:return\u00a7r to return to Earth.");

  system.runTimeout(() => {
    ensureOlympusResidents(overworld, loc);
  }, 15);
}

export function returnFromOlympus(player) {
  if (!player || !player.isValid) return;

  let saved = null;
  try {
    const raw = player.getDynamicProperty(RETURN_LOC_KEY);
    if (typeof raw === "string" && raw.length > 0) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.x === "number" && typeof parsed.y === "number" && typeof parsed.z === "number") {
        saved = parsed;
      }
    }
  } catch {
    saved = null;
  }

  if (saved) {
    try {
      const targetDim = world.getDimension(saved.dimensionId || "overworld");
      const targetPos = { x: saved.x, y: saved.y, z: saved.z };
      player.addEffect("slow_falling", 80, { amplifier: 0, showParticles: false });
      player.teleport(targetPos, { dimension: targetDim });
      safePlaySound(targetDim, "mob.endermen.portal", targetPos, { volume: 1.0, pitch: 1.0 });
      player.sendMessage("\u00a76[Olympus]\u00a7r Returned safely from Mount Olympus.");
      return;
    } catch {
      // Fall through to world spawn fallback.
    }
  }

  try {
    const overworld = getOverworld();
    const spawn = world.getDefaultSpawnLocation();
    const safeY = spawn.y > 319 || spawn.y < -60 ? 110 : spawn.y;
    const fallTicks = safeY === 110 ? 240 : 80;
    const targetPos = { x: spawn.x, y: safeY, z: spawn.z };
    player.addEffect("slow_falling", fallTicks, { amplifier: 0, showParticles: false });
    player.teleport(targetPos, { dimension: overworld });
    safePlaySound(overworld, "mob.endermen.portal", targetPos, { volume: 1.0, pitch: 1.0 });
    player.sendMessage("\u00a76[Olympus]\u00a7r Returned to world spawn from Mount Olympus.");
  } catch {
    player.sendMessage("\u00a7c[Olympus]\u00a7r Could not return from Mount Olympus right now.");
  }
}

export function rebuildOlympusHere(player) {
  if (!player || !player.isValid) return;
  if (!isCreative(player)) {
    player.sendMessage("\u00a76[Olympus]\u00a7r Rebuilding Mount Olympus is available in Creative mode only.");
    return;
  }
  if (isBuildingOlympus) {
    player.sendMessage("\u00a76[Olympus]\u00a7r Mount Olympus is already being raised! Please wait a moment.");
    return;
  }

  const oldLoc = getOlympusLocation();
  if (oldLoc && !isPlayerAtOlympus(player)) {
    saveReturnLocation(player);
  }

  if (oldLoc) {
    try {
      const overworld = getOverworld();
      const oldCenter = { x: oldLoc.x + 0.5, y: oldLoc.y + 2, z: oldLoc.z + 0.5 };
      const oldResidents = overworld.getEntities({
        location: oldCenter,
        maxDistance: 40,
        tags: [OLYMPUS_RESIDENT_TAG]
      });
      for (const ent of oldResidents) {
        if (ent.isValid) ent.remove();
      }
    } catch {
      // Ignore if old Olympus chunks are unloaded.
    }

    try {
      world.setDynamicProperty(OLYMPUS_LOC_KEY, undefined);
    } catch {
      // Ignore persistence errors.
    }
  }

  player.sendMessage("\u00a7e[Creative]\u00a7r Rebuilding Mount Olympus above your location...");
  startOlympusBuild(player);
}

export function tickOlympusAtmosphere(player) {
  const loc = getOlympusLocation();
  if (!loc || !player || !player.isValid) return;
  if (!isOverworldDim(player.dimension)) return;

  const dx = player.location.x - loc.x;
  const dz = player.location.z - loc.z;
  const hDist = Math.sqrt(dx * dx + dz * dz);

  if (hDist <= 30 && player.location.y >= loc.y - 2 && player.location.y <= loc.y + 20) {
    if (Math.random() < 0.3) {
      safeSpawnParticle(player.dimension, "minecraft:endrod", {
        x: player.location.x + (Math.random() - 0.5) * 14,
        y: player.location.y + Math.random() * 5,
        z: player.location.z + (Math.random() - 0.5) * 14
      });
    }
  }

  if (hDist <= 55 && player.location.y < loc.y - 3 && player.location.y > loc.y - 125) {
    try {
      player.addEffect("slow_falling", 100, { amplifier: 0, showParticles: false });
    } catch {
      // Ignore transient effect errors.
    }
  }
}
