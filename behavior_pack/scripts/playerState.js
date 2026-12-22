import { GameMode, ItemLockMode, ItemStack, system, world } from "@minecraft/server";
import {
  ABILITIES,
  ALL_MOVE_ITEM_IDS,
  FULL_CHANCE,
  GODS,
  GOD_IDS,
  GOD_ROLL_WEIGHTS,
  ORACLE_ITEM_ID,
  getAbilitiesByTier,
  getGodAbilities,
  getTrialAbility
} from "./godsData.js";

const STATE_PROPERTY_KEY = "greek_gods:state";
const ZEUS_OWNER_KEY = "greek_gods:zeus_owner";

// Map<playerId, Map<abilityId, readyAtTick>>
const cooldownsByPlayer = new Map();

function defaultState() {
  return {
    godId: null,
    tier: null, // "rare" | "full" | null
    trialStatus: "none", // "none" | "active" | "ready" | "completed"
    trialCompleted: false,
    casts: 0,
    starterGiven: false,
    unlockedIds: []
  };
}

export function isCreative(player) {
  try {
    return player.getGameMode() === GameMode.Creative;
  } catch {
    return false;
  }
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

export function getUnlockedAbilities(state) {
  if (!state.godId) return [];
  const allowed = new Set(state.unlockedIds);
  return getGodAbilities(state.godId).filter((ability) => allowed.has(ability.id));
}

export function createLockedItem(itemId) {
  const stack = new ItemStack(itemId, 1);
  stack.lockMode = ItemLockMode.inventory;
  stack.keepOnDeath = true;
  return stack;
}

export function enforceUndroppableModItems(player) {
  const container = getContainer(player);
  if (!container) return;

  const modItemSet = new Set([ORACLE_ITEM_ID, ...ALL_MOVE_ITEM_IDS]);
  for (let i = 0; i < container.size; i++) {
    const stack = container.getItem(i);
    if (!stack || !modItemSet.has(stack.typeId)) continue;

    if (stack.lockMode !== ItemLockMode.inventory || !stack.keepOnDeath) {
      stack.lockMode = ItemLockMode.inventory;
      stack.keepOnDeath = true;
      container.setItem(i, stack);
    }
  }
}

export function syncMoveItems(player, state) {
  const container = getContainer(player);
  if (!container) return false;

  const unlockedAbilities = getUnlockedAbilities(state);
  const keepItemIds = new Set(unlockedAbilities.map((a) => a.itemId));
  const moveItemSet = new Set(ALL_MOVE_ITEM_IDS);

  let changed = false;

  // Remove old god / locked / duplicate move items, and lock valid ones.
  const seenItemIds = new Set();
  for (let i = 0; i < container.size; i++) {
    const stack = container.getItem(i);
    if (!stack || !moveItemSet.has(stack.typeId)) continue;

    if (!keepItemIds.has(stack.typeId) || seenItemIds.has(stack.typeId)) {
      container.setItem(i, undefined);
      changed = true;
    } else {
      seenItemIds.add(stack.typeId);
      let dirty = false;
      if (stack.amount > 1) {
        stack.amount = 1;
        dirty = true;
      }
      if (stack.lockMode !== ItemLockMode.inventory) {
        stack.lockMode = ItemLockMode.inventory;
        dirty = true;
      }
      if (!stack.keepOnDeath) {
        stack.keepOnDeath = true;
        dirty = true;
      }
      if (dirty) {
        container.setItem(i, stack);
      }
    }
  }

  // Grant any unlocked move items not yet carried.
  for (const ability of unlockedAbilities) {
    if (seenItemIds.has(ability.itemId)) continue;
    const leftover = container.addItem(createLockedItem(ability.itemId));
    if (leftover) {
      player.dimension.spawnItem(leftover, player.location);
    }
    seenItemIds.add(ability.itemId);
    changed = true;
  }

  return changed;
}

export function getZeusOwner() {
  try {
    const raw = world.getDynamicProperty(ZEUS_OWNER_KEY);
    if (typeof raw === "string" && raw.length > 0) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.id === "string") {
        return { id: parsed.id, name: String(parsed.name ?? "Unknown") };
      }
    }
  } catch {
    // Fallback to scanning active players below.
  }

  // Fallback scan in case an existing world already has a Zeus player.
  try {
    for (const p of world.getAllPlayers()) {
      if (!p.isValid) continue;
      const st = getPlayerState(p);
      if (st.godId === "zeus") {
        setZeusOwner(p);
        return { id: p.id, name: p.name };
      }
    }
  } catch {
    // Ignore transient errors.
  }
  return null;
}

