# Gobblewonk's Spellbook - Project Handoff Document

## Overview

**Gobblewonk's Spellbook** is a D&D 5e character management and spellbook application built with SvelteKit. It allows players to create characters, manage their stats, track spells, and roll dice with 3D physics animation.

**Live URL:** https://gobblewonk-castle.app  
**Deployment:** Cloudflare Pages (via `@sveltejs/adapter-cloudflare`)

---

## Tech Stack

- **Framework:** SvelteKit 2.x with Svelte 4.2
- **Build Tool:** Vite 5.x
- **3D Dice:** Three.js + Cannon-es (physics engine)
- **Styling:** Plain CSS with CSS custom properties (no Tailwind)
- **Storage:** Browser localStorage (no backend)
- **Deployment:** Cloudflare Pages

---

## Project Structure

```
spellbook-app/
├── src/
│   ├── app.css                    # Global styles & CSS variables
│   ├── app.html                   # HTML template
│   ├── lib/
│   │   ├── components/
│   │   │   ├── Header.svelte           # Top navigation bar
│   │   │   ├── HomePage.svelte         # Landing page (My Spellbooks)
│   │   │   ├── CharactersPage.svelte   # Character list/creation (715 lines)
│   │   │   ├── CharacterSheet.svelte   # Full character sheet (3900+ lines) ⭐
│   │   │   ├── SpellsPage.svelte       # Spell browser/search
│   │   │   ├── SpellbookView.svelte    # Spellbook management
│   │   │   ├── SpellCard.svelte        # Card view for spells
│   │   │   ├── SpellListItem.svelte    # List view for spells
│   │   │   ├── SpellDetail.svelte      # Spell detail overlay
│   │   │   ├── DiceRoller3D.svelte     # 3D dice physics roller
│   │   │   └── SettingsPage.svelte     # App settings
│   │   ├── data/
│   │   │   ├── spells.json             # All D&D 5e spells (~750KB)
│   │   │   ├── classes.json            # Full class data with features
│   │   │   ├── classes.js              # Spell slot tables & helpers
│   │   │   ├── equipment.json          # Weapons & equipment
│   │   │   ├── features.js             # Class features by level (830 lines)
│   │   │   ├── feats.js                # 42 D&D 5e feats
│   │   │   └── weapons.js              # Weapon calculation helpers
│   │   └── stores/
│   │       ├── characters.js           # Character state management
│   │       └── spellbook.js            # Spellbook & UI state
│   └── routes/
│       ├── +layout.svelte              # App shell
│       └── +page.svelte                # Main page router
└── static/
    ├── favicon.ico                     # Gobbo castle icon
    ├── gobbo_castle.png                # Logo image
    └── og-image.png                    # Social share image
```

---

## Core Data Structures

### Character Object (localStorage key: `dnd-characters`)

```javascript
{
  id: 'uuid',
  charname: 'Character Name',
  charclass: 'Wizard',           // Uses 'charclass' not 'class' (reserved word)
  race: 'Human',
  background: 'Sage',
  alignment: 'Neutral Good',
  level: 1,
  
  // Ability Scores (note: Intelligence is 'intel' not 'int')
  str: 10, dex: 10, con: 10, intel: 10, wis: 10, cha: 10,
  
  // Save Proficiencies (0 = not proficient, 1 = proficient)
  saves: { str: 0, dex: 0, con: 0, intel: 0, wis: 0, cha: 0 },
  
  // Skill Proficiencies (0 = none, 1 = proficient, 2 = expertise)
  skills: { acrobatics: 0, animal_handling: 0, arcana: 0, ... },
  
  // Combat
  armor_class: 10,
  hp_cur: 0,
  hp_max: 0,
  hd_cur: 0,      // Current hit dice
  hd_max: 0,      // Max hit dice
  speed: 30,
  inspiration: 0,  // 0 or 1
  deathSave: { success: 0, fail: 0 },
  conditions: [],  // Array of condition names: ['Poisoned', 'Prone']
  
  // Weapons (array)
  weapons: [
    { name: 'Longsword', atk: '+5', damage: '1d8+3', range: '5 ft.', notes: '' }
  ],
  
  // Features (array) - can be auto-populated or custom
  features: [
    { 
      title: 'Rage', 
      description: '...', 
      isCustom: false,
      resource: { name: 'Rages', maxFormula: 'rage', reset: 'long' },
      // For features with options (like Fighting Style):
      hasOptions: true,
      optionKey: 'fighterFightingStyle',
      options: [...],
      selectedOption: 'Defense'
    }
  ],
  
  // Spellcasting (Stats tab inline boxes)
  spellcastingAbility: 'INT',
  spellAttackBonus: 5,
  spellSaveDC: 13,
  spellSlots: {
    1: { current: 3, max: 4 },
    2: { current: 2, max: 3 },
    // ... levels 3-9
  },
  
  // Character-Spellbook Link
  linkedSpellbookId: 'spellbook-id-string',
  
  // Other fields
  equipment: ['Backpack', 'Rope'],
  cp: 0, sp: 0, gp: 0, pp: 0,  // Currency
  proficiencies_other: 'Light armor, simple weapons',
  traits: '', ideals: '', bonds: '', flaws: '',
  backstory: '',
  notes: '',
  
  // Timestamps
  created: 'ISO-date',
  updated: 'ISO-date'
}
```

