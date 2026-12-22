import { system } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import {
  GODS,
  GOD_IDS,
  MASTERY_CASTS_FOR_ASCENSION,
  getGodAbilities,
  getTrialAbility
} from "./godsData.js";
import {
  ascendPlayerToFull,
  getPlayerState,
  getUnlockedAbilities,
  getZeusOwner,
  giveStarterKit,
  isCreative,
  rollBlessing,
  savePlayerState,
  setGodAndTier,
  tryConsumeFirstMatchingOption,
  unlockTrialAbility
} from "./playerState.js";
import {
  castNpcGodPower,
  getLightningStats,
  getPlayerXpLevel,
  safePlaySound,
  safeSpawnParticle,
  spawnSafeLightning
} from "./powers.js";
import {
  getOlympusLocation,
  isPlayerAtOlympus,
  rebuildOlympusHere,
  returnFromOlympus,
  travelToOlympus
} from "./olympus.js";

const activeTrialPlayers = new Set();

function tierBadge(tier) {
  return tier === "full" ? "\u00a76FULL\u00a7r" : "\u00a7bRARE\u00a7r";
}

function showSafe(form, player, onSelect) {
  system.run(() => {
    if (!player.isValid) return;
    form.show(player).then((response) => {
      if (response.canceled || response.selection === undefined) return;
      onSelect(response.selection);
    }).catch(() => {
      // Ignore canceled/busy UI responses.
    });
  });
}

export function performRollAndAnnounce(player) {
  const state = rollBlessing(player);
  const god = GODS[state.godId];
  const unlocked = getUnlockedAbilities(state).map((a) => a.name).join(", ");
  const trialAbility = getTrialAbility(state.godId);

  if (state.godId === "zeus") {
    safePlaySound(player.dimension, "ambient.weather.thunder", player.location, {
      volume: 1.0,
      pitch: 1.05
    });
    safePlaySound(player.dimension, "random.levelup", player.location, {
      volume: 1.0,
      pitch: 1.35
    });
    safeSpawnParticle(player.dimension, "minecraft:electric_spark_particle", {
      x: player.location.x,
      y: player.location.y + 1.4,
      z: player.location.z
    });
  } else {
    safePlaySound(player.dimension, "random.levelup", player.location, {
      volume: 1.0,
      pitch: state.tier === "full" ? 1.25 : 1.0
    });
  }
  safeSpawnParticle(player.dimension, "minecraft:totem_particle", {
    x: player.location.x,
    y: player.location.y + 1.2,
    z: player.location.z
  });

  const rareBanner = state.godId === "zeus"
    ? "\u00a7e\u00a7l[RARE 10% — UNIQUE]\u00a7r "
    : "";

  player.sendMessage(
    `\u00a76[Olympus]\u00a7r ${rareBanner}Fate chose ${god.color}\u00a7l${god.name}\u00a7r [${tierBadge(state.tier)}]!\n` +
    `\u00a77Move items added:\u00a7r \u00a7f${unlocked}\u00a7r\n` +
    `\u00a77Trial-Locked:\u00a7r \u00a7d${trialAbility.name}\u00a7r (Speak with ${god.name} to unlock)`
  );
  player.onScreenDisplay.setActionBar(`${rareBanner}${god.color}\u00a7l${god.name}\u00a7r [${tierBadge(state.tier)}] \u00a77- Move items granted!`);
  return state;
}

export function openCreativeChooserMenu(player) {
  if (!isCreative(player)) {
    player.sendMessage("\u00a76[Olympus]\u00a7r Choosing a god & tier directly is available in Creative mode. Use the Oracle to roll in Survival!");
    return;
  }

  const zeusOwner = getZeusOwner();
  const form = new ActionFormData()
    .title("\u00a7l\u00a7e[Creative] Choose God")
    .body("Pick which of the Big Three gods you want to wield.\n\u00a77Only one player can hold Zeus at a time.");

  for (const id of GOD_IDS) {
    const god = GODS[id];
    let sub = god.title;
    if (id === "zeus") {
      if (zeusOwner && zeusOwner.id === player.id) {
        sub = "Held by YOU (1 per world)";
      } else if (zeusOwner) {
        sub = `Held by ${zeusOwner.name}`;
      } else {
        sub = "King of Olympus (1 per world, Available)";
      }
    }
    form.button(`${god.color}${god.name}\n\u00a78${sub}`);
  }

  showSafe(form, player, (index) => {
    const godId = GOD_IDS[index];
    if (godId) openCreativeTierMenu(player, godId);
  });
}

