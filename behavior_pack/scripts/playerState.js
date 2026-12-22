import { ItemStack, system } from "@minecraft/server";
import {
  ABILITIES,
  CONDUIT_ITEM_ID,
  FULL_CHANCE,
  GODS,
  GOD_IDS,
  ORACLE_ITEM_ID,
  getAbilitiesByTier,
  getGodAbilities,
  getTrialAbility
} from "./godsData.js";

const STATE_PROPERTY_KEY = "greek_gods:state";

// Map<playerId, Map<abilityId, readyAtTick>>
const cooldownsByPlayer = new Map();

function defaultState() {
  return {
    godId: null,
    tier: null, // "rare" | "full" | null
    trialStatus: "none", // "none" | "active" | "ready" | "completed"
    trialCompleted: false,
    casts: 0,
    selectedAbilityId: null,
    starterGiven: false,
    unlockedIds: []
  };
}

export function getPlayerState(player) {
  try {
    const raw = player.getDynamicProperty(STATE_PROPERTY_KEY);
    if (typeof raw === "string" && raw.length > 0) {
      const parsed = JSON.parse(raw);
      return {
        ...defaultState(),
        ...parsed,
        unlockedIds: Array.isArray(parsed.unlockedIds) ? parsed.unlockedIds : []
      };
    }
  } catch {
    // Fallback to clean state if property was malformed.
  }
  return defaultState();
}

export function savePlayerState(player, state) {
  try {
    player.setDynamicProperty(STATE_PROPERTY_KEY, JSON.stringify(state));
  } catch {
    // Ignore transient persistence failures.
  }
}

export function clearPlayerCooldowns(playerId) {
  cooldownsByPlayer.delete(playerId);
}

export function getCooldownRemainingTicks(playerId, abilityId) {
  const playerMap = cooldownsByPlayer.get(playerId);
  if (!playerMap) return 0;
  const readyAt = playerMap.get(abilityId) ?? 0;
  return Math.max(0, readyAt - system.currentTick);
}

export function setAbilityCooldown(playerId, abilityId, cooldownTicks) {
  let playerMap = cooldownsByPlayer.get(playerId);
  if (!playerMap) {
    playerMap = new Map();
    cooldownsByPlayer.set(playerId, playerMap);
  }
  playerMap.set(abilityId, system.currentTick + cooldownTicks);
}

export function rollBlessing(player) {
  const previous = getPlayerState(player);
  const godId = GOD_IDS[Math.floor(Math.random() * GOD_IDS.length)];
  const tier = Math.random() < FULL_CHANCE ? "full" : "rare";

  const baseIds = getAbilitiesByTier(godId, "base").map((a) => a.id);
  const fullIds = tier === "full" ? getAbilitiesByTier(godId, "full").map((a) => a.id) : [];
  const unlockedIds = [...baseIds, ...fullIds];

  const nextState = {
    godId,
    tier,
    trialStatus: "none",
    trialCompleted: false,
    casts: 0,
    selectedAbilityId: unlockedIds[0] ?? null,
    starterGiven: previous.starterGiven,
    unlockedIds
  };

  savePlayerState(player, nextState);
  clearPlayerCooldowns(player.id);
  return nextState;
}

export function resetPlayerState(player) {
  const previous = getPlayerState(player);
  const next = {
    ...defaultState(),
    starterGiven: previous.starterGiven
  };
  savePlayerState(player, next);
  clearPlayerCooldowns(player.id);
  return next;
}

export function getUnlockedAbilities(state) {
  if (!state.godId) return [];
  const allowed = new Set(state.unlockedIds);
  return getGodAbilities(state.godId).filter((ability) => allowed.has(ability.id));
}

export function getSelectedAbility(state) {
  const unlocked = getUnlockedAbilities(state);
  if (unlocked.length === 0) return null;
  const found = unlocked.find((a) => a.id === state.selectedAbilityId);
  return found ?? unlocked[0];
}

export function selectAbility(player, abilityId) {
  const state = getPlayerState(player);
  if (!state.unlockedIds.includes(abilityId)) return null;
  state.selectedAbilityId = abilityId;
  savePlayerState(player, state);
  return ABILITIES[abilityId] ?? null;
}