### Spellbook Object (localStorage key: `spellbooks`)

```javascript
{
  id: 'unique-id',
  name: "Gandalf's Spellbook",
  color: '#b63d3d',
  className: 'Wizard',
  level: 5,
  abilityModifier: 3,
  spells: [{ id, name, level, school, ... }],  // Full spell objects
  preparedSpells: ['spell-id-1', 'spell-id-2'], // Array of spell IDs
  notes: { 'spell-id': 'Custom note for this spell' },
  linkedCharacterId: 'character-id' | null,
  createdAt: timestamp
}
```

### Spell Object (from spells.json)

```javascript
{
  id: 'fireball',
  name: 'Fireball',
  level: 3,
  school: 'Evocation',
  casting_time: '1 action',
  range: '150 feet',
  components: 'V, S, M (a tiny ball of bat guano and sulfur)',
  duration: 'Instantaneous',
  concentration: false,
  ritual: false,
  description: '...',
  atHigherLevels: '...',
  classes: ['Sorcerer', 'Wizard']
}
```

---

## Key Components Deep Dive

### CharacterSheet.svelte (3900+ lines)

The largest and most complex component. Contains:

**Tabs:**
1. **Stats** - Combat stats, ability scores, skills, equipment, spellcasting
2. **Features** - Class features, feats, custom features
3. **Bio** - Personality traits, backstory, notes
4. **Spells** - Links to spellbook (if spellcasting class)

**Key Sections:**
- Combat row: AC (shield shape), HP, Hit Dice, Death Saves, Prof Bonus, Speed, Dice Roller
- Ability scores: 6 boxes with scores, modifiers, and save proficiency toggles
- Skills: 18 skills with proficiency cycling (none → proficient → expertise)
- Weapons table: Editable attack/damage/range with auto-calculation
- Features: Auto-populated from class + custom features with resource tracking
- Spell slots: Visual dot system (click to use/restore)
- Status effects: 16 D&D conditions with colored badges

**Important Functions:**
```javascript
getModifier(score)           // (score - 10) / 2
getProficiencyBonus(level)   // Math.ceil(level/4) + 1
getSkillModifier(skillKey, profLevel)
getSaveModifier(attr)
getClassSpellSlots(className, level, spellLevel)
parseDescriptionWithSpells(text)  // Makes *spell names* clickable
```

### DiceRoller3D.svelte

3D physics-based dice roller using Three.js + Cannon-es.

**Features:**
- True polyhedral geometries (d4=tetrahedron, d6=cube, d8=octahedron, etc.)
- Physics simulation with gravity, collisions, bouncing
- Collision sound effects (Web Audio API)
- Bright colored dice with emissive glow
- Transparent overlay (see character sheet behind)
- "Roll Again" functionality

**Props:**
```javascript
export let diceToRoll = [];  // [{ type: 'd20', count: 1 }]
export let visible = false;
export let modifier = 0;
```

**Events:**
```javascript
dispatch('result', { dice: [...], total, modifier })
dispatch('close')
```

**Known Issue:** The dice don't show numbers on faces - they're solid colored polyhedrons with the result shown in the results panel.

### Stores (Svelte stores with localStorage persistence)

**characters.js exports:**
- `characters` - Writable store with CRUD methods
- `activeCharacterId` - Currently selected character
- `activeCharacter` - Derived store for active character data
- `skillAttributes` - Maps skills to ability scores
- `getModifier()`, `getProficiencyBonus()`, etc.

**spellbook.js exports:**
- `spellbooks` - Writable store with spell management
- `activeSpellbookId`, `activeSpellbook`
- `activeTab` - Current main tab ('characters', 'spellbooks', 'spells')
- `viewMode` - 'card' or 'list'
- `filters` - Spell filtering state
- `modals` - Modal visibility states

---

## Styling System

### CSS Variables (defined in app.css)

```css
:root {
  --color-bg: #f5f0e8;           /* Page background (parchment) */
  --color-bg-card: #faf7f2;       /* Card/box background (cream) */
  --color-text: #2c2416;          /* Primary text */
  --color-text-muted: #6b5c4d;    /* Secondary text */
  --color-accent: #8b3d3d;        /* Primary accent (dark red) */
  --color-border: #d4c4b0;        /* Border color */
  --radius-sm: 4px;
  --radius-md: 8px;
  --spacing-sm: 8px;
  --spacing-md: 16px;
  --spacing-lg: 24px;
}
```

### Common Patterns

```css
/* Standard card/box styling */
.card {
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
}

/* Feature/item row styling */
.feature-row {
  background: #F8F4EE;            /* Warm cream */
  border-left: 3px solid var(--color-accent);
  padding: 10px 12px;
  border-radius: var(--radius-sm);
}

/* Red title text */
.feature-title {
  color: var(--color-accent);
  font-weight: 600;
}
```

---

## Feature Systems

### Auto-Population of Class Features