function announceCreativeGrant(player, godId, state, mode) {
  const god = GODS[godId];
  const unlocked = getUnlockedAbilities(state).map((a) => a.name).join(", ");
  const modeLabel = mode === "mastered"
    ? "\u00a7dFULL + TRIAL MASTERED\u00a7r"
    : tierBadge(state.tier);

  safePlaySound(player.dimension, "random.levelup", player.location, { volume: 1.0, pitch: 1.3 });
  safeSpawnParticle(player.dimension, "minecraft:totem_particle", {
    x: player.location.x,
    y: player.location.y + 1.2,
    z: player.location.z
  });
  player.sendMessage(
    `\u00a76[Creative]\u00a7r Granted ${god.color}\u00a7l${god.name}\u00a7r [${modeLabel}]!\n` +
    `\u00a77Move items added:\u00a7r \u00a7f${unlocked}\u00a7r`
  );
  player.onScreenDisplay.setActionBar(`${god.color}\u00a7l${god.name}\u00a7r [${modeLabel}]`);
}

function openZeusTransferConfirm(player, owner, mode) {
  const form = new ActionFormData()
    .title("\u00a7l\u00a7eZeus Already Claimed")
    .body(
      `Only \u00a7l1 player\u00a7r can hold \u00a7eZeus\u00a7r in this world.\n\n` +
      `Current holder: \u00a7f${owner.name}\u00a7r\n\n` +
      `Transfer Zeus to you? (This removes Zeus from ${owner.name}.)`
    )
    .button(`\u00a7eTransfer Zeus from ${owner.name}`)
    .button("Cancel");

  showSafe(form, player, (index) => {
    if (index !== 0) return;
    const result = setGodAndTier(player, "zeus", mode, true);
    announceCreativeGrant(player, "zeus", result.state, mode);
  });
}

function openCreativeTierMenu(player, godId) {
  const god = GODS[godId];
  const form = new ActionFormData()
    .title(`${god.color}\u00a7l${god.name} — Choose Tier`)
    .body(`Select which blessing tier for ${god.color}${god.name}\u00a7r.\nAll unlocked move items will be added to your inventory.`);

  const options = [
    { mode: "rare", label: "\u00a7bRare Blessing\n\u00a782 Base Move Items" },
    { mode: "full", label: "\u00a76Full Blessing\n\u00a783 Move Items (Base + Full)" },
    { mode: "mastered", label: "\u00a7dFull + Trial Mastered\n\u00a78All 4 Move Items Unlocked!" }
  ];

  for (const opt of options) {
    form.button(opt.label);
  }

  showSafe(form, player, (index) => {
    const chosen = options[index];
    if (!chosen) return;
    const result = setGodAndTier(player, godId, chosen.mode, false);
    if (result.blockedBy) {
      openZeusTransferConfirm(player, result.blockedBy, chosen.mode);
      return;
    }
    announceCreativeGrant(player, godId, result.state, chosen.mode);
  });
}

