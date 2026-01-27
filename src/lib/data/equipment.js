// Equipment data parser - reads from equipment.json
// Provides armor, shields, and equipment lookup functionality

import equipmentData from './equipment.json';

// Parse armor from the equipment.json structure
function parseArmorFromJson() {
  const armor = [];
  const armorSection = equipmentData?.Equipment?.Armor?.["Armor List"];
  
  if (!armorSection) return armor;
  
  // Light Armor
  if (armorSection["Light Armor"]?.table) {
    const table = armorSection["Light Armor"].table;
    const names = table["Armor"] || [];
    const costs = table["Cost"] || [];
    const acs = table["Armor Class (AC)"] || [];
    const strengths = table["Strength"] || [];
    const stealths = table["Stealth"] || [];
    const weights = table["Weight"] || [];
    
    names.forEach((name, i) => {
      // Add "Armor" suffix to all light armor
      const displayName = `${name} Armor`;
      armor.push({
        name: displayName,
        type: "Light Armor",
        acFormula: acs[i] || "",
        baseAC: parseBaseAC(acs[i]),
        dexBonus: true,
        maxDex: null,
        stealthDisadvantage: stealths[i] === "Disadvantage",
        strengthReq: parseStrengthReq(strengths[i]),
        weight: weights[i] || "",
        cost: costs[i] || "",
        proficiencyRequired: "Light Armor"
      });
    });
  }
  
  // Medium Armor
  if (armorSection["Medium Armor"]?.table) {
    const table = armorSection["Medium Armor"].table;
    const names = table["Armor"] || [];
    const costs = table["Cost"] || [];
    const acs = table["Armor Class (AC)"] || [];
    const strengths = table["Strength"] || [];
    const stealths = table["Stealth"] || [];
    const weights = table["Weight"] || [];
    
    names.forEach((name, i) => {
      // Add "Armor" suffix
      const displayName = `${name} Armor`;
      armor.push({
        name: displayName,
        type: "Medium Armor",
        acFormula: acs[i] || "",
        baseAC: parseBaseAC(acs[i]),
        dexBonus: true,
        maxDex: 2,
        stealthDisadvantage: stealths[i] === "Disadvantage",
        strengthReq: parseStrengthReq(strengths[i]),
        weight: weights[i] || "",
        cost: costs[i] || "",
        proficiencyRequired: "Medium Armor"
      });
    });
  }
  
  // Heavy Armor
  if (armorSection["Heavy Armor"]?.table) {
    const table = armorSection["Heavy Armor"].table;
    const names = table["Armor"] || [];
    const costs = table["Cost"] || [];
    const acs = table["Armor Class (AC)"] || [];
    const strengths = table["Strength"] || [];
    const stealths = table["Stealth"] || [];
    const weights = table["Weight"] || [];
    
    names.forEach((name, i) => {
      // Add "Armor" suffix
      const displayName = `${name} Armor`;
      armor.push({
        name: displayName,
        type: "Heavy Armor",
        acFormula: acs[i] || "",
        baseAC: parseBaseAC(acs[i]),
        dexBonus: false,
        maxDex: 0,
        stealthDisadvantage: stealths[i] === "Disadvantage",
        strengthReq: parseStrengthReq(strengths[i]),
        weight: weights[i] || "",
        cost: costs[i] || "",
        proficiencyRequired: "Heavy Armor"
      });
    });
  }
  
  // Shield
  if (armorSection["Shield"]?.table) {
    const table = armorSection["Shield"].table;
    const names = table["Armor"] || [];
    const costs = table["Cost"] || [];
    const acs = table["Armor Class (AC)"] || [];
    const weights = table["Weight"] || [];
    
    names.forEach((name, i) => {
      armor.push({
        name,
        type: "Shield",
        acFormula: acs[i] || "+2",
        baseAC: 0,
        acBonus: 2,
        dexBonus: false,
        maxDex: null,
        stealthDisadvantage: false,
        strengthReq: null,
        weight: weights[i] || "",
        cost: costs[i] || "",
        proficiencyRequired: "Shields"
      });
    });
  }
  
  return armor;
}

// Parse base AC from formula string like "12 + Dex modifier (max 2)" or "16"
function parseBaseAC(formula) {
  if (!formula) return 10;
  const match = formula.match(/^(\d+)/);
  return match ? parseInt(match[1], 10) : 10;
}

