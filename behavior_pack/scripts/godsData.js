export const GOD_IDS = ["zeus", "poseidon", "hades"];

export const GOD_ROLL_WEIGHTS = {
  zeus: 10,
  poseidon: 45,
  hades: 45
};

export const RARE_CHANCE = 0.70;
export const FULL_CHANCE = 0.30;
export const MASTERY_CASTS_FOR_ASCENSION = 5;

export const ORACLE_ITEM_ID = "greek_gods:olympus_oracle";
export const SHADE_ENTITY_ID = "greek_gods:underworld_shade";

export const GODS = {
  zeus: {
    id: "zeus",
    name: "Zeus",
    title: "King of Olympus",
    uniquePerWorld: true,
    color: "\u00a7e",
    accentColor: "\u00a7b",
    entityId: "greek_gods:zeus",
    displayTag: "\u00a7l\u00a7eZeus\u00a7r\n\u00a77King of Olympus",
    themeLine: "Sky, Storms, and the Master Bolt",
    passiveLabel: "Skyborne Grace (Jump Boost & Fall Protection)",
    offeringOptions: [
      { itemId: "minecraft:gold_ingot", amount: 3, label: "3 Gold Ingots" },
      { itemId: "minecraft:lightning_rod", amount: 1, label: "1 Lightning Rod" }
    ],
    trialTributeOptions: [
      { itemId: "minecraft:lightning_rod", amount: 1, label: "1 Lightning Rod" }
    ],
    trialName: "Trial of the Tempest",
    trialPrompt: "Stand within 10 blocks of Zeus while weathering three thunder surges to earn the Master Bolt."
  },
  poseidon: {
    id: "poseidon",
    name: "Poseidon",
    title: "Lord of the Seas",
    color: "\u00a73",
    accentColor: "\u00a7b",
    entityId: "greek_gods:poseidon",
    displayTag: "\u00a7l\u00a73Poseidon\u00a7r\n\u00a77Lord of the Seas",
    themeLine: "Tides, Earthquakes, and the Maelstrom",
    passiveLabel: "Tideborn (Water Breathing & Rain/Sea Swiftness)",
    offeringOptions: [
      { itemId: "minecraft:cod", amount: 3, label: "3 Raw Cod" },
      { itemId: "minecraft:prismarine_shard", amount: 2, label: "2 Prismarine Shards" },
      { itemId: "minecraft:water_bucket", amount: 1, label: "1 Water Bucket" }
    ],
    trialTributeOptions: [
      { itemId: "minecraft:heart_of_the_sea", amount: 1, label: "1 Heart of the Sea" },
      { itemId: "minecraft:prismarine_shard", amount: 1, label: "1 Prismarine Shard" }
    ],
    trialName: "Trial of the Abyss",
    trialPrompt: "Stand within 10 blocks of Poseidon through three crashing tidal surges to earn Maelstrom Vortex."
  },
  hades: {
    id: "hades",
    name: "Hades",
    title: "Lord of the Underworld",
    color: "\u00a75",
    accentColor: "\u00a7b",
    entityId: "greek_gods:hades",
    displayTag: "\u00a7l\u00a75Hades\u00a7r\n\u00a77Lord of the Underworld",
    themeLine: "Soul Fire, Shadows, and the Dead",
    passiveLabel: "Shadeward (Fire Resistance & Night Vision)",
    offeringOptions: [
      { itemId: "minecraft:bone", amount: 4, label: "4 Bones" },
      { itemId: "minecraft:gold_ingot", amount: 3, label: "3 Gold Ingots" }
    ],
    trialTributeOptions: [
      { itemId: "minecraft:obsidian", amount: 1, label: "1 Obsidian" },
      { itemId: "minecraft:bone", amount: 4, label: "4 Bones" }
    ],
    trialName: "Trial of Tartarus",
    trialPrompt: "Stand within 10 blocks of Hades through three soul-fire pulses to earn Underworld Rift."
  }
};