export function openCreativeXpMenu(player) {
  if (!isCreative(player)) {
    player.sendMessage("\u00a76[Olympus]\u00a7r Setting XP level directly is available in Creative mode only.");
    return;
  }

  const currentLevel = Math.min(50, getPlayerXpLevel(player));
  const form = new ModalFormData()
    .title("\u00a7l\u00a7a[Creative] Set XP Level")
    .slider("Choose XP Level (boosts Lightning damage)", 0, 50, {
      valueStep: 1,
      defaultValue: currentLevel
    });

  system.run(() => {
    if (!player.isValid) return;
    form.show(player).then((response) => {
      if (response.canceled || !response.formValues) return;
      const rawLevel = Number(response.formValues[0] ?? 0);
      const targetLevel = Math.max(0, Math.min(50, Math.round(rawLevel)));

      player.resetLevel();
      if (targetLevel > 0) {
        player.addLevels(targetLevel);
      }

      const stats = getLightningStats(player);
      safePlaySound(player.dimension, "random.levelup", player.location, { volume: 1.0, pitch: 1.15 });
      player.sendMessage(
        `\u00a7a[Creative]\u00a7r XP Level set to \u00a7e${targetLevel}\u00a7r!\n` +
        `\u00a77Lightning Damage:\u00a7r Small Storm \u00a7e${stats.smallStormDamage}\u00a7r | Master Bolt \u00a7e${stats.masterBoltDirect}\u00a7r | Tempest Wrath \u00a7e${stats.tempestBoltDamage}/bolt\u00a7r`
      );
      player.onScreenDisplay.setActionBar(`\u00a7aXP Level: \u00a7e${targetLevel} \u00a77| Lightning Boosted!`);
    }).catch(() => {
      // Ignore canceled/busy UI responses.
    });
  });
}

export function openOracleMenu(player) {
  const state = getPlayerState(player);
  const creative = isCreative(player);
  const olympusLoc = getOlympusLocation();
  const atOlympus = isPlayerAtOlympus(player);
  const olympusStatusLine = atOlympus
    ? "\u00a76Mount Olympus:\u00a7r You stand in the sanctuary of the Big Three!"
    : olympusLoc
      ? `\u00a76Mount Olympus:\u00a7r Risen in the sky (${olympusLoc.x}, ${olympusLoc.y}, ${olympusLoc.z})`
      : "\u00a76Mount Olympus:\u00a7r Ready to summon above the clouds!";
  const zeusOwner = getZeusOwner();
  const zeusStatusLine = !zeusOwner
    ? "\u00a7eZeus Throne:\u00a7r \u00a7aAvailable (10% rare roll)\u00a7r"
    : zeusOwner.id === player.id
      ? "\u00a7eZeus Throne:\u00a7r \u00a7eHeld by YOU!\u00a7r"
      : `\u00a7eZeus Throne:\u00a7r \u00a7cClaimed by ${zeusOwner.name} (Locked)\u00a7r`;
  const oddsLine = "\u00a77Roll Odds:\u00a7r \u00a7eZeus 10% [Rarest, 1/world]\u00a7r | \u00a73Poseidon 45%\u00a7r | \u00a75Hades 45%\u00a7r";

  const form = new ActionFormData().title("\u00a7l\u00a76Oracle of Olympus");

  let body = "";
  if (!state.godId) {
    body =
      "The Fates await.\n\n" +
      `${oddsLine}\n${zeusStatusLine}\n${olympusStatusLine}\n\n` +
      "\u00a7bRare Blessing (70%):\u00a7r 2 base move items (ascend later!)\n" +
      "\u00a76Full Blessing (30%):\u00a7r 3 move items immediately\n" +
      "\u00a7dTier 4 Signature:\u00a7r Complete your God's trial!";
    if (creative) {
      body += "\n\n\u00a7eCreative Mode:\u00a7r Choose any god, tier & XP level directly below!";
    }
  } else {
    const god = GODS[state.godId];
    const unlockedCount = getUnlockedAbilities(state).length;
    const trialAbility = getTrialAbility(state.godId);
    const trialText = state.trialCompleted
      ? "\u00a7aCompleted\u00a7r"
      : state.trialStatus === "ready"
        ? "\u00a7eReady to Claim!\u00a7r"
        : "\u00a77Locked (Speak with God)\u00a7r";

    body =
      `Current God: ${god.color}\u00a7l${god.name}\u00a7r — ${god.title}\n` +
      `Tier: ${tierBadge(state.tier)} | Move Items: \u00a7f${unlockedCount}/4\u00a7r\n` +
      `Mastery Casts: \u00a7f${state.casts}/${MASTERY_CASTS_FOR_ASCENSION}\u00a7r\n` +
      `Trial (${trialAbility.name}): ${trialText}\n` +
      `${zeusStatusLine}\n${olympusStatusLine}\n${oddsLine}\n\n` +
      `\u00a77Passive:\u00a7r ${god.passiveLabel}`;
  }

  form.body(body);
  const actions = [];

  if (creative) {
    form.button("\u00a7e[Creative] Choose God & Tier");
    actions.push(() => openCreativeChooserMenu(player));

    form.button("\u00a7a[Creative] Set XP Level (0-50)");
    actions.push(() => openCreativeXpMenu(player));
  }

  form.button(state.godId ? "Reroll Divine Blessing" : "Roll Divine Blessing");
  actions.push(() => {
    performRollAndAnnounce(player);
  });

  if (atOlympus) {
    form.button("\u00a7bReturn from Mount Olympus\n\u00a78Teleport back to Earth");
    actions.push(() => returnFromOlympus(player));
  } else {
    form.button(
      olympusLoc
        ? "\u00a76Travel to Mount Olympus\n\u00a78Visit Zeus, Poseidon & Hades"
        : "\u00a76Summon & Visit Mount Olympus\n\u00a78Build the sky sanctuary in the clouds"
    );
    actions.push(() => travelToOlympus(player));
  }

  if (creative && olympusLoc) {
    form.button("\u00a7e[Creative] Rebuild Olympus Here");
    actions.push(() => rebuildOlympusHere(player));
  }

  if (state.godId) {
    form.button("Powers & Unlock Guide");
    actions.push(() => openUnlockGuideMenu(player));
  }

  form.button("Summon a God NPC");
  actions.push(() => openSummonGodMenu(player));

  form.button("Restore Missing Move Items");
  actions.push(() => {
    const gave = giveStarterKit(player, true);
    if (!gave) {
      player.sendMessage("\u00a76[Olympus]\u00a7r You already carry the Oracle and all of your unlocked move items.");
    }
  });

  showSafe(form, player, (index) => {
    actions[index]?.();
  });
}

