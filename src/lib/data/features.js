// Class and Race features data for auto-population

// Class features by level
const classFeatures = {
  'Barbarian': {
    1: [
      { 
        title: 'Rage', 
        description: 'In battle, you fight with primal ferocity. On your turn, you can enter a rage as a bonus action. While raging, you gain the following benefits if you aren\'t wearing heavy armor: You have advantage on Strength checks and Strength saving throws. When you make a melee weapon attack using Strength, you gain a bonus to the damage roll (+2, increasing at higher levels). You have resistance to bludgeoning, piercing, and slashing damage. Your rage lasts for 1 minute. It ends early if you are knocked unconscious or if your turn ends and you haven\'t attacked a hostile creature since your last turn or taken damage since then.',
        resource: { name: 'Rages', maxFormula: 'rage', reset: 'long' }
      },
      { title: 'Unarmored Defense', description: 'While you are not wearing any armor, your Armor Class equals 10 + your Dexterity modifier + your Constitution modifier. You can use a shield and still gain this benefit.' }
    ],
    2: [
      { title: 'Reckless Attack', description: 'Starting at 2nd level, you can throw aside all concern for defense to attack with fierce desperation. When you make your first attack on your turn, you can decide to attack recklessly. Doing so gives you advantage on melee weapon attack rolls using Strength during this turn, but attack rolls against you have advantage until your next turn.' },
      { title: 'Danger Sense', description: 'At 2nd level, you gain an uncanny sense of when things nearby aren\'t as they should be, giving you an edge when you dodge away from danger. You have advantage on Dexterity saving throws against effects that you can see, such as traps and spells. To gain this benefit, you can\'t be blinded, deafened, or incapacitated.' }
    ],
    3: [
      {
        title: 'Primal Path',
        description: 'At 3rd level, you choose a path that shapes the nature of your rage. Your choice grants you features at 3rd level and again at 6th, 10th, and 14th levels.',
        hasOptions: true,
        optionKey: 'barbarianPrimalPath',
        options: [
          { name: 'Path of the Berserker', description: 'For some barbarians, rage is a means to an end—that end being violence. The Path of the Berserker is a path of untrammeled fury, slick with blood. As you enter the berserker\'s rage, you thrill in the chaos of battle, heedless of your own health or well-being.' },
          { name: 'Path of the Totem Warrior', description: 'The Path of the Totem Warrior is a spiritual journey, as the barbarian accepts a spirit animal as guide, protector, and inspiration. In battle, your totem spirit fills you with supernatural might, adding magical fuel to your barbarian rage.' }
        ]
      }
    ],
    5: [
      { title: 'Extra Attack', description: 'Beginning at 5th level, you can attack twice, instead of once, whenever you take the Attack action on your turn.' },
      { title: 'Fast Movement', description: 'Starting at 5th level, your speed increases by 10 feet while you aren\'t wearing heavy armor.' }
    ],
    7: [
      { title: 'Feral Instinct', description: 'By 7th level, your instincts are so honed that you have advantage on initiative rolls. Additionally, if you are surprised at the beginning of combat and aren\'t incapacitated, you can act normally on your first turn, but only if you enter your rage before doing anything else on that turn.' }
    ],
    9: [
      { title: 'Brutal Critical', description: 'Beginning at 9th level, you can roll one additional weapon damage die when determining the extra damage for a critical hit with a melee attack. This increases to two additional dice at 13th level and three additional dice at 17th level.' }
    ],
    11: [
      { title: 'Relentless Rage', description: 'Starting at 11th level, your rage can keep you fighting despite grievous wounds. If you drop to 0 hit points while you\'re raging and don\'t die outright, you can make a DC 10 Constitution saving throw. If you succeed, you drop to 1 hit point instead. Each time you use this feature after the first, the DC increases by 5. When you finish a short or long rest, the DC resets to 10.' }
    ],
    15: [
      { title: 'Persistent Rage', description: 'Beginning at 15th level, your rage is so fierce that it ends early only if you fall unconscious or if you choose to end it.' }
    ],
    18: [
      { title: 'Indomitable Might', description: 'Beginning at 18th level, if your total for a Strength check is less than your Strength score, you can use that score in place of the total.' }
    ],
    20: [
      { title: 'Primal Champion', description: 'At 20th level, you embody the power of the wilds. Your Strength and Constitution scores increase by 4. Your maximum for those scores is now 24.' }
    ]
  },
  'Bard': {
    1: [
      { 
        title: 'Bardic Inspiration', 
        description: 'You can inspire others through stirring words or music. To do so, you use a bonus action on your turn to choose one creature other than yourself within 60 feet of you who can hear you. That creature gains one Bardic Inspiration die, a d6. Once within the next 10 minutes, the creature can roll the die and add the number rolled to one ability check, attack roll, or saving throw it makes. The creature can wait until after it rolls the d20 before deciding to use the Bardic Inspiration die, but must decide before the DM says whether the roll succeeds or fails. You can use this feature a number of times equal to your Charisma modifier (a minimum of once). You regain any expended uses when you finish a long rest. Your Bardic Inspiration die changes when you reach certain levels in this class. The die becomes a d8 at 5th level, a d10 at 10th level, and a d12 at 15th level.',
        resource: { name: 'Bardic Inspiration', maxFormula: 'cha', reset: 'long' }
      },
      { title: 'Spellcasting', description: 'You have learned to untangle and reshape the fabric of reality in harmony with your wishes and music. Your spells are part of your vast repertoire, magic that you can tune to different situations. Charisma is your spellcasting ability for your bard spells.' }
    ],
    2: [
      { title: 'Jack of All Trades', description: 'Starting at 2nd level, you can add half your proficiency bonus, rounded down, to any ability check you make that doesn\'t already include your proficiency bonus.' },
      { title: 'Song of Rest', description: 'Beginning at 2nd level, you can use soothing music or oration to help revitalize your wounded allies during a short rest. If you or any friendly creatures who can hear your performance regain hit points at the end of the short rest by spending one or more Hit Dice, each of those creatures regains an extra 1d6 hit points. The extra hit points increase when you reach certain levels in this class: to 1d8 at 9th level, to 1d10 at 13th level, and to 1d12 at 17th level.' }
    ],
    3: [
      {
        title: 'Bard College',
        description: 'At 3rd level, you delve into the advanced techniques of a bard college of your choice. Your choice grants you features at 3rd level and again at 6th and 14th level.',
        hasOptions: true,
        optionKey: 'bardCollege',
        options: [
          { name: 'College of Lore', description: 'Bards of the College of Lore know something about most things, collecting bits of knowledge from sources as diverse as scholarly tomes and peasant tales. Whether singing folk ballads in taverns or elaborate compositions in royal courts, these bards use their gifts to hold audiences spellbound. At 3rd level, you gain proficiency with three skills of your choice. Additionally, you can use Cutting Words to distract and confuse enemies.' },
          { name: 'College of Valor', description: 'Bards of the College of Valor are daring skalds whose tales keep alive the memory of the great heroes of the past, and thereby inspire a new generation of heroes. These bards gather in mead halls or around great bonfires to sing the deeds of the mighty. At 3rd level, you gain proficiency with medium armor, shields, and martial weapons. You also gain Combat Inspiration, allowing your allies to add your Bardic Inspiration to weapon damage or AC.' }
        ]
      },
      { title: 'Expertise', description: 'At 3rd level, choose two of your skill proficiencies. Your proficiency bonus is doubled for any ability check you make that uses either of the chosen proficiencies. At 10th level, you can choose another two skill proficiencies to gain this benefit.' }
    ],
    5: [
      { title: 'Font of Inspiration', description: 'Beginning when you reach 5th level, you regain all of your expended uses of Bardic Inspiration when you finish a short or long rest.' }
    ],
    6: [
      { title: 'Countercharm', description: 'At 6th level, you gain the ability to use musical notes or words of power to disrupt mind-influencing effects. As an action, you can start a performance that lasts until the end of your next turn. During that time, you and any friendly creatures within 30 feet of you have advantage on saving throws against being frightened or charmed. A creature must be able to hear you to gain this benefit. The performance ends early if you are incapacitated or silenced or if you voluntarily end it (no action required).' }
    ],
    10: [
      { title: 'Magical Secrets', description: 'By 10th level, you have plundered magical knowledge from a wide spectrum of disciplines. Choose two spells from any classes, including this one. A spell you choose must be of a level you can cast, as shown on the Bard table, or a cantrip. The chosen spells count as bard spells for you and are included in the number in the Spells Known column of the Bard table. You learn two additional spells from any classes at 14th level and again at 18th level.' }
    ],
    20: [
      { title: 'Superior Inspiration', description: 'At 20th level, when you roll initiative and have no uses of Bardic Inspiration left, you regain one use.' }
    ]
  },
  'Cleric': {
    1: [
      { title: 'Spellcasting', description: 'As a conduit for divine power, you can cast cleric spells. Wisdom is your spellcasting ability for your cleric spells. You prepare the list of cleric spells that are available for you to cast, choosing from the cleric spell list.' },
      {
        title: 'Divine Domain',
        description: 'Choose one domain related to your deity. Your choice grants you domain spells and other features when you choose it at 1st level. It also grants you additional ways to use Channel Divinity when you gain that feature at 2nd level, and additional benefits at 6th, 8th, and 17th levels.',
        hasOptions: true,
        optionKey: 'clericDomain',
        options: [
          { name: 'Knowledge Domain', description: 'The gods of knowledge value learning and understanding above all. Some teach that knowledge is to be gathered and shared in libraries and universities. At 1st level, you learn two languages of your choice. You also become proficient in your choice of two of the following skills: Arcana, History, Nature, or Religion. Your proficiency bonus is doubled for any ability check you make that uses either of those skills.' },
          { name: 'Life Domain', description: 'The Life domain focuses on the vibrant positive energy—one of the fundamental forces of the universe—that sustains all life. At 1st level, you gain proficiency with heavy armor. Also, when you cast a healing spell of 1st level or higher, the creature regains additional hit points equal to 2 + the spell\'s level.' },
          { name: 'Light Domain', description: 'Gods of light promote the ideals of rebirth and renewal, truth, vigilance, and beauty. At 1st level, you gain the *light* cantrip if you don\'t already know it. You can also interpose divine light between yourself and an attacking enemy, imposing disadvantage on the attack roll as a reaction.' },
          { name: 'Nature Domain', description: 'Gods of nature are as varied as the natural world itself. At 1st level, you learn one druid cantrip of your choice. You also gain proficiency in one of the following skills: Animal Handling, Nature, or Survival. You also gain proficiency with heavy armor.' },
          { name: 'Tempest Domain', description: 'Gods whose portfolios include the Tempest domain govern storms, sea, and sky. At 1st level, you gain proficiency with martial weapons and heavy armor. Also, when a creature within 5 feet of you that you can see hits you with an attack, you can use your reaction to cause the creature to make a Dexterity saving throw, dealing 2d8 lightning or thunder damage on a failed save.' },
          { name: 'Trickery Domain', description: 'Gods of trickery are mischief-makers and instigators. At 1st level, you can use your action to touch a willing creature (including yourself) and give it advantage on Dexterity (Stealth) checks. This blessing lasts for 1 hour or until you use this feature again.' },
          { name: 'War Domain', description: 'War has many manifestations. It can make heroes of ordinary people. At 1st level, you gain proficiency with martial weapons and heavy armor. When you make an attack, you can use your War Priest feature to make one weapon attack as a bonus action. You can use this feature a number of times equal to your Wisdom modifier.' }
        ]
      }
    ],
    2: [
      { 
        title: 'Channel Divinity', 
        description: 'At 2nd level, you gain the ability to channel divine energy directly from your deity, using that energy to fuel magical effects. You start with two such effects: Turn Undead and an effect determined by your domain. Some domains grant you additional effects as you advance in levels, as noted in the domain description. When you use your Channel Divinity, you choose which effect to create. You must then finish a short or long rest to use your Channel Divinity again. Beginning at 6th level, you can use your Channel Divinity twice between rests, and beginning at 18th level, you can use it three times between rests.',
        resource: { name: 'Channel Divinity', maxFormula: 'channelDivinity', reset: 'short' }
      },
      { title: 'Turn Undead', description: 'As an action, you present your holy symbol and speak a prayer censuring the undead. Each undead that can see or hear you within 30 feet of you must make a Wisdom saving throw. If the creature fails its saving throw, it is turned for 1 minute or until it takes any damage. A turned creature must spend its turns trying to move as far away from you as it can, and it can\'t willingly move to a space within 30 feet of you.' }
    ],
    5: [
      { title: 'Destroy Undead', description: 'Starting at 5th level, when an undead fails its saving throw against your Turn Undead feature, the creature is instantly destroyed if its challenge rating is at or below a certain threshold (CR 1/2 at 5th level, CR 1 at 8th level, CR 2 at 11th level, CR 3 at 14th level, CR 4 at 17th level).' }
    ],
    10: [
      { title: 'Divine Intervention', description: 'Beginning at 10th level, you can call on your deity to intervene on your behalf when your need is great. Imploring your deity\'s aid requires you to use your action. Describe the assistance you seek, and roll percentile dice. If you roll a number equal to or lower than your cleric level, your deity intervenes. If your deity intervenes, you can\'t use this feature again for 7 days. Otherwise, you can use it again after you finish a long rest. At 20th level, your call for intervention succeeds automatically.' }
    ]
  },
  'Druid': {
    1: [
      { title: 'Druidic', description: 'You know Druidic, the secret language of druids. You can speak the language and use it to leave hidden messages. You and others who know this language automatically spot such a message. Others spot the message\'s presence with a successful DC 15 Wisdom (Perception) check but can\'t decipher it without magic.' },
      { title: 'Spellcasting', description: 'Drawing on the divine essence of nature itself, you can cast spells to shape that essence to your will. Wisdom is your spellcasting ability for your druid spells. You prepare the list of druid spells that are available for you to cast, choosing from the druid spell list.' }
    ],
    2: [
      { 
        title: 'Wild Shape', 
        description: 'Starting at 2nd level, you can use your action to magically assume the shape of a beast that you have seen before. You can use this feature twice. You regain expended uses when you finish a short or long rest. You can stay in a beast shape for a number of hours equal to half your druid level (rounded down). You then revert to your normal form unless you expend another use of this feature. The beasts you can transform into are limited by CR and movement types based on your level.',
        resource: { name: 'Wild Shape', max: 2, reset: 'short' }
      },
      {
        title: 'Druid Circle',
        description: 'At 2nd level, you choose to identify with a circle of druids. Your choice grants you features at 2nd level and again at 6th, 10th, and 14th level.',
        hasOptions: true,
        optionKey: 'druidCircle',
        options: [
          { name: 'Circle of the Land', description: 'The Circle of the Land is made up of mystics and sages who safeguard ancient knowledge and rites through a vast oral tradition. At 2nd level, you learn one additional druid cantrip of your choice. You also gain the ability to recover some spell slots during a short rest (Natural Recovery). Additionally, choose a type of land where you became a druid, which grants you access to circle spells.' },
          { name: 'Circle of the Moon', description: 'Druids of the Circle of the Moon are fierce guardians of the wilds. At 2nd level, you gain the ability to use Wild Shape on your turn as a bonus action, rather than as an action. Additionally, while you are transformed by Wild Shape, you can use a bonus action to expend one spell slot to regain 1d8 hit points per level of the spell slot expended. You can also transform into beasts with a higher CR than other druids.' }
        ]
      }
    ],
    18: [
      { title: 'Timeless Body', description: 'Starting at 18th level, the primal magic that you wield causes you to age more slowly. For every 10 years that pass, your body ages only 1 year.' },
      { title: 'Beast Spells', description: 'Beginning at 18th level, you can cast many of your druid spells in any shape you assume using Wild Shape. You can perform the somatic and verbal components of a druid spell while in a beast shape, but you aren\'t able to provide material components.' }
    ],
    20: [
      { title: 'Archdruid', description: 'At 20th level, you can use your Wild Shape an unlimited number of times. Additionally, you can ignore the verbal and somatic components of your druid spells, as well as any material components that lack a cost and aren\'t consumed by a spell.' }
    ]
  },
  'Fighter': {
    1: [
      { 
        title: 'Fighting Style', 
        description: 'You adopt a particular style of fighting as your specialty. Choose one of the following options. You can\'t take a Fighting Style option more than once, even if you later get to choose again.',
        hasOptions: true,
        optionKey: 'fighterFightingStyle',
        options: [
          { name: 'Archery', description: 'You gain a +2 bonus to attack rolls you make with ranged weapons.' },
          { name: 'Defense', description: 'While you are wearing armor, you gain a +1 bonus to AC.' },
          { name: 'Dueling', description: 'When you are wielding a melee weapon in one hand and no other weapons, you gain a +2 bonus to damage rolls with that weapon.' },
          { name: 'Great Weapon Fighting', description: 'When you roll a 1 or 2 on a damage die for an attack you make with a melee weapon that you are wielding with two hands, you can reroll the die and must use the new roll, even if the new roll is a 1 or a 2. The weapon must have the two-handed or versatile property for you to gain this benefit.' },
          { name: 'Protection', description: 'When a creature you can see attacks a target other than you that is within 5 feet of you, you can use your reaction to impose disadvantage on the attack roll. You must be wielding a shield.' },
          { name: 'Two-Weapon Fighting', description: 'When you engage in two-weapon fighting, you can add your ability modifier to the damage of the second attack.' }
        ]
      },
      { 
        title: 'Second Wind', 
        description: 'You have a limited well of stamina that you can draw on to protect yourself from harm. On your turn, you can use a bonus action to regain hit points equal to 1d10 + your fighter level. Once you use this feature, you must finish a short or long rest before you can use it again.',
        resource: { name: 'Second Wind', max: 1, reset: 'short' }
      }
    ],
    2: [
      { 
        title: 'Action Surge', 
        description: 'Starting at 2nd level, you can push yourself beyond your normal limits for a moment. On your turn, you can take one additional action. Once you use this feature, you must finish a short or long rest before you can use it again. Starting at 17th level, you can use it twice before a rest, but only once on the same turn.',
        resource: { name: 'Action Surge', maxFormula: 'actionSurge', reset: 'short' }
      }
    ],
    3: [
      {
        title: 'Martial Archetype',
        description: 'At 3rd level, you choose an archetype that you strive to emulate in your combat styles and techniques. The archetype you choose grants you features at 3rd level and again at 7th, 10th, 15th, and 18th level.',
        hasOptions: true,
        optionKey: 'fighterArchetype',
        options: [
          { name: 'Champion', description: 'The archetypal Champion focuses on the development of raw physical power honed to deadly perfection. At 3rd level, your weapon attacks score a critical hit on a roll of 19 or 20 (Improved Critical).' },
          { name: 'Battle Master', description: 'Those who emulate the archetypal Battle Master employ martial techniques passed down through generations. At 3rd level, you learn three maneuvers of your choice from the Battle Master list. You have four superiority dice, which are d8s. A superiority die is expended when you use it. You regain all of your expended superiority dice when you finish a short or long rest.' },
          { name: 'Eldritch Knight', description: 'The archetypal Eldritch Knight combines the martial mastery common to all fighters with a careful study of magic. At 3rd level, you learn two wizard cantrips of your choice. You also learn three 1st-level wizard spells of your choice, two of which must be from the abjuration and evocation schools. Intelligence is your spellcasting ability for these spells.' }
        ]
      }
    ],
    5: [
      { title: 'Extra Attack', description: 'Beginning at 5th level, you can attack twice, instead of once, whenever you take the Attack action on your turn. The number of attacks increases to three when you reach 11th level in this class and to four when you reach 20th level in this class.' }
    ],
    9: [
      { 
        title: 'Indomitable', 
        description: 'Beginning at 9th level, you can reroll a saving throw that you fail. If you do so, you must use the new roll, and you can\'t use this feature again until you finish a long rest. You can use this feature twice between long rests starting at 13th level and three times between long rests starting at 17th level.',
        resource: { name: 'Indomitable', maxFormula: 'indomitable', reset: 'long' }
      }
    ]
  },
  'Monk': {
    1: [
      { title: 'Unarmored Defense', description: 'Beginning at 1st level, while you are wearing no armor and not wielding a shield, your AC equals 10 + your Dexterity modifier + your Wisdom modifier.' },
      { title: 'Martial Arts', description: 'At 1st level, your practice of martial arts gives you mastery of combat styles that use unarmed strikes and monk weapons. You gain the following benefits while you are unarmed or wielding only monk weapons and you aren\'t wearing armor or wielding a shield: You can use Dexterity instead of Strength for attack and damage rolls. You can roll a d4 in place of the normal damage of your unarmed strike or monk weapon (this die increases as you gain monk levels). When you use the Attack action with an unarmed strike or a monk weapon on your turn, you can make one unarmed strike as a bonus action.' }
    ],
    2: [
      { 
        title: 'Ki', 
        description: 'Starting at 2nd level, your training allows you to harness the mystic energy of ki. Your access to this energy is represented by a number of ki points equal to your monk level. You can spend these points to fuel various ki features: Flurry of Blows (immediately after you take the Attack action, spend 1 ki point to make two unarmed strikes as a bonus action), Patient Defense (spend 1 ki point to take the Dodge action as a bonus action), and Step of the Wind (spend 1 ki point to take the Disengage or Dash action as a bonus action, and your jump distance is doubled for the turn). You regain all expended ki points when you finish a short or long rest.',
        resource: { name: 'Ki Points', maxFormula: 'level', reset: 'short' }
      },
      { title: 'Unarmored Movement', description: 'Starting at 2nd level, your speed increases by 10 feet while you are not wearing armor or wielding a shield. This bonus increases when you reach certain monk levels (15 feet at 6th level, 20 feet at 10th level, 25 feet at 14th level, 30 feet at 18th level). At 9th level, you gain the ability to move along vertical surfaces and across liquids on your turn without falling during the move.' }
    ],
    3: [
      {
        title: 'Monastic Tradition',
        description: 'When you reach 3rd level, you commit yourself to a monastic tradition. Your tradition grants you features at 3rd level and again at 6th, 11th, and 17th level.',
        hasOptions: true,
        optionKey: 'monkTradition',
        options: [
          { name: 'Way of the Open Hand', description: 'Monks of the Way of the Open Hand are the ultimate masters of martial arts combat. At 3rd level, you gain the Open Hand Technique, which lets you impose additional effects when you hit a creature with a Flurry of Blows attack: the target must succeed on a Dexterity save or be knocked prone, must make a Strength save or be pushed up to 15 feet away, or can\'t take reactions until the end of your next turn.' },
          { name: 'Way of Shadow', description: 'Monks of the Way of Shadow follow a tradition that values stealth and subterfuge. At 3rd level, you can use your ki to duplicate the effects of certain spells (darkness, darkvision, pass without trace, silence) as an action by spending 2 ki points. You also gain the *minor illusion* cantrip if you don\'t already know it.' },
          { name: 'Way of the Four Elements', description: 'Monks of the Way of the Four Elements learn to harness the elements. At 3rd level, you learn magical disciplines that use ki to create elemental effects. You learn Elemental Attunement and one other elemental discipline of your choice. You learn additional disciplines as you gain monk levels.' }
        ]
      },
      { title: 'Deflect Missiles', description: 'Starting at 3rd level, you can use your reaction to deflect or catch the missile when you are hit by a ranged weapon attack. When you do so, the damage you take from the attack is reduced by 1d10 + your Dexterity modifier + your monk level. If you reduce the damage to 0, you can catch the missile if it is small enough for you to hold in one hand and you have at least one hand free. If you catch a missile in this way, you can spend 1 ki point to make a ranged attack with the weapon or piece of ammunition you just caught, as part of the same reaction.' }
    ],
    4: [
      { title: 'Slow Fall', description: 'Beginning at 4th level, you can use your reaction when you fall to reduce any falling damage you take by an amount equal to five times your monk level.' }
    ],
    5: [
      { title: 'Extra Attack', description: 'Beginning at 5th level, you can attack twice, instead of once, whenever you take the Attack action on your turn.' },
      { title: 'Stunning Strike', description: 'Starting at 5th level, you can interfere with the flow of ki in an opponent\'s body. When you hit another creature with a melee weapon attack, you can spend 1 ki point to attempt a stunning strike. The target must succeed on a Constitution saving throw or be stunned until the end of your next turn.' }
    ],
    6: [
      { title: 'Ki-Empowered Strikes', description: 'Your unarmed strikes count as magical for overcoming resistance and immunity.' }
    ],
    7: [
      { title: 'Evasion', description: 'When you make a Dexterity save for half damage, take no damage on success, half on failure.' },
      { title: 'Stillness of Mind', description: 'Use your action to end one effect causing you to be charmed or frightened.' }
    ],
    10: [
      { title: 'Purity of Body', description: 'You are immune to disease and poison.' }
    ],
    14: [
      { title: 'Diamond Soul', description: 'You gain proficiency in all saving throws. When you fail a save, spend 1 ki to reroll.' }
    ],
    15: [
      { title: 'Timeless Body', description: 'You do not suffer the frailty of old age, cannot be aged magically, and do not need food or water.' }
    ],
    20: [
      { title: 'Perfect Self', description: 'When you roll initiative and have no ki points, you regain 4 ki points.' }
    ]
  },
  'Paladin': {
    1: [
      { 
        title: 'Divine Sense', 
        description: 'The presence of strong evil registers on your senses like a noxious odor, and powerful good rings like heavenly music in your ears. As an action, you can open your awareness to detect such forces. Until the end of your next turn, you know the location of any celestial, fiend, or undead within 60 feet of you that is not behind total cover. You can use this feature a number of times equal to 1 + your Charisma modifier. When you finish a long rest, you regain all expended uses.',
        resource: { name: 'Divine Sense', maxFormula: 'cha+1', reset: 'long' }
      },
      { 
        title: 'Lay on Hands', 
        description: 'Your blessed touch can heal wounds. You have a pool of healing power that replenishes when you take a long rest. With that pool, you can restore a total number of hit points equal to your paladin level × 5. As an action, you can touch a creature and draw power from the pool to restore a number of hit points to that creature, up to the maximum amount remaining in your pool. Alternatively, you can expend 5 hit points from your pool of healing to cure the target of one disease or neutralize one poison affecting it.',
        resource: { name: 'Lay on Hands', maxFormula: 'level*5', reset: 'long' }
      }
    ],
    2: [
      { 
        title: 'Fighting Style', 
        description: 'At 2nd level, you adopt a style of fighting as your specialty. Choose one of the following options. You can\'t take a Fighting Style option more than once, even if you later get to choose again.',
        hasOptions: true,
        optionKey: 'paladinFightingStyle',
        options: [
          { name: 'Defense', description: 'While you are wearing armor, you gain a +1 bonus to AC.' },
          { name: 'Dueling', description: 'When you are wielding a melee weapon in one hand and no other weapons, you gain a +2 bonus to damage rolls with that weapon.' },
          { name: 'Great Weapon Fighting', description: 'When you roll a 1 or 2 on a damage die for an attack you make with a melee weapon that you are wielding with two hands, you can reroll the die and must use the new roll. The weapon must have the two-handed or versatile property.' },
          { name: 'Protection', description: 'When a creature you can see attacks a target other than you that is within 5 feet of you, you can use your reaction to impose disadvantage on the attack roll. You must be wielding a shield.' }
        ]
      },
      { title: 'Spellcasting', description: 'By 2nd level, you have learned to draw on divine magic through meditation and prayer to cast spells as a cleric does. You prepare the list of paladin spells that are available for you to cast, choosing from the paladin spell list. Charisma is your spellcasting ability for your paladin spells.' },
      { title: 'Divine Smite', description: 'Starting at 2nd level, when you hit a creature with a melee weapon attack, you can expend one spell slot to deal radiant damage to the target, in addition to the weapon\'s damage. The extra damage is 2d8 for a 1st-level spell slot, plus 1d8 for each spell level higher than 1st, to a maximum of 5d8. The damage increases by 1d8 if the target is an undead or a fiend, to a maximum of 6d8.' }
    ],
    3: [
      { title: 'Divine Health', description: 'By 3rd level, the divine magic flowing through you makes you immune to disease.' },
      {
        title: 'Sacred Oath',
        description: 'When you reach 3rd level, you swear the oath that binds you as a paladin forever. Up to this time you have been in a preparatory stage, committed to the path but not yet sworn to it. Your oath grants you features at 3rd level and again at 7th, 15th, and 20th level. Those features include oath spells and the Channel Divinity feature.',
        hasOptions: true,
        optionKey: 'paladinOath',
        options: [
          { name: 'Oath of Devotion', description: 'The Oath of Devotion binds a paladin to the loftiest ideals of justice, virtue, and order. Sometimes called cavaliers, white knights, or holy warriors, these paladins meet the ideal of the knight in shining armor. At 3rd level, you gain two Channel Divinity options: Sacred Weapon (add Charisma modifier to attack rolls for 1 minute) and Turn the Unholy (turn fiends and undead within 30 feet).' },
          { name: 'Oath of the Ancients', description: 'The Oath of the Ancients is as old as the race of elves and the rituals of the druids. Sometimes called fey knights, green knights, or horned knights, paladins who swear this oath cast their lot with the side of the light in the cosmic struggle against darkness because they love the beautiful and life-giving things of the world. At 3rd level, you gain two Channel Divinity options: Nature\'s Wrath (restrain creatures with spectral vines) and Turn the Faithless (turn fey and fiends within 30 feet).' },
          { name: 'Oath of Vengeance', description: 'The Oath of Vengeance is a solemn commitment to punish those who have committed a grievous sin. When evil forces slaughter helpless villagers, when an entire people turns against the will of the gods, when a thieves\' guild grows too violent and powerful, when a dragon rampages through the countryside—at times like these, paladins arise and swear an Oath of Vengeance. At 3rd level, you gain two Channel Divinity options: Abjure Enemy (frighten and slow one creature) and Vow of Enmity (gain advantage on attack rolls against one creature for 1 minute).' }
        ]
      }
    ],
    5: [
      { title: 'Extra Attack', description: 'Beginning at 5th level, you can attack twice, instead of once, whenever you take the Attack action on your turn.' }
    ],
    6: [
      { title: 'Aura of Protection', description: 'Starting at 6th level, whenever you or a friendly creature within 10 feet of you must make a saving throw, the creature gains a bonus to the saving throw equal to your Charisma modifier (with a minimum bonus of +1). You must be conscious to grant this bonus. At 18th level, the range of this aura increases to 30 feet.' }
    ],
    10: [
      { title: 'Aura of Courage', description: 'Starting at 10th level, you and friendly creatures within 10 feet of you can\'t be frightened while you are conscious. At 18th level, the range of this aura increases to 30 feet.' }
    ],
    14: [
      { 
        title: 'Cleansing Touch', 
        description: 'Beginning at 14th level, you can use your action to end one spell on yourself or on one willing creature that you touch. You can use this feature a number of times equal to your Charisma modifier (a minimum of once). You regain expended uses when you finish a long rest.',
        resource: { name: 'Cleansing Touch', maxFormula: 'cha', reset: 'long' }
      }
    ]
  },
  'Ranger': {
    1: [
      { title: 'Favored Enemy', description: 'Beginning at 1st level, you have significant experience studying, tracking, hunting, and even talking to a certain type of enemy. Choose a type of favored enemy: aberrations, beasts, celestials, constructs, dragons, elementals, fey, fiends, giants, monstrosities, oozes, plants, or undead. Alternatively, you can select two races of humanoid as favored enemies. You have advantage on Wisdom (Survival) checks to track your favored enemies, as well as on Intelligence checks to recall information about them.' },
      { title: 'Natural Explorer', description: 'You are particularly familiar with one type of natural environment and are adept at traveling and surviving in such regions. Choose one type of favored terrain: arctic, coast, desert, forest, grassland, mountain, swamp, or the Underdark. When you make an Intelligence or Wisdom check related to your favored terrain, your proficiency bonus is doubled if you are using a skill that you\'re proficient in. While traveling for an hour or more in your favored terrain, you gain several benefits including not being slowed by difficult terrain and more.' }
    ],
    2: [
      { 
        title: 'Fighting Style', 
        description: 'At 2nd level, you adopt a particular style of fighting as your specialty. Choose one of the following options. You can\'t take a Fighting Style option more than once, even if you later get to choose again.',
        hasOptions: true,
        optionKey: 'rangerFightingStyle',
        options: [
          { name: 'Archery', description: 'You gain a +2 bonus to attack rolls you make with ranged weapons.' },
          { name: 'Defense', description: 'While you are wearing armor, you gain a +1 bonus to AC.' },
          { name: 'Dueling', description: 'When you are wielding a melee weapon in one hand and no other weapons, you gain a +2 bonus to damage rolls with that weapon.' },
          { name: 'Two-Weapon Fighting', description: 'When you engage in two-weapon fighting, you can add your ability modifier to the damage of the second attack.' }
        ]
      },
      { title: 'Spellcasting', description: 'By the time you reach 2nd level, you have learned to use the magical essence of nature to cast spells, much as a druid does. Wisdom is your spellcasting ability for your ranger spells.' }
    ],
    3: [
      {
        title: 'Ranger Archetype',
        description: 'At 3rd level, you choose an archetype that you strive to emulate. Your choice grants you features at 3rd level and again at 7th, 11th, and 15th level.',
        hasOptions: true,
        optionKey: 'rangerArchetype',
        options: [
          { name: 'Hunter', description: 'Emulating the Hunter archetype means accepting your place as a bulwark between civilization and the terrors of the wilderness. At 3rd level, you choose Hunter\'s Prey, gaining one of three features: Colossus Slayer (deal extra 1d8 damage to wounded creatures once per turn), Giant Killer (reaction attack when Large or larger creature misses you), or Horde Breaker (make an additional attack against a second creature within 5 feet of your original target).' },
          { name: 'Beast Master', description: 'The Beast Master archetype embodies a friendship between the civilized races and the beasts of the world. At 3rd level, you gain an animal companion that accompanies you on your adventures and is trained to fight alongside you. Choose a beast that is no larger than Medium and that has a challenge rating of 1/4 or lower. The beast obeys your commands and takes its turn on your initiative.' }
        ]
      },
      { title: 'Primeval Awareness', description: 'Beginning at 3rd level, you can use your action and expend one ranger spell slot to focus your awareness on the region around you. For 1 minute per level of the spell slot you expend, you can sense whether the following types of creatures are present within 1 mile of you (or within up to 6 miles if you are in your favored terrain): aberrations, celestials, dragons, elementals, fey, fiends, and undead.' }
    ],
    5: [
      { title: 'Extra Attack', description: 'Beginning at 5th level, you can attack twice, instead of once, whenever you take the Attack action on your turn.' }
    ],
    8: [
      { title: 'Land\'s Stride', description: 'Starting at 8th level, moving through nonmagical difficult terrain costs you no extra movement. You can also pass through nonmagical plants without being slowed by them and without taking damage from them if they have thorns, spines, or a similar hazard. In addition, you have advantage on saving throws against plants that are magically created or manipulated to impede movement.' }
    ],
    10: [
      { title: 'Hide in Plain Sight', description: 'Starting at 10th level, you can spend 1 minute creating camouflage for yourself. You must have access to fresh mud, dirt, plants, soot, and other naturally occurring materials with which to create your camouflage. Once you are camouflaged in this way, you can try to hide by pressing yourself up against a solid surface, such as a tree or wall, that is at least as tall and wide as you are. You gain a +10 bonus to Dexterity (Stealth) checks as long as you remain there without moving or taking actions.' }
    ],
    14: [
      { title: 'Vanish', description: 'Starting at 14th level, you can use the Hide action as a bonus action on your turn. Also, you can\'t be tracked by nonmagical means, unless you choose to leave a trail.' }
    ],
    18: [
      { title: 'Feral Senses', description: 'At 18th level, you gain preternatural senses that help you fight creatures you can\'t see. When you attack a creature you can\'t see, your inability to see it doesn\'t impose disadvantage on your attack rolls against it. You are also aware of the location of any invisible creature within 30 feet of you, provided that the creature isn\'t hidden from you and you aren\'t blinded or deafened.' }
    ],
    20: [
      { title: 'Foe Slayer', description: 'At 20th level, you become an unparalleled hunter of your enemies. Once on each of your turns, you can add your Wisdom modifier to the attack roll or the damage roll of an attack you make against one of your favored enemies. You can choose to use this feature before or after the roll, but before any effects of the roll are applied.' }
    ]
  },
  'Rogue': {
    1: [
      { title: 'Expertise', description: 'At 1st level, choose two of your skill proficiencies, or one of your skill proficiencies and your proficiency with thieves\' tools. Your proficiency bonus is doubled for any ability check you make that uses either of the chosen proficiencies. At 6th level, you can choose two more of your proficiencies (in skills or with thieves\' tools) to gain this benefit.' },
      { title: 'Sneak Attack', description: 'Beginning at 1st level, you know how to strike subtly and exploit a foe\'s distraction. Once per turn, you can deal an extra 1d6 damage to one creature you hit with an attack if you have advantage on the attack roll. The attack must use a finesse or a ranged weapon. You don\'t need advantage on the attack roll if another enemy of the target is within 5 feet of it, that enemy isn\'t incapacitated, and you don\'t have disadvantage on the attack roll. The amount of the extra damage increases as you gain levels in this class.' },
      { title: 'Thieves\' Cant', description: 'During your rogue training you learned thieves\' cant, a secret mix of dialect, jargon, and code that allows you to hide messages in seemingly normal conversation. Only another creature that knows thieves\' cant understands such messages. It takes four times longer to convey such a message than it does to speak the same idea plainly. In addition, you understand a set of secret signs and symbols used to convey short, simple messages.' }
    ],
    2: [
      { title: 'Cunning Action', description: 'Starting at 2nd level, your quick thinking and agility allow you to move and act quickly. You can take a bonus action on each of your turns in combat. This action can be used only to take the Dash, Disengage, or Hide action.' }
    ],
    3: [
      {
        title: 'Roguish Archetype',
        description: 'At 3rd level, you choose an archetype that you emulate in the exercise of your rogue abilities. Your archetype choice grants you features at 3rd level and then again at 9th, 13th, and 17th level.',
        hasOptions: true,
        optionKey: 'rogueArchetype',
        options: [
          { name: 'Thief', description: 'You hone your skills in the larcenous arts. Burglars, bandits, cutpurses, and other criminals typically follow this archetype. At 3rd level, you gain Fast Hands (use Cunning Action to make Sleight of Hand checks, use thieves\' tools, or Use an Object action) and Second-Story Work (climbing costs no extra movement, and your running jump distance increases by a number of feet equal to your Dexterity modifier).' },
          { name: 'Assassin', description: 'You focus your training on the grim art of death. At 3rd level, you gain proficiency with the disguise kit and the poisoner\'s kit. You also gain the Assassinate feature: You have advantage on attack rolls against any creature that hasn\'t taken a turn in the combat yet. In addition, any hit you score against a creature that is surprised is a critical hit.' },
          { name: 'Arcane Trickster', description: 'Some rogues enhance their fine-honed skills of stealth and agility with magic. At 3rd level, you gain the ability to cast spells. You learn three cantrips: *mage hand* and two other cantrips of your choice from the wizard spell list. You also learn three 1st-level wizard spells of your choice, two of which must be from the enchantment or illusion schools. Intelligence is your spellcasting ability for these spells.' }
        ]
      }
    ],
    5: [
      { title: 'Uncanny Dodge', description: 'Starting at 5th level, when an attacker that you can see hits you with an attack, you can use your reaction to halve the attack\'s damage against you.' }
    ],
    7: [
      { title: 'Evasion', description: 'Beginning at 7th level, you can nimbly dodge out of the way of certain area effects, such as a red dragon\'s fiery breath or an ice storm spell. When you are subjected to an effect that allows you to make a Dexterity saving throw to take only half damage, you instead take no damage if you succeed on the saving throw, and only half damage if you fail.' }
    ],
    11: [
      { title: 'Reliable Talent', description: 'By 11th level, you have refined your chosen skills until they approach perfection. Whenever you make an ability check that lets you add your proficiency bonus, you can treat a d20 roll of 9 or lower as a 10.' }
    ],
    14: [
      { title: 'Blindsense', description: 'If you can hear, you are aware of any hidden or invisible creature within 10 feet.' }
    ],
    15: [
      { title: 'Slippery Mind', description: 'You gain proficiency in Wisdom saving throws.' }
    ],
    18: [
      { title: 'Elusive', description: 'No attack roll has advantage against you while you are not incapacitated.' }
    ],
    20: [
      { title: 'Stroke of Luck', description: 'If you miss with an attack, turn the miss into a hit. Or if you fail an ability check, treat the d20 roll as a 20. Once per short/long rest.' }
    ]
  },
  'Sorcerer': {
    1: [
      { title: 'Spellcasting', description: 'An event in your past, or in the life of a parent or ancestor, left an indelible mark on you, infusing you with arcane magic. This font of magic, whatever its origin, fuels your spells. Charisma is your spellcasting ability for your sorcerer spells, since the power of your magic relies on your ability to project your will into the world.' },
      {
        title: 'Sorcerous Origin',
        description: 'Choose a sorcerous origin, which describes the source of your innate magical power. Your choice grants you features when you choose it at 1st level and again at 6th, 14th, and 18th level.',
        hasOptions: true,
        optionKey: 'sorcererOrigin',
        options: [
          { name: 'Draconic Bloodline', description: 'Your innate magic comes from draconic magic that was mingled with your blood or that of your ancestors. At 1st level, you can speak, read, and write Draconic. Additionally, whenever you make a Charisma check when interacting with dragons, your proficiency bonus is doubled. At 1st level, your hit point maximum increases by 1 and increases by 1 again whenever you gain a level in this class. Parts of your skin are covered by a thin sheen of dragon-like scales, giving you an AC of 13 + your Dexterity modifier when not wearing armor.' },
          { name: 'Wild Magic', description: 'Your innate magic comes from the wild forces of chaos that underlie the order of creation. At 1st level, your spellcasting can unleash surges of untamed magic. Immediately after you cast a sorcerer spell of 1st level or higher, the DM can have you roll a d20. If you roll a 1, roll on the Wild Magic Surge table. You also have Tides of Chaos: you can gain advantage on one attack roll, ability check, or saving throw. Once you do so, you must finish a long rest before you can use this feature again, unless you roll on the Wild Magic Surge table.' }
        ]
      }
    ],
    2: [
      { 
        title: 'Font of Magic', 
        description: 'At 2nd level, you tap into a deep wellspring of magic within yourself. This wellspring is represented by sorcery points, which allow you to create a variety of magical effects. You have 2 sorcery points, and you gain more as you reach higher levels. You can use your sorcery points to gain additional spell slots, or sacrifice spell slots to gain additional sorcery points. You regain all spent sorcery points when you finish a long rest.',
        resource: { name: 'Sorcery Points', maxFormula: 'level', reset: 'long' }
      }
    ],
    3: [
      {
        title: 'Metamagic',
        description: 'At 3rd level, you gain the ability to twist your spells to suit your needs. You gain two Metamagic options of your choice. You gain another one at 10th and 17th level. You can use only one Metamagic option on a spell when you cast it, unless otherwise noted.',
        hasOptions: true,
        optionKey: 'sorcererMetamagic',
        multiSelect: true,
        selectCount: 2,
        options: [
          { name: 'Careful Spell', description: 'When you cast a spell that forces other creatures to make a saving throw, you can protect some of those creatures from the spell\'s full force. Spend 1 sorcery point to choose a number of those creatures up to your Charisma modifier (minimum of one creature). A chosen creature automatically succeeds on its saving throw against the spell.' },
          { name: 'Distant Spell', description: 'When you cast a spell that has a range of 5 feet or greater, you can spend 1 sorcery point to double the range of the spell. When you cast a spell that has a range of touch, you can spend 1 sorcery point to make the range of the spell 30 feet.' },
          { name: 'Empowered Spell', description: 'When you roll damage for a spell, you can spend 1 sorcery point to reroll a number of the damage dice up to your Charisma modifier (minimum of one). You must use the new rolls. You can use Empowered Spell even if you have already used a different Metamagic option during the casting of the spell.' },
          { name: 'Extended Spell', description: 'When you cast a spell that has a duration of 1 minute or longer, you can spend 1 sorcery point to double its duration, to a maximum duration of 24 hours.' },
          { name: 'Heightened Spell', description: 'When you cast a spell that forces a creature to make a saving throw to resist its effects, you can spend 3 sorcery points to give one target of the spell disadvantage on its first saving throw made against the spell.' },
          { name: 'Quickened Spell', description: 'When you cast a spell that has a casting time of 1 action, you can spend 2 sorcery points to change the casting time to 1 bonus action for this casting.' },
          { name: 'Subtle Spell', description: 'When you cast a spell, you can spend 1 sorcery point to cast it without any somatic or verbal components.' },
          { name: 'Twinned Spell', description: 'When you cast a spell that targets only one creature and doesn\'t have a range of self, you can spend a number of sorcery points equal to the spell\'s level to target a second creature in range with the same spell (1 sorcery point if the spell is a cantrip). To be eligible, a spell must be incapable of targeting more than one creature at the spell\'s current level.' }
        ]
      }
    ],
    20: [
      { title: 'Sorcerous Restoration', description: 'At 20th level, you regain 4 expended sorcery points whenever you finish a short rest.' }
    ]
  },
  'Warlock': {
    1: [
      {
        title: 'Otherworldly Patron',
        description: 'At 1st level, you have struck a bargain with an otherworldly being of your choice. Your choice grants you features at 1st level and again at 6th, 10th, and 14th level.',
        hasOptions: true,
        optionKey: 'warlockPatron',
        options: [
          { name: 'The Archfey', description: 'Your patron is a lord or lady of the fey, a creature of legend who holds secrets that were forgotten before the mortal races were born. At 1st level, you gain the Fey Presence feature: as an action, you can cause each creature in a 10-foot cube originating from you to make a Wisdom saving throw against your warlock spell save DC. The creatures that fail their saving throws are all charmed or frightened by you (your choice) until the end of your next turn.' },
          { name: 'The Fiend', description: 'You have made a pact with a fiend from the lower planes of existence, a being whose aims are evil, even if you strive against those aims. At 1st level, you gain Dark One\'s Blessing: when you reduce a hostile creature to 0 hit points, you gain temporary hit points equal to your Charisma modifier + your warlock level (minimum of 1).' },
          { name: 'The Great Old One', description: 'Your patron is a mysterious entity whose nature is utterly foreign to the fabric of reality. It might come from the Far Realm, the space beyond reality, or it could be one of the elder gods known only in legends. At 1st level, you gain Awakened Mind: you can telepathically speak to any creature you can see within 30 feet of you. You don\'t need to share a language with the creature for it to understand your telepathic utterances, but the creature must be able to understand at least one language.' }
        ]
      },
      { title: 'Pact Magic', description: 'Your arcane research and the magic bestowed on you by your patron have given you facility with spells. You can cast warlock spells using Charisma as your spellcasting ability. You know a number of warlock spells and have spell slots that are always cast at your highest slot level. Your spell slots recharge on a short or long rest.' }
    ],
    2: [
      { title: 'Eldritch Invocations', description: 'In your study of occult lore, you have unearthed eldritch invocations, fragments of forbidden knowledge that imbue you with an abiding magical ability. At 2nd level, you gain two eldritch invocations of your choice. When you gain certain warlock levels, you gain additional invocations of your choice. Additionally, when you gain a level in this class, you can choose one of the invocations you know and replace it with another invocation that you could learn at that level.' }
    ],
    3: [
      { 
        title: 'Pact Boon', 
        description: 'At 3rd level, your otherworldly patron bestows a gift upon you for your loyal service. You gain one of the following features of your choice.',
        hasOptions: true,
        optionKey: 'warlockPactBoon',
        options: [
          { 
            name: 'Pact of the Chain', 
            description: 'You learn the *find familiar* spell and can cast it as a ritual. The spell doesn\'t count against your number of spells known. When you cast the spell, you can choose one of the normal forms for your familiar or one of the following special forms: imp, pseudodragon, quasit, or sprite. Additionally, when you take the Attack action, you can forgo one of your own attacks to allow your familiar to make one attack of its own with its reaction.',
            linkedSpell: 'Find Familiar'
          },
          { 
            name: 'Pact of the Blade', 
            description: 'You can use your action to create a pact weapon in your empty hand. You can choose the form that this melee weapon takes each time you create it. You are proficient with it while you wield it. This weapon counts as magical for the purpose of overcoming resistance and immunity to nonmagical attacks and damage. Your pact weapon disappears if it is more than 5 feet away from you for 1 minute or more. It also disappears if you use this feature again, if you dismiss the weapon (no action required), or if you die. You can transform one magic weapon into your pact weapon by performing a special ritual while you hold the weapon.'
          },
          { 
            name: 'Pact of the Tome', 
            description: 'Your patron gives you a grimoire called a Book of Shadows. When you gain this feature, choose three cantrips from any class\'s spell list (the three needn\'t be from the same list). While the book is on your person, you can cast those cantrips at will. They don\'t count against your number of cantrips known. If they don\'t appear on the warlock spell list, they are nonetheless warlock spells for you. If you lose your Book of Shadows, you can perform a 1-hour ceremony to receive a replacement from your patron.'
          }
        ]
      }
    ],
    11: [
      { title: 'Mystic Arcanum (6th level)', description: 'At 11th level, your patron bestows upon you a magical secret called an arcanum. Choose one 6th-level spell from the warlock spell list as this arcanum. You can cast your arcanum spell once without expending a spell slot. You must finish a long rest before you can do so again. At higher levels, you gain more warlock spells of your choice that can be cast in this way: one 7th-level spell at 13th level, one 8th-level spell at 15th level, and one 9th-level spell at 17th level.' }
    ],
    20: [
      { title: 'Eldritch Master', description: 'At 20th level, you can draw on your inner reserve of mystical power while entreating your patron to regain expended spell slots. You can spend 1 minute entreating your patron for aid to regain all your expended spell slots from your Pact Magic feature. Once you regain spell slots with this feature, you must finish a long rest before you can do so again.' }
    ]
  },
  'Wizard': {
    1: [
      { title: 'Spellcasting', description: 'As a student of arcane magic, you have a spellbook containing spells that show the first glimmerings of your true power. Intelligence is your spellcasting ability for your wizard spells. You prepare the list of wizard spells that are available for you to cast by choosing from your spellbook.' },
      { title: 'Arcane Recovery', description: 'You have learned to regain some of your magical energy by studying your spellbook. Once per day when you finish a short rest, you can choose expended spell slots to recover. The spell slots can have a combined level that is equal to or less than half your wizard level (rounded up), and none of the slots can be 6th level or higher.' }
    ],
    2: [
      {
        title: 'Arcane Tradition',
        description: 'When you reach 2nd level, you choose an arcane tradition, shaping your practice of magic through one of eight schools. Your choice grants you features at 2nd level and again at 6th, 10th, and 14th level.',
        hasOptions: true,
        optionKey: 'wizardTradition',
        options: [
          { name: 'School of Abjuration', description: 'The School of Abjuration emphasizes magic that blocks, banishes, or protects. At 2nd level, you gain Abjuration Savant (halved gold and time to copy abjuration spells) and Arcane Ward (when you cast an abjuration spell of 1st level or higher, you can create a magical ward that has hit points equal to twice your wizard level + your Intelligence modifier).' },
          { name: 'School of Conjuration', description: 'The School of Conjuration focuses on spells that produce objects and creatures out of thin air. At 2nd level, you gain Conjuration Savant and Minor Conjuration (you can use your action to conjure up an inanimate object in your hand or on the ground, no larger than 3 feet on a side and weighing no more than 10 pounds).' },
          { name: 'School of Divination', description: 'The counsel of a diviner is sought by royalty and commoners alike, for all seek a clearer understanding of the past, present, and future. At 2nd level, you gain Divination Savant and Portent (when you finish a long rest, roll two d20s and record the numbers. You can replace any attack roll, saving throw, or ability check made by you or a creature that you can see with one of these foretelling rolls).' },
          { name: 'School of Enchantment', description: 'The School of Enchantment focuses on magic that entrances and beguiles people and monsters. At 2nd level, you gain Enchantment Savant and Hypnotic Gaze (your soft words and enchanting gaze can magically enthrall another creature, charming them as long as you maintain concentration).' },
          { name: 'School of Evocation', description: 'The School of Evocation focuses on spells that create powerful elemental effects. At 2nd level, you gain Evocation Savant and Sculpt Spells (you can create pockets of relative safety within the effects of your evocation spells, allowing chosen creatures to automatically succeed on their saving throws and take no damage).' },
          { name: 'School of Illusion', description: 'The School of Illusion focuses on magic that dazzles the senses, befuddles the mind, and tricks even the wisest folk. At 2nd level, you gain Illusion Savant and Improved Minor Illusion (you learn the *minor illusion* cantrip and can create both a sound and an image with a single casting).' },
          { name: 'School of Necromancy', description: 'The School of Necromancy explores the cosmic forces of life, death, and undeath. At 2nd level, you gain Necromancy Savant and Grim Harvest (once per turn when you kill one or more creatures with a spell of 1st level or higher, you regain hit points equal to twice the spell\'s level, or three times its level if the spell belongs to the School of Necromancy).' },
          { name: 'School of Transmutation', description: 'The School of Transmutation focuses on spells that modify energy and matter. At 2nd level, you gain Transmutation Savant and Minor Alchemy (you can temporarily alter the physical properties of one nonmagical object, changing it from one substance into another).' }
        ]
      }
    ],
    18: [
      { title: 'Spell Mastery', description: 'At 18th level, you have achieved such mastery over certain spells that you can cast them at will. Choose a 1st-level wizard spell and a 2nd-level wizard spell that are in your spellbook. You can cast those spells at their lowest level without expending a spell slot when you have them prepared. If you want to cast either spell at a higher level, you must expend a spell slot as normal.' }
    ],
    20: [
      { title: 'Signature Spells', description: 'When you reach 20th level, you gain mastery over two powerful spells and can cast them with little effort. Choose two 3rd-level wizard spells in your spellbook as your signature spells. You always have these spells prepared, they don\'t count against the number of spells you have prepared, and you can cast each of them once at 3rd level without expending a spell slot. When you do so, you can\'t do so again until you finish a short or long rest.' }
    ]
  }
};

