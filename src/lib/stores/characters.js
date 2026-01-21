import { writable, derived, get } from 'svelte/store';
import { browser } from '$app/environment';
import { spellbooks } from './spellbook.js';
import { getSpellcastingClasses } from '$lib/data/classes.js';

const STORAGE_KEY = 'dnd-characters';

// Skill to attribute mapping
export const skillAttributes = {
  acrobatics: 'dex',
  animal_handling: 'wis',
  arcana: 'intel',
  athletics: 'str',
  deception: 'cha',
  history: 'intel',
  insight: 'wis',
  intimidation: 'cha',
  investigation: 'intel',
  medicine: 'wis',
  nature: 'intel',
  perception: 'wis',
  performance: 'cha',
  persuasion: 'cha',
  religion: 'intel',
  sleight_of_hand: 'dex',
  stealth: 'dex',
  survival: 'wis'
};

export const skillNames = {
  acrobatics: 'Acrobatics',
  animal_handling: 'Animal Handling',
  arcana: 'Arcana',
  athletics: 'Athletics',
  deception: 'Deception',
  history: 'History',
  insight: 'Insight',
  intimidation: 'Intimidation',
  investigation: 'Investigation',
  medicine: 'Medicine',
  nature: 'Nature',
  perception: 'Perception',
  performance: 'Performance',
  persuasion: 'Persuasion',
  religion: 'Religion',
  sleight_of_hand: 'Sleight of Hand',
  stealth: 'Stealth',
  survival: 'Survival'
};

export const attributeNames = {
  str: 'Strength',
  dex: 'Dexterity',
  con: 'Constitution',
  intel: 'Intelligence',
  wis: 'Wisdom',
  cha: 'Charisma'
};

// Calculate modifier from attribute score
export function getModifier(score) {
  return Math.floor((score - 10) / 2);
}

// Calculate proficiency bonus from level
export function getProficiencyBonus(level) {
  return Math.ceil(level / 4) + 1;
}

// Check if a class is a spellcasting class
export function isSpellcastingClass(className) {
  const spellcastingClasses = getSpellcastingClasses();
  return spellcastingClasses.map(c => c.toLowerCase()).includes(className?.toLowerCase());
}

// Create default character
function createDefaultCharacter() {
  return {
    id: crypto.randomUUID(),
    charname: '',
    charclass: '',
    race: '',
    background: '',
    alignment: '',
    level: 1,
    experience: 0,
    inspiration: 0,
    armor_class: 10,
    speed: 30,
    hp_cur: 0,
    hp_max: 0,
    hd_cur: 0,
    hd_max: 0,
    deathSave: { success: 0, fail: 0 },
    class_points: { cur: 0, max: 0 },
    // Attributes
    str: 10,
    dex: 10,
    con: 10,
    intel: 10,
    wis: 10,
    cha: 10,
    // Saves proficiency (0 = not proficient, 1 = proficient)
    saves: {
      str: 0, dex: 0, con: 0, intel: 0, wis: 0, cha: 0
    },
    // Skills proficiency (0 = not proficient, 1 = proficient, 2 = expertise)
    skills: {
      acrobatics: 0, animal_handling: 0, arcana: 0, athletics: 0,
      deception: 0, history: 0, insight: 0, intimidation: 0,
      investigation: 0, medicine: 0, nature: 0, perception: 0,
      performance: 0, persuasion: 0, religion: 0, sleight_of_hand: 0,
      stealth: 0, survival: 0
    },
    // Combat
    weapons: [],
    // Money
    cp: 0, sp: 0, gp: 0, pp: 0,
    // Proficiencies & Languages
    proficiencies_other: '',
    languages: '',
    // Personality
    traits: '',
    ideals: '',
    bonds: '',
    flaws: '',
    appearance: '',
    // Equipment & Features
    equipment: [],
    features: [],
    inventory: [],
    // Notes
    notes: '',
    npcs: [],
    // Special Items (5 slots)
    special_items: [
      { name: '', desc: '' },
      { name: '', desc: '' },
      { name: '', desc: '' },
      { name: '', desc: '' },
      { name: '', desc: '' }
    ],
    // Backstory
    backstory: '',
    // Spellcasting
    spell_ability: '',
    spell_save: '',
    spell_attack: '',
    spell_slots: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 },
    spell_slots_cur: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 },
    // Linked spellbook ID (if spellcasting class)
    linkedSpellbookId: null,
    // Timestamps
    created: new Date().toISOString(),
    updated: new Date().toISOString()
  };
}

// Load from localStorage
function loadCharacters() {
  if (!browser) return [];
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Failed to load characters:', e);
    return [];
  }
}

// Save to localStorage
function saveCharacters(chars) {
  if (!browser) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chars));
  } catch (e) {
    console.error('Failed to save characters:', e);
  }
}

