import { EntityDamageCause, WeatherType, system } from "@minecraft/server";
import {
  ABILITIES,
  GODS,
  MASTERY_CASTS_FOR_ASCENSION,
  SHADE_ENTITY_ID
} from "./godsData.js";
import {
  getCooldownRemainingTicks,
  getPlayerState,
  getUnlockedAbilities,
  isCreative,
  recordAbilityCast,
  setAbilityCooldown
} from "./playerState.js";

const MAX_ACTIVE_SHADES_PER_PLAYER = 4;
const SHADE_LIFETIME_TICKS = 500; // 25 seconds

// Track spawned Underworld Shades so they expire cleanly and respect per-owner caps.
// Array<{ entityId: string, ownerId: string, expireAt: number, dimensionId: string }>
export const activeShades = [];

export function safeSpawnParticle(dimension, particleId, location) {
  try {
    dimension.spawnParticle(particleId, location);
  } catch {
    // Ignore if chunk unloaded or particle unavailable.
  }
}

export function safePlaySound(dimension, soundId, location, options = undefined) {
  try {
    dimension.playSound(soundId, location, options);
  } catch {
    // Ignore sound failures.
  }
}

function normalizeHorizontal(dx, dz) {
  const len = Math.sqrt(dx * dx + dz * dz);
  if (len < 0.001) return { x: 0, z: 1 };
  return { x: dx / len, z: dz / len };
}

function knockbackAway(target, origin, horizontalStrength, verticalStrength) {
  if (!target.isValid) return;
  const dir = normalizeHorizontal(
    target.location.x - origin.x,
    target.location.z - origin.z
  );
  try {
    target.applyKnockback(
      { x: dir.x * horizontalStrength, z: dir.z * horizontalStrength },
      verticalStrength
    );
  } catch {
    // Non-movable entities may reject knockback.
  }
}

function knockbackToward(target, center, horizontalStrength, verticalStrength) {
  if (!target.isValid) return;
  const dx = center.x - target.location.x;
  const dz = center.z - target.location.z;
  const dist = Math.sqrt(dx * dx + dz * dz);
  if (dist < 0.6) return;
  const dir = normalizeHorizontal(dx, dz);
  try {
    target.applyKnockback(
      { x: dir.x * horizontalStrength, z: dir.z * horizontalStrength },
      verticalStrength
    );
  } catch {
    // Ignore entities rejecting knockback.
  }
}

function applySafeDamage(target, amount, cause, damagingEntity) {
  if (!target.isValid) return false;
  try {
    const opts = { cause };
    if (damagingEntity && damagingEntity.isValid) {
      opts.damagingEntity = damagingEntity;
    }
    target.applyDamage(amount, opts);
    return true;
  } catch {
    return false;
  }
}

function isProtectedEntity(entity, caster) {
  if (!entity.isValid) return true;
  if (caster && entity.id === caster.id) return true;
  if (
    entity.typeId === "greek_gods:zeus" ||
    entity.typeId === "greek_gods:poseidon" ||
    entity.typeId === "greek_gods:hades"
  ) {
    return true;
  }
  if (entity.typeId === "minecraft:item" || entity.typeId === "minecraft:xp_orb") {
    return true;
  }
  if (entity.typeId === SHADE_ENTITY_ID) {
    const ownerTag = caster ? `greek_shade_owner:${caster.id}` : null;
    if (ownerTag && entity.hasTag(ownerTag)) return true;
    if (!caster) return true;
  }
  return false;
}

export function getHostileTargets(dimension, origin, maxDistance, caster = null, monstersOnly = false) {
  const query = {
    location: origin,
    maxDistance
  };
  if (monstersOnly) {
    query.families = ["monster"];
  }
  return dimension.getEntities(query).filter((e) => {
    if (isProtectedEntity(e, caster)) return false;
    if (monstersOnly && e.typeId === "minecraft:player") return false;
    return true;
  });
}

function clearFireAround(dimension, location, radius = 2) {
  system.runTimeout(() => {
    const bx = Math.floor(location.x);
    const by = Math.floor(location.y);
    const bz = Math.floor(location.z);
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -1; dy <= 2; dy++) {
        for (let dz = -radius; dz <= radius; dz++) {
          try {
            const block = dimension.getBlock({ x: bx + dx, y: by + dy, z: bz + dz });
            if (block && block.typeId === "minecraft:fire") {
              block.setType("minecraft:air");
            }
          } catch {
            // Ignore unloaded chunks.
          }
        }
      }
    }
  }, 1);
}

export function spawnSafeLightning(dimension, location) {
  try {
    dimension.spawnEntity("minecraft:lightning_bolt", location);
    clearFireAround(dimension, location, 2);
  } catch {
    safeSpawnParticle(dimension, "minecraft:electric_spark_particle", {
      x: location.x,
      y: location.y + 1,
      z: location.z
    });
  }
}