export function openUnlockGuideMenu(player) {
  const state = getPlayerState(player);
  if (!state.godId) {
    openOracleMenu(player);
    return;
  }

  const god = GODS[state.godId];
  const abilities = getGodAbilities(state.godId);
  const unlockedSet = new Set(state.unlockedIds);

  const lines = [
    `${god.color}\u00a7l${god.name}\u00a7r — ${god.themeLine}`,
    `Current Tier: ${tierBadge(state.tier)}`,
    `Passive: ${god.passiveLabel}`,
    "",
    "Each unlocked power gives you its own dedicated item to use directly!",
    ""
  ];

  for (const ability of abilities) {
    const status = unlockedSet.has(ability.id)
      ? "\u00a7a[UNLOCKED]\u00a7r"
      : ability.tier === "full"
        ? "\u00a7e[FULL TIER]\u00a7r"
        : "\u00a7d[GOD TRIAL]\u00a7r";
    lines.push(`${status} \u00a7f${ability.name}\u00a7r (${Math.round(ability.cooldownTicks / 20)}s)`);
    lines.push(`\u00a77${ability.description}\u00a7r`);
    lines.push("");
  }

  const offerings = god.offeringOptions.map((o) => o.label).join(" OR ");
  const tributes = god.trialTributeOptions.map((o) => o.label).join(" OR ");
  lines.push(`\u00a76Ascend Rare \u2192 Full:\u00a7r Cast powers ${MASTERY_CASTS_FOR_ASCENSION}x OR offer ${offerings} to ${god.name}.`);
  lines.push(`\u00a7dUnlock Tier 4:\u00a7r Complete ${god.name}'s ${god.trialName} OR offer ${tributes}.`);

  const form = new ActionFormData()
    .title(`${god.color}\u00a7l${god.name} — Guide`)
    .body(lines.join("\n"))
    .button("Back to Oracle");

  showSafe(form, player, () => openOracleMenu(player));
}

