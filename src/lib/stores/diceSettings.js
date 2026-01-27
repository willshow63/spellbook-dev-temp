import { writable } from 'svelte/store';
import { browser } from '$app/environment';

const STORAGE_KEY = 'dice-settings';

// Color configurations by dice set - each color has a hardcoded number color
export const DICE_COLORS = {
  resin: [
    { name: 'Red', hex: '#B22222', numberColor: '#FFFFFF' },
    { name: 'Blue', hex: '#004585', numberColor: '#FFFFFF' },
    { name: 'Green', hex: '#3CAE63', numberColor: '#FFFFFF' },
    { name: 'Orange', hex: '#E86100', numberColor: '#FFFFFF' },
    { name: 'Purple', hex: '#560591', numberColor: '#FFFFFF' },
    { name: 'Pink', hex: '#ff03ad', numberColor: '#FFFFFF' },
    { name: 'Yellow', hex: '#FDDA0D', numberColor: '#000000' },
    { name: 'Black', hex: '#000000', numberColor: '#FFFFFF' },
    { name: 'White', hex: '#FFFFFF', numberColor: '#000000' },
    { name: 'Beast Cape Red', hex: '#51090F', numberColor: '#FFFFFF' },
  ],
  wood: [
    { name: 'Oak', hex: '#C4A46B', numberColor: '#000000' },
    { name: 'Walnut', hex: '#5C4033', numberColor: '#FFFFFF' },
    { name: 'Mahogany', hex: '#C04000', numberColor: '#FFFFFF' },
    { name: 'Cherry', hex: '#9B3D3D', numberColor: '#FFFFFF' },
    { name: 'Maple', hex: '#D9B166', numberColor: '#000000' },
    { name: 'Ebony', hex: '#3D3024', numberColor: '#FFFFFF' },
    { name: 'Pine', hex: '#E6C88A', numberColor: '#000000' },
    { name: 'Teak', hex: '#9C7A4A', numberColor: '#000000' },
  ],
  metallic: [
    { name: 'Gold', hex: '#FFD700', numberColor: '#000000' },
    { name: 'Silver', hex: '#C0C0C0', numberColor: '#000000' },
    { name: 'Bronze', hex: '#CD7F32', numberColor: '#000000' },
    { name: 'Copper', hex: '#B87333', numberColor: '#000000' },
    { name: 'Rose Gold', hex: '#B76E79', numberColor: '#000000' },
    { name: 'Gunmetal', hex: '#2C3539', numberColor: '#FFFFFF' },
    { name: 'Chrome', hex: '#DBE4EB', numberColor: '#000000' },
    { name: 'Pewter', hex: '#8A9A9A', numberColor: '#000000' },
  ]
};

// Helper to get number color for a given dice set and albedo color
export function getNumberColor(diceSet, albedoColor) {
  const colors = DICE_COLORS[diceSet] || DICE_COLORS.resin;
  const colorConfig = colors.find(c => c.hex === albedoColor);
  return colorConfig ? colorConfig.numberColor : '#FFFFFF';
}

// Helper to get a random color from a dice set
export function getRandomColor(diceSet) {
  const colors = DICE_COLORS[diceSet] || DICE_COLORS.resin;
  const randomIndex = Math.floor(Math.random() * colors.length);
  return colors[randomIndex];
}

const defaultSettings = {
  diceSet: 'wood',
  albedoColor: '#C4A46B',  // Default to first color of default set (Oak)
  rainbowMode: false,      // "Taste the rainbow" mode for resin dice
  // Sound settings
  sound: {
    enabled: true,
    startFreq: 150,        // Starting frequency (Hz) - higher = more "ping"
    endFreq: 50,           // Ending frequency (Hz) - what it drops to
    freqVariation: 100,    // Random variation added to startFreq
    duration: 100,         // Sound duration (ms)
    maxVolume: 0.3,        // Maximum volume (0-1)
    waveform: 'sine',      // 'sine', 'triangle', 'square', 'sawtooth'
    throttle: 50,          // Minimum ms between sounds
  }
};

// Default sound presets for quick selection
export const SOUND_PRESETS = {
  original: {
    name: 'Original',
    startFreq: 150, endFreq: 50, freqVariation: 100,
    duration: 100, maxVolume: 0.3, waveform: 'sine', throttle: 50
  },
  click: {
    name: 'Click',
    startFreq: 400, endFreq: 100, freqVariation: 150,
    duration: 40, maxVolume: 0.25, waveform: 'triangle', throttle: 30
  },
  thunk: {
    name: 'Thunk',
    startFreq: 80, endFreq: 30, freqVariation: 40,
    duration: 120, maxVolume: 0.35, waveform: 'sine', throttle: 50
  },
  clatter: {
    name: 'Clatter',
    startFreq: 200, endFreq: 80, freqVariation: 200,
    duration: 60, maxVolume: 0.25, waveform: 'triangle', throttle: 25
  },
  muted: {
    name: 'Muted',
    startFreq: 100, endFreq: 40, freqVariation: 50,
    duration: 80, maxVolume: 0.15, waveform: 'sine', throttle: 40
  }
};

function loadSettings() {
  if (!browser) return defaultSettings;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Remove old numberColor if present
      delete parsed.numberColor;
      // Merge with defaults to ensure sound settings exist
      return { 
        ...defaultSettings, 
        ...parsed,
        sound: { ...defaultSettings.sound, ...(parsed.sound || {}) }
      };
    }
  } catch (e) {
    console.error('Failed to load dice settings:', e);
  }
  return defaultSettings;
}

function createDiceSettingsStore() {
  const { subscribe, set, update } = writable(loadSettings());
  
  return {
    subscribe,
    
    setDiceSet: (diceSet) => {
      update(s => {
        // When changing dice set, default to first color of that set
        const firstColor = DICE_COLORS[diceSet]?.[0]?.hex || '#FFFFFF';
        // Disable rainbow mode if switching away from resin
        const rainbowMode = diceSet === 'resin' ? s.rainbowMode : false;
        const newSettings = { ...s, diceSet, albedoColor: firstColor, rainbowMode };
        if (browser) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(newSettings));
        }
        return newSettings;
      });
    },
    
    setAlbedoColor: (albedoColor) => {
      update(s => {
        const newSettings = { ...s, albedoColor };
        if (browser) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(newSettings));
        }
        return newSettings;
      });
    },
    
    setRainbowMode: (enabled) => {
      update(s => {
        const newSettings = { ...s, rainbowMode: enabled };
        if (browser) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(newSettings));
        }
        return newSettings;
      });
    },
    
    setSoundSettings: (soundSettings) => {
      update(s => {
        const newSettings = { ...s, sound: { ...s.sound, ...soundSettings } };
        if (browser) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(newSettings));
        }
        return newSettings;
      });
    },
    
    applySoundPreset: (presetKey) => {
      const preset = SOUND_PRESETS[presetKey];
      if (!preset) return;
      update(s => {
        const newSettings = { 
          ...s, 
          sound: { ...s.sound, ...preset, enabled: s.sound.enabled } 
        };
        if (browser) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(newSettings));
        }
        return newSettings;
      });
    },
    
    reset: () => {
      set(defaultSettings);
      if (browser) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultSettings));
      }
    }
  };
}

export const diceSettings = createDiceSettingsStore();