function getAimPoint(caster, maxDistance) {
  const eye = caster.getHeadLocation();
  const dir = caster.getViewDirection();

  try {
    const entityHits = caster.getEntitiesFromViewDirection({ maxDistance });
    for (const hit of entityHits) {
      if (hit.entity && !isProtectedEntity(hit.entity, caster)) {
        return {
          point: {
            x: hit.entity.location.x,
            y: hit.entity.location.y + 0.8,
            z: hit.entity.location.z
          },
          entity: hit.entity
        };
      }
    }
  } catch {
    // Fallback to block raycast.
  }

  try {
    const blockHit = caster.getBlockFromViewDirection({ maxDistance });
    if (blockHit && blockHit.block) {
      return {
        point: {
          x: blockHit.block.location.x + 0.5,
          y: blockHit.block.location.y + 1.0,
          z: blockHit.block.location.z + 0.5
        },
        entity: null
      };
    }
  } catch {
    // Fallback to max distance point.
  }

  return {
    point: {
      x: eye.x + dir.x * maxDistance,
      y: eye.y + dir.y * maxDistance,
      z: eye.z + dir.z * maxDistance
    },
    entity: null
  };
}

function spawnBeamParticles(dimension, start, end, particleId, steps = 18) {
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    safeSpawnParticle(dimension, particleId, {
      x: start.x + (end.x - start.x) * t,
      y: start.y + (end.y - start.y) * t,
      z: start.z + (end.z - start.z) * t
    });
  }
}

function spawnRingParticles(dimension, center, radius, particleId, count = 16, yOffset = 0.4) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count;
    safeSpawnParticle(dimension, particleId, {
      x: center.x + Math.cos(angle) * radius,
      y: center.y + yOffset,
      z: center.z + Math.sin(angle) * radius
    });
  }
}

function isWet(entity) {
  try {
    if (entity.isInWater) return true;
  } catch {
    // Ignore if unavailable.
  }
  try {
    const weather = entity.dimension.getWeather();
    if (weather === WeatherType.Rain || weather === WeatherType.Thunder) {
      return true;
    }
  } catch {
    // Ignore weather check errors.
  }
  return false;
}

function pruneAndCapShades(ownerId, dimension, spawnCount) {
  const now = system.currentTick;
  const owned = [];
  for (let i = activeShades.length - 1; i >= 0; i--) {
    const entry = activeShades[i];
    if (entry.expireAt <= now) {
      activeShades.splice(i, 1);
      continue;
    }
    if (entry.ownerId === ownerId) {
      owned.push({ idx: i, entry });
    }
  }

  let excess = owned.length + spawnCount - MAX_ACTIVE_SHADES_PER_PLAYER;
  for (let j = owned.length - 1; j >= 0 && excess > 0; j--) {
    const { idx, entry } = owned[j];
    try {
      const entity = dimension.getEntities({ type: SHADE_ENTITY_ID }).find((e) => e.id === entry.entityId);
      if (entity && entity.isValid) {
        safeSpawnParticle(dimension, "minecraft:large_smoke_particle", entity.location);
        entity.remove();
      }
    } catch {
      // Already gone.
    }
    activeShades.splice(idx, 1);
    excess--;
  }
}

export function summonShades(dimension, origin, ownerId = null, count = 3, ownerName = "Hades") {
  if (ownerId) {
    pruneAndCapShades(ownerId, dimension, count);
  }
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / Math.max(1, count);
    const loc = {
      x: origin.x + Math.cos(angle) * 2.2,
      y: origin.y + 0.2,
      z: origin.z + Math.sin(angle) * 2.2
    };
    try {
      const shade = dimension.spawnEntity(SHADE_ENTITY_ID, loc);
      shade.nameTag = `\u00a75${ownerName}'s Shade`;
      if (ownerId) {
        shade.addTag(`greek_shade_owner:${ownerId}`);
      }
      safeSpawnParticle(dimension, "minecraft:soul_particle", loc);
      safeSpawnParticle(dimension, "minecraft:large_smoke_particle", loc);
      activeShades.push({
        entityId: shade.id,
        ownerId: ownerId ?? "npc_hades",
        expireAt: system.currentTick + SHADE_LIFETIME_TICKS,
        dimensionId: dimension.id
      });
    } catch {
      // Ignore obstructed spawn location.
    }
  }
}

export function tickExpiredShades(dimensions) {
  const now = system.currentTick;
  for (let i = activeShades.length - 1; i >= 0; i--) {
    const entry = activeShades[i];
    if (entry.expireAt > now) continue;
    for (const dim of dimensions) {
      if (dim.id !== entry.dimensionId) continue;
      try {
        const shade = dim.getEntities({ type: SHADE_ENTITY_ID }).find((e) => e.id === entry.entityId);
        if (shade && shade.isValid) {
          safeSpawnParticle(dim, "minecraft:large_smoke_particle", shade.location);
          shade.remove();
        }
      } catch {
        // Ignore unloaded chunks.
      }
    }
    activeShades.splice(i, 1);
  }
}

export function getPlayerXpLevel(player) {
  try {
    return Math.max(0, Math.floor(player.level ?? 0));
  } catch {
    return 0;
  }
}

export function getLightningStats(player) {
  const xpLevel = getPlayerXpLevel(player);
  return {
    xpLevel,
    smallStormDamage: 6 + Math.round(xpLevel * 0.5),
    masterBoltDirect: 12 + Math.round(xpLevel * 1.2),
    masterBoltSplash: 8 + Math.round(xpLevel * 0.7),
    tempestBoltDamage: 25 + xpLevel * 2
  };
}

