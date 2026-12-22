import {
  CommandPermissionLevel,
  CustomCommandStatus,
  EquipmentSlot,
  system,
  world
} from "@minecraft/server";
import {
  GOD_ENTITY_TO_ID,
  GOD_IDS,
  ITEM_TO_ABILITY_ID,
  ORACLE_ITEM_ID
} from "./godsData.js";
import {
  enforceUndroppableModItems,
  giveStarterKit,
  reconcileZeusOwnershipOnJoin,
  resetPlayerState
} from "./playerState.js";
import {
  applyPassiveBlessings,
  castAbilityById,
  getAbilityHudText,
  getMoveItemHudText
} from "./powers.js";
import {
  openCreativeChooserMenu,
  openCreativeXpMenu,
  openGodNpcMenu,
  openOracleMenu,
  performRollAndAnnounce,
  summonGodAtPlayer
} from "./ui.js";
import { handleGodHurtRetaliation, startNpcBrain } from "./npcBrain.js";
import {
  rebuildOlympusHere,
  returnFromOlympus,
  tickOlympusAtmosphere,
  travelToOlympus
} from "./olympus.js";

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

  itemComponentRegistry.registerCustomComponent("greek_gods:ability_item", {
    onUse(event) {
      const player = event.source;
      const itemStack = event.itemStack;
      if (!player || !player.isValid || !itemStack) return;

      const abilityId = ITEM_TO_ABILITY_ID[itemStack.typeId];
      if (!abilityId) return;
      castAbilityById(player, abilityId);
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

  registerPlayerCommand("greek:kit", "Gives the Oracle of Olympus and restores unlocked move items.", (player) => {
    giveStarterKit(player, true);
  });

  registerPlayerCommand("greek:menu", "Opens the Oracle of Olympus menu.", (player) => {
    openOracleMenu(player);
  });

  registerPlayerCommand("greek:choose", "Choose your god and tier directly (Creative mode only).", (player) => {
    openCreativeChooserMenu(player);
  });

  registerPlayerCommand("greek:xp", "Set your XP level from 0 to 50 to boost lightning (Creative mode only).", (player) => {
    openCreativeXpMenu(player);
  });

  registerPlayerCommand("greek:roll", "Rolls a random blessing from the Big Three.", (player) => {
    performRollAndAnnounce(player);
  });

  registerPlayerCommand("greek:summon", "Summons a random Big Three god NPC nearby.", (player) => {
    const godId = GOD_IDS[Math.floor(Math.random() * GOD_IDS.length)];
    summonGodAtPlayer(player, godId);
  });

  registerPlayerCommand("greek:reset", "Clears your current Greek god blessing and move items.", (player) => {
    resetPlayerState(player);
    player.sendMessage("\u00a76[Olympus]\u00a7r Your divine blessing and move items have been cleared. Use the Oracle to roll again.");
  });

  registerPlayerCommand("greek:olympus", "Summons Mount Olympus in the clouds and teleports you there.", (player) => {
    travelToOlympus(player);
  });

  registerPlayerCommand("greek:return", "Returns you from Mount Olympus back to your previous location.", (player) => {
    returnFromOlympus(player);
  });

  registerPlayerCommand("greek:olympus_rebuild", "Rebuilds Mount Olympus above your current location (Creative mode only).", (player) => {
    rebuildOlympusHere(player);
  });
});

world.afterEvents.playerSpawn.subscribe((event) => {
  if (!event.initialSpawn) return;
  const player = event.player;
  system.runTimeout(() => {
    if (player.isValid) {
      reconcileZeusOwnershipOnJoin(player);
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

// Periodic passive blessings, undroppable lock enforcement & live ActionBar HUD.
let hudLoopCount = 0;
system.runInterval(() => {
  hudLoopCount++;
  const shouldEnforceLocks = hudLoopCount % 2 === 0; // every 20 ticks

  for (const player of world.getAllPlayers()) {
    if (!player.isValid) continue;
    try {
      applyPassiveBlessings(player);
      tickOlympusAtmosphere(player);
      if (shouldEnforceLocks) {
        enforceUndroppableModItems(player);
      }
    } catch {
      // Ignore transient player state errors during join/leave.
    }

    try {
      const equippable = player.getComponent("minecraft:equippable");
      const mainhand = equippable?.getEquipment(EquipmentSlot.Mainhand);
      if (!mainhand) continue;

      if (mainhand.typeId === ORACLE_ITEM_ID) {
        player.onScreenDisplay.setActionBar(getAbilityHudText(player));
      } else {
        const abilityId = ITEM_TO_ABILITY_ID[mainhand.typeId];
        if (abilityId) {
          player.onScreenDisplay.setActionBar(getMoveItemHudText(player, abilityId));
        }
      }
    } catch {
      // Ignore transient HUD errors.
    }
  }
}, 10);