// Race traits
const raceTraits = {
  'Dwarf': [
    { title: 'Darkvision', description: 'You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light.' },
    { title: 'Dwarven Resilience', description: 'You have advantage on saving throws against poison, and you have resistance against poison damage.' },
    { title: 'Stonecunning', description: 'Whenever you make an Intelligence (History) check related to the origin of stonework, add double your proficiency bonus.' }
  ],
  'Elf': [
    { title: 'Darkvision', description: 'You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light.' },
    { title: 'Keen Senses', description: 'You have proficiency in the Perception skill.' },
    { title: 'Fey Ancestry', description: 'You have advantage on saving throws against being charmed, and magic cannot put you to sleep.' },
    { title: 'Trance', description: 'Elves do not need to sleep. Instead, they meditate deeply for 4 hours a day.' }
  ],
  'Halfling': [
    { title: 'Lucky', description: 'When you roll a 1 on the d20 for an attack roll, ability check, or saving throw, you can reroll the die and must use the new roll.' },
    { title: 'Brave', description: 'You have advantage on saving throws against being frightened.' },
    { title: 'Halfling Nimbleness', description: 'You can move through the space of any creature that is of a size larger than yours.' }
  ],
  'Human': [
    { title: 'Versatile', description: 'Your ability scores each increase by 1. You can speak, read, and write Common and one extra language of your choice.' }
  ],
  'Dragonborn': [
    { title: 'Draconic Ancestry', description: 'You have draconic ancestry. Choose one type of dragon which determines your breath weapon and damage resistance.' },
    { title: 'Breath Weapon', description: 'You can use your action to exhale destructive energy. DC = 8 + Con mod + proficiency. 2d6 damage, scaling with level.' },
    { title: 'Damage Resistance', description: 'You have resistance to the damage type associated with your draconic ancestry.' }
  ],
  'Gnome': [
    { title: 'Darkvision', description: 'You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light.' },
    { title: 'Gnome Cunning', description: 'You have advantage on all Intelligence, Wisdom, and Charisma saving throws against magic.' }
  ],
  'Half-Elf': [
    { title: 'Darkvision', description: 'You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light.' },
    { title: 'Fey Ancestry', description: 'You have advantage on saving throws against being charmed, and magic cannot put you to sleep.' },
    { title: 'Skill Versatility', description: 'You gain proficiency in two skills of your choice.' }
  ],
  'Half-Orc': [
    { title: 'Darkvision', description: 'You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light.' },
    { title: 'Menacing', description: 'You gain proficiency in the Intimidation skill.' },
    { title: 'Relentless Endurance', description: 'When you are reduced to 0 hit points but not killed outright, you can drop to 1 hit point instead. Once per long rest.' },
    { title: 'Savage Attacks', description: 'When you score a critical hit with a melee weapon attack, you can roll one of the weapon\'s damage dice one additional time.' }
  ],
  'Tiefling': [
    { title: 'Darkvision', description: 'You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light.' },
    { title: 'Hellish Resistance', description: 'You have resistance to fire damage.' },
    { title: 'Infernal Legacy', description: 'You know thaumaturgy cantrip. At 3rd level, cast hellish rebuke 1/day. At 5th level, cast darkness 1/day.' }
  ],
  'Aasimar': [
    { title: 'Darkvision', description: 'You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light.' },
    { title: 'Celestial Resistance', description: 'You have resistance to necrotic damage and radiant damage.' },
    { title: 'Healing Hands', description: 'You can touch a creature and heal hit points equal to your level. Once per long rest.' },
    { title: 'Light Bearer', description: 'You know the light cantrip. Charisma is your spellcasting ability.' }
  ],
  'Aarakocra': [
    { title: 'Flight', description: 'You have a flying speed of 50 feet. You cannot use this while wearing medium or heavy armor.' },
    { title: 'Talons', description: 'Your talons are natural weapons, dealing 1d4 slashing damage on unarmed strikes.' }
  ],
  'Goblin': [
    { title: 'Darkvision', description: 'You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light.' },
    { title: 'Fury of the Small', description: 'When you damage a creature larger than you, deal extra damage equal to your level. Once per short/long rest.' },
    { title: 'Nimble Escape', description: 'You can take the Disengage or Hide action as a bonus action on each of your turns.' }
  ],
  'Goliath': [
    { title: 'Natural Athlete', description: 'You have proficiency in the Athletics skill.' },
    { title: 'Stone\'s Endurance', description: 'When you take damage, use your reaction to roll 1d12 + Con mod and reduce the damage. Once per short/long rest.' },
    { title: 'Powerful Build', description: 'You count as one size larger when determining carrying capacity.' },
    { title: 'Mountain Born', description: 'You have resistance to cold damage and are acclimated to high altitude.' }
  ],
  'Tabaxi': [
    { title: 'Darkvision', description: 'You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light.' },
    { title: 'Feline Agility', description: 'When you move, double your speed until end of turn. Cannot use again until you move 0 feet on a turn.' },
    { title: 'Cat\'s Claws', description: 'Your claws deal 1d4 slashing on unarmed strikes. You have a climbing speed of 20 feet.' },
    { title: 'Cat\'s Talent', description: 'You have proficiency in Perception and Stealth.' }
  ],
  'Firbolg': [
    { title: 'Firbolg Magic', description: 'You can cast detect magic and disguise self once each per short/long rest.' },
    { title: 'Hidden Step', description: 'As a bonus action, turn invisible until the start of your next turn. Once per short/long rest.' },
    { title: 'Powerful Build', description: 'You count as one size larger when determining carrying capacity.' },
    { title: 'Speech of Beast and Leaf', description: 'You can communicate simple ideas with beasts and plants.' }
  ],
  'Kenku': [
    { title: 'Expert Forgery', description: 'You can duplicate other creatures\' handwriting and craftwork with advantage on checks to produce forgeries.' },
    { title: 'Mimicry', description: 'You can mimic sounds you have heard, including voices.' },
    { title: 'Kenku Training', description: 'You are proficient in two skills: Acrobatics, Deception, Stealth, or Sleight of Hand.' }
  ],
  'Lizardfolk': [
    { title: 'Bite', description: 'Your bite is a natural weapon dealing 1d6 + Str piercing damage.' },
    { title: 'Hold Breath', description: 'You can hold your breath for up to 15 minutes.' },
    { title: 'Natural Armor', description: 'Your AC is 13 + Dex modifier when not wearing armor.' },
    { title: 'Hungry Jaws', description: 'As a bonus action, make a bite attack. If it hits, gain temporary HP equal to your Con modifier. Once per short/long rest.' }
  ],
  'Tortle': [
    { title: 'Natural Armor', description: 'Your shell gives you AC 17. You cannot benefit from armor, but can use a shield.' },
    { title: 'Shell Defense', description: 'As an action, withdraw for +4 AC and advantage on Str/Con saves, but you are prone with 0 speed.' },
    { title: 'Hold Breath', description: 'You can hold your breath for up to 1 hour.' }
  ],
  'Warforged': [
    { title: 'Constructed Resilience', description: 'Advantage on saves vs poison, resistance to poison damage. Do not need to eat, drink, breathe, or sleep.' },
    { title: 'Sentry\'s Rest', description: 'When you take a long rest, spend 6 hours in an inactive but conscious state.' },
    { title: 'Integrated Protection', description: 'Your AC is 11 + your proficiency bonus (no armor). You can use a shield.' }
  ],
  'Changeling': [
    { title: 'Shapechanger', description: 'As an action, you can change your appearance and voice.' },
    { title: 'Changeling Instincts', description: 'You gain proficiency in two skills: Deception, Insight, Intimidation, or Persuasion.' }
  ],
  'Kalashtar': [
    { title: 'Dual Mind', description: 'You have advantage on all Wisdom saving throws.' },
    { title: 'Mental Discipline', description: 'You have resistance to psychic damage.' },
    { title: 'Mind Link', description: 'You can speak telepathically to any creature within 10 x your level feet.' }
  ],
  'Bugbear': [
    { title: 'Darkvision', description: 'You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light.' },
    { title: 'Long-Limbed', description: 'Your reach increases by 5 feet when you make a melee attack on your turn.' },
    { title: 'Sneaky', description: 'You are proficient in the Stealth skill.' },
    { title: 'Surprise Attack', description: 'If you hit a surprised creature on your first turn in combat, it takes an extra 2d6 damage.' }
  ],
  'Hobgoblin': [
    { title: 'Darkvision', description: 'You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light.' },
    { title: 'Martial Training', description: 'You are proficient with two martial weapons of your choice and light armor.' },
    { title: 'Saving Face', description: 'When you miss or fail a check/save, add a bonus equal to allies you can see within 30 feet (max +5). Once per short/long rest.' }
  ],
  'Kobold': [
    { title: 'Darkvision', description: 'You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light.' },
    { title: 'Pack Tactics', description: 'You have advantage on attack rolls if at least one ally is within 5 feet of the target.' },
    { title: 'Sunlight Sensitivity', description: 'You have disadvantage on attack rolls and Perception checks in direct sunlight.' }
  ],
  'Orc': [
    { title: 'Darkvision', description: 'You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light.' },
    { title: 'Aggressive', description: 'As a bonus action, move up to your speed toward an enemy you can see.' },
    { title: 'Powerful Build', description: 'You count as one size larger when determining carrying capacity.' }
  ],
  'Yuan-ti': [
    { title: 'Darkvision', description: 'You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light.' },
    { title: 'Magic Resistance', description: 'You have advantage on saving throws against spells and other magical effects.' },
    { title: 'Poison Immunity', description: 'You are immune to poison damage and the poisoned condition.' }
  ],
  'Triton': [
    { title: 'Amphibious', description: 'You can breathe air and water.' },
    { title: 'Control Air and Water', description: 'Cast fog cloud, gust of wind (3rd), wall of water (5th). Each 1/day.' },
    { title: 'Guardians of the Depths', description: 'You have resistance to cold damage.' }
  ],
  'Centaur': [
    { title: 'Charge', description: 'If you move 30+ feet straight toward a target and hit with a melee weapon attack, you can make a hooves attack as a bonus action.' },
    { title: 'Hooves', description: 'Your hooves are natural weapons dealing 1d4 + Str bludgeoning damage.' },
    { title: 'Equine Build', description: 'You count as one size larger for carrying capacity. Climbing costs extra movement.' }
  ],
  'Minotaur': [
    { title: 'Horns', description: 'Your horns are natural weapons dealing 1d6 + Str piercing damage.' },
    { title: 'Goring Rush', description: 'When you use Dash and move 20+ feet, make a bonus action horn attack.' },
    { title: 'Hammering Horns', description: 'When you hit with a melee attack, use a bonus action to shove the target 10 feet away.' }
  ],
  'Loxodon': [
    { title: 'Powerful Build', description: 'You count as one size larger when determining carrying capacity.' },
    { title: 'Loxodon Serenity', description: 'You have advantage on saving throws against being charmed or frightened.' },
    { title: 'Natural Armor', description: 'Your thick skin gives you AC 12 + Con modifier when not wearing armor.' },
    { title: 'Keen Smell', description: 'You have advantage on Perception, Survival, and Investigation checks that involve smell.' }
  ],
  'Vedalken': [
    { title: 'Vedalken Dispassion', description: 'You have advantage on all Intelligence, Wisdom, and Charisma saving throws.' },
    { title: 'Tireless Precision', description: 'Proficiency with one tool and one skill. When you make a check with them, add 1d4.' }
  ],
  'Simic Hybrid': [
    { title: 'Animal Enhancement', description: 'You have one animal enhancement at 1st level. At 5th level, you gain a second enhancement.' },
    { title: 'Darkvision', description: 'You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light.' }
  ],
  'Verdan': [
    { title: 'Black Blood Healing', description: 'When you roll a 1 or 2 on a Hit Die during a short rest, reroll the die.' },
    { title: 'Limited Telepathy', description: 'You can speak telepathically to any creature within 30 feet that you can see.' },
    { title: 'Telepathic Insight', description: 'You have advantage on Wisdom and Charisma saving throws.' }
  ],
  'Shifter': [
    { title: 'Darkvision', description: 'You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light.' },
    { title: 'Shifting', description: 'As a bonus action, assume a more bestial form for 1 minute. Gain temporary HP and a subrace benefit. Once per short/long rest.' }
  ],
  'Grung': [
    { title: 'Amphibious', description: 'You can breathe air and water.' },
    { title: 'Poison Immunity', description: 'You are immune to poison damage and the poisoned condition.' },
    { title: 'Poisonous Skin', description: 'Any creature that grapples you or hits you with unarmed strike must make a Con save or be poisoned for 1 minute.' },
    { title: 'Standing Leap', description: 'Your long jump is up to 25 feet and high jump is up to 15 feet.' }
  ],
  'Locathah': [
    { title: 'Natural Armor', description: 'Your scales give you AC 12 + Dex modifier when not wearing armor.' },
    { title: 'Leviathan Will', description: 'You have advantage on saving throws against being charmed, frightened, paralyzed, poisoned, stunned, or put to sleep.' },
    { title: 'Limited Amphibiousness', description: 'You can breathe air and water, but need to be submerged in water once every 4 hours.' }
  ],
  'Genasi': [
    { title: 'Elemental Heritage', description: 'Your elemental nature grants you specific abilities based on your subrace (Air, Earth, Fire, or Water).' }
  ],
  'Air Genasi': [
    { title: 'Unending Breath', description: 'You can hold your breath indefinitely while not incapacitated.' },
    { title: 'Mingle with the Wind', description: 'You can cast levitate once per long rest.' }
  ],
  'Earth Genasi': [
    { title: 'Earth Walk', description: 'You can move across difficult terrain made of earth or stone without expending extra movement.' },
    { title: 'Merge with Stone', description: 'You can cast pass without trace once per long rest.' }
  ],
  'Fire Genasi': [
    { title: 'Darkvision', description: 'You can see in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light.' },
    { title: 'Fire Resistance', description: 'You have resistance to fire damage.' },
    { title: 'Reach to the Blaze', description: 'You know produce flame. At 3rd level, cast burning hands 1/day.' }
  ],
  'Water Genasi': [
    { title: 'Acid Resistance', description: 'You have resistance to acid damage.' },
    { title: 'Amphibious', description: 'You can breathe air and water.' },
    { title: 'Swim', description: 'You have a swimming speed of 30 feet.' }
  ]
};

