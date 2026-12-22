import {
  CommandPermissionLevel,
  CustomCommandStatus,
  EquipmentSlot,
  system,
  world
} from "@minecraft/server";
import { CONDUIT_ITEM_ID, GOD_ENTITY_TO_ID, GOD_IDS, ORACLE_ITEM_ID } from "./godsData.js";
import {
  cycleSelectedAbility,
  giveStarterKit,
  resetPlayerState
} from "./playerState.js";
import {
  applyPassiveBlessings,
  castSelectedAbility,
  getAbilityHudText,
  safePlaySound
} from "./powers.js";
import {
  openGodNpcMenu,
  openOracleMenu,
  performRollAndAnnounce,
  summonGodAtPlayer
} from "./ui.js";
import { handleGodHurtRetaliation, startNpcBrain } from "./npcBrain.js";

const lastInteractTick = new Map();

function getPlayerFromOrigin(origin) {
  if (origin.sourceEntity && origin.sourceEntity.typeId === "minecraft:player") {
    return origin.sourceEntity;
  }
  return null;
}

system.beforeEvents.startup.subscribe((initEvent) => {
  const { itemComponentRegistry, customCommandRegistry } = initEvent;

  itemComponentRegistry.registerCustomComponent("greek_gods:oracle_use", {
    onUse(event) {
      const player = event.source;
      if (!player || !player.isValid) return;
      openOracleMenu(player);
    }
  });

  itemComponentRegistry.registerCustomComponent("greek_gods:conduit_use", {
    onUse(event) {
      const player = event.source;
      if (!player || !player.isValid) return;

      if (player.isSneaking) {
        const nextAbility = cycleSelectedAbility(player);
        if (nextAbility) {
          safePlaySound(player.dimension, "block.amethyst_block.chime", player.location, {
            volume: 0.7,
            pitch: 1.3
          });
          player.onScreenDisplay.setActionBar(`\u00a7bSelected:\u00a7r \u00a7f${nextAbility.name}`);
        } else {
          player.sendMessage("\u00a76[Olympus]\u00a7r Roll a blessing with the \u00a7eOracle of Olympus\u00a7r first.");
        }
        return;
      }

      castSelectedAbility(player);
    }
  });

  const registerPlayerCommand = (name, description, handler) => {
    customCommandRegistry.registerCommand(
      {
        name,
        description,
        permissionLevel: CommandPermissionLevel.Any
      },
      (origin) => {
        const player = getPlayerFromOrigin(origin);
        if (!player) {
          return {
            status: CustomCommandStatus.Failure,
            message: "This command must be run by a player."
          };
        }
        system.run(() => {
          if (player.isValid) handler(player);
        });
        return {
          status: CustomCommandStatus.Success
        };
      }
    );
  };

  registerPlayerCommand("greek:kit", "Gives the Oracle of Olympus and Divine Conduit.", (player) => {
    giveStarterKit(player, true);
  });

  registerPlayerCommand("greek:menu", "Opens the Oracle of Olympus menu.", (player) => {
    openOracleMenu(player);
  });

  registerPlayerCommand("greek:roll", "Rolls a random blessing from the Big Three.", (player) => {
    performRollAndAnnounce(player);
  });

  registerPlayerCommand("greek:summon", "Summons a random Big Three god NPC nearby.", (player) => {
    const godId = GOD_IDS[Math.floor(Math.random() * GOD_IDS.length)];
    summonGodAtPlayer(player, godId);
  });

  registerPlayerCommand("greek:reset", "Clears your current Greek god blessing.", (player) => {
    resetPlayerState(player);
    player.sendMessage("\u00a76[Olympus]\u00a7r Your divine blessing has been cleared. Use the Oracle to roll again.");
  });
});

world.afterEvents.playerSpawn.subscribe((event) => {
  if (!event.initialSpawn) return;
  const player = event.player;
  system.runTimeout(() => {
    if (player.isValid) {
      giveStarterKit(player, false);
    }
  }, 20);
});

world.afterEvents.playerInteractWithEntity.subscribe((event) => {
  const { player, target } = event;
  if (!player || !player.isValid || !target || !target.isValid) return;

  const godId = GOD_ENTITY_TO_ID[target.typeId];
  if (!godId) return;

  const now = system.currentTick;
  const prev = lastInteractTick.get(player.id) ?? -100;
  if (now - prev < 8) return;
  lastInteractTick.set(player.id, now);

  openGodNpcMenu(player, target, godId);
});

world.afterEvents.entityHurt.subscribe((event) => {
  handleGodHurtRetaliation(event);
});

// Start autonomous God NPC AI and Shade expiry cleanup.
startNpcBrain();

// Periodic passive blessings & live Divine Conduit ActionBar HUD.
system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    if (!player.isValid) continue;
    applyPassiveBlessings(player);

    try {
      const equippable = player.getComponent("minecraft:equippable");
      const mainhand = equippable?.getEquipment(EquipmentSlot.Mainhand);
      if (mainhand && (mainhand.typeId === CONDUIT_ITEM_ID || mainhand.typeId === ORACLE_ITEM_ID)) {
        player.onScreenDisplay.setActionBar(getAbilityHudText(player));
      }
    } catch {
      // Ignore transient HUD errors.
    }
  }
}, 10);
