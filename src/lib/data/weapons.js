// Parse weapons from equipment JSON
import equipmentData from './equipment.json';

// Extract range from properties string (e.g., "range 80/320" from "Ammunition (range 80/320)")
function extractRange(properties, categoryName) {
  if (!properties) return '';
  
  // Look for range pattern like "range 20/60" or "range 80/320"
  const rangeMatch = properties.match(/range\s+(\d+\/\d+)/i);
  if (rangeMatch) {
    return rangeMatch[1];
  }
  
  // For melee weapons without range specified, return "5 ft." or "—"
  if (categoryName.includes('Melee')) {
    // Check if it's a thrown weapon
    if (properties.toLowerCase().includes('thrown')) {
      return '—'; // Will be filled in by the range match above if present
    }
    return '5 ft.';
  }
  
  return '—';
}

function parseWeaponsFromCategory(category, categoryName) {
  const weapons = [];
  if (category?.table) {
    const names = category.table.Name || [];
    const damages = category.table.Damage || [];
    const properties = category.table.Properties || [];
    
    for (let i = 0; i < names.length; i++) {
      const propString = properties[i] || '';
      weapons.push({
        name: names[i],
        damage: damages[i] || '',
        properties: propString,
        range: extractRange(propString, categoryName),
        category: categoryName,
        finesse: propString.toLowerCase().includes('finesse'),
        ranged: categoryName.includes('Ranged'),
        thrown: propString.toLowerCase().includes('thrown'),
        ammunition: propString.toLowerCase().includes('ammunition')
      });
    }
  }
  return weapons;
}

// Extract all weapons from the JSON structure
export function getAllWeapons() {
  const weaponsList = equipmentData?.Equipment?.Weapons?.['Weapons List'] || {};
  
  const allWeapons = [
    ...parseWeaponsFromCategory(weaponsList['Simple Melee Weapons'], 'Simple Melee'),
    ...parseWeaponsFromCategory(weaponsList['Simple Ranged Weapons'], 'Simple Ranged'),
    ...parseWeaponsFromCategory(weaponsList['Martial Melee Weapons'], 'Martial Melee'),
    ...parseWeaponsFromCategory(weaponsList['Martial Ranged Weapons'], 'Martial Ranged')
  ];
  
  return allWeapons;
}

// Get weapon by name
export function getWeaponByName(name) {
  const weapons = getAllWeapons();
  return weapons.find(w => w.name.toLowerCase() === name.toLowerCase());
}

// Calculate attack bonus for a weapon
export function calculateAttackBonus(weapon, strMod, dexMod, profBonus, isProficient = true) {
  let abilityMod;
  
  // Finesse weapons use the better of STR or DEX
  if (weapon.finesse) {
    abilityMod = Math.max(strMod, dexMod);
  } 
  // Ranged weapons use DEX (unless thrown melee weapon)
  else if (weapon.ranged || weapon.ammunition) {
    abilityMod = dexMod;
  }
  // Melee weapons use STR
  else {
    abilityMod = strMod;
  }
  
  const prof = isProficient ? profBonus : 0;
  return abilityMod + prof;
}

// Format attack bonus as string
export function formatAttackBonus(bonus) {
  return bonus >= 0 ? `+${bonus}` : `${bonus}`;
}

// Calculate damage for a weapon
export function calculateDamage(weapon, strMod, dexMod) {
  let abilityMod;
  
  // Finesse weapons use the better of STR or DEX
  if (weapon.finesse) {
    abilityMod = Math.max(strMod, dexMod);
  }
  // Ranged weapons use DEX (unless thrown melee weapon)
  else if (weapon.ranged || weapon.ammunition) {
    abilityMod = dexMod;
  }
  // Melee weapons use STR
  else {
    abilityMod = strMod;
  }
  
  // Parse damage dice from the damage string (e.g., "1d8 slashing")
  const damageMatch = weapon.damage.match(/^(\d+d\d+|\d+)/);
  if (!damageMatch) return weapon.damage;
  
  const damageDice = damageMatch[1];
  const damageType = weapon.damage.replace(damageMatch[0], '').trim();
  
  // Format: "1d8+3 slashing" or "1d8-1 slashing", but omit +0
  if (abilityMod === 0) {
    return `${damageDice} ${damageType}`;
  }
  const modStr = abilityMod >= 0 ? `+${abilityMod}` : `${abilityMod}`;
  return `${damageDice}${modStr} ${damageType}`;
}

export default {
  getAllWeapons,
  getWeaponByName,
  calculateAttackBonus,
  calculateDamage,
  formatAttackBonus
};