// Get class features for a specific level
export function getClassFeaturesForLevel(className, level) {
  const features = [];
  const classData = classFeatures[className];
  
  if (!classData) return features;
  
  // Get all features up to the current level
  for (let lvl = 1; lvl <= level; lvl++) {
    const levelFeatures = classData[lvl];
    if (levelFeatures) {
      for (const feature of levelFeatures) {
        features.push({
          ...feature,
          source: `${className} ${lvl}`,
          level: lvl,
          isAuto: true
        });
      }
    }
  }
  
  return features;
}

// Get race traits
export function getRaceTraits(race) {
  if (!race) return [];
  
  // Normalize race name and handle subraces
  const normalizedRace = normalizeRaceName(race);
  return (raceTraits[normalizedRace] || []).map(trait => ({
    ...trait,
    source: race,
    level: 1,
    isAuto: true
  }));
}

function normalizeRaceName(race) {
  if (!race) return '';
  
  const raceMap = {
    'hill dwarf': 'Dwarf',
    'mountain dwarf': 'Dwarf',
    'high elf': 'Elf',
    'wood elf': 'Elf',
    'dark elf': 'Elf',
    'drow': 'Elf',
    'lightfoot halfling': 'Halfling',
    'stout halfling': 'Halfling',
    'rock gnome': 'Gnome',
    'forest gnome': 'Gnome',
    'deep gnome': 'Gnome',
    'yuan-ti pureblood': 'Yuan-ti'
  };
  
  const lower = race.toLowerCase().trim();
  if (raceMap[lower]) return raceMap[lower];
  
  for (const key of Object.keys(raceTraits)) {
    if (key.toLowerCase() === lower) return key;
  }
  
  return race.split(/[\s-]+/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
}

// Get all auto-populated features for a character
export function getAutoFeatures(charClass, race, level) {
  const features = [];
  
  const traits = getRaceTraits(race);
  features.push(...traits);
  
  const classFeat = getClassFeaturesForLevel(charClass, level || 1);
  features.push(...classFeat);
  
  return features;
}