export function cycleSelectedAbility(player) {
  const state = getPlayerState(player);
  const unlocked = getUnlockedAbilities(state);
  if (unlocked.length === 0) return null;

  const currentIdx = unlocked.findIndex((a) => a.id === state.selectedAbilityId);
  const nextIdx = (currentIdx + 1) % unlocked.length;
  const nextAbility = unlocked[nextIdx];
  state.selectedAbilityId = nextAbility.id;
  savePlayerState(player, state);
  return nextAbility;
}

export function ascendPlayerToFull(player) {
  const state = getPlayerState(player);
  if (!state.godId || state.tier === "full") return state;

  state.tier = "full";
  const fullIds = getAbilitiesByTier(state.godId, "full").map((a) => a.id);
  const unlockedSet = new Set(state.unlockedIds);
  for (const id of fullIds) {
    unlockedSet.add(id);
  }
  state.unlockedIds = [...unlockedSet];
  if (!state.selectedAbilityId && state.unlockedIds.length > 0) {
    state.selectedAbilityId = state.unlockedIds[0];
  }
  savePlayerState(player, state);
  return state;
}

export function unlockTrialAbility(player) {
  const state = getPlayerState(player);
  if (!state.godId) return null;

  const trialAbility = getTrialAbility(state.godId);
  if (!trialAbility) return null;

  state.trialStatus = "completed";
  state.trialCompleted = true;
  if (!state.unlockedIds.includes(trialAbility.id)) {
    state.unlockedIds.push(trialAbility.id);
  }
  state.selectedAbilityId = trialAbility.id;
  savePlayerState(player, state);
  return trialAbility;
}

export function recordAbilityCast(player) {
  const state = getPlayerState(player);
  state.casts = (state.casts ?? 0) + 1;
  savePlayerState(player, state);
  return state;
}

export function getContainer(player) {
  const inv = player.getComponent("minecraft:inventory");
  return inv?.container ?? null;
}

export function countItemInInventory(player, itemId) {
  const container = getContainer(player);
  if (!container) return 0;
  let total = 0;
  for (let i = 0; i < container.size; i++) {
    const stack = container.getItem(i);
    if (stack && stack.typeId === itemId) {
      total += stack.amount;
    }
  }
  return total;
}

export function hasItemInInventory(player, itemId, amount = 1) {
  return countItemInInventory(player, itemId) >= amount;
}

export function consumeItemFromInventory(player, itemId, amount = 1) {
  const container = getContainer(player);
  if (!container || countItemInInventory(player, itemId) < amount) {
    return false;
  }

  let remaining = amount;
  for (let i = 0; i < container.size && remaining > 0; i++) {
    const stack = container.getItem(i);
    if (!stack || stack.typeId !== itemId) continue;

    if (stack.amount <= remaining) {
      remaining -= stack.amount;
      container.setItem(i, undefined);
    } else {
      stack.amount -= remaining;
      container.setItem(i, stack);
      remaining = 0;
    }
  }
  return remaining === 0;
}

export function tryConsumeFirstMatchingOption(player, options) {
  for (const option of options) {
    if (consumeItemFromInventory(player, option.itemId, option.amount)) {
      return option;
    }
  }
  return null;
}

export function giveStarterKit(player, force = false) {
  const state = getPlayerState(player);
  if (state.starterGiven && !force) return false;

  const container = getContainer(player);
  if (!container) return false;

  let gaveAny = false;
  if (!hasItemInInventory(player, ORACLE_ITEM_ID, 1)) {
    const leftover = container.addItem(new ItemStack(ORACLE_ITEM_ID, 1));
    if (leftover) {
      player.dimension.spawnItem(leftover, player.location);
    }
    gaveAny = true;
  }

  if (!hasItemInInventory(player, CONDUIT_ITEM_ID, 1)) {
    const leftover = container.addItem(new ItemStack(CONDUIT_ITEM_ID, 1));
    if (leftover) {
      player.dimension.spawnItem(leftover, player.location);
    }
    gaveAny = true;
  }

  if (!state.starterGiven) {
    state.starterGiven = true;
    savePlayerState(player, state);
  }

  if (gaveAny) {
    const godNote = state.godId ? `${GODS[state.godId].color}${GODS[state.godId].name}\u00a7r` : "no god yet";
    player.sendMessage(
      `\u00a76[Olympus]\u00a7r You received the \u00a7eOracle of Olympus\u00a7r and \u00a7bDivine Conduit\u00a7r (${godNote}). Right-click the Oracle to roll your fate!`
    );
  }

  return gaveAny;
}
