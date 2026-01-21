import { writable, derived, get } from 'svelte/store';
import { browser } from '$app/environment';
import { classes, getMaxSpellLevel, needsAutoSpellPopulation, classPreparesSpells, getMaxPreparedSpells } from '$lib/data/classes.js';

// Helper functions for localStorage
function loadFromStorage(key, defaultValue) {
  if (!browser) return defaultValue;
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function saveToStorage(key, value) {
  if (browser) {
    localStorage.setItem(key, JSON.stringify(value));
  }
}

// Generate unique ID
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// ============================================
// SPELLBOOKS STORE
// ============================================
function createSpellbooksStore() {
  const initialData = loadFromStorage('spellbooks', []);
  const { subscribe, set, update } = writable(initialData);

  return {
    subscribe,
    
    create: (name = 'My Spellbook', className = 'Wizard', level = 1, abilityModifier = 3, linkedCharacterId = null) => {
      let newId;
      update(books => {
        const newBook = {
          id: generateId(),
          name,
          color: '#b63d3d',
          className,
          level,
          abilityModifier,
          spells: [],
          preparedSpells: [], // Array of spell IDs that are prepared
          notes: {},
          linkedCharacterId, // Link to a character
          createdAt: Date.now()
        };
        newId = newBook.id;
        const updated = [...books, newBook];
        saveToStorage('spellbooks', updated);
        return updated;
      });
      return newId;
    },
    
    delete: (id) => {
      update(books => {
        const updated = books.filter(b => b.id !== id);
        saveToStorage('spellbooks', updated);
        return updated;
      });
    },
    
    rename: (id, newName) => {
      update(books => {
        const updated = books.map(b => 
          b.id === id ? { ...b, name: newName } : b
        );
        saveToStorage('spellbooks', updated);
        return updated;
      });
    },
    
    setColor: (id, color) => {
      update(books => {
        const updated = books.map(b => 
          b.id === id ? { ...b, color } : b
        );
        saveToStorage('spellbooks', updated);
        return updated;
      });
    },
    
    setClass: (id, className) => {
      update(books => {
        const updated = books.map(b => 
          b.id === id ? { ...b, className } : b
        );
        saveToStorage('spellbooks', updated);
        return updated;
      });
    },
    
    setLevel: (id, level) => {
      update(books => {
        const updated = books.map(b => 
          b.id === id ? { ...b, level: parseInt(level) } : b
        );
        saveToStorage('spellbooks', updated);
        return updated;
      });
    },
    
    setAbilityModifier: (id, abilityModifier) => {
      update(books => {
        const updated = books.map(b => 
          b.id === id ? { ...b, abilityModifier: parseInt(abilityModifier) } : b
        );
        saveToStorage('spellbooks', updated);
        return updated;
      });
    },
    
    linkCharacter: (spellbookId, characterId) => {
      update(books => {
        const updated = books.map(b => 
          b.id === spellbookId ? { ...b, linkedCharacterId: characterId } : b
        );
        saveToStorage('spellbooks', updated);
        return updated;
      });
    },
    
    unlinkCharacter: (spellbookId) => {
      update(books => {
        const updated = books.map(b => 
          b.id === spellbookId ? { ...b, linkedCharacterId: null } : b
        );
        saveToStorage('spellbooks', updated);
        return updated;
      });
    },
    
    addSpell: (bookId, spell) => {
      update(books => {
        const updated = books.map(b => {
          if (b.id === bookId) {
            // Don't add duplicates
            if (b.spells.find(s => s.id === spell.id)) return b;
            return { ...b, spells: [...b.spells, spell] };
          }
          return b;
        });
        saveToStorage('spellbooks', updated);
        return updated;
      });
    },
    
    addSpells: (bookId, spells) => {
      update(books => {
        const updated = books.map(b => {
          if (b.id === bookId) {
            const existingIds = new Set(b.spells.map(s => s.id));
            const newSpells = spells.filter(s => !existingIds.has(s.id));
            return { ...b, spells: [...b.spells, ...newSpells] };
          }
          return b;
        });
        saveToStorage('spellbooks', updated);
        return updated;
      });
    },
    
    setSpells: (bookId, spells) => {
      update(books => {
        const updated = books.map(b => {
          if (b.id === bookId) {
            return { ...b, spells };
          }
          return b;
        });
        saveToStorage('spellbooks', updated);
        return updated;
      });
    },
    
    removeSpell: (bookId, spellId) => {
      update(books => {
        const updated = books.map(b => {
          if (b.id === bookId) {
            return { 
              ...b, 
              spells: b.spells.filter(s => s.id !== spellId),
              preparedSpells: (b.preparedSpells || []).filter(id => id !== spellId),
              notes: { ...b.notes, [spellId]: undefined }
            };
          }
          return b;
        });
        saveToStorage('spellbooks', updated);
        return updated;
      });
    },
    
    togglePrepared: (bookId, spellId) => {
      update(books => {
        const updated = books.map(b => {
          if (b.id === bookId) {
            const prepared = b.preparedSpells || [];
            const isPrepared = prepared.includes(spellId);
            return { 
              ...b, 
              preparedSpells: isPrepared 
                ? prepared.filter(id => id !== spellId)
                : [...prepared, spellId]
            };
          }
          return b;
        });
        saveToStorage('spellbooks', updated);
        return updated;
      });
    },
    
    setPreparedSpells: (bookId, preparedSpells) => {
      update(books => {
        const updated = books.map(b => 
          b.id === bookId ? { ...b, preparedSpells } : b
        );
        saveToStorage('spellbooks', updated);
        return updated;
      });
    },
    
    setNote: (bookId, spellId, note) => {
      update(books => {
        const updated = books.map(b => {
          if (b.id === bookId) {
            return { 
              ...b, 
              notes: { ...b.notes, [spellId]: note }
            };
          }
          return b;
        });
        saveToStorage('spellbooks', updated);
        return updated;
      });
    },
    
    getBook: (id) => {
      const books = get({ subscribe });
      return books.find(b => b.id === id);
    },
    
    hasSpell: (bookId, spellId) => {
      const books = get({ subscribe });
      const book = books.find(b => b.id === bookId);
      return book ? book.spells.some(s => s.id === spellId) : false;
    },
    
    isSpellPrepared: (bookId, spellId) => {
      const books = get({ subscribe });
      const book = books.find(b => b.id === bookId);
      return book ? (book.preparedSpells || []).includes(spellId) : false;
    }
  };
}

export const spellbooks = createSpellbooksStore();

// ============================================
// ACTIVE SPELLBOOK STORE
// ============================================
function createActiveSpellbookStore() {
  const initial = loadFromStorage('activeSpellbookId', null);
  const { subscribe, set } = writable(initial);

  return {
    subscribe,
    set: (id) => {
      set(id);
      saveToStorage('activeSpellbookId', id);
    },
    clear: () => {
      set(null);
      saveToStorage('activeSpellbookId', null);
    }
  };
}

export const activeSpellbookId = createActiveSpellbookStore();

// Derived store for the active spellbook data
export const activeSpellbook = derived(
  [spellbooks, activeSpellbookId],
  ([$spellbooks, $activeId]) => {
    if (!$activeId) return null;
    return $spellbooks.find(b => b.id === $activeId) || null;
  }
);

// ============================================
// UI STATE STORES
// ============================================

// Current tab: 'spellbooks' or 'spells'
export const activeTab = writable('characters');

// View mode when using a spellbook: 'card' or 'list'
function createViewModeStore() {
  const initial = loadFromStorage('viewMode', 'card');
  const { subscribe, set } = writable(initial);

  return {
    subscribe,
    set: (mode) => {
      set(mode);
      saveToStorage('viewMode', mode);
    }
  };
}

export const viewMode = createViewModeStore();

// Current card index for carousel
export const currentCardIndex = writable(0);

// Selected spell (for detail view)
export const selectedSpell = writable(null);

// Show added spells panel
export const showAddedSpells = writable(false);

// Filter state
export const filters = writable({
  search: '',
  level: [0, 9],
  class: 'any',
  school: 'any',
  concentration: 'any',
  ritual: 'any',
  action: 'any'
});

// Modal states
export const modals = writable({
  filter: false,
  notes: false,
  personalize: false,
  createSpellbook: false
});

export function openModal(name) {
  modals.update(m => ({ ...m, [name]: true }));
}

export function closeModal(name) {
  modals.update(m => ({ ...m, [name]: false }));
}

export function closeAllModals() {
  modals.set({
    filter: false,
    notes: false,
    personalize: false,
    createSpellbook: false
  });
}

// Settings page visibility
export const showSettings = writable(false);

// Track which character opened the spellbook (for back navigation)
export const referringCharacterId = writable(null);