// Parse strength requirement from string like "Str 13" or "—"
function parseStrengthReq(str) {
  if (!str || str === "—" || str === "-") return null;
  const match = str.match(/Str\s*(\d+)/i);
  return match ? parseInt(match[1], 10) : null;
}

// Cache the parsed armor list
let armorCache = null;

/**
 * Get all armor and shields as a flat list
 * @returns {Array} Array of armor objects
 */
export function getAllArmor() {
  if (!armorCache) {
    armorCache = parseArmorFromJson();
  }
  return armorCache;
}

/**
 * Get armor by name (case-insensitive)
 * @param {string} name - Armor name to look up
 * @returns {Object|null} Armor data or null if not found
 */
export function getArmorByName(name) {
  if (!name) return null;
  
  const allArmor = getAllArmor();
  const lowerName = name.toLowerCase().trim();
  
  for (const armor of allArmor) {
    if (armor.name.toLowerCase() === lowerName) {
      return armor;
    }
  }
  
  return null;
}

/**
 * Calculate AC from armor
 * @param {Object} armor - Armor data object
 * @param {number} dexMod - Character's dexterity modifier
 * @param {number} magicBonus - Magic bonus (e.g., +1, +2, +3)
 * @returns {number} Calculated AC
 */
export function calculateArmorAC(armor, dexMod, magicBonus = 0) {
  if (!armor) return 10 + dexMod; // Unarmored
  
  // Shield just adds its bonus
  if (armor.type === 'Shield') {
    return (armor.acBonus || 2) + magicBonus;
  }
  
  let ac = armor.baseAC + magicBonus;
  
  if (armor.dexBonus) {
    if (armor.maxDex !== null && armor.maxDex !== undefined) {
      ac += Math.min(dexMod, armor.maxDex);
    } else {
      ac += dexMod;
    }
  }
  
  return ac;
}

/**
 * Format AC display string for armor
 * @param {Object} armor - Armor data object
 * @returns {string} Formatted AC string (use original formula if available)
 */
export function formatArmorAC(armor) {
  if (!armor) return "10 + DEX mod";
  
  if (armor.acFormula) {
    // Convert "Dex modifier" or "Dexterity modifier" to "DEX mod"
    let formula = armor.acFormula;
    formula = formula.replace(/Dex(?:terity)?\s*modifier/gi, 'DEX mod');
    return formula;
  }
  
  if (armor.type === 'Shield') {
    return `+${armor.acBonus || 2}`;
  }
  
  if (armor.type === 'Heavy Armor') {
    return `${armor.baseAC}`;
  }
  
  if (armor.maxDex !== null && armor.maxDex !== undefined) {
    return `${armor.baseAC} + DEX mod (max ${armor.maxDex})`;
  }
  
  return `${armor.baseAC} + DEX mod`;
}

/**
 * Check if character is proficient with armor
 * @param {Object} armor - Armor data object
 * @param {string} proficiencies - Character's proficiency string (from Other Proficiencies)
 * @returns {boolean} True if proficient
 */
export function checkArmorProficiency(armor, proficiencies) {
  if (!armor || !armor.proficiencyRequired) return true;
  if (!proficiencies) return false;
  
  const profLower = proficiencies.toLowerCase();
  const reqLower = armor.proficiencyRequired.toLowerCase();
  
  // Check for exact proficiency match
  if (profLower.includes(reqLower)) return true;
  
  // Check for "all armor" proficiency
  if (profLower.includes('all armor')) return true;
  
  return false;
}

/**
 * Parse AC value from string (e.g., "+2", "2", "-1")
 * @param {string} value - AC bonus string
 * @returns {number} Parsed AC bonus
 */
export function parseACValue(value) {
  if (!value) return 0;
  const str = String(value).trim();
  if (str === '' || str === '—' || str === '-') return 0;
  
  const num = parseInt(str, 10);
  return isNaN(num) ? 0 : num;
}

/**
 * Parse an AC formula string and calculate the actual AC
 * Handles: "11 + Dex modifier", "12 + Dex modifier (max 2)", "16", "+2", "14"
 * @param {string} acFormula - The AC formula string
 * @param {number} dexMod - Character's dexterity modifier
 * @returns {Object} { ac: number, isShield: boolean, isArmor: boolean }
 */