When a character's class/level changes, features auto-populate from `features.js`:

```javascript
// In CharacterSheet.svelte
$: autoFeatures = getClassFeatures(char.charclass, char.level);
```

Features can have:
- **Resources** (Rage uses, Ki points, etc.) with `maxFormula` calculations
- **Options** (Fighting Style, Divine Domain) stored in `selectedOption`
- **Sub-features** (features that unlock at higher levels)

### Spell Link Detection

Feature descriptions containing `*spell name*` (asterisk-wrapped, italicized) become clickable:

```javascript
function parseDescriptionWithSpells(text) {
  // Finds patterns like *fireball* and creates clickable buttons
  // Opens SpellDetail overlay when clicked
}
```

### Weapon Auto-Calculation

```javascript
// In weapons.js
function calculateAttackBonus(weapon, char) {
  // Parses weapon name for +N magic bonus
  // Determines STR vs DEX based on Finesse property
  // Returns formatted string like "+5"
}

function calculateDamage(weapon, char) {
  // Similar logic for damage
  // Returns "1d8+3 slashing"
}
```

### Spell Slot Display

Spell slots use a visual dot system where:
- Empty circle = available slot
- Filled circle = used slot
- Click to toggle
- Max slots determined by class/level from `classes.js`

---

## Navigation Flow

```
Header Tabs: [Characters] [Spellbooks] [Spells] [Settings]
                 │              │           │
                 ▼              ▼           ▼
         CharactersPage   HomePage    SpellsPage
         (list view)      (list)      (browse all)
                 │              │
                 ▼              ▼
         CharacterSheet   SpellbookView
         (4 tabs)         (card/list)
```

**Character ↔ Spellbook Link:**
- Spellcasting classes auto-create a linked spellbook
- Character sheet "Spells" tab shows linked spellbook
- Changes to character name/class/level sync to spellbook

---

## Common Development Tasks

### Adding a New Condition/Status Effect

In `CharacterSheet.svelte`, find `conditionsList`:
```javascript
const conditionsList = [
  { name: 'Blinded', icon: '👁️', color: '#6b7280' },
  // Add new condition here
];
```

### Adding a New Class Feature

In `features.js`, add to the appropriate class:
```javascript
'Fighter': {
  1: [
    { title: 'New Feature', description: '...' }
  ],
  // Features with options:
  3: [{
    title: 'Martial Archetype',
    hasOptions: true,
    optionKey: 'fighterArchetype',
    options: [{ name: 'Champion', description: '...' }]
  }]
}
```

### Adding a New Feat

In `feats.js`:
```javascript
export const feats = [
  { name: 'New Feat', description: '...' },
  // ...
];
```

### Modifying Character Data Structure

1. Update `createDefaultCharacter()` in `characters.js`
2. Handle migration for existing characters (they won't have new fields)
3. Update CharacterSheet.svelte to display/edit new fields

---

## Known Issues & TODOs

1. **Dice Numbers** - 3D dice don't show numbers on faces (just colored shapes). Would need proper UV mapping or decals.

2. **Status Icons** - Currently using emoji icons. User wanted custom PNG icons (32x32 or 64x64, transparent PNG).

3. **Re-roll Animation** - Fixed but fragile. If it breaks again, check `cleanup()` function in DiceRoller3D.svelte.

4. **Mobile Responsiveness** - Basic support exists but could be improved, especially for the character sheet.

5. **No Backend** - All data in localStorage. No sync, no sharing, no backup.

6. **Large Component** - CharacterSheet.svelte at 3900+ lines should probably be split into sub-components.

---

## Deployment

```bash
# Development
npm run dev

# Build
npm run build

# Preview production build
npm run preview
```

Cloudflare Pages auto-deploys from the repository. The `@sveltejs/adapter-cloudflare` handles the build output format.

---

## File Size Reference

| File | Lines | Purpose |
|------|-------|---------|
| CharacterSheet.svelte | 3,902 | Main character sheet |
| SpellbookView.svelte | 1,535 | Spellbook management |
| SpellsPage.svelte | 948 | Spell browser |
| features.js | 829 | Class feature definitions |
| CharactersPage.svelte | 715 | Character list |
| DiceRoller3D.svelte | 489 | 3D dice roller |
| characters.js | 404 | Character store |
| SpellDetail.svelte | 385 | Spell detail modal |
| spellbook.js | 370 | Spellbook store |
| spells.json | ~750KB | All D&D 5e spells |

---

## Quick Reference

**Important Variable Names:**
- `char.charclass` not `char.class` (reserved word)
- `char.intel` not `char.int` (reserved word)
- `char.charname` not `char.name`

**localStorage Keys:**
- `dnd-characters` - Character array
- `spellbooks` - Spellbook array
- `activeSpellbookId` - Current spellbook
- `dnd-active-character` - Current character
- `viewMode` - 'card' or 'list'

**CSS Color Scheme:**
- Background: Warm parchment tones (#f5f0e8, #faf7f2)
- Accent: Dark red (#8b3d3d)
- Text: Dark brown (#2c2416)

---

*Document created: January 2026*
*Last updated: During 3D dice physics integration session*