function castZeusSmallStorm(player) {
  const dim = player.dimension;
  const center = { x: player.location.x, y: player.location.y, z: player.location.z };
  const { smallStormDamage } = getLightningStats(player);
  safePlaySound(dim, "ambient.weather.thunder", center, { volume: 1.0, pitch: 1.1 });

  // 3-second multi-pulse overhead thundercloud + pouring rain + sparks + 3 staggered bolts
  const pulses = [0, 20, 40];
  pulses.forEach((delay, pulseIdx) => {
    system.runTimeout(() => {
      if (!player.isValid) return;
      const origin = pulseIdx === 0 ? center : { x: player.location.x, y: player.location.y, z: player.location.z };

      spawnRingParticles(dim, origin, 4.5, "minecraft:large_smoke_particle", 14, 4.6);
      spawnRingParticles(dim, origin, 2.5, "minecraft:basic_smoke_particle", 10, 4.9);
      spawnRingParticles(dim, origin, 4.2, "minecraft:water_splash_particle", 18, 3.2);
      spawnRingParticles(dim, origin, 5.0, "minecraft:electric_spark_particle", 20, 1.3);
      safePlaySound(dim, "ambient.weather.thunder", origin, { volume: 0.75, pitch: 1.0 + pulseIdx * 0.15 });

      const targets = getHostileTargets(dim, origin, 9.0, player);
      for (const target of targets) {
        knockbackAway(target, origin, 1.5, 0.5);
        applySafeDamage(target, smallStormDamage, EntityDamageCause.lightning, player);
      }

      if (targets.length > 0) {
        const chosen = targets[pulseIdx % targets.length];
        spawnSafeLightning(dim, chosen.location);
      } else {
        const angle = (Math.PI * 2 * pulseIdx) / 3 + Math.random() * 0.5;
        spawnSafeLightning(dim, {
          x: origin.x + Math.cos(angle) * 5.0,
          y: origin.y,
          z: origin.z + Math.sin(angle) * 5.0
        });
      }
    }, delay);
  });
}

function castZeusSkyLeap(player) {
  const dim = player.dimension;
  const origin = player.location;
  const view = player.getViewDirection();
  const h = normalizeHorizontal(view.x, view.z);

  player.applyKnockback({ x: h.x * 1.45, z: h.z * 1.45 }, 1.6);
  player.addEffect("slow_falling", 150, { amplifier: 0, showParticles: true });

  safePlaySound(dim, "item.trident.riptide_3", origin, { volume: 1.0, pitch: 1.25 });
  spawnRingParticles(dim, origin, 3.2, "minecraft:endrod", 18, 0.5);
  spawnRingParticles(dim, origin, 2.5, "minecraft:electric_spark_particle", 16, 1.2);
  safeSpawnParticle(dim, "minecraft:knockback_roar_particle", { x: origin.x, y: origin.y + 0.5, z: origin.z });

  const targets = getHostileTargets(dim, origin, 6.0, player);
  for (const target of targets) {
    knockbackAway(target, origin, 1.5, 0.55);
    applySafeDamage(target, 4, EntityDamageCause.magic, player);
  }

  // Cyclone particle spiral trail
  let t = 0;
  const trailId = system.runInterval(() => {
    t += 2;
    if (!player.isValid || t > 16) {
      system.clearRun(trailId);
      return;
    }
    const loc = player.location;
    const angle = t * 0.9;
    safeSpawnParticle(dim, "minecraft:endrod", {
      x: loc.x + Math.cos(angle) * 1.2,
      y: loc.y + 0.5,
      z: loc.z + Math.sin(angle) * 1.2
    });
    safeSpawnParticle(dim, "minecraft:electric_spark_particle", {
      x: loc.x - Math.cos(angle) * 1.2,
      y: loc.y + 0.2,
      z: loc.z - Math.sin(angle) * 1.2
    });
  }, 2);
}

function castZeusTempestWrath(player) {
  const dim = player.dimension;
  const center = { x: player.location.x, y: player.location.y, z: player.location.z };
  const { xpLevel, tempestBoltDamage } = getLightningStats(player);

  try {
    dim.setWeather(WeatherType.Thunder, 2400);
  } catch {
    // Ignore weather errors outside overworld.
  }

  // Grant caster full immunity (Resistance V + Fire Resistance) plus storm empowerment
  player.addEffect("resistance", 180, { amplifier: 4, showParticles: false });
  player.addEffect("fire_resistance", 180, { amplifier: 0, showParticles: false });
  player.addEffect("strength", 200, { amplifier: 1, showParticles: true });
  player.addEffect("speed", 200, { amplifier: 1, showParticles: true });

  safePlaySound(dim, "ambient.weather.thunder", center, { volume: 1.0, pitch: 0.8 });
  spawnRingParticles(dim, center, 8.0, "minecraft:electric_spark_particle", 32, 1.5);
  player.sendMessage(`\u00a7e[Zeus]\u00a7r \u00a7lTempest Wrath!\u00a7r 5 lethal storm waves (${tempestBoltDamage} dmg/bolt at Lv ${xpLevel}). You are immune!`);

  // 5 devastating storm waves over ~4.5 seconds hitting EVERY non-protected entity & other player within 20 blocks
  const waveDelays = [0, 18, 36, 54, 72];
  waveDelays.forEach((delay, waveIdx) => {
    system.runTimeout(() => {
      if (!player.isValid) return;
      const origin = { x: player.location.x, y: player.location.y, z: player.location.z };
      safePlaySound(dim, "ambient.weather.thunder", origin, { volume: 1.0, pitch: 0.75 + waveIdx * 0.08 });
      spawnRingParticles(dim, origin, 10.0, "minecraft:electric_spark_particle", 24, 1.8);
      spawnRingParticles(dim, origin, 12.0, "minecraft:large_smoke_particle", 14, 5.5);

      // Re-refresh brief immunity pulse on caster so lightning never harms them
      player.addEffect("resistance", 60, { amplifier: 4, showParticles: false });
      player.addEffect("fire_resistance", 60, { amplifier: 0, showParticles: false });

      const targets = getHostileTargets(dim, origin, 20, player, false).slice(0, 12);
      for (const target of targets) {
        if (!target.isValid || target.id === player.id) continue;
        const tLoc = target.location;
        spawnSafeLightning(dim, tLoc);
        spawnBeamParticles(dim, { x: tLoc.x, y: tLoc.y + 8, z: tLoc.z }, tLoc, "minecraft:electric_spark_particle", 8);
        applySafeDamage(target, tempestBoltDamage, EntityDamageCause.lightning, player);
        knockbackAway(target, origin, 1.2, 0.45);
      }

      // 2 ambient perimeter lightning strikes (at least 6 blocks away from caster)
      for (let i = 0; i < 2; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 6 + Math.random() * 12;
        const strikeLoc = {
          x: origin.x + Math.cos(angle) * dist,
          y: origin.y,
          z: origin.z + Math.sin(angle) * dist
        };
        spawnSafeLightning(dim, strikeLoc);
      }
    }, delay);
  });
}