export function setZeusOwner(player) {
  try {
    if (!player) {
      world.setDynamicProperty(ZEUS_OWNER_KEY, undefined);
    } else {
      world.setDynamicProperty(
        ZEUS_OWNER_KEY,
        JSON.stringify({ id: player.id, name: player.name })
      );
    }
  } catch {
    // Ignore transient persistence failures.
  }
}

export function clearZeusOwnerIfMatch(playerId) {
  const owner = getZeusOwner();
  if (owner && owner.id === playerId) {
    setZeusOwner(null);
    return true;
  }
  return false;
}

export function reconcileZeusOwnershipOnJoin(player) {
  const state = getPlayerState(player);
  if (state.godId !== "zeus") return;

  const owner = getZeusOwner();
  if (!owner) {
    setZeusOwner(player);
    return;
  }
  if (owner.id !== player.id) {
    const next = {
      ...defaultState(),
      starterGiven: state.starterGiven
    };
    savePlayerState(player, next);
    clearPlayerCooldowns(player.id);
    syncMoveItems(player, next);
    player.sendMessage(
      `\u00a76[Olympus]\u00a7r Only one champion may hold \u00a7eZeus\u00a7r. Zeus is currently held by \u00a7f${owner.name}\u00a7r, so your blessing was cleared. Use the Oracle to roll again!`
    );
  }
}

function pickWeightedGodId(excludeZeus) {
  const entries = GOD_IDS
    .filter((id) => !(excludeZeus && id === "zeus"))
    .map((id) => ({ id, weight: Math.max(0, Number(GOD_ROLL_WEIGHTS[id] ?? 0)) }));

  const totalWeight = entries.reduce((sum, e) => sum + e.weight, 0);
  if (totalWeight <= 0) return "poseidon";

  let roll = Math.random() * totalWeight;
  for (const entry of entries) {
    roll -= entry.weight;
    if (roll <= 0) return entry.id;
  }
  return entries[entries.length - 1].id;
}

export function rollBlessing(player) {
  const previous = getPlayerState(player);
  const owner = getZeusOwner();
  const zeusLockedByOther = Boolean(owner && owner.id !== player.id);

  const godId = pickWeightedGodId(zeusLockedByOther);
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
    starterGiven: previous.starterGiven,
    unlockedIds
  };

  savePlayerState(player, nextState);
  clearPlayerCooldowns(player.id);
  syncMoveItems(player, nextState);

  if (godId === "zeus") {
    const wasOwner = owner && owner.id === player.id;
    setZeusOwner(player);
    if (!wasOwner) {
      try {
        world.sendMessage(`\u00a7e\u00a7l[OLYMPUS]\u00a7r \u00a7f${player.name}\u00a7r pulled the \u00a7eRAREST\u00a7r blessing: \u00a7e\u00a7lZeus\u00a7r! (No one else can claim Zeus.)`);
      } catch {
        // Ignore broadcast errors.
      }
    }
  } else if (owner && owner.id === player.id) {
    clearZeusOwnerIfMatch(player.id);
    try {
      world.sendMessage(`\u00a76[Olympus]\u00a7r \u00a7f${player.name}\u00a7r relinquished \u00a7eZeus\u00a7r — the King of Olympus is now unclaimed!`);
    } catch {
      // Ignore broadcast errors.
    }
  }

  return nextState;
}