// Create the store
function createCharactersStore() {
  const { subscribe, set, update } = writable(loadCharacters());

  // Auto-save on changes
  if (browser) {
    subscribe(chars => saveCharacters(chars));
  }

  return {
    subscribe,
    
    // Create a new character
    create: (name, charclass, race, level = 1, background = '', alignment = '') => {
      let newId;
      update(chars => {
        const char = createDefaultCharacter();
        char.charname = name || 'New Character';
        char.charclass = charclass || '';
        char.race = race || '';
        char.level = level;
        char.background = background || '';
        char.alignment = alignment || '';
        char.hd_max = level;
        char.hd_cur = level;
        
        // If spellcasting class, create linked spellbook
        if (isSpellcastingClass(charclass)) {
          const spellbookId = spellbooks.create(
            `${char.charname}'s Spellbook`,
            charclass,
            level,
            3 // Default ability modifier
          );
          char.linkedSpellbookId = spellbookId;
        }
        
        newId = char.id;
        return [...chars, char];
      });
      return newId;
    },
    
    // Update a character field
    updateField: (id, field, value) => {
      update(chars => {
        return chars.map(char => {
          if (char.id === id) {
            const updated = { ...char, [field]: value, updated: new Date().toISOString() };
            
            // If class changes and is spellcasting, may need to create/update spellbook
            if (field === 'charclass') {
              if (isSpellcastingClass(value) && !char.linkedSpellbookId) {
                const spellbookId = spellbooks.create(
                  `${char.charname}'s Spellbook`,
                  value,
                  char.level,
                  3
                );
                updated.linkedSpellbookId = spellbookId;
              } else if (char.linkedSpellbookId) {
                // Update existing spellbook class
                spellbooks.setClass(char.linkedSpellbookId, value);
              }
            }
            
            // If level changes, update linked spellbook
            if (field === 'level' && char.linkedSpellbookId) {
              spellbooks.setLevel(char.linkedSpellbookId, value);
            }
            
            // If name changes, update linked spellbook name
            if (field === 'charname' && char.linkedSpellbookId) {
              spellbooks.rename(char.linkedSpellbookId, `${value}'s Spellbook`);
            }
            
            return updated;
          }
          return char;
        });
      });
    },
    
    // Update nested field (e.g., skills.acrobatics, saves.str)
    updateNestedField: (id, parentField, childField, value) => {
      update(chars => {
        return chars.map(char => {
          if (char.id === id) {
            return {
              ...char,
              [parentField]: {
                ...char[parentField],
                [childField]: value
              },
              updated: new Date().toISOString()
            };
          }
          return char;
        });
      });
    },
    
    // Add item to array field (weapons, equipment, features, etc.)
    addToArray: (id, field, item) => {
      update(chars => {
        return chars.map(char => {
          if (char.id === id) {
            return {
              ...char,
              [field]: [...(char[field] || []), item],
              updated: new Date().toISOString()
            };
          }
          return char;
        });
      });
    },
    
    // Update item in array field
    updateArrayItem: (id, field, index, item) => {
      update(chars => {
        return chars.map(char => {
          if (char.id === id) {
            const arr = [...(char[field] || [])];
            arr[index] = item;
            return {
              ...char,
              [field]: arr,
              updated: new Date().toISOString()
            };
          }
          return char;
        });
      });
    },
    
    // Remove item from array field
    removeFromArray: (id, field, index) => {
      update(chars => {
        return chars.map(char => {
          if (char.id === id) {
            const arr = [...(char[field] || [])];
            arr.splice(index, 1);
            return {
              ...char,
              [field]: arr,
              updated: new Date().toISOString()
            };
          }
          return char;
        });
      });
    },
    
    // Update special item
    updateSpecialItem: (id, index, name, desc) => {
      update(chars => {
        return chars.map(char => {
          if (char.id === id) {
            const items = [...char.special_items];
            items[index] = { name, desc };
            return {
              ...char,
              special_items: items,
              updated: new Date().toISOString()
            };
          }
          return char;
        });
      });
    },
    
    // Delete a character
    delete: (id) => {
      update(chars => {
        const char = chars.find(c => c.id === id);
        // Note: We don't delete the linked spellbook - user can keep it
        return chars.filter(c => c.id !== id);
      });
    },
    
    // Get a character by ID
    getById: (id) => {
      const chars = get({ subscribe });
      return chars.find(c => c.id === id);
    }
  };
}

export const characters = createCharactersStore();

// Active character ID store
function createActiveCharacterIdStore() {
  const { subscribe, set } = writable(
    browser ? localStorage.getItem('dnd-active-character') : null
  );
  
  if (browser) {
    subscribe(id => {
      if (id) {
        localStorage.setItem('dnd-active-character', id);
      } else {
        localStorage.removeItem('dnd-active-character');
      }
    });
  }
  
  return {
    subscribe,
    set,
    clear: () => set(null)
  };
}

export const activeCharacterId = createActiveCharacterIdStore();

// Derived store for active character
export const activeCharacter = derived(
  [characters, activeCharacterId],
  ([$characters, $activeCharacterId]) => {
    if (!$activeCharacterId) return null;
    return $characters.find(c => c.id === $activeCharacterId) || null;
  }
);