function castZeusMasterBolt(player) {
  const dim = player.dimension;
  const start = player.getHeadLocation();
  const { point, entity } = getAimPoint(player, 32);
  const { masterBoltDirect, masterBoltSplash } = getLightningStats(player);

  spawnBeamParticles(dim, start, point, "minecraft:electric_spark_particle", 26);
  spawnRingParticles(dim, point, 3.0, "minecraft:electric_spark_particle", 18, 0.8);
  safePlaySound(dim, "item.trident.thunder", point, { volume: 1.0, pitch: 1.1 });
  spawnSafeLightning(dim, point);

  if (entity && entity.isValid) {
    applySafeDamage(entity, masterBoltDirect, EntityDamageCause.lightning, player);
  }
  const splashTargets = getHostileTargets(dim, point, 4.8, player);
  for (const foe of splashTargets) {
    knockbackAway(foe, point, 1.4, 0.5);
    applySafeDamage(foe, masterBoltSplash, EntityDamageCause.lightning, player);
  }
}

function castPoseidonTidalSurge(player) {
  const dim = player.dimension;
  const origin = { x: player.location.x, y: player.location.y, z: player.location.z };
  const view = normalizeHorizontal(player.getViewDirection().x, player.getViewDirection().z);
  const right = { x: -view.z, z: view.x };
  const allowWaterBlocks = dim.id !== "minecraft:nether";

  try {
    player.extinguishFire(false);
  } catch {
    // Ignore if unavailable.
  }

  // Booming layered wave launch audio
  safePlaySound(dim, "random.splash", origin, { volume: 1.0, pitch: 0.72 });
  safePlaySound(dim, "item.trident.riptide_3", origin, { volume: 1.0, pitch: 0.82 });
  safePlaySound(dim, "random.explode", origin, { volume: 0.65, pitch: 0.55 });

  const hitIds = new Set();
  const totalSteps = 12; // Advancing 13-block-long ocean wave (distance 1..12 + front splash)

  for (let step = 1; step <= totalSteps; step++) {
    system.runTimeout(() => {
      const sliceCenter = {
        x: origin.x + view.x * step,
        y: origin.y,
        z: origin.z + view.z * step
      };

      if (step === 6) {
        safePlaySound(dim, "random.explode", sliceCenter, { volume: 0.65, pitch: 0.65 });
        safePlaySound(dim, "random.splash", sliceCenter, { volume: 1.0, pitch: 0.8 });
      }
      if (step % 3 === 0) {
        safeSpawnParticle(dim, "minecraft:knockback_roar_particle", {
          x: sliceCenter.x,
          y: sliceCenter.y + 1.5,
          z: sliceCenter.z
        });
      }

      const placedBlocks = [];
      // 5 blocks wide (-2..2) and up to 3.5 blocks tall
      for (let w = -2; w <= 2; w++) {
        const px = sliceCenter.x + right.x * w;
        const pz = sliceCenter.z + right.z * w;
        const isCenterCrest = Math.abs(w) <= 1;

        // Dense multi-height seafoam, splash, and bubble wall
        safeSpawnParticle(dim, "minecraft:water_splash_particle", { x: px, y: sliceCenter.y + 0.6, z: pz });
        safeSpawnParticle(dim, "minecraft:water_evaporation_bucket_emitter", { x: px, y: sliceCenter.y + 1.6, z: pz });
        safeSpawnParticle(dim, "minecraft:bubble_column_up_particle", { x: px, y: sliceCenter.y + 2.6, z: pz });
        if (isCenterCrest) {
          safeSpawnParticle(dim, "minecraft:water_splash_particle", { x: px, y: sliceCenter.y + 3.4, z: pz });
        }

        // Place temporary real water crest blocks ONLY into minecraft:air (skip in nether)
        if (allowWaterBlocks) {
          const maxHeight = isCenterCrest ? 2 : 1;
          const bx = Math.floor(px);
          const bz = Math.floor(pz);
          for (let h = 0; h <= maxHeight; h++) {
            const by = Math.floor(sliceCenter.y) + h;
            try {
              const block = dim.getBlock({ x: bx, y: by, z: bz });
              if (block && block.typeId === "minecraft:air") {
                block.setType("minecraft:water");
                placedBlocks.push({ x: bx, y: by, z: bz });
              }
            } catch {
              // Ignore unloaded chunks.
            }
          }
        }
      }

      // Clean ONLY the exact coordinates we placed back to minecraft:air 5 ticks later
      if (placedBlocks.length > 0) {
        system.runTimeout(() => {
          for (const pos of placedBlocks) {
            try {
              const block = dim.getBlock(pos);
              if (block && (block.typeId === "minecraft:water" || block.typeId === "minecraft:flowing_water")) {
                block.setType("minecraft:air");
              }
            } catch {
              // Ignore unloaded chunks.
            }
          }
        }, 5);
      }

      // Sweep enemies along the advancing wave front
      const foes = getHostileTargets(dim, { x: sliceCenter.x, y: sliceCenter.y + 1.2, z: sliceCenter.z }, 3.8, player);
      for (const foe of foes) {
        if (hitIds.has(foe.id)) continue;
        hitIds.add(foe.id);
        applySafeDamage(foe, 8, EntityDamageCause.drowning, player);
        try {
          foe.addEffect("slowness", 60, { amplifier: 1, showParticles: true });
        } catch {
          // Ignore entities resisting effects.
        }
        try {
          foe.applyKnockback({ x: view.x * 2.4, z: view.z * 2.4 }, 0.7);
        } catch {
          // Ignore entities rejecting knockback.
        }
      }
    }, (step - 1) * 2);
  }
}