export function setGodAndTier(player, godId, mode, forceTransfer = false) {
  const previous = getPlayerState(player);
  if (!GODS[godId]) return { state: previous, blockedBy: null };

  if (godId === "zeus") {
    const owner = getZeusOwner();
    if (owner && owner.id !== player.id) {
      if (!forceTransfer) {
        return { state: previous, blockedBy: owner };
      }

      // Clear previous online owner's Zeus state cleanly.
      try {
        const prevPlayer = world.getAllPlayers().find((p) => p.isValid && p.id === owner.id);
        if (prevPlayer) {
          const prevSt = getPlayerState(prevPlayer);
          const cleared = {
            ...defaultState(),
            starterGiven: prevSt.starterGiven
          };
          savePlayerState(prevPlayer, cleared);
          clearPlayerCooldowns(prevPlayer.id);
          syncMoveItems(prevPlayer, cleared);
          prevPlayer.sendMessage(
            `\u00a76[Olympus]\u00a7r \u00a7eZeus\u00a7r was transferred to \u00a7f${player.name}\u00a7r. Use the Oracle to roll again!`
          );
        }
      } catch {
        // Ignore if previous player just disconnected.
      }
    }
    setZeusOwner(player);
  } else if (previous.godId === "zeus") {
    if (clearZeusOwnerIfMatch(player.id)) {
      try {
        world.sendMessage(`\u00a76[Olympus]\u00a7r \u00a7f${player.name}\u00a7r relinquished \u00a7eZeus\u00a7r — the King of Olympus is now unclaimed!`);
      } catch {
        // Ignore broadcast errors.
      }
    }
  }

  const baseIds = getAbilitiesByTier(godId, "base").map((a) => a.id);
  const fullIds = mode === "full" || mode === "mastered"
    ? getAbilitiesByTier(godId, "full").map((a) => a.id)
    : [];
  const trialIds = mode === "mastered"
    ? getAbilitiesByTier(godId, "trial").map((a) => a.id)
    : [];

  const unlockedIds = [...baseIds, ...fullIds, ...trialIds];
  const nextState = {
    godId,
    tier: mode === "rare" ? "rare" : "full",
    trialStatus: mode === "mastered" ? "completed" : "none",
    trialCompleted: mode === "mastered",
    casts: 0,
    starterGiven: previous.starterGiven,
    unlockedIds
  };

  savePlayerState(player, nextState);
  clearPlayerCooldowns(player.id);
  syncMoveItems(player, nextState);
  return { state: nextState, blockedBy: null };
}

export function resetPlayerState(player) {
  const previous = getPlayerState(player);
  const wasZeus = previous.godId === "zeus";
  const next = {
    ...defaultState(),
    starterGiven: previous.starterGiven
  };
  savePlayerState(player, next);
  clearPlayerCooldowns(player.id);
  syncMoveItems(player, next);
  if (wasZeus && clearZeusOwnerIfMatch(player.id)) {
    try {
      world.sendMessage(`\u00a76[Olympus]\u00a7r \u00a7f${player.name}\u00a7r relinquished \u00a7eZeus\u00a7r — the King of Olympus is now unclaimed!`);
    } catch {
      // Ignore broadcast errors.
    }
  }
  return next;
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
  savePlayerState(player, state);
  syncMoveItems(player, state);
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
  savePlayerState(player, state);
  syncMoveItems(player, state);
  return trialAbility;
}

export function recordAbilityCast(player) {
  const state = getPlayerState(player);
  state.casts = (state.casts ?? 0) + 1;
  savePlayerState(player, state);
  return state;
}

export function giveStarterKit(player, force = false) {
  const state = getPlayerState(player);
  if (state.starterGiven && !force) return false;

  const container = getContainer(player);
  if (!container) return false;

  let gaveAny = false;
  if (!hasItemInInventory(player, ORACLE_ITEM_ID, 1)) {
    const leftover = container.addItem(createLockedItem(ORACLE_ITEM_ID));
    if (leftover) {
      player.dimension.spawnItem(leftover, player.location);
    }
    gaveAny = true;
  }

  enforceUndroppableModItems(player);

  if (syncMoveItems(player, state)) {
    gaveAny = true;
  }

  if (!state.starterGiven) {
    state.starterGiven = true;
    savePlayerState(player, state);
  }

  if (gaveAny) {
    const godNote = state.godId ? `${GODS[state.godId].color}${GODS[state.godId].name}\u00a7r` : "no god yet";
    player.sendMessage(
      `\u00a76[Olympus]\u00a7r Synced the \u00a7eOracle of Olympus\u00a7r and your unlocked move items (${godNote}). Use each move item directly to cast!`
    );
  }

  return gaveAny;
}