export const ABILITIES = {
  zeus_small_storm: {
    id: "zeus_small_storm",
    itemId: "greek_gods:move_zeus_small_storm",
    godId: "zeus",
    name: "Small Storm",
    shortName: "Small Storm",
    tier: "base",
    cooldownTicks: 120,
    description: "Summons a 3-second overhead thundercloud with rain, sparks, and 3 bolts. Damage scales with XP level!"
  },
  zeus_sky_leap: {
    id: "zeus_sky_leap",
    itemId: "greek_gods:move_zeus_sky_leap",
    godId: "zeus",
    name: "Skyward Leap",
    shortName: "Sky Leap",
    tier: "base",
    cooldownTicks: 160,
    description: "Launches you high on a swirling cyclone updraft with Slow Falling and blasts nearby enemies away."
  },
  zeus_tempest_wrath: {
    id: "zeus_tempest_wrath",
    itemId: "greek_gods:move_zeus_tempest_wrath",
    godId: "zeus",
    name: "Tempest Wrath",
    shortName: "Tempest",
    tier: "full",
    cooldownTicks: 320,
    description: "Calls a lethal 5-wave thunderstorm (20 blocks) that spares you and obliterates everyone else! Scales with XP level."
  },
  zeus_master_bolt: {
    id: "zeus_master_bolt",
    itemId: "greek_gods:move_zeus_master_bolt",
    godId: "zeus",
    name: "Master Bolt",
    shortName: "Master Bolt",
    tier: "trial",
    cooldownTicks: 100,
    description: "Fires an aimed crackling lightning beam up to 32 blocks with massive XP-scaled bolt damage."
  },

  poseidon_tidal_surge: {
    id: "poseidon_tidal_surge",
    itemId: "greek_gods:move_poseidon_tidal_surge",
    godId: "poseidon",
    name: "Tidal Surge",
    shortName: "Tidal Surge",
    tier: "base",
    cooldownTicks: 100,
    description: "Unleashes a massive 13-block-long, 5-block-wide rolling ocean wave that sweeps and crushes foes."
  },
  poseidon_abyssal_dash: {
    id: "poseidon_abyssal_dash",
    itemId: "greek_gods:move_poseidon_abyssal_dash",
    godId: "poseidon",
    name: "Abyssal Dash",
    shortName: "Abyss Dash",
    tier: "base",
    cooldownTicks: 140,
    description: "Surges forward in a roaring seafoam wake (stronger in water or rain), battering enemies passed."
  },
  poseidon_earthshaker: {
    id: "poseidon_earthshaker",
    itemId: "greek_gods:move_poseidon_earthshaker",
    godId: "poseidon",
    name: "Earthshaker Slam",
    shortName: "Earthshaker",
    tier: "full",
    cooldownTicks: 280,
    description: "Triggers a 3-ring expanding seismic quake (10 blocks), tossing enemies skyward with Weakness & Slowness."
  },
  poseidon_maelstrom: {
    id: "poseidon_maelstrom",
    itemId: "greek_gods:move_poseidon_maelstrom",
    godId: "poseidon",
    name: "Maelstrom Vortex",
    shortName: "Maelstrom",
    tier: "trial",
    cooldownTicks: 300,
    description: "Conjures a towering 4-second waterspout vortex at your gaze (28 blocks) that pulls and crushes foes."
  },

  hades_soul_wisp: {
    id: "hades_soul_wisp",
    itemId: "greek_gods:move_hades_soul_wisp",
    godId: "hades",
    name: "Soul Wisp",
    shortName: "Soul Wisp",
    tier: "base",
    cooldownTicks: 100,
    description: "Fires a thick piercing soul-fire beam (24 blocks) applying Wither II, Blindness, and life-steal."
  },
  hades_shadow_step: {
    id: "hades_shadow_step",
    itemId: "greek_gods:move_hades_shadow_step",
    godId: "hades",
    name: "Shadow Step",
    shortName: "Shadow Step",
    tier: "base",
    cooldownTicks: 140,
    description: "Blinks up to 14 blocks ahead leaving a trail of shadow smoke with brief Invisibility & Speed II."
  },
  hades_undead_legion: {
    id: "hades_undead_legion",
    itemId: "greek_gods:move_hades_undead_legion",
    godId: "hades",
    name: "Legion of the Dead",
    shortName: "Legion",
    tier: "full",
    cooldownTicks: 360,
    description: "Raises 3 loyal Underworld Shades (max 4 active, 25s) that hunt nearby hostile monsters."
  },
  hades_underworld_rift: {
    id: "hades_underworld_rift",
    itemId: "greek_gods:move_hades_underworld_rift",
    godId: "hades",
    name: "Underworld Rift",
    shortName: "Soul Rift",
    tier: "trial",
    cooldownTicks: 320,
    description: "Opens a 5-second Tartarus fissure (26 blocks) dragging and withering foes while shielding you."
  }
};

export const ITEM_TO_ABILITY_ID = Object.fromEntries(
  Object.values(ABILITIES).map((ability) => [ability.itemId, ability.id])
);

export const ALL_MOVE_ITEM_IDS = Object.values(ABILITIES).map((ability) => ability.itemId);

export const GOD_ENTITY_TO_ID = {
  "greek_gods:zeus": "zeus",
  "greek_gods:poseidon": "poseidon",
  "greek_gods:hades": "hades"
};

export function getGodAbilities(godId) {
  return Object.values(ABILITIES).filter((ability) => ability.godId === godId);
}

export function getAbilitiesByTier(godId, tier) {
  return getGodAbilities(godId).filter((ability) => ability.tier === tier);
}

export function getTrialAbility(godId) {
  return getGodAbilities(godId).find((ability) => ability.tier === "trial");
}