function castPoseidonAbyssalDash(player) {
  const dim = player.dimension;
  const origin = player.location;
  const view = player.getViewDirection();
  const h = normalizeHorizontal(view.x, view.z);
  const boosted = isWet(player);

  const hForce = boosted ? 3.3 : 2.4;
  const vForce = boosted ? 0.58 : 0.42;
  player.applyKnockback({ x: h.x * hForce, z: h.z * hForce }, vForce);
  player.addEffect("water_breathing", 100, { amplifier: 0, showParticles: false });

  safePlaySound(dim, "item.trident.riptide_3", origin, { volume: 1.0, pitch: boosted ? 1.15 : 0.95 });
  safePlaySound(dim, "random.splash", origin, { volume: 0.9, pitch: 0.85 });
  spawnRingParticles(dim, origin, 2.5, "minecraft:bubble_column_up_particle", 16, 0.8);
  spawnRingParticles(dim, origin, 2.0, "minecraft:water_evaporation_bucket_emitter", 10, 1.0);

  const hitIds = new Set();
  for (let t = 0; t <= 14; t += 2) {
    system.runTimeout(() => {
      if (!player.isValid) return;
      const loc = player.location;
      safeSpawnParticle(dim, "minecraft:water_splash_particle", { x: loc.x, y: loc.y + 0.8, z: loc.z });
      safeSpawnParticle(dim, "minecraft:water_evaporation_bucket_emitter", { x: loc.x, y: loc.y + 1.0, z: loc.z });
      safeSpawnParticle(dim, "minecraft:bubble_column_up_particle", { x: loc.x, y: loc.y + 0.4, z: loc.z });

      const foes = getHostileTargets(dim, loc, 3.6, player);
      for (const foe of foes) {
        if (hitIds.has(foe.id)) continue;
        hitIds.add(foe.id);
        applySafeDamage(foe, boosted ? 8 : 6, EntityDamageCause.drowning, player);
        knockbackAway(foe, loc, 1.5, 0.5);
      }
    }, t);
  }
}

function castPoseidonEarthshaker(player) {
  const dim = player.dimension;
  const origin = { x: player.location.x, y: player.location.y, z: player.location.z };

  safePlaySound(dim, "random.explode", origin, { volume: 1.0, pitch: 0.6 });
  safePlaySound(dim, "random.splash", origin, { volume: 0.9, pitch: 0.7 });

  // Expanding 3-ring shockwave
  const rings = [
    { delay: 0, radius: 3.5, count: 16 },
    { delay: 3, radius: 7.0, count: 24 },
    { delay: 6, radius: 10.5, count: 32 }
  ];
  for (const ring of rings) {
    system.runTimeout(() => {
      spawnRingParticles(dim, origin, ring.radius, "minecraft:water_splash_particle", ring.count, 0.6);
      spawnRingParticles(dim, origin, ring.radius, "minecraft:large_smoke_particle", Math.floor(ring.count * 0.7), 0.3);
      if (ring.delay === 0) {
        spawnRingParticles(dim, origin, 4.0, "minecraft:knockback_roar_particle", 12, 0.5);
      }
    }, ring.delay);
  }

  const targets = getHostileTargets(dim, origin, 10.5, player);
  for (const foe of targets) {
    applySafeDamage(foe, 10, EntityDamageCause.magic, player);
    knockbackAway(foe, origin, 1.85, 0.95);
    try {
      foe.addEffect("weakness", 120, { amplifier: 1, showParticles: true });
      foe.addEffect("slowness", 120, { amplifier: 1, showParticles: true });
    } catch {
      // Ignore entities that resist effects.
    }
  }
}