export function summonGodAtPlayer(player, godId) {
  const god = GODS[godId];
  if (!god) return null;

  const view = player.getViewDirection();
  const spawnLoc = {
    x: player.location.x + view.x * 3.5,
    y: player.location.y,
    z: player.location.z + view.z * 3.5
  };

  try {
    const entity = player.dimension.spawnEntity(god.entityId, spawnLoc);
    entity.nameTag = god.displayTag;
    safePlaySound(player.dimension, "random.orb", spawnLoc, { volume: 1.0, pitch: 0.7 });
    castNpcGodPower(entity, godId, null, true);
    player.sendMessage(`${god.color}\u00a7l${god.name}\u00a7r descends before you! Right-click them to speak.`);
    return entity;
  } catch {
    player.sendMessage(`\u00a7cCould not summon ${god.name} right there. Try an open spot.`);
    return null;
  }
}

export function openSummonGodMenu(player) {
  const form = new ActionFormData()
    .title("\u00a7l\u00a76Summon a God NPC")
    .body("Call one of the Big Three before you to complete trials, ascend, or witness their powers.");

  for (const id of GOD_IDS) {
    const god = GODS[id];
    form.button(`${god.color}${god.name}\n\u00a78${god.title}`);
  }

  showSafe(form, player, (index) => {
    const godId = GOD_IDS[index];
    if (godId) summonGodAtPlayer(player, godId);
  });
}

function startGodTrial(player, godEntity, godId) {
  const god = GODS[godId];
  if (activeTrialPlayers.has(player.id)) {
    player.sendMessage(`${god.color}[${god.name}]\u00a7r You are already undergoing a trial!`);
    return;
  }
  if (!godEntity.isValid) {
    player.sendMessage(`\u00a7c${god.name} is no longer present.`);
    return;
  }

  activeTrialPlayers.add(player.id);
  const state = getPlayerState(player);
  state.trialStatus = "active";
  savePlayerState(player, state);

  player.sendMessage(`${god.color}[${god.name}]\u00a7r \u00a7l${god.trialName} begins!\u00a7r Stay within 10 blocks for 3 surges.`);
  safePlaySound(player.dimension, "mob.evocation_illager.prepare_summon", godEntity.location, { volume: 1.0, pitch: 0.9 });

  let stage = 0;
  let elapsed = 0;

  const intervalId = system.runInterval(() => {
    if (!player.isValid || !godEntity.isValid || player.dimension.id !== godEntity.dimension.id) {
      system.clearRun(intervalId);
      activeTrialPlayers.delete(player.id);
      if (player.isValid) {
        const s = getPlayerState(player);
        if (s.trialStatus === "active") {
          s.trialStatus = "none";
          savePlayerState(player, s);
        }
        player.sendMessage(`\u00a7c[${god.name}] Trial interrupted. Speak with ${god.name} to try again.`);
      }
      return;
    }

    const dx = player.location.x - godEntity.location.x;
    const dy = player.location.y - godEntity.location.y;
    const dz = player.location.z - godEntity.location.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist > 10.5) {
      system.clearRun(intervalId);
      activeTrialPlayers.delete(player.id);
      const s = getPlayerState(player);
      s.trialStatus = "none";
      savePlayerState(player, s);
      player.sendMessage(`\u00a7c[${god.name}] You strayed too far from the trial! Speak with ${god.name} to restart.`);
      return;
    }

    if (elapsed === 0 || elapsed === 50 || elapsed === 100) {
      stage++;
      player.addEffect("resistance", 80, { amplifier: 1, showParticles: false });
      player.onScreenDisplay.setActionBar(`${god.color}${god.trialName}\u00a7r — Stage ${stage}/3`);

      const dim = player.dimension;
      const offsetLoc = {
        x: player.location.x + (Math.random() - 0.5) * 3.0,
        y: player.location.y,
        z: player.location.z + (Math.random() - 0.5) * 3.0
      };

      if (godId === "zeus") {
        safePlaySound(dim, "ambient.weather.thunder", offsetLoc, { volume: 1.0, pitch: 1.0 + stage * 0.1 });
        spawnSafeLightning(dim, offsetLoc);
        safeSpawnParticle(dim, "minecraft:electric_spark_particle", {
          x: player.location.x,
          y: player.location.y + 1.2,
          z: player.location.z
        });
      } else if (godId === "poseidon") {
        safePlaySound(dim, "random.splash", offsetLoc, { volume: 1.0, pitch: 0.75 + stage * 0.1 });
        safeSpawnParticle(dim, "minecraft:water_splash_particle", {
          x: player.location.x,
          y: player.location.y + 1.0,
          z: player.location.z
        });
        safeSpawnParticle(dim, "minecraft:bubble_column_up_particle", offsetLoc);
        try {
          player.applyKnockback({ x: (Math.random() - 0.5) * 1.1, z: (Math.random() - 0.5) * 1.1 }, 0.45);
        } catch {
          // Ignore knockback error.
        }
      } else if (godId === "hades") {
        safePlaySound(dim, "mob.wither.shoot", offsetLoc, { volume: 0.9, pitch: 0.75 + stage * 0.1 });
        safeSpawnParticle(dim, "minecraft:soul_particle", {
          x: player.location.x,
          y: player.location.y + 1.1,
          z: player.location.z
        });
        safeSpawnParticle(dim, "minecraft:blue_flame_particle", offsetLoc);
      }
    }

    if (elapsed >= 150) {
      system.clearRun(intervalId);
      activeTrialPlayers.delete(player.id);
      const s = getPlayerState(player);
      s.trialStatus = "ready";
      savePlayerState(player, s);

      const trialAbility = getTrialAbility(godId);
      safePlaySound(player.dimension, "random.levelup", player.location, { volume: 1.0, pitch: 1.2 });
      safeSpawnParticle(player.dimension, "minecraft:totem_particle", {
        x: player.location.x,
        y: player.location.y + 1.2,
        z: player.location.z
      });
      player.sendMessage(
        `${god.color}[${god.name}]\u00a7r You endured the \u00a7l${god.trialName}\u00a7r! Speak with \u00a7l${god.name}\u00a7r again to claim \u00a7d${trialAbility.name}\u00a7r!`
      );
      player.onScreenDisplay.setActionBar(`${god.color}Trial Complete!\u00a7r Speak with ${god.name}`);
      return;
    }

    elapsed += 10;
  }, 10);
}