export function parseACFormula(acFormula, dexMod) {
  if (!acFormula) return { ac: 0, isShield: false, isArmor: false };
  
  const formula = String(acFormula).trim();
  
  // Shield: "+2", "+3", etc. (just a plus sign followed by number)
  if (/^\+\s*\d+$/.test(formula)) {
    return { ac: parseInt(formula.replace(/\s/g, ''), 10), isShield: true, isArmor: false };
  }
  
  // Check if formula contains "Dex" anywhere (case insensitive)
  const hasDex = /dex/i.test(formula);
  
  if (hasDex) {
    // Extract the base number before "+ Dex"
    const baseMatch = formula.match(/(\d+)\s*\+?\s*dex/i);
    if (baseMatch) {
      const baseAC = parseInt(baseMatch[1], 10);
      
      // Check for max dex cap: "(max 2)" or "max 2"
      const maxMatch = formula.match(/max\s*(\d+)/i);
      if (maxMatch) {
        const maxDex = parseInt(maxMatch[1], 10);
        return { ac: baseAC + Math.min(dexMod, maxDex), isShield: false, isArmor: true };
      }
      
      // Full dex bonus
      return { ac: baseAC + dexMod, isShield: false, isArmor: true };
    }
  }
  
  // Heavy armor or flat AC: just a number like "16", "17", "18"
  if (/^\d+$/.test(formula)) {
    return { ac: parseInt(formula, 10), isShield: false, isArmor: true };
  }
  
  // Number with magic bonus at end: "16 +1" or "14+2"
  const flatWithBonus = formula.match(/^(\d+)\s*\+\s*(\d+)$/);
  if (flatWithBonus && !hasDex) {
    const base = parseInt(flatWithBonus[1], 10);
    const bonus = parseInt(flatWithBonus[2], 10);
    return { ac: base + bonus, isShield: false, isArmor: true };
  }
  
  // Fallback: try to extract any leading number and treat as armor
  const anyNum = formula.match(/^(\d+)/);
  if (anyNum) {
    return { ac: parseInt(anyNum[1], 10), isShield: false, isArmor: true };
  }
  
  return { ac: 0, isShield: false, isArmor: false };
}

/**
 * Calculate total AC from all equipped items
 * @param {Array} equipment - Array of equipment items
 * @param {number} dexMod - Character's dexterity modifier
 * @param {number} baseAC - Base AC (usually 10) - only used when NO armor equipped
 * @returns {Object} { totalAC, hasArmor, hasShield }
 */
export function calculateTotalAC(equipment, dexMod, baseAC = 10) {
  if (!equipment || equipment.length === 0) {
    return { totalAC: baseAC + dexMod, hasArmor: false, hasShield: false };
  }
  
  const equippedItems = equipment.filter(item => item.equipped);
  
  if (equippedItems.length === 0) {
    return { totalAC: baseAC + dexMod, hasArmor: false, hasShield: false };
  }
  
  let bestArmorAC = 0;
  let hasArmor = false;
  let shieldBonus = 0;
  let hasShield = false;
  
  for (const item of equippedItems) {
    // Parse the AC directly from the item's acBonus field
    const parsed = parseACFormula(item.acBonus, dexMod);
    
    if (parsed.isShield) {
      // Only one shield at a time
      if (!hasShield) {
        shieldBonus = parsed.ac;
        hasShield = true;
      }
    } else if (parsed.isArmor && parsed.ac > 0) {
      // Find best armor
      if (parsed.ac > bestArmorAC) {
        bestArmorAC = parsed.ac;
        hasArmor = true;
      }
    }
  }
  
  let totalAC;
  if (hasArmor) {
    // Armor provides full AC, don't add base
    totalAC = bestArmorAC + shieldBonus;
  } else {
    // No armor, use base AC + dex
    totalAC = baseAC + dexMod + shieldBonus;
  }
  
  return {
    totalAC,
    hasArmor,
    hasShield
  };
}

export default {
  getAllArmor,
  getArmorByName,
  calculateArmorAC,
  formatArmorAC,
  checkArmorProficiency,
  calculateTotalAC,
  parseACValue,
  parseACFormula
};