function castPoseidonMaelstrom(player) {
  const dim = player.dimension;
  const { point } = getAimPoint(player, 28);
  safePlaySound(dim, "random.splash", point, { volume: 1.0, pitch: 0.62 });
  safePlaySound(dim, "item.trident.riptide_3", point, { volume: 1.0, pitch: 0.68 });

  let tickCount = 0;
  const intervalId = system.runInterval(() => {
    tickCount += 8;
    // Towering 5-block spinning waterspout column
    for (let h = 0; h <= 5; h++) {
      const r = 1.6 + h * 0.85;
      const pId = h % 2 === 0 ? "minecraft:water_splash_particle" : "minecraft:bubble_column_up_particle";
      spawnRingParticles(dim, point, r, pId, 14, h + 0.3);
    }
    spawnRingParticles(dim, point, 2.8, "minecraft:water_evaporation_bucket_emitter", 8, 1.5);

    const targets = getHostileTargets(dim, point, 8.5, player);
    for (const foe of targets) {
      knockbackToward(foe, point, 0.95, 0.25);
      applySafeDamage(foe, 3, EntityDamageCause.drowning, player);
    }

    if (tickCount >= 80) {
      system.clearRun(intervalId);
      safePlaySound(dim, "random.explode", point, { volume: 1.0, pitch: 0.8 });
      spawnRingParticles(dim, point, 5.5, "minecraft:water_splash_particle", 30, 1.8);
      spawnRingParticles(dim, point, 4.0, "minecraft:water_evaporation_bucket_emitter", 16, 2.8);
      const finalTargets = getHostileTargets(dim, point, 8.0, player);
      for (const foe of finalTargets) {
        applySafeDamage(foe, 9, EntityDamageCause.drowning, player);
        knockbackAway(foe, point, 2.0, 0.8);
      }
    }
  }, 8);
}

function castHadesSoulWisp(player) {
  const dim = player.dimension;
  const start = player.getHeadLocation();
  const { point, entity } = getAimPoint(player, 24);

  // Thick layered soul-fire beam + burst ring on impact
  spawnBeamParticles(dim, start, point, "minecraft:soul_particle", 24);
  spawnBeamParticles(dim, start, point, "minecraft:blue_flame_particle", 18);
  spawnRingParticles(dim, point, 2.4, "minecraft:soul_particle", 16, 0.5);
  spawnRingParticles(dim, point, 1.8, "minecraft:blue_flame_particle", 12, 0.9);
  safePlaySound(dim, "mob.wither.shoot", start, { volume: 0.95, pitch: 1.15 });

  let landed = false;
  if (entity && entity.isValid) {
    landed = applySafeDamage(entity, 8, EntityDamageCause.wither, player);
    try {
      entity.addEffect("wither", 120, { amplifier: 1, showParticles: true });
      entity.addEffect("blindness", 80, { amplifier: 0, showParticles: true });
    } catch {
      // Ignore entities resisting status effects.
    }
  } else {
    const foes = getHostileTargets(dim, point, 3.2, player);
    for (const foe of foes) {
      if (applySafeDamage(foe, 6, EntityDamageCause.wither, player)) {
        landed = true;
      }
      try {
        foe.addEffect("wither", 100, { amplifier: 1, showParticles: true });
      } catch {
        // Ignore.
      }
    }
  }

  if (landed && player.isValid) {
    const hp = player.getComponent("minecraft:health");
    if (hp) {
      hp.setCurrentValue(Math.min(hp.effectiveMax, hp.currentValue + 2));
    }
  }
}

function isPassableBlock(dimension, location) {
  try {
    const block = dimension.getBlock(location);
    if (!block) return false;
    return block.isAir || block.isLiquid;
  } catch {
    return false;
  }
}

function castHadesShadowStep(player) {
  const dim = player.dimension;
  const start = { x: player.location.x, y: player.location.y, z: player.location.z };
  const view = player.getViewDirection();
  const maxDist = 14;

  let safeLoc = null;
  for (let d = maxDist; d >= 2; d -= 1) {
    const tx = Math.floor(start.x + view.x * d) + 0.5;
    const ty = Math.floor(start.y + Math.max(-1, view.y * d));
    const tz = Math.floor(start.z + view.z * d) + 0.5;

    const foot = { x: Math.floor(tx), y: ty, z: Math.floor(tz) };
    const head = { x: Math.floor(tx), y: ty + 1, z: Math.floor(tz) };
    if (isPassableBlock(dim, foot) && isPassableBlock(dim, head)) {
      safeLoc = { x: tx, y: ty, z: tz };
      break;
    }
  }

  if (!safeLoc) {
    player.sendMessage("\u00a75[Hades]\u00a7r The shadows are blocked ahead.");
    return false;
  }

  // Shadow smoke trail along blink path
  spawnBeamParticles(dim, { x: start.x, y: start.y + 0.9, z: start.z }, { x: safeLoc.x, y: safeLoc.y + 0.9, z: safeLoc.z }, "minecraft:large_smoke_particle", 14);
  spawnRingParticles(dim, start, 1.3, "minecraft:large_smoke_particle", 12, 0.8);
  safePlaySound(dim, "mob.endermen.portal", start, { volume: 0.9, pitch: 0.8 });

  player.teleport(safeLoc, { dimension: dim });
  player.addEffect("invisibility", 80, { amplifier: 0, showParticles: false });
  player.addEffect("speed", 100, { amplifier: 1, showParticles: true });

  spawnRingParticles(dim, safeLoc, 1.5, "minecraft:soul_particle", 16, 0.9);
  safePlaySound(dim, "mob.endermen.portal", safeLoc, { volume: 0.9, pitch: 1.05 });
  return true;
}

