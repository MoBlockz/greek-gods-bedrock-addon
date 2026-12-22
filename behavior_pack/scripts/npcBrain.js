import { system, world } from "@minecraft/server";
import { GODS, GOD_ENTITY_TO_ID } from "./godsData.js";
import {
  castNpcGodPower,
  getHostileTargets,
  safeSpawnParticle,
  tickExpiredShades
} from "./powers.js";
import { keepOlympusResidentOnThrone } from "./olympus.js";

const NPC_CAST_COOLDOWN_TICKS = 100; // 5s
const npcLastCast = new Map();
const DIMENSION_IDS = ["overworld", "nether", "the_end"];

function getLoadedDimensions() {
  const dims = [];
  for (const id of DIMENSION_IDS) {
    try {
      dims.push(world.getDimension(id));
    } catch {
      // Ignore unavailable dimension.
    }
  }
  return dims;
}

function ambientParticleForGod(godId) {
  if (godId === "zeus") return "minecraft:electric_spark_particle";
  if (godId === "poseidon") return "minecraft:water_splash_particle";
  return "minecraft:soul_particle";
}

export function startNpcBrain() {
  system.runInterval(() => {
    const dims = getLoadedDimensions();
    tickExpiredShades(dims);

    const now = system.currentTick;
    for (const dim of dims) {
      for (const [entityType, godId] of Object.entries(GOD_ENTITY_TO_ID)) {
        let gods = [];
        try {
          gods = dim.getEntities({ type: entityType });
        } catch {
          continue;
        }

        const godData = GODS[godId];
        for (const godEntity of gods) {
          if (!godEntity.isValid) continue;

          // Keep divine name tag and subtle aura active.
          if (godEntity.nameTag !== godData.displayTag) {
            godEntity.nameTag = godData.displayTag;
          }

          try {
            keepOlympusResidentOnThrone(godEntity, godId);
          } catch {
            // Ignore resident leash errors.
          }

          safeSpawnParticle(dim, ambientParticleForGod(godId), {
            x: godEntity.location.x + (Math.random() - 0.5) * 1.1,
            y: godEntity.location.y + 0.5 + Math.random() * 1.7,
            z: godEntity.location.z + (Math.random() - 0.5) * 1.1
          });

          // Regenerate health gently.
          const hp = godEntity.getComponent("minecraft:health");
          if (hp && hp.currentValue < hp.effectiveMax) {
            hp.setCurrentValue(Math.min(hp.effectiveMax, hp.currentValue + 4));
          }

          // Actively cast powers against nearby hostile monsters.
          const lastCast = npcLastCast.get(godEntity.id) ?? 0;
          if (now - lastCast >= NPC_CAST_COOLDOWN_TICKS) {
            const monsters = getHostileTargets(dim, godEntity.location, 14, godEntity, true);
            if (monsters.length > 0) {
              npcLastCast.set(godEntity.id, now);
              castNpcGodPower(godEntity, godId, monsters[0], false);
            }
          }
        }
      }
    }
  }, 20);
}

export function handleGodHurtRetaliation(event) {
  const hurtEntity = event.hurtEntity;
  if (!hurtEntity || !hurtEntity.isValid) return;

  const godId = GOD_ENTITY_TO_ID[hurtEntity.typeId];
  if (!godId) return;

  const attacker = event.damageSource?.damagingEntity;
  if (!attacker || !attacker.isValid) return;

  const god = GODS[godId];
  const dx = attacker.location.x - hurtEntity.location.x;
  const dz = attacker.location.z - hurtEntity.location.z;
  const len = Math.max(0.001, Math.sqrt(dx * dx + dz * dz));

  try {
    attacker.applyKnockback({ x: (dx / len) * 2.2, z: (dz / len) * 2.2 }, 0.75);
  } catch {
    // Ignore non-knockbackable attackers.
  }

  const lastCast = npcLastCast.get(hurtEntity.id) ?? 0;
  if (system.currentTick - lastCast >= 60) {
    npcLastCast.set(hurtEntity.id, system.currentTick);
    castNpcGodPower(hurtEntity, godId, attacker, true);
  }

  if (attacker.typeId === "minecraft:player") {
    attacker.sendMessage(`${god.color}[${god.name}]\u00a7r Do not strike a god of Olympus!`);
  }
}