export function openGodNpcMenu(player, godEntity, godId) {
  const god = GODS[godId];
  const state = getPlayerState(player);
  const trialAbility = getTrialAbility(godId);
  const hasThisGod = state.godId === godId;

  const form = new ActionFormData().title(`${god.color}\u00a7l${god.name}`);
  const actions = [];

  if (!hasThisGod) {
    form.body(
      `\"I am ${god.name}, ${god.title}.\"\n\n` +
      `Domain: ${god.themeLine}\n` +
      `Signature Trial Power: \u00a7d${trialAbility.name}\u00a7r\n\n` +
      (state.godId
        ? `You currently carry ${GODS[state.godId].color}${GODS[state.godId].name}'s\u00a7r blessing. Use the \u00a7eOracle of Olympus\u00a7r to reroll fate.`
        : "Use the \u00a7eOracle of Olympus\u00a7r to roll your divine blessing!")
    );

    form.button("Witness My Power");
    actions.push(() => {
      castNpcGodPower(godEntity, godId, null, true);
      player.sendMessage(`${god.color}[${god.name}]\u00a7r Behold my power!`);
    });

    form.button("Open Oracle of Olympus");
    actions.push(() => openOracleMenu(player));

    form.button("Close");
    actions.push(() => {});
  } else {
    const offeringsText = god.offeringOptions.map((o) => o.label).join(" or ");
    const tributesText = god.trialTributeOptions.map((o) => o.label).join(" or ");

    let statusLine = `Blessing: ${tierBadge(state.tier)} | Casts: \u00a7f${state.casts}/${MASTERY_CASTS_FOR_ASCENSION}\u00a7r\n`;
    if (state.trialCompleted) {
      statusLine += `Trial (${trialAbility.name}): \u00a7aUnlocked!\u00a7r`;
    } else if (state.trialStatus === "ready") {
      statusLine += `Trial (${trialAbility.name}): \u00a7eReady to Claim!\u00a7r`;
    } else if (state.trialStatus === "active") {
      statusLine += `Trial (${trialAbility.name}): \u00a7bIn Progress...\u00a7r`;
    } else {
      statusLine += `Trial (${trialAbility.name}): \u00a77Locked\u00a7r\n\u00a77${god.trialPrompt}\u00a7r`;
    }

    form.body(`\"Welcome, champion of ${god.name}.\"\n\n${statusLine}`);

    if (state.tier === "rare") {
      const canMastery = state.casts >= MASTERY_CASTS_FOR_ASCENSION;
      form.button(
        canMastery
          ? `\u00a76Ascend to Full!\n\u00a78Mastery reached (${state.casts}/${MASTERY_CASTS_FOR_ASCENSION})`
          : `Ascend (Mastery ${state.casts}/${MASTERY_CASTS_FOR_ASCENSION})\n\u00a78Cast your powers ${MASTERY_CASTS_FOR_ASCENSION} times`
      );
      actions.push(() => {
        if (state.casts >= MASTERY_CASTS_FOR_ASCENSION) {
          ascendPlayerToFull(player);
          safePlaySound(player.dimension, "random.levelup", player.location, { volume: 1.0, pitch: 1.25 });
          player.sendMessage(`${god.color}[${god.name}]\u00a7r You ascended to your \u00a76Full Blessing\u00a7r! Your new move item has been added.`);
        } else {
          player.sendMessage(`${god.color}[${god.name}]\u00a7r Cast your powers ${MASTERY_CASTS_FOR_ASCENSION - state.casts} more times, or present a Sacred Offering.`);
        }
      });

      form.button(`Ascend via Offering\n\u00a78${offeringsText}`);
      actions.push(() => {
        const consumed = tryConsumeFirstMatchingOption(player, god.offeringOptions);
        if (consumed) {
          ascendPlayerToFull(player);
          safePlaySound(player.dimension, "random.levelup", player.location, { volume: 1.0, pitch: 1.25 });
          player.sendMessage(`${god.color}[${god.name}]\u00a7r Accepted ${consumed.label}! You ascended to \u00a76Full Blessing\u00a7r and received your new move item.`);
        } else {
          player.sendMessage(`${god.color}[${god.name}]\u00a7r Bring ${offeringsText} to ascend.`);
        }
      });
    }

    if (!state.trialCompleted) {
      if (state.trialStatus === "ready") {
        form.button(`\u00a7dClaim ${trialAbility.name}!\n\u00a78Unlock Tier 4 Signature Move Item`);
        actions.push(() => {
          const unlocked = unlockTrialAbility(player);
          if (unlocked) {
            safePlaySound(player.dimension, "random.levelup", player.location, { volume: 1.0, pitch: 1.35 });
            castNpcGodPower(godEntity, godId, player, true);
            player.sendMessage(`${god.color}[${god.name}]\u00a7r Behold \u00a7d\u00a7l${unlocked.name}\u00a7r! Its move item has been placed in your inventory!`);
          }
        });
      } else {
        form.button(`Begin ${god.trialName}\n\u00a78Endure 3 surges near ${god.name}`);
        actions.push(() => startGodTrial(player, godEntity, godId));

        form.button(`Tribute for ${trialAbility.name}\n\u00a78${tributesText}`);
        actions.push(() => {
          const consumed = tryConsumeFirstMatchingOption(player, god.trialTributeOptions);
          if (consumed) {
            const s = getPlayerState(player);
            s.trialStatus = "ready";
            savePlayerState(player, s);
            safePlaySound(player.dimension, "random.orb", player.location, { volume: 1.0, pitch: 1.2 });
            player.sendMessage(`${god.color}[${god.name}]\u00a7r Tribute accepted (${consumed.label})! Speak with ${god.name} again to claim \u00a7d${trialAbility.name}\u00a7r.`);
          } else {
            player.sendMessage(`${god.color}[${god.name}]\u00a7r Bring ${tributesText} to prove your devotion.`);
          }
        });
      }
    }

    form.button("Witness My Power");
    actions.push(() => {
      castNpcGodPower(godEntity, godId, null, true);
      player.sendMessage(`${god.color}[${god.name}]\u00a7r Behold the might of Olympus!`);
    });

    form.button("Close");
    actions.push(() => {});
  }

  showSafe(form, player, (index) => {
    actions[index]?.();
  });
}