function castHadesUndeadLegion(player) {
  const dim = player.dimension;
  safePlaySound(dim, "mob.evocation_illager.prepare_summon", player.location, { volume: 1.0, pitch: 0.75 });
  spawnRingParticles(dim, player.location, 2.5, "minecraft:soul_particle", 20, 0.5);
  summonShades(dim, player.location, player.id, 3, player.name);
}

function castHadesUnderworldRift(player) {
  const dim = player.dimension;
  const { point } = getAimPoint(player, 26);

  safePlaySound(dim, "mob.warden.sonic_boom", point, { volume: 0.9, pitch: 0.6 });
  player.addEffect("absorption", 160, { amplifier: 1, showParticles: true });
  player.addEffect("regeneration", 120, { amplifier: 1, showParticles: true });

  let elapsed = 0;
  const intervalId = system.runInterval(() => {
    elapsed += 10;
    spawnRingParticles(dim, point, 5.5, "minecraft:blue_flame_particle", 18, 0.4);
    spawnRingParticles(dim, point, 3.0, "minecraft:soul_particle", 14, 1.2);

    const targets = getHostileTargets(dim, point, 7.5, player);
    for (const foe of targets) {
      knockbackToward(foe, point, 0.75, 0.2);
      applySafeDamage(foe, 4, EntityDamageCause.wither, player);
      try {
        foe.addEffect("wither", 60, { amplifier: 1, showParticles: true });
      } catch {
        // Ignore.
      }
    }

    if (elapsed >= 100) {
      system.clearRun(intervalId);
      safePlaySound(dim, "random.explode", point, { volume: 0.9, pitch: 0.55 });
      spawnRingParticles(dim, point, 5.5, "minecraft:soul_particle", 28, 1.0);
      const finalFoes = getHostileTargets(dim, point, 7.0, player);
      for (const foe of finalFoes) {
        applySafeDamage(foe, 10, EntityDamageCause.wither, player);
        knockbackAway(foe, point, 1.6, 0.6);
      }
    }
  }, 10);
}

const ABILITY_EXECUTORS = {
  zeus_small_storm: castZeusSmallStorm,
  zeus_sky_leap: castZeusSkyLeap,
  zeus_tempest_wrath: castZeusTempestWrath,
  zeus_master_bolt: castZeusMasterBolt,

  poseidon_tidal_surge: castPoseidonTidalSurge,
  poseidon_abyssal_dash: castPoseidonAbyssalDash,
  poseidon_earthshaker: castPoseidonEarthshaker,
  poseidon_maelstrom: castPoseidonMaelstrom,

  hades_soul_wisp: castHadesSoulWisp,
  hades_shadow_step: castHadesShadowStep,
  hades_undead_legion: castHadesUndeadLegion,
  hades_underworld_rift: castHadesUnderworldRift
};

export function castAbilityById(player, abilityId) {
  const ability = ABILITIES[abilityId];
  if (!ability) return false;

  const state = getPlayerState(player);
  const creative = isCreative(player);
  const god = GODS[ability.godId];

  // Survival/Adventure require unlocking the move; Creative can cast any move item freely.
  if (!creative && !state.unlockedIds.includes(abilityId)) {
    const reqText = ability.tier === "full"
      ? `ascend to ${god.name}'s Full Blessing`
      : ability.tier === "trial"
        ? `complete ${god.name}'s ${god.trialName}`
        : `roll ${god.name}'s blessing`;
    player.sendMessage(`${god.color}[${god.name}]\u00a7r \u00a7c${ability.name} is locked!\u00a7r You must ${reqText} first.`);
    return false;
  }

  const remaining = getCooldownRemainingTicks(player.id, ability.id);
  if (remaining > 0) {
    const secs = (remaining / 20).toFixed(1);
    player.onScreenDisplay.setActionBar(`\u00a7c${ability.name} recharging: ${secs}s`);
    return false;
  }

  const executor = ABILITY_EXECUTORS[ability.id];
  if (!executor) return false;

  const result = executor(player);
  if (result === false) return false;

  setAbilityCooldown(player.id, ability.id, ability.cooldownTicks);

  if (state.godId === ability.godId) {
    const nextState = recordAbilityCast(player);
    if (nextState.tier === "rare" && nextState.casts === MASTERY_CASTS_FOR_ASCENSION) {
      player.sendMessage(
        `${god.color}[${god.name}]\u00a7r You reached \u00a7e${MASTERY_CASTS_FOR_ASCENSION} Mastery casts\u00a7r! Speak with \u00a7l${god.name}\u00a7r to ascend to your \u00a76Full Blessing\u00a7r.`
      );
      safePlaySound(player.dimension, "random.levelup", player.location, { volume: 0.9, pitch: 1.1 });
    }
  }

  player.onScreenDisplay.setActionBar(`${god.color}\u00a7l${ability.name}\u00a7r \u00a7aactivated!`);
  return true;
}

export function applyPassiveBlessings(player) {
  const state = getPlayerState(player);
  if (!state.godId) return;

  if (state.godId === "zeus") {
    player.addEffect("jump_boost", 80, { amplifier: 0, showParticles: false });
    if (player.isFalling && player.getVelocity().y < -0.55) {
      player.addEffect("slow_falling", 40, { amplifier: 0, showParticles: false });
    }
  } else if (state.godId === "poseidon") {
    player.addEffect("water_breathing", 80, { amplifier: 0, showParticles: false });
    if (isWet(player)) {
      player.addEffect("speed", 80, { amplifier: 1, showParticles: false });
    }
  } else if (state.godId === "hades") {
    player.addEffect("fire_resistance", 80, { amplifier: 0, showParticles: false });
    player.addEffect("night_vision", 260, { amplifier: 0, showParticles: false });
  }
}

