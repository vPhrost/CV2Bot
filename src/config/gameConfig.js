module.exports = {
  maxSpirit: 25,

  // Put role IDs here for people allowed to change /setgamestatus.
  // Example: ["123456789012345678", "987654321098765432"]
  statusManagerRoleIds: [],

  gameStatuses: {
    open: { label: "Open", emoji: "🟢", color: 0x57f287 },
    testing: { label: "Testing", emoji: "🟡", color: 0xfee75c },
    development: { label: "In Development", emoji: "🔴", color: 0xed4245 },
    closed: { label: "Closed", emoji: "🔒", color: 0x5865f2 }
  },

  races: [
    { id: "soul_reaper", label: "Soul Reaper", emoji: "🗡️", color: 0x9cc9ff },
    { id: "quincy", label: "Quincy", emoji: "🏹", color: 0xdff7ff },
    { id: "hollow", label: "Hollow", emoji: "👹", color: 0xb16cff }
  ],

  clansByRace: {
    soul_reaper: [
      { id: "kurosaki", label: "Kurosaki", bonus: "+Reiatsu scaling" },
      { id: "kuchiki", label: "Kuchiki", bonus: "+Focus / Kido control" },
      { id: "shihoin", label: "Shihoin", bonus: "+Speed" },
      { id: "yamamoto", label: "Yamamoto", bonus: "+Raw pressure" },
      { id: "urahara", label: "Urahara", bonus: "+Utility efficiency" },
      { id: "zaraki", label: "Zaraki", bonus: "+Strength" },
      { id: "shiba", label: "Shiba", bonus: "+Hybrid scaling" },
      { id: "hisagi", label: "Hisagi", bonus: "+Durability" }
    ],
    quincy: [
      { id: "ishida", label: "Ishida", bonus: "+Projectile efficiency" },
      { id: "haschwalth", label: "Haschwalth", bonus: "+Defensive balance" },
      { id: "bazz", label: "Bazz", bonus: "+Burst damage" },
      { id: "candice", label: "Candice", bonus: "+Speed / lightning pressure" },
      { id: "as_nodt", label: "As Nodt", bonus: "+Control pressure" }
    ],
    hollow: [
      { id: "none", label: "None", bonus: "No clan bonus" },
      { id: "adjuchas", label: "Adjuchas", bonus: "+Balanced Hollow growth" },
      { id: "vasto_lorde", label: "Vasto Lorde", bonus: "+High pressure" },
      { id: "gillian", label: "Gillian", bonus: "+Durability" }
    ]
  },

  mainTraits: [
    { id: "none", label: "None", description: "No main trait selected." },
    { id: "sharpshooter", label: "Sharpshooter", description: "+Projectile damage and precision." },
    { id: "battle_instinct", label: "Battle Instinct", description: "+Close-range reaction and combo pressure." },
    { id: "iron_body", label: "Iron Body", description: "+Durability and stun resistance." },
    { id: "reiatsu_overflow", label: "Reiatsu Overflow", description: "+Ability damage, weaker sustain." },
    { id: "spiritual_focus", label: "Spiritual Focus", description: "+Cooldown flow and ability efficiency." },
    { id: "hollow_corruption", label: "Hollow Corruption", description: "+Aggression and sustain, weaker control." }
  ],

  stats: ["Strength", "Speed", "Durability", "Reiatsu", "Focus", "Instinct"],

  defaultBuild: {
    race: "soul_reaper",
    clan: "kurosaki",
    mainTrait: "none",
    stats: {
      Strength: 0,
      Speed: 0,
      Durability: 0,
      Reiatsu: 0,
      Focus: 0,
      Instinct: 0
    },
    modifiers: []
  },

  // Add more dropdown options here anytime.
  // category controls which dropdown they appear under.
  modifiers: [
    // Quincy Active
    { id: "bow", label: "Bow", type: "Active", category: "Quincy", spiritCost: 2, damageType: "Reiatsu", description: "Basic spirit bow pressure." },
    { id: "charged_shot", label: "Charged Shot", type: "Active", category: "Quincy", spiritCost: 6, damageType: "Reiatsu", description: "Charged piercing shot." },
    { id: "piercing_light", label: "Piercing Light", type: "Active", category: "Quincy", spiritCost: 5, damageType: "Reiatsu", description: "Precise piercing projectile." },
    { id: "reishi_string", label: "Reishi String", type: "Active", category: "Quincy", spiritCost: 4, damageType: "Reiatsu", description: "Reishi control utility." },
    { id: "scatter", label: "Scatter", type: "Active", category: "Quincy", spiritCost: 5, damageType: "Reiatsu", description: "Multi-shot pressure." },
    { id: "waveshot", label: "Waveshot", type: "Active", category: "Quincy", spiritCost: 6, damageType: "Reiatsu", description: "Wide ranged burst." },

    // Kido Active
    { id: "byakurai", label: "Byakurai", type: "Active", category: "Kido", spiritCost: 4, damageType: "Reiatsu", description: "Fast lightning-like Kido shot." },
    { id: "geki", label: "Geki", type: "Active", category: "Kido", spiritCost: 5, damageType: "Control", description: "Stun/control Kido." },
    { id: "hainawa", label: "Hainawa", type: "Active", category: "Kido", spiritCost: 4, damageType: "Control", description: "Binding rope Kido." },
    { id: "shakkaho", label: "Shakkaho", type: "Active", category: "Kido", spiritCost: 6, damageType: "Reiatsu", description: "High burst fire Kido." },
    { id: "tsuzuri_raiden", label: "Tsuzuri Raiden", type: "Active", category: "Kido", spiritCost: 5, damageType: "Reiatsu", description: "Electric close-range current." },
    { id: "tozansho", label: "Tozansho", type: "Active", category: "Kido", spiritCost: 5, damageType: "Defense", description: "Defensive barrier Kido." },
    { id: "tenren", label: "Tenren", type: "Active", category: "Kido", spiritCost: 4, damageType: "Reiatsu", description: "Wind-like pressure slash." },
    { id: "fushibi", label: "Fushibi", type: "Active", category: "Kido", spiritCost: 4, damageType: "Utility", description: "Trap/setup Kido." },
    { id: "gaki_rekko", label: "Gaki Rekko", type: "Active", category: "Kido", spiritCost: 6, damageType: "Reiatsu", description: "Multi-beam Kido burst." },
    { id: "hyapporankan", label: "Hyapporankan", type: "Active", category: "Kido", spiritCost: 7, damageType: "Control", description: "High-level restraint Kido." },
    { id: "kuro", label: "Kuro", type: "Active", category: "Kido", spiritCost: 8, damageType: "Reiatsu", description: "Heavy dark Kido burst." },
    { id: "shitotsu_sansen", label: "Shitotsu Sansen", type: "Active", category: "Kido", spiritCost: 5, damageType: "Control", description: "Tri-point binding Kido." },
    { id: "rikujokuro", label: "Rikujokuro", type: "Active", category: "Kido", spiritCost: 7, damageType: "Control", description: "High-level binding Kido." },

    // Kenjutsu Active
    { id: "carve", label: "Carve", type: "Active", category: "Kenjutsu", spiritCost: 2, damageType: "Strength", description: "Basic sword pressure skill." },
    { id: "kaido", label: "Kaido", type: "Active", category: "Kenjutsu", spiritCost: 3, damageType: "Support", description: "Support/healing technique." },

    // Passive Modifiers
    { id: "posture_break_core", label: "Posture Break Core", type: "Passive", category: "Combat", spiritCost: 3, damageType: "Strength", description: "+Posture damage." },
    { id: "reiatsu_regen_core", label: "Reiatsu Regen Core", type: "Passive", category: "Spirit", spiritCost: 3, damageType: "Focus", description: "+Reiatsu sustain." },
    { id: "cooldown_core", label: "Cooldown Core", type: "Passive", category: "Spirit", spiritCost: 4, damageType: "Focus", description: "+Cooldown flow." },
    { id: "defense_core", label: "Defense Core", type: "Passive", category: "Defense", spiritCost: 3, damageType: "Durability", description: "+Survivability." },
    { id: "mobility_core", label: "Mobility Core", type: "Passive", category: "Speed", spiritCost: 3, damageType: "Speed", description: "+Movement efficiency." },
    { id: "glass_cannon_binding", label: "Glass Cannon Binding", type: "Passive", category: "Risk", spiritCost: 5, damageType: "Reiatsu", description: "+Damage, weaker defense." }
  ]
};
