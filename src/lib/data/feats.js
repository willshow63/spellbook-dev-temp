// D&D 5e Feats data

export const featsData = {
  'Alert': {
    description: 'Always on the lookout for danger, you gain: +5 to initiative, can\'t be surprised while conscious, and other creatures don\'t gain advantage on attack rolls against you as a result of being unseen.',
    prerequisite: null
  },
  'Athlete': {
    description: 'You have undergone extensive physical training. Increase Str or Dex by 1. When prone, standing up uses only 5 feet of movement. Climbing doesn\'t cost extra movement. You can make a running long jump or high jump after moving only 5 feet.',
    prerequisite: null
  },
  'Actor': {
    description: 'Skilled at mimicry and dramatics. Increase Cha by 1. You have advantage on Deception and Performance checks when trying to pass yourself off as a different person. You can mimic the speech of another person or sounds made by other creatures.',
    prerequisite: null
  },
  'Charger': {
    description: 'When you use your action to Dash, you can use a bonus action to make one melee weapon attack or to shove a creature. If you move at least 10 feet in a straight line, you gain +5 damage on the attack or push the target 10 feet.',
    prerequisite: null
  },
  'Crossbow Expert': {
    description: 'You ignore the loading quality of crossbows. Being within 5 feet of a hostile creature doesn\'t impose disadvantage on ranged attacks. When you use the Attack action with a one-handed weapon, you can use a bonus action to attack with a hand crossbow.',
    prerequisite: null
  },
  'Defensive Duelist': {
    description: 'When wielding a finesse weapon and another creature hits you with a melee attack, you can use your reaction to add your proficiency bonus to your AC, potentially causing the attack to miss.',
    prerequisite: 'Dexterity 13 or higher'
  },
  'Dual Wielder': {
    description: 'You gain +1 AC while wielding a separate melee weapon in each hand. You can use two-weapon fighting even when the weapons aren\'t light. You can draw or stow two one-handed weapons when you would normally draw or stow only one.',
    prerequisite: null
  },
  'Dungeon Delver': {
    description: 'You have advantage on Perception and Investigation checks to detect secret doors. You have advantage on saves to avoid or resist traps. You have resistance to trap damage. You can search for traps while traveling at a normal pace.',
    prerequisite: null
  },
  'Durable': {
    description: 'Increase your Constitution by 1. When you roll a Hit Die to regain hit points, the minimum number of hit points you regain equals twice your Constitution modifier (minimum of 2).',
    prerequisite: null
  },
  'Elemental Adept': {
    description: 'Choose one damage type: acid, cold, fire, lightning, or thunder. Spells you cast ignore resistance to that damage type. When you roll damage for a spell of that type, treat any 1 on a damage die as a 2. Can be taken multiple times.',
    prerequisite: 'Ability to cast at least one spell'
  },
  'Grappler': {
    description: 'You have advantage on attack rolls against a creature you are grappling. You can use your action to try to pin a creature grappled by you. If you succeed on a grapple check, you and the creature are both restrained until the grapple ends.',
    prerequisite: 'Strength 13 or higher'
  },
  'Great Weapon Master': {
    description: 'On your turn, when you score a critical hit or reduce a creature to 0 HP with a melee weapon, you can make one melee weapon attack as a bonus action. Before attacking with a heavy weapon, you can take -5 to hit for +10 damage.',
    prerequisite: null
  },
  'Healer': {
    description: 'When you use a healer\'s kit to stabilize a creature, it regains 1 HP. As an action, you can spend one use of a healer\'s kit to tend to a creature, restoring 1d6+4 HP plus additional HP equal to the creature\'s maximum Hit Dice.',
    prerequisite: null
  },
  'Heavily Armored': {
    description: 'Increase your Strength by 1. You gain proficiency with heavy armor.',
    prerequisite: 'Proficiency with medium armor'
  },
  'Heavy Armor Master': {
    description: 'Increase your Strength by 1. While wearing heavy armor, bludgeoning, piercing, and slashing damage you take from nonmagical weapons is reduced by 3.',
    prerequisite: 'Proficiency with heavy armor'
  },
  'Inspiring Leader': {
    description: 'You can spend 10 minutes inspiring companions. Up to 6 friendly creatures within 30 feet who can see or hear you gain temporary HP equal to your level + your Charisma modifier.',
    prerequisite: 'Charisma 13 or higher'
  },
  'Keen Mind': {
    description: 'Increase your Intelligence by 1. You always know which way is north. You always know the number of hours left before the next sunrise or sunset. You can accurately recall anything you have seen or heard within the past month.',
    prerequisite: null
  },
  'Lightly Armored': {
    description: 'Increase your Strength or Dexterity by 1. You gain proficiency with light armor.',
    prerequisite: null
  },
  'Linguist': {
    description: 'Increase your Intelligence by 1. You learn three languages of your choice. You can create written ciphers that others can\'t decipher unless taught or with an Intelligence check (DC = your Int score + proficiency bonus).',
    prerequisite: null
  },
  'Lucky': {
    description: 'You have 3 luck points. Whenever you make an attack roll, ability check, or saving throw, you can spend one luck point to roll an additional d20 and choose which to use. You regain all spent luck points on a long rest.',
    prerequisite: null
  },
  'Mage Slayer': {
    description: 'When a creature within 5 feet casts a spell, you can use your reaction to make a melee weapon attack. When you damage a creature concentrating on a spell, they have disadvantage on the save. You have advantage on saves against spells cast by creatures within 5 feet.',
    prerequisite: null
  },
  'Magic Initiate': {
    description: 'Choose a class: bard, cleric, druid, sorcerer, warlock, or wizard. You learn two cantrips and one 1st-level spell from that class\'s spell list. You can cast the 1st-level spell once per long rest without a spell slot.',
    prerequisite: null
  },
  'Martial Adept': {
    description: 'You learn two maneuvers from the Battle Master archetype. If a maneuver requires a saving throw, the DC = 8 + proficiency bonus + Str or Dex modifier. You gain one superiority die (d6) which is regained on a short or long rest.',
    prerequisite: null
  },
  'Medium Armor Master': {
    description: 'Wearing medium armor doesn\'t impose disadvantage on your Dexterity (Stealth) checks. When wearing medium armor, you can add 3 (rather than 2) to your AC if you have a Dexterity of 16 or higher.',
    prerequisite: 'Proficiency with medium armor'
  },
  'Mobile': {
    description: 'Your speed increases by 10 feet. When you use the Dash action, difficult terrain doesn\'t cost extra movement. When you make a melee attack against a creature, you don\'t provoke opportunity attacks from that creature for the rest of the turn.',
    prerequisite: null
  },
  'Moderately Armored': {
    description: 'Increase your Strength or Dexterity by 1. You gain proficiency with medium armor and shields.',
    prerequisite: 'Proficiency with light armor'
  },
  'Mounted Combatant': {
    description: 'You have advantage on melee attacks against unmounted creatures smaller than your mount. You can force an attack targeting your mount to target you instead. If your mount is subjected to a Dex save for half damage, it takes no damage on success and half on failure.',
    prerequisite: null
  },
  'Observant': {
    description: 'Increase your Intelligence or Wisdom by 1. If you can see a creature\'s mouth while it speaks a language you understand, you can lip read. You have +5 to passive Perception and passive Investigation.',
    prerequisite: null
  },
  'Polearm Master': {
    description: 'When you take the Attack action with a glaive, halberd, quarterstaff, or spear, you can use a bonus action to make a melee attack with the opposite end (1d4 bludgeoning). Creatures provoke opportunity attacks when entering your reach with these weapons.',
    prerequisite: null
  },
  'Resilient': {
    description: 'Choose one ability score. Increase that score by 1. You gain proficiency in saving throws using the chosen ability.',
    prerequisite: null
  },
  'Ritual Caster': {
    description: 'You learn two 1st-level spells with the ritual tag from a class\'s spell list. You can cast these as rituals only. You can copy ritual spells you find into your ritual book if the spell is on your chosen class\'s list and of a level you can cast.',
    prerequisite: 'Intelligence or Wisdom 13 or higher'
  },
  'Savage Attacker': {
    description: 'Once per turn when you roll damage for a melee weapon attack, you can reroll the weapon\'s damage dice and use either total.',
    prerequisite: null
  },
  'Sentinel': {
    description: 'When you hit a creature with an opportunity attack, its speed becomes 0 for the rest of the turn. Creatures provoke opportunity attacks even if they take the Disengage action. When a creature within 5 feet attacks someone other than you, you can use your reaction to make a melee weapon attack against that creature.',
    prerequisite: null
  },
  'Sharpshooter': {
    description: 'Attacking at long range doesn\'t impose disadvantage. Your ranged weapon attacks ignore half and three-quarters cover. Before attacking with a ranged weapon you\'re proficient with, you can take -5 to hit for +10 damage.',
    prerequisite: null
  },
  'Shield Master': {
    description: 'If you take the Attack action, you can use a bonus action to shove with your shield. If you aren\'t incapacitated, you can add your shield\'s AC bonus to Dex saves against effects targeting only you. If a Dex save lets you take half damage, you can use your reaction to take no damage if you succeed.',
    prerequisite: null
  },
  'Skilled': {
    description: 'You gain proficiency in any combination of three skills or tools of your choice.',
    prerequisite: null
  },
  'Skulker': {
    description: 'You can try to hide when lightly obscured. When you are hidden and miss with a ranged weapon attack, making the attack doesn\'t reveal your position. Dim light doesn\'t impose disadvantage on Perception checks relying on sight.',
    prerequisite: 'Dexterity 13 or higher'
  },
  'Spell Sniper': {
    description: 'When you cast a spell requiring an attack roll, double the spell\'s range. Your ranged spell attacks ignore half and three-quarters cover. You learn one cantrip that requires an attack roll from any class\'s spell list.',
    prerequisite: 'Ability to cast at least one spell'
  },
  'Tavern Brawler': {
    description: 'Increase your Strength or Constitution by 1. You\'re proficient with improvised weapons. Your unarmed strikes deal 1d4 damage. When you hit with an unarmed strike or improvised weapon, you can use a bonus action to attempt a grapple.',
    prerequisite: null
  },
  'Tough': {
    description: 'Your hit point maximum increases by an amount equal to twice your level when you gain this feat. Whenever you gain a level thereafter, your hit point maximum increases by an additional 2 hit points.',
    prerequisite: null
  },
  'War Caster': {
    description: 'You have advantage on Constitution saves to maintain concentration. You can perform somatic components with hands full of weapons or shield. When a creature provokes an opportunity attack, you can cast a spell at it instead (casting time 1 action, targets only that creature).',
    prerequisite: 'Ability to cast at least one spell'
  },
  'Weapon Master': {
    description: 'Increase your Strength or Dexterity by 1. You gain proficiency with four weapons of your choice. Each weapon must be a simple or martial weapon.',
    prerequisite: null
  }
};

// Get all feat names as an array
export function getAllFeatNames() {
  return Object.keys(featsData).sort();
}

// Get feat data by name
export function getFeatByName(name) {
  return featsData[name] || null;
}

export default featsData;