export function castNpcGodPower(godEntity, godId, target = null, isDemo = false) {
  if (!godEntity.isValid) return;
  const dim = godEntity.dimension;
  const origin = godEntity.location;
  const focus = target && target.isValid ? target.location : {
    x: origin.x + (Math.random() - 0.5) * 8,
    y: origin.y,
    z: origin.z + (Math.random() - 0.5) * 8
  };

  if (godId === "zeus") {
    safePlaySound(dim, "ambient.weather.thunder", origin, { volume: 0.9, pitch: 1.0 });
    spawnRingParticles(dim, origin, 4.0, "minecraft:electric_spark_particle", 18, 1.3);
    spawnBeamParticles(dim, { x: origin.x, y: origin.y + 1.8, z: origin.z }, focus, "minecraft:electric_spark_particle", 16);
    spawnSafeLightning(dim, focus);
    if (!isDemo) {
      const foes = getHostileTargets(dim, focus, 5.0, godEntity, true);
      for (const foe of foes) {
        applySafeDamage(foe, 10, EntityDamageCause.lightning, godEntity);
        knockbackAway(foe, origin, 1.8, 0.55);
      }
    }
  } else if (godId === "poseidon") {
    safePlaySound(dim, "random.splash", origin, { volume: 1.0, pitch: 0.85 });
    spawnRingParticles(dim, origin, 4.5, "minecraft:water_splash_particle", 22, 0.8);
    spawnRingParticles(dim, focus, 3.0, "minecraft:bubble_column_up_particle", 16, 1.0);
    if (!isDemo) {
      const foes = getHostileTargets(dim, origin, 10.0, godEntity, true);
      for (const foe of foes) {
        applySafeDamage(foe, 8, EntityDamageCause.drowning, godEntity);
        knockbackAway(foe, origin, 2.1, 0.65);
      }
    }
  } else if (godId === "hades") {
    safePlaySound(dim, "mob.wither.shoot", origin, { volume: 0.9, pitch: 0.8 });
    spawnRingParticles(dim, origin, 3.5, "minecraft:blue_flame_particle", 16, 0.6);
    spawnBeamParticles(dim, { x: origin.x, y: origin.y + 1.7, z: origin.z }, focus, "minecraft:soul_particle", 16);
    if (isDemo) {
      spawnRingParticles(dim, focus, 2.8, "minecraft:soul_particle", 18, 0.8);
      summonShades(dim, origin, null, 1, "Hades");
    } else {
      const foes = getHostileTargets(dim, focus, 6.0, godEntity, true);
      for (const foe of foes) {
        applySafeDamage(foe, 8, EntityDamageCause.wither, godEntity);
        try {
          foe.addEffect("wither", 80, { amplifier: 1, showParticles: true });
        } catch {
          // Ignore.
        }
      }
      if (Math.random() < 0.35) {
        summonShades(dim, origin, null, 1, "Hades");
      }
    }
  }
}

export function getAbilityHudText(player) {
  const state = getPlayerState(player);
  if (!state.godId) {
    return isCreative(player)
      ? "\u00a76No Blessing\u00a7r \u00a77| Use Oracle to choose or roll"
      : "\u00a76No Blessing\u00a7r \u00a77| Use Oracle of Olympus to roll";
  }

  const god = GODS[state.godId];
  const unlockedCount = getUnlockedAbilities(state).length;
  const tierLabel = state.tier === "full" ? "\u00a76FULL" : "\u00a7bRARE";
  return `${god.color}${god.name}\u00a7r [${tierLabel}\u00a7r] \u00a77| Moves: \u00a7f${unlockedCount}/4 \u00a77| Use Move Items`;
}

export function getMoveItemHudText(player, abilityId) {
  const ability = ABILITIES[abilityId];
  if (!ability) return "";

  const god = GODS[ability.godId];
  const state = getPlayerState(player);
  const creative = isCreative(player);
  const tierTag = ability.tier === "trial"
    ? "\u00a7dTRIAL"
    : ability.tier === "full"
      ? "\u00a76FULL"
      : "\u00a7bBASE";
  const badge = creative && !state.unlockedIds.includes(abilityId)
    ? "\u00a7eCREATIVE"
    : tierTag;

  const remaining = getCooldownRemainingTicks(player.id, abilityId);
  const cdText = remaining > 0 ? `\u00a7c[${(remaining / 20).toFixed(1)}s]` : "\u00a7a[READY]";

  let xpSuffix = "";
  if (abilityId === "zeus_small_storm" || abilityId === "zeus_tempest_wrath" || abilityId === "zeus_master_bolt") {
    const stats = getLightningStats(player);
    const dmg = abilityId === "zeus_small_storm"
      ? stats.smallStormDamage
      : abilityId === "zeus_tempest_wrath"
        ? stats.tempestBoltDamage
        : stats.masterBoltDirect;
    xpSuffix = ` \u00a77| \u00a7eLv${stats.xpLevel} (${dmg} dmg)`;
  }

  return `${god.color}${god.name}\u00a7r [${badge}\u00a7r] \u00a7f${ability.name}\u00a7r ${cdText}${xpSuffix}`;
}
