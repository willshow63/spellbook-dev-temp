<script>
  import { characters, activeCharacterId, activeCharacter, skillAttributes, skillNames, attributeNames, getModifier, getProficiencyBonus } from '$lib/stores/characters.js';
  import { spellbooks, activeSpellbookId, activeTab, referringCharacterId } from '$lib/stores/spellbook.js';
  import { getAutoFeatures } from '$lib/data/features.js';
  import { getAllWeapons, getWeaponByName, calculateAttackBonus, calculateDamage, formatAttackBonus } from '$lib/data/weapons.js';
  import { getAllArmor, getArmorByName, calculateArmorAC, formatArmorAC, checkArmorProficiency, calculateTotalAC, parseACValue } from '$lib/data/equipment.js';
  import { getAllFeatNames, getFeatByName } from '$lib/data/feats.js';
  import { classes } from '$lib/data/classes.js';
  import spellsData from '$lib/data/spells.json';
  import DiceRoller3D from './DiceRoller3D.svelte';
  
  // Get max spell slots for a class at a given level
  function getClassSpellSlots(className, level, spellLevel) {
    if (!className || !level || level < 1) return 0;
    const classData = classes[className];
    if (!classData || !classData.spellSlots) return 0;
    const slotArray = classData.spellSlots[spellLevel];
    if (!slotArray) return 0;
    const levelIndex = Math.min(level, 20) - 1;
    return slotArray[levelIndex] || 0;
  }
  
  // Sub-tabs within the character sheet
  let activeSheetTab = 'stats';
  
  // Dice roller state
  let diceResult = null;
  let diceExpression = '';
  
  // Feature editing state (-1 means no feature is being edited)
  let editingFeatureIndex = -1;
  
  // Weapon editing state (-1 means no weapon is being edited)
  let editingWeaponIndex = -1;
  let editingWeaponNotesIndex = -1; // Separate state for editing weapon notes override
  
  // Equipment/Armor editing state (-1 means no equipment is being edited)
  let editingEquipmentIndex = -1;
  let editingEquipmentNotesIndex = -1; // Separate state for editing equipment notes override
  
  // Trinket editing state (-1 means no trinket is being edited)
  let editingTrinketIndex = -1;
  let editingTrinketNotesIndex = -1; // Separate state for editing trinket notes override
  
  // Spellcasting editing state
  let editingSpellStats = false;
  
  let advantageMode = null; // null, 'advantage', or 'disadvantage';
  // Character info editing state (now uses modal)
  let showCharInfoModal = false;
  
  // Profile picture upload with cropping
  let profileInput;
  let showCropModal = false;
  let showProfileMenu = false;
  let cropImageSrc = '';
  let cropZoom = 1;
  let cropPosition = { x: 0, y: 0 };
  let isDragging = false;
  let dragStart = { x: 0, y: 0 };
  let cropContainer;
  
  // Column resize state - null means use CSS default, only set when user drags
  let weaponColWidths = { equip: null, name: null, atk: null, damage: null, range: null, notes: null };
  let equipColWidths = { equip: null, name: null, ac: null, notes: null };
  let trinketColWidths = { equip: null, name: null, notes: null };
  let resizingColumn = null;
  let resizeStartX = 0;
  let resizeStartWidth = 0;
  
  function startColumnResize(e, table, column) {
    e.preventDefault();
    resizingColumn = { table, column };
    resizeStartX = e.clientX;
    // Get the actual current width from the element
    const th = e.target.parentElement;
    resizeStartWidth = th.offsetWidth;
    
    // Add class to body to show resize cursor everywhere and prevent text selection
    document.body.classList.add('col-resizing');
    
    window.addEventListener('mousemove', handleColumnResize);
    window.addEventListener('mouseup', stopColumnResize);
  }
  
  function handleColumnResize(e) {
    if (!resizingColumn) return;
    
    const diff = e.clientX - resizeStartX;
    const newWidth = Math.max(40, resizeStartWidth + diff); // Minimum 40px
    
    if (resizingColumn.table === 'weapon') {
      weaponColWidths = { ...weaponColWidths, [resizingColumn.column]: newWidth };
    } else if (resizingColumn.table === 'trinket') {
      trinketColWidths = { ...trinketColWidths, [resizingColumn.column]: newWidth };
    } else {
      equipColWidths = { ...equipColWidths, [resizingColumn.column]: newWidth };
    }
  }
  
  function stopColumnResize() {
    resizingColumn = null;
    document.body.classList.remove('col-resizing');
    window.removeEventListener('mousemove', handleColumnResize);
    window.removeEventListener('mouseup', stopColumnResize);
  }

  function handleProfileClick() {
    // If there's an existing non-default profile image, show menu
    if (char.profileImage && !char.profileImage.includes('blankprofile')) {
      showProfileMenu = !showProfileMenu;
    } else {
      // No existing image, go straight to file picker
      profileInput.click();
    }
  }
  
  function editExistingProfile() {
    showProfileMenu = false;
    cropImageSrc = char.profileImage;
    cropZoom = 1;
    cropPosition = { x: 0, y: 0 };
    showCropModal = true;
  }
  
  function changeProfile() {
    showProfileMenu = false;
    profileInput.click();
  }
  
  function handleProfileUpload(event) {
    const file = event.target.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        cropImageSrc = e.target.result;
        cropZoom = 1;
        cropPosition = { x: 0, y: 0 };
        showCropModal = true;
      };
      reader.readAsDataURL(file);
    }
    // Reset input so same file can be selected again
    event.target.value = '';
  }
  
  function handleCropMouseDown(e) {
    isDragging = true;
    dragStart = { 
      x: e.clientX - cropPosition.x, 
      y: e.clientY - cropPosition.y 
    };
  }
  
  function handleCropMouseMove(e) {
    if (!isDragging) return;
    cropPosition = {
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    };
  }
  
  function handleCropMouseUp() {
    isDragging = false;
  }
  
  function handleCropWheel(e) {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    const newZoom = Math.min(3, Math.max(0.1, cropZoom + delta));
    
    // Adjust position to keep the center point stable during zoom
    const zoomRatio = newZoom / cropZoom;
    cropPosition = {
      x: cropPosition.x * zoomRatio,
      y: cropPosition.y * zoomRatio
    };
    
    cropZoom = newZoom;
  }
  
  function handleZoomSlider(e) {
    const newZoom = parseFloat(e.target.value);
    
    // Adjust position to keep the center point stable during zoom
    const zoomRatio = newZoom / cropZoom;
    cropPosition = {
      x: cropPosition.x * zoomRatio,
      y: cropPosition.y * zoomRatio
    };
    
    cropZoom = newZoom;
  }
  
  function handleCropTouchStart(e) {
    if (e.touches.length === 1) {
      isDragging = true;
      dragStart = { 
        x: e.touches[0].clientX - cropPosition.x, 
        y: e.touches[0].clientY - cropPosition.y 
      };
    }
  }
  
  function handleCropTouchMove(e) {
    if (!isDragging || e.touches.length !== 1) return;
    e.preventDefault();
    cropPosition = {
      x: e.touches[0].clientX - dragStart.x,
      y: e.touches[0].clientY - dragStart.y
    };
  }
  
  function handleCropTouchEnd() {
    isDragging = false;
  }
  
  function saveCroppedImage() {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    img.onload = () => {
      // Output size (square for circular crop)
      const outputSize = 200;
      canvas.width = outputSize;
      canvas.height = outputSize;
      
      // Calculate the visible area based on zoom and position
      const containerSize = 180; // CSS size of crop area
      const scale = cropZoom;
      const imgDisplayWidth = img.width * scale;
      const imgDisplayHeight = img.height * scale;
      
      // Center offset
      const centerX = (containerSize - imgDisplayWidth) / 2 + cropPosition.x;
      const centerY = (containerSize - imgDisplayHeight) / 2 + cropPosition.y;
      
      // Draw the image (no clipping - let CSS handle circular display)
      ctx.drawImage(
        img,
        centerX * (outputSize / containerSize),
        centerY * (outputSize / containerSize),
        imgDisplayWidth * (outputSize / containerSize),
        imgDisplayHeight * (outputSize / containerSize)
      );
      
      // Use PNG to preserve transparency
      const croppedDataUrl = canvas.toDataURL('image/png');
      updateField('profileImage', croppedDataUrl);
      closeCropModal();
    };
    
    img.src = cropImageSrc;
  }
  
  function closeCropModal() {
    showCropModal = false;
    cropImageSrc = '';
    cropZoom = 1;
    cropPosition = { x: 0, y: 0 };
  }
  
  // Proficiencies editing state
  let newProficiencyInput = '';
  let showProficiencyInput = false;
  
  // Proficiency autocomplete list
  const proficiencyOptions = [
    // Languages
    'Common', 'Dwarvish', 'Elvish', 'Giant', 'Gnomish', 'Goblin', 'Halfling', 'Orc',
    'Abyssal', 'Celestial', 'Draconic', 'Deep Speech', 'Infernal', 'Primordial', 'Sylvan', 'Undercommon',
    // Tools
    "Alchemist's Supplies", "Brewer's Supplies", "Calligrapher's Supplies", "Carpenter's Tools",
    "Cartographer's Tools", "Cobbler's Tools", "Cook's Utensils", "Glassblower's Tools",
    "Jeweler's Tools", "Leatherworker's Tools", "Mason's Tools", "Painter's Supplies",
    "Potter's Tools", "Smith's Tools", "Tinker's Tools", "Weaver's Tools", "Woodcarver's Tools",
    "Disguise Kit", "Forgery Kit", "Herbalism Kit", "Navigator's Tools", "Poisoner's Kit", "Thieves' Tools",
    // Gaming Sets
    "Dice Set", "Dragonchess Set", "Playing Card Set", "Three-Dragon Ante Set",
    // Musical Instruments
    "Bagpipes", "Drum", "Dulcimer", "Flute", "Lute", "Lyre", "Horn", "Pan Flute", "Shawm", "Viol",
    // Vehicles
    "Vehicles (Land)", "Vehicles (Water)",
    // Armor
    "Light Armor", "Medium Armor", "Heavy Armor", "All Armor", "Shields",
    // Weapons
    "Simple Weapons", "Martial Weapons", "All Weapons",
    "Battleaxes", "Handaxes", "Light Hammers", "Warhammers", "Longswords", "Shortswords", 
    "Shortbows", "Longbows", "Rapiers", "Scimitars", "Hand Crossbows", "Light Crossbows",
    "Daggers", "Darts", "Slings", "Quarterstaffs", "Clubs", "Maces", "Javelins", "Spears"
  ];
  
  function addManualProficiency(prof) {
    if (!prof || prof.trim() === '') return;
    const trimmed = prof.trim();
    const current = char.manualProficiencies || [];
    if (!current.includes(trimmed)) {
      characters.updateField(char.id, 'manualProficiencies', [...current, trimmed]);
    }
    newProficiencyInput = '';
    showProficiencyInput = false;
  }
  
  function removeManualProficiency(index) {
    const current = char.manualProficiencies || [];
    const updated = current.filter((_, i) => i !== index);
    characters.updateField(char.id, 'manualProficiencies', updated);
  }
  
  // Magical Effect modal state
  let showMagicEffectModal = false;
  let magicEffectItemType = null; // 'weapon' or 'equipment'
  let magicEffectItemIndex = null;
  let magicEffectData = {
    modifier: '',
    target: '', // ability, skill, or 'Initiative', 'AC', etc.
    applyTo: 'both', // 'checks', 'saves', 'both' - only for abilities
    effectName: '', // Name of custom effect (like a feature name)
    effectDescription: '', // Description of custom effect
    effectUses: 0, // Number of uses for custom effect (0 = unlimited)
    effectRechargeOn: 'longRest', // 'shortRest', 'longRest', 'dawn', 'never'
    // Spell granting
    grantsSpell: false,
    spellId: '',
    spellName: '',
    freeUses: 1,
    rechargeOn: 'longRest' // 'shortRest', 'longRest', 'dawn', 'never'
  };
  
  // Spell search for magic items
  let spellSearchQuery = '';
  $: filteredSpellsForItem = spellSearchQuery.length >= 2 
    ? spellsData.filter(s => s.name.toLowerCase().includes(spellSearchQuery.toLowerCase())).slice(0, 15)
    : [];
  
  // Options for magical effect targets
  const magicEffectTargets = [
    // Abilities
    { value: 'str', label: 'Strength', type: 'ability' },
    { value: 'dex', label: 'Dexterity', type: 'ability' },
    { value: 'con', label: 'Constitution', type: 'ability' },
    { value: 'intel', label: 'Intelligence', type: 'ability' },
    { value: 'wis', label: 'Wisdom', type: 'ability' },
    { value: 'cha', label: 'Charisma', type: 'ability' },
    // Skills
    { value: 'acrobatics', label: 'Acrobatics', type: 'skill' },
    { value: 'animalHandling', label: 'Animal Handling', type: 'skill' },
    { value: 'arcana', label: 'Arcana', type: 'skill' },
    { value: 'athletics', label: 'Athletics', type: 'skill' },
    { value: 'deception', label: 'Deception', type: 'skill' },
    { value: 'history', label: 'History', type: 'skill' },
    { value: 'insight', label: 'Insight', type: 'skill' },
    { value: 'intimidation', label: 'Intimidation', type: 'skill' },
    { value: 'investigation', label: 'Investigation', type: 'skill' },
    { value: 'medicine', label: 'Medicine', type: 'skill' },
    { value: 'nature', label: 'Nature', type: 'skill' },
    { value: 'perception', label: 'Perception', type: 'skill' },
    { value: 'performance', label: 'Performance', type: 'skill' },
    { value: 'persuasion', label: 'Persuasion', type: 'skill' },
    { value: 'religion', label: 'Religion', type: 'skill' },
    { value: 'sleightOfHand', label: 'Sleight of Hand', type: 'skill' },
    { value: 'stealth', label: 'Stealth', type: 'skill' },
    { value: 'survival', label: 'Survival', type: 'skill' },
    // Other stats
    { value: 'initiative', label: 'Initiative', type: 'other' },
    { value: 'ac', label: 'AC', type: 'other' },
    { value: 'spellAttack', label: 'Spell Attack', type: 'other' },
    { value: 'spellSaveDC', label: 'Spell Save DC', type: 'other' }
  ];
  
  function openMagicEffectModal(itemType, index) {
    magicEffectItemType = itemType;
    magicEffectItemIndex = index;
    
    // Load existing effect if any
    const item = itemType === 'weapon' ? char.weapons?.[index] 
      : itemType === 'trinket' ? char.trinkets?.[index] 
      : char.equipmentItems?.[index];
    if (item?.magicalEffect) {
      // Migrate old 'other' field to new effectName field
      const existingEffect = item.magicalEffect;
      magicEffectData = { 
        modifier: '',
        target: '',
        applyTo: 'both',
        effectName: existingEffect.other || '', // Migrate old 'other' to effectName
        effectDescription: '',
        effectUses: 0,
        effectRechargeOn: 'longRest',
        grantsSpell: false,
        spellId: '',
        spellName: '',
        freeUses: 1,
        rechargeOn: 'longRest',
        ...existingEffect
      };
      spellSearchQuery = item.magicalEffect.spellName || '';
    } else {
      magicEffectData = { 
        modifier: '', 
        target: '', 
        applyTo: 'both',
        effectName: '',
        effectDescription: '',
        effectUses: 0,
        effectRechargeOn: 'longRest',
        grantsSpell: false,
        spellId: '',
        spellName: '',
        freeUses: 1,
        rechargeOn: 'longRest'
      };
      spellSearchQuery = '';
    }
    
    showMagicEffectModal = true;
  }
  
  function saveMagicEffect() {
    const effect = { ...magicEffectData };
    
    if (magicEffectItemType === 'weapon') {
      const weapon = { ...char.weapons[magicEffectItemIndex], magicalEffect: effect };
      characters.updateArrayItem(char.id, 'weapons', magicEffectItemIndex, weapon);
    } else if (magicEffectItemType === 'trinket') {
      const trinket = { ...char.trinkets[magicEffectItemIndex], magicalEffect: effect };
      characters.updateArrayItem(char.id, 'trinkets', magicEffectItemIndex, trinket);
    } else {
      const item = { ...char.equipmentItems[magicEffectItemIndex], magicalEffect: effect };
      characters.updateArrayItem(char.id, 'equipmentItems', magicEffectItemIndex, item);
    }
    
    closeMagicEffectModal();
  }
  
  function removeMagicEffect() {
    if (magicEffectItemType === 'weapon') {
      const weapon = { ...char.weapons[magicEffectItemIndex] };
      delete weapon.magicalEffect;
      characters.updateArrayItem(char.id, 'weapons', magicEffectItemIndex, weapon);
    } else if (magicEffectItemType === 'trinket') {
      const trinket = { ...char.trinkets[magicEffectItemIndex] };
      delete trinket.magicalEffect;
      characters.updateArrayItem(char.id, 'trinkets', magicEffectItemIndex, trinket);
    } else {
      const item = { ...char.equipmentItems[magicEffectItemIndex] };
      delete item.magicalEffect;
      characters.updateArrayItem(char.id, 'equipmentItems', magicEffectItemIndex, item);
    }
    
    closeMagicEffectModal();
  }
  
  function closeMagicEffectModal() {
    showMagicEffectModal = false;
    magicEffectItemType = null;
    magicEffectItemIndex = null;
    magicEffectData = { 
      modifier: '', 
      target: '', 
      applyTo: 'both',
      effectName: '',
      effectDescription: '',
      effectUses: 0,
      effectRechargeOn: 'longRest',
      grantsSpell: false,
      spellId: '',
      spellName: '',
      freeUses: 1,
      rechargeOn: 'longRest'
    };
    spellSearchQuery = '';
  }
  
  // Select a spell for the magic item
  function selectSpellForItem(spell) {
    magicEffectData.spellId = spell.id;
    magicEffectData.spellName = spell.name;
    spellSearchQuery = spell.name;
  }
  
  // Get granted spells from equipped magic items
  function getGrantedSpells() {
    const granted = [];
    
    // From weapons
    (char?.weapons || []).forEach(weapon => {
      if (weapon.equipped && weapon.magicalEffect?.grantsSpell && weapon.magicalEffect.spellId) {
        const spell = spellsData.find(s => s.id === weapon.magicalEffect.spellId);
        if (spell) {
          granted.push({
            ...spell,
            sourceName: weapon.name,
            sourceType: 'weapon',
            freeUses: weapon.magicalEffect.freeUses || 0,
            rechargeOn: weapon.magicalEffect.rechargeOn || 'longRest',
            usesKey: `spell_uses_${weapon.name.replace(/\s+/g, '_').toLowerCase()}_${spell.id}`
          });
        }
      }
    });
    
    // From equipment
    (char?.equipmentItems || []).forEach(item => {
      if (item.equipped && item.magicalEffect?.grantsSpell && item.magicalEffect.spellId) {
        const spell = spellsData.find(s => s.id === item.magicalEffect.spellId);
        if (spell) {
          granted.push({
            ...spell,
            sourceName: item.name,
            sourceType: 'equipment',
            freeUses: item.magicalEffect.freeUses || 0,
            rechargeOn: item.magicalEffect.rechargeOn || 'longRest',
            usesKey: `spell_uses_${item.name.replace(/\s+/g, '_').toLowerCase()}_${spell.id}`
          });
        }
      }
    });
    
    // From trinkets
    (char?.trinkets || []).forEach(trinket => {
      if (trinket.equipped && trinket.magicalEffect?.grantsSpell && trinket.magicalEffect.spellId) {
        const spell = spellsData.find(s => s.id === trinket.magicalEffect.spellId);
        if (spell) {
          granted.push({
            ...spell,
            sourceName: trinket.name,
            sourceType: 'trinket',
            freeUses: trinket.magicalEffect.freeUses || 0,
            rechargeOn: trinket.magicalEffect.rechargeOn || 'longRest',
            usesKey: `spell_uses_${trinket.name.replace(/\s+/g, '_').toLowerCase()}_${spell.id}`
          });
        }
      }
    });
    
    return granted;
  }
  
  // Computed: Granted spells from equipped items
  $: grantedSpells = char ? getGrantedSpells() : [];
  
  // Get remaining free uses for a granted spell
  function getSpellFreeUses(usesKey, maxUses) {
    return char?.itemSpellUses?.[usesKey] ?? maxUses;
  }
  
  // Update free uses for a granted spell
  function updateSpellFreeUses(usesKey, value) {
    const currentUses = char?.itemSpellUses || {};
    characters.updateField(char.id, 'itemSpellUses', { ...currentUses, [usesKey]: parseInt(value) || 0 });
  }
  
  // Get all active magical effects from equipped items
  function getActiveMagicalEffects() {
    const effects = [];
    
    // From weapons
    (char?.weapons || []).forEach(weapon => {
      if (weapon.equipped && weapon.magicalEffect) {
        effects.push({
          ...weapon.magicalEffect,
          sourceName: weapon.name,
          sourceType: 'weapon'
        });
      }
    });
    
    // From equipment
    (char?.equipmentItems || []).forEach(item => {
      if (item.equipped && item.magicalEffect) {
        effects.push({
          ...item.magicalEffect,
          sourceName: item.name,
          sourceType: 'equipment'
        });
      }
    });
    
    // From trinkets
    (char?.trinkets || []).forEach(trinket => {
      if (trinket.equipped && trinket.magicalEffect) {
        effects.push({
          ...trinket.magicalEffect,
          sourceName: trinket.name,
          sourceType: 'trinket'
        });
      }
    });
    
    return effects;
  }
  
  // Computed: All active magical effects
  $: activeMagicalEffects = char ? getActiveMagicalEffects() : [];
  
  // Get magical bonus for a specific target and type
  // type can be: 'save', 'check', 'other' (for skills, initiative, ac, etc)
  function getMagicalBonus(target, type) {
    let bonus = 0;
    activeMagicalEffects.forEach(effect => {
      if (effect.target === target) {
        const mod = parseInt(effect.modifier) || 0;
        const targetInfo = magicEffectTargets.find(t => t.value === target);
        const isAbility = targetInfo?.type === 'ability';
        
        if (isAbility) {
          // For abilities, respect the applyTo setting
          const applyTo = effect.applyTo || 'both';
          if (type === 'save' && (applyTo === 'saves' || applyTo === 'both')) {
            bonus += mod;
          } else if (type === 'check' && (applyTo === 'checks' || applyTo === 'both')) {
            bonus += mod;
          }
        } else {
          // For skills and other targets (initiative, ac, etc), always apply
          if (type === 'other' || type === 'check') {
            bonus += mod;
          }
        }
      }
    });
    return bonus;
  }
  
  // Get custom magical effects as features (using new effectName/effectDescription or legacy 'other')
  $: magicalFeatures = activeMagicalEffects
    .filter(e => (e.effectName && e.effectName.trim()) || (e.other && e.other.trim()))
    .map(e => ({
      title: e.effectName || e.other,
      description: e.effectDescription || '',
      source: e.sourceName,
      isMagicalEffect: true,
      effectUses: e.effectUses || 0,
      effectRechargeOn: e.effectRechargeOn || 'longRest',
      usesKey: `effect_uses_${e.sourceName.replace(/\s+/g, '_').toLowerCase()}_${(e.effectName || e.other || '').replace(/\s+/g, '_').toLowerCase()}`
    }));
  
  // Generate abbreviated magic effect notes for an item
  function getMagicEffectNotes(item) {
    if (!item?.magicalEffect) return '';
    const effect = item.magicalEffect;
    const parts = [];
    
    // Stat modifier
    if (effect.modifier && effect.target) {
      const targetInfo = magicEffectTargets.find(t => t.value === effect.target);
      if (targetInfo) {
        let targetAbbrev = targetInfo.label;
        // Abbreviate ability names
        if (targetInfo.type === 'ability') {
          targetAbbrev = effect.target === 'intel' ? 'INT' : effect.target.toUpperCase().substring(0, 3);
          // Add check/save qualifier for abilities
          if (effect.applyTo === 'checks') {
            targetAbbrev += ' checks';
          } else if (effect.applyTo === 'saves') {
            targetAbbrev += ' saves';
          }
        }
        parts.push(`${effect.modifier} ${targetAbbrev}`);
      }
    }
    
    // Spell granted
    if (effect.grantsSpell && effect.spellName) {
      let spellPart = `Casts ${effect.spellName}`;
      if (effect.freeUses > 0) {
        const rechargeAbbrev = effect.rechargeOn === 'shortRest' ? '/SR' : 
                               effect.rechargeOn === 'longRest' ? '/LR' : 
                               effect.rechargeOn === 'dawn' ? '/dawn' : '';
        spellPart += ` (${effect.freeUses}${rechargeAbbrev})`;
      }
      parts.push(spellPart);
    }
    
    // Custom effect (show just the name in notes, description goes to Features)
    if (effect.effectName && effect.effectName.trim()) {
      let effectPart = effect.effectName.trim();
      // Add uses/recharge if specified
      if (effect.effectUses > 0) {
        const rechargeAbbrev = effect.effectRechargeOn === 'shortRest' ? '/SR' : 
                               effect.effectRechargeOn === 'longRest' ? '/LR' : 
                               effect.effectRechargeOn === 'dawn' ? '/dawn' : '';
        effectPart += ` (${effect.effectUses}${rechargeAbbrev})`;
      }
      parts.push(effectPart);
    } else if (effect.other && effect.other.trim()) {
      // Legacy support for old 'other' field
      parts.push(effect.other.trim());
    }
    
    return parts.join('; ');
  }
  
  let showSpellOverlay = false;
  let selectedSpell = null;
  
  // Feat selection state
  let showFeatModal = false;
  let selectedFeat = '';
  
  // Mobile detail overlay state
  let showMobileDetailOverlay = false;
  let mobileDetailType = null; // 'feature', 'weapon', 'equipment'
  let mobileDetailData = null;
  
  function openMobileDetail(type, data) {
    mobileDetailType = type;
    mobileDetailData = data;
    showMobileDetailOverlay = true;
  }
  
  function closeMobileDetail() {
    showMobileDetailOverlay = false;
    mobileDetailType = null;
    mobileDetailData = null;
  }
  
  // Mobile edit modal state
  let showMobileEditModal = false;
  let mobileEditType = null; // 'weapon', 'equipment', 'trinket'
  let mobileEditIndex = -1;
  let mobileEditData = {};
  
  function openMobileEdit(type, index) {
    mobileEditType = type;
    mobileEditIndex = index;
    
    // Copy the data to edit
    if (type === 'weapon') {
      mobileEditData = { ...(char.weapons?.[index] || {}) };
    } else if (type === 'equipment') {
      mobileEditData = { ...(char.equipmentItems?.[index] || {}) };
    } else if (type === 'trinket') {
      mobileEditData = { ...(char.trinkets?.[index] || {}) };
    }
    
    showMobileEditModal = true;
  }
  
  function closeMobileEdit() {
    showMobileEditModal = false;
    mobileEditType = null;
    mobileEditIndex = -1;
    mobileEditData = {};
  }
  
  function saveMobileEdit() {
    if (mobileEditType === 'weapon' && mobileEditIndex >= 0) {
      const weapons = [...(char.weapons || [])];
      weapons[mobileEditIndex] = { ...weapons[mobileEditIndex], ...mobileEditData };
      characters.updateField(char.id, 'weapons', weapons);
    } else if (mobileEditType === 'equipment' && mobileEditIndex >= 0) {
      const items = [...(char.equipmentItems || [])];
      items[mobileEditIndex] = { ...items[mobileEditIndex], ...mobileEditData };
      characters.updateField(char.id, 'equipmentItems', items);
    } else if (mobileEditType === 'trinket' && mobileEditIndex >= 0) {
      const trinkets = [...(char.trinkets || [])];
      trinkets[mobileEditIndex] = { ...trinkets[mobileEditIndex], ...mobileEditData };
      characters.updateField(char.id, 'trinkets', trinkets);
    }
    closeMobileEdit();
  }
  
  // Mobile tooltip state
  let mobileTooltipText = '';
  let showMobileTooltip = false;
  let mobileTooltipTimeout = null;
  
  // Toggle tooltip visibility on tap (for mobile) - shows as toast on mobile
  function toggleTooltip(event) {
    event.stopPropagation();
    const el = event.currentTarget;
    const tooltipText = el.getAttribute('data-tooltip');
    
    // For desktop, use CSS hover (already works)
    // For touch/click, show mobile toast
    if (tooltipText) {
      mobileTooltipText = tooltipText;
      showMobileTooltip = true;
      
      // Clear any existing timeout
      if (mobileTooltipTimeout) {
        clearTimeout(mobileTooltipTimeout);
      }
      
      // Auto-close after 4 seconds
      mobileTooltipTimeout = setTimeout(() => {
        showMobileTooltip = false;
        mobileTooltipText = '';
      }, 4000);
    }
  }
  
  function closeMobileTooltip() {
    showMobileTooltip = false;
    mobileTooltipText = '';
    if (mobileTooltipTimeout) {
      clearTimeout(mobileTooltipTimeout);
    }
  }
  
  // Conditions with icons, colors, and descriptions
  const conditionsList = [
    { name: 'Blinded', icon: '/conditions/blinded.png', color: '#6B7280', description: "Can't see and automatically fails any ability check that requires sight. Attack rolls against the creature have advantage, and the creature's attack rolls have disadvantage." },
    { name: 'Charmed', icon: '/conditions/charmed.png', color: '#EC4899', description: "Can't attack the charmer or target the charmer with harmful abilities or magical effects. The charmer has advantage on any ability check to interact socially with the creature." },
    { name: 'Deafened', icon: '/conditions/deafened.png', color: '#6B7280', description: "Can't hear and automatically fails any ability check that requires hearing." },
    { name: 'Frightened', icon: '/conditions/frightened.png', color: '#8B5CF6', description: "Disadvantage on ability checks and attack rolls while the source of its fear is within line of sight. Can't willingly move closer to the source of its fear." },
    { name: 'Grappled', icon: '/conditions/grappled.png', color: '#F59E0B', description: "Speed becomes 0, and can't benefit from any bonus to speed. Ends if the grappler is incapacitated or an effect removes the creature from the grappler's reach." },
    { name: 'Incapacitated', icon: '/conditions/incapacitated.png', color: '#EF4444', description: "Can't take actions or reactions." },
    { name: 'Invisible', icon: '/conditions/invisible.png', color: '#A5B4FC', description: "Impossible to see without magic or a special sense. Heavily obscured for hiding. Attack rolls against the creature have disadvantage, and the creature's attack rolls have advantage." },
    { name: 'Paralyzed', icon: '/conditions/paralyzed.png', color: '#FBBF24', description: "Incapacitated and can't move or speak. Automatically fails STR and DEX saves. Attack rolls against have advantage. Any hit from within 5 feet is a critical hit." },
    { name: 'Petrified', icon: '/conditions/petrified.png', color: '#78716C', description: "Transformed into solid inanimate substance. Incapacitated, can't move or speak, unaware of surroundings. Auto-fails STR/DEX saves. Resistance to all damage. Immune to poison and disease." },
    { name: 'Poisoned', icon: '/conditions/poisoned.png', color: '#22C55E', description: "Disadvantage on attack rolls and ability checks." },
    { name: 'Prone', icon: '/conditions/prone.png', color: '#F97316', description: "Only movement option is to crawl, unless it stands up. Disadvantage on attack rolls. Attacks from within 5 feet have advantage; attacks from further have disadvantage." },
    { name: 'Restrained', icon: '/conditions/restrained.png', color: '#64748B', description: "Speed becomes 0, can't benefit from any bonus to speed. Attack rolls against have advantage, creature's attack rolls have disadvantage. Disadvantage on DEX saves." },
    { name: 'Stunned', icon: '/conditions/stunned.png', color: '#FACC15', description: "Incapacitated, can't move, and can speak only falteringly. Automatically fails STR and DEX saves. Attack rolls against have advantage." },
    { name: 'Unconscious', icon: '/conditions/unconscious.png', color: '#1F2937', description: "Incapacitated, can't move or speak, unaware of surroundings. Drops everything and falls prone. Auto-fails STR/DEX saves. Attacks have advantage. Hits from within 5 feet are critical." },
    { name: 'Exhaustion', icon: '/conditions/exhaustion.png', color: '#7C3AED', description: "6 levels: 1) Disadvantage on ability checks. 2) Speed halved. 3) Disadvantage on attacks and saves. 4) HP max halved. 5) Speed 0. 6) Death. Long rest reduces by 1 level." },
    { name: 'Concentrating', icon: '/conditions/concentration.png', color: '#3B82F6', description: "Maintaining concentration on a spell. Taking damage requires a CON save (DC 10 or half damage, whichever is higher) to maintain. Casting another concentration spell ends the current one." }
  ];
  
  let showConditionsMenu = false;
  let editingHpMax = false;
  let editingHdMax = false;
  
  function toggleCondition(conditionName) {
    if (!char) return;
    const conditions = char.conditions || [];
    const index = conditions.indexOf(conditionName);
    if (index >= 0) {
      conditions.splice(index, 1);
    } else {
      conditions.push(conditionName);
    }
    updateField('conditions', [...conditions]);
  }
  
  function hasCondition(conditionName) {
    return char?.conditions?.includes(conditionName) || false;
  }
  
  // Get all weapons and feats from data
  const weaponsList = getAllWeapons();
  const armorList = getAllArmor();
  const featsList = getAllFeatNames();
  
  // Build a map of spell names (lowercase) to spell data for quick lookup
  const spellMap = new Map();
  spellsData.forEach(spell => {
    spellMap.set(spell.name.toLowerCase(), spell);
  });
  
  // Function to find a spell by name (case-insensitive)
  function findSpellByName(name) {
    return spellMap.get(name.toLowerCase()) || null;
  }
  
  // Function to open spell overlay
  function openSpellOverlay(spellName) {
    const spell = findSpellByName(spellName);
    if (spell) {
      selectedSpell = spell;
      showSpellOverlay = true;
    }
  }
  
  // Function to close spell overlay
  function closeSpellOverlay() {
    showSpellOverlay = false;
    selectedSpell = null;
  }
  
  // Function to parse text and make spell names clickable
  // Looks for *spell name* format and also checks for known spell names
  function parseDescriptionWithSpells(text) {
    if (!text) return '';
    
    // Escape HTML to prevent XSS
    let escaped = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
    
    // Find *spell name* patterns (italicized spells in D&D text)
    escaped = escaped.replace(/\*([^*]+)\*/g, (match, spellName) => {
      const spell = findSpellByName(spellName);
      if (spell) {
        return `<button class="spell-link" data-spell="${spellName}"><em>${spellName}</em></button>`;
      }
      return `<em>${spellName}</em>`;
    });
    
    return escaped;
  }
  
  // Handle click on spell links
  function handleDescriptionClick(event) {
    const spellLink = event.target.closest('.spell-link');
    if (spellLink) {
      const spellName = spellLink.dataset.spell;
      if (spellName) {
        openSpellOverlay(spellName);
      }
    }
  }
  
  const allClasses = [
    'Barbarian', 'Bard', 'Cleric', 'Druid', 'Fighter', 'Monk',
    'Paladin', 'Ranger', 'Rogue', 'Sorcerer', 'Warlock', 'Wizard'
  ];
  
  const races = [
    'Dragonborn', 'Dwarf', 'Elf', 'Gnome', 'Half-Elf', 'Halfling', 'Half-Orc', 'Human', 'Tiefling',
    'Aasimar', 'Aarakocra', 'Bugbear', 'Centaur', 'Changeling', 'Deep Gnome', 'Duergar', 'Eladrin',
    'Fairy', 'Firbolg', 'Air Genasi', 'Earth Genasi', 'Fire Genasi', 'Water Genasi',
    'Gith (Githyanki)', 'Gith (Githzerai)', 'Goblin', 'Goliath', 'Grung', 'Harengon',
    'Hobgoblin', 'Kalashtar', 'Kenku', 'Kobold', 'Leonin', 'Lizardfolk', 'Locathah',
    'Loxodon', 'Minotaur', 'Orc', 'Owlin', 'Satyr', 'Sea Elf', 'Shadar-kai',
    'Shifter', 'Simic Hybrid', 'Tabaxi', 'Tortle', 'Triton', 'Vedalken',
    'Verdan', 'Warforged', 'Yuan-ti'
  ].sort();
  
  const alignments = [
    'Lawful Good', 'Neutral Good', 'Chaotic Good',
    'Lawful Neutral', 'True Neutral', 'Chaotic Neutral',
    'Lawful Evil', 'Neutral Evil', 'Chaotic Evil'
  ];
  
  const defaultBackgrounds = [
    'Acolyte', 'Charlatan', 'Criminal', 'Entertainer', 'Folk Hero',
    'Guild Artisan', 'Hermit', 'Noble', 'Outlander', 'Sage',
    'Sailor', 'Soldier', 'Urchin'
  ];
  
  $: char = $activeCharacter;
  $: profBonus = char ? getProficiencyBonus(char.level) : 2;
  $: strMod = char ? getModifier(char.str || 10) : 0;
  $: dexMod = char ? getModifier(char.dex || 10) : 0;
  $: conMod = char ? getModifier(char.con || 10) : 0;
  $: intMod = char ? getModifier(char.int || 10) : 0;
  $: wisMod = char ? getModifier(char.wis || 10) : 0;
  $: chaMod = char ? getModifier(char.cha || 10) : 0;
  
  // Spellcasting ability based on class
  function getSpellcastingAbility(charClass) {
    if (!charClass) return null;
    const cls = charClass.toLowerCase();
    
    // INT casters
    if (cls.includes('wizard') || cls.includes('artificer')) return 'INT';
    // WIS casters
    if (cls.includes('cleric') || cls.includes('druid') || cls.includes('ranger') || cls.includes('monk')) return 'WIS';
    // CHA casters
    if (cls.includes('bard') || cls.includes('sorcerer') || cls.includes('warlock') || cls.includes('paladin')) return 'CHA';
    
    return null;
  }
  
  // Computed spellcasting values (derived from class and ability)
  $: derivedSpellAbility = getSpellcastingAbility(char?.charclass);
  $: spellAbilityToUse = char?.spellcastingAbilityOverride || derivedSpellAbility || '';
  $: spellAbilityMod = spellAbilityToUse === 'INT' ? intMod 
                      : spellAbilityToUse === 'WIS' ? wisMod 
                      : spellAbilityToUse === 'CHA' ? chaMod 
                      : spellAbilityToUse === 'STR' ? strMod 
                      : spellAbilityToUse === 'DEX' ? dexMod 
                      : spellAbilityToUse === 'CON' ? conMod 
                      : 0;
  $: derivedSpellAttack = spellAbilityToUse ? profBonus + spellAbilityMod : null;
  $: derivedSpellSaveDC = spellAbilityToUse ? 8 + profBonus + spellAbilityMod : null;
  
  // Calculate AC from equipped armor
  $: calculatedAC = char ? calculateTotalAC(char.equipmentItems || [], dexMod, 10).totalAC : 10;
  
  // Auto-populated features based on class/race/level
  $: autoFeatures = char ? getAutoFeatures(char.charclass, char.race, char.level || 1) : [];
  
  // Get class-based proficiencies
  function getClassProficiencies(charClass) {
    if (!charClass) return [];
    const cls = charClass.toLowerCase();
    
    // Armor and weapon proficiencies by class
    if (cls.includes('barbarian')) return ['Light Armor', 'Medium Armor', 'Shields', 'Simple Weapons', 'Martial Weapons'];
    if (cls.includes('bard')) return ['Light Armor', 'Simple Weapons', 'Hand Crossbows', 'Longswords', 'Rapiers', 'Shortswords'];
    if (cls.includes('cleric')) return ['Light Armor', 'Medium Armor', 'Shields', 'Simple Weapons'];
    if (cls.includes('druid')) return ['Light Armor', 'Medium Armor', 'Shields', 'Clubs', 'Daggers', 'Darts', 'Javelins', 'Maces', 'Quarterstaffs', 'Scimitars', 'Sickles', 'Slings', 'Spears'];
    if (cls.includes('fighter')) return ['All Armor', 'Shields', 'Simple Weapons', 'Martial Weapons'];
    if (cls.includes('monk')) return ['Simple Weapons', 'Shortswords'];
    if (cls.includes('paladin')) return ['All Armor', 'Shields', 'Simple Weapons', 'Martial Weapons'];
    if (cls.includes('ranger')) return ['Light Armor', 'Medium Armor', 'Shields', 'Simple Weapons', 'Martial Weapons'];
    if (cls.includes('rogue')) return ['Light Armor', 'Simple Weapons', 'Hand Crossbows', 'Longswords', 'Rapiers', 'Shortswords'];
    if (cls.includes('sorcerer')) return ['Daggers', 'Darts', 'Slings', 'Quarterstaffs', 'Light Crossbows'];
    if (cls.includes('warlock')) return ['Light Armor', 'Simple Weapons'];
    if (cls.includes('wizard')) return ['Daggers', 'Darts', 'Slings', 'Quarterstaffs', 'Light Crossbows'];
    if (cls.includes('artificer')) return ['Light Armor', 'Medium Armor', 'Shields', 'Simple Weapons'];
    
    return [];
  }
  
  // Get background-based proficiencies (mostly tools and languages)
  function getBackgroundProficiencies(background) {
    if (!background) return [];
    const bg = background.toLowerCase();
    
    if (bg.includes('acolyte')) return ['Two languages of your choice'];
    if (bg.includes('charlatan')) return ["Disguise Kit", "Forgery Kit"];
    if (bg.includes('criminal') || bg.includes('spy')) return ["Gaming Set", "Thieves' Tools"];
    if (bg.includes('entertainer')) return ['Disguise Kit', 'One musical instrument'];
    if (bg.includes('folk hero')) return ["Artisan's Tools", 'Vehicles (Land)'];
    if (bg.includes('guild artisan')) return ["Artisan's Tools", 'One language'];
    if (bg.includes('hermit')) return ['Herbalism Kit', 'One language'];
    if (bg.includes('noble')) return ['Gaming Set', 'One language'];
    if (bg.includes('outlander')) return ['One musical instrument', 'One language'];
    if (bg.includes('sage')) return ['Two languages of your choice'];
    if (bg.includes('sailor')) return ["Navigator's Tools", 'Vehicles (Water)'];
    if (bg.includes('soldier')) return ['Gaming Set', 'Vehicles (Land)'];
    if (bg.includes('urchin')) return ['Disguise Kit', "Thieves' Tools"];
    
    return [];
  }
  
  // Get race-based proficiencies
  function getRaceProficiencies(race) {
    if (!race) return [];
    const r = race.toLowerCase();
    
    if (r.includes('dwarf')) {
      let profs = ['Battleaxes', 'Handaxes', 'Light Hammers', 'Warhammers'];
      if (r.includes('hill')) profs.push("Brewer's Supplies or Mason's Tools or Smith's Tools");
      if (r.includes('mountain')) profs.push('Light Armor', 'Medium Armor');
      return profs;
    }
    if (r.includes('elf')) {
      let profs = ['Longswords', 'Shortswords', 'Shortbows', 'Longbows'];
      if (r.includes('high')) profs = ['Longswords', 'Shortswords', 'Shortbows', 'Longbows'];
      if (r.includes('wood')) profs = ['Longswords', 'Shortswords', 'Shortbows', 'Longbows'];
      if (r.includes('drow') || r.includes('dark')) profs = ['Rapiers', 'Shortswords', 'Hand Crossbows'];
      return profs;
    }
    if (r.includes('halfling')) return [];
    if (r.includes('human')) return [];
    if (r.includes('dragonborn')) return [];
    if (r.includes('gnome')) return [];
    if (r.includes('half-elf')) return [];
    if (r.includes('half-orc')) return [];
    if (r.includes('tiefling')) return [];
    
    return [];
  }
  
  // Combine all auto-proficiencies
  $: autoProficiencies = [
    ...getClassProficiencies(char?.charclass),
    ...getBackgroundProficiencies(char?.background),
    ...getRaceProficiencies(char?.race)
  ];
  
  // Combined proficiencies string for equipment/weapon checks
  $: allProficiencies = [
    ...autoProficiencies,
    ...(char?.manualProficiencies || [])
  ].join(', ');
  
  // Calculate max uses for a resource based on formula
  function calculateMaxUses(resource, level) {
    if (!resource) return 0;
    
    // If max is a static number
    if (resource.max !== undefined) return resource.max;
    
    const formula = resource.maxFormula;
    if (!formula) return 0;
    
    const charLevel = level || 1;
    const chaMod = char ? getModifier(char.cha || 10) : 0;
    const wisMod = char ? getModifier(char.wis || 10) : 0;
    
    // Handle different formulas
    switch (formula) {
      case 'level':
        return charLevel;
      case 'level*5':
        return charLevel * 5;
      case 'cha':
        return Math.max(1, chaMod);
      case 'cha+1':
        return Math.max(1, chaMod + 1);
      case 'wis':
        return Math.max(1, wisMod);
      case 'rage':
        // Barbarian rage uses by level
        if (charLevel >= 20) return 999; // Unlimited
        if (charLevel >= 17) return 6;
        if (charLevel >= 12) return 5;
        if (charLevel >= 6) return 4;
        if (charLevel >= 3) return 3;
        return 2;
      case 'channelDivinity':
        // Cleric channel divinity by level
        if (charLevel >= 18) return 3;
        if (charLevel >= 6) return 2;
        return 1;
      case 'actionSurge':
        // Fighter action surge
        return charLevel >= 17 ? 2 : 1;
      case 'indomitable':
        // Fighter indomitable
        if (charLevel >= 17) return 3;
        if (charLevel >= 13) return 2;
        return 1;
      default:
        return 1;
    }
  }
  
  // Update resource current uses
  function updateResourceUses(resourceKey, value) {
    if (!char) return;
    const currentUses = char.resourceUses || {};
    characters.updateField(char.id, 'resourceUses', {
      ...currentUses,
      [resourceKey]: Math.max(0, parseInt(value) || 0)
    });
  }
  
  // Get current uses for a resource
  function getResourceUses(resourceKey, maxUses) {
    if (!char || !char.resourceUses) return maxUses;
    return char.resourceUses[resourceKey] ?? maxUses;
  }
  
  // Custom background editing state
  let editingCustomBackground = false;
  $: isCustomBackground = char && char.background && !defaultBackgrounds.includes(char.background);
  
  // Get linked spellbook
  $: linkedSpellbook = char?.linkedSpellbookId 
    ? $spellbooks.find(b => b.id === char.linkedSpellbookId)
    : null;
  
  function updateField(field, value) {
    if (char) {
      characters.updateField(char.id, field, value);
    }
  }
  
  // Auto-resize textarea to fit content
  function autoResizeTextarea(textarea) {
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = textarea.scrollHeight + 'px';
  }
  
  // Svelte action for auto-resizing textareas
  function autoResize(node) {
    const resize = () => {
      node.style.height = 'auto';
      node.style.height = node.scrollHeight + 'px';
    };
    
    // Resize on mount
    resize();
    
    // Resize on input
    node.addEventListener('input', resize);
    
    return {
      destroy() {
        node.removeEventListener('input', resize);
      }
    };
  }
  
  function updateNestedField(parent, child, value) {
    if (char) {
      characters.updateNestedField(char.id, parent, child, value);
    }
  }
  
  function cycleProficiency(field, subfield) {
    if (!char) return;
    const current = char[field]?.[subfield] || 0;
    const next = (current + 1) % 3; // 0 -> 1 -> 2 -> 0
    updateNestedField(field, subfield, next);
  }
  
  function cycleSaveProficiency(attr) {
    if (!char) return;
    const current = char.saves?.[attr] || 0;
    const next = current === 0 ? 1 : 0; // Toggle 0 <-> 1
    updateNestedField('saves', attr, next);
  }
  
  function getSkillModifier(skillKey, profLevel) {
    if (!char) return 0;
    const attr = skillAttributes[skillKey];
    const attrMod = getModifier(char[attr] || 10);
    const profMod = profLevel === 1 ? profBonus : profLevel === 2 ? profBonus * 2 : 0;
    // Include magical bonuses for skills (skill checks)
    const magicBonus = getMagicalBonus(skillKey, 'check');
    // Also check if the parent ability has a "checks" or "both" bonus
    const abilityCheckBonus = getMagicalBonus(attr, 'check');
    return attrMod + profMod + magicBonus + abilityCheckBonus;
  }
  
  function getSaveModifier(attr) {
    if (!char) return 0;
    const attrMod = getModifier(char[attr] || 10);
    const isProficient = char.saves?.[attr] === 1;
    // Include magical bonus for saves
    const magicBonus = getMagicalBonus(attr, 'save');
    return attrMod + (isProficient ? profBonus : 0) + magicBonus;
  }
  
  function formatModifier(mod) {
    return mod >= 0 ? `+${mod}` : `${mod}`;
  }
  
  // Weapon management
  function addWeapon() {
    characters.addToArray(char.id, 'weapons', { name: '', attack: '', damage: '', range: '', notes: '', isCustom: true, equipped: false });
    // Set new weapon to editing mode (it will be at the end of the array)
    editingWeaponIndex = (char.weapons?.length || 0);
  }
  
  function updateWeapon(index, field, value) {
    const weapon = { ...char.weapons[index], [field]: value };
    characters.updateArrayItem(char.id, 'weapons', index, weapon);
  }
  
  function selectWeaponFromList(index, weaponName) {
    // Check for +N modifier (e.g., "Longsword +1", "Shortsword +2")
    const modifierMatch = weaponName.match(/^(.+?)\s*\+(\d+)$/i);
    let baseWeaponName = weaponName;
    let magicBonus = 0;
    
    if (modifierMatch) {
      baseWeaponName = modifierMatch[1].trim();
      magicBonus = parseInt(modifierMatch[2], 10);
    }
    
    const weaponData = getWeaponByName(baseWeaponName);
    if (weaponData) {
      // Determine which ability modifier to use
      const isFinesse = weaponData.finesse;
      const isRanged = weaponData.ranged;
      const useDex = isRanged || (isFinesse && dexMod > strMod);
      const abilityMod = useDex ? dexMod : strMod;
      const abilityName = useDex ? 'DEX' : 'STR';
      
      // Check proficiency to determine if prof bonus applies
      // weaponData.category is e.g., "Simple Melee", "Martial Ranged"
      const weaponCategory = weaponData.category || '';
      const tempWeapon = { weaponType: weaponCategory, name: weaponName };
      const isProficient = isWeaponProficient(tempWeapon);
      
      // Calculate attack bonus - only include profBonus if proficient
      const baseProfBonus = isProficient ? profBonus : 0;
      const attackBonus = abilityMod + baseProfBonus + magicBonus;
      const damage = calculateDamage(weaponData, strMod, dexMod);
      
      // Build the attack formula breakdown for tooltip
      let formulaParts = [];
      formulaParts.push(`${abilityMod >= 0 ? '+' : ''}${abilityMod} (${abilityName})`);
      if (isProficient) {
        formulaParts.push(`+${profBonus} (Prof)`);
      }
      if (magicBonus > 0) {
        formulaParts.push(`+${magicBonus} (Magic)`);
      }
      const attackFormula = `${formulaParts.join(' ')} = ${formatAttackBonus(attackBonus)}`;
      
      // Use the full name with +N if it was a magic weapon
      const displayName = magicBonus > 0 ? `${weaponData.name} +${magicBonus}` : weaponData.name;
      
      const weapon = {
        name: displayName,
        attack: formatAttackBonus(attackBonus),
        attackFormula: attackFormula,
        damage: damage,
        range: weaponData.range || '—',
        notes: weaponData.properties || '',
        isCustom: false,
        magicBonus: magicBonus,
        weaponType: weaponCategory, // Store weapon category for proficiency check (e.g., "Martial Melee")
        equipped: char.weapons?.[index]?.equipped || false // Preserve equipped state
      };
      characters.updateArrayItem(char.id, 'weapons', index, weapon);
    } else {
      // Custom weapon - just update the name
      updateWeapon(index, 'name', weaponName);
    }
  }
  
  function saveWeapon(index) {
    editingWeaponIndex = -1;
  }
  
  function startEditingWeapon(index) {
    editingWeaponIndex = index;
  }
  
  function removeWeapon(index) {
    characters.removeFromArray(char.id, 'weapons', index);
    if (editingWeaponIndex === index) {
      editingWeaponIndex = -1;
    }
  }
  
  // Equipment/Armor management
  function addEquipmentItem() {
    characters.addToArray(char.id, 'equipmentItems', { 
      name: '', 
      acBonus: '', 
      notes: '', 
      equipped: false, 
      isCustom: true 
    });
    // Set new item to editing mode
    editingEquipmentIndex = (char.equipmentItems?.length || 0);
  }
  
  function updateEquipmentItem(index, field, value) {
    const item = { ...char.equipmentItems[index], [field]: value };
    characters.updateArrayItem(char.id, 'equipmentItems', index, item);
  }
  
  function selectEquipmentFromList(index, itemName) {
    // Check for +N modifier (e.g., "Studded Leather +1", "Shield +2")
    const modifierMatch = itemName.match(/^(.+?)\s*\+(\d+)$/i);
    let baseItemName = itemName;
    let magicBonus = 0;
    
    if (modifierMatch) {
      baseItemName = modifierMatch[1].trim();
      magicBonus = parseInt(modifierMatch[2], 10);
    }
    
    const armorData = getArmorByName(baseItemName);
    if (armorData) {
      // Format AC display
      let acDisplay = formatArmorAC(armorData);
      if (magicBonus > 0) {
        acDisplay = armorData.type === 'Shield' 
          ? `+${(armorData.acBonus || 2) + magicBonus}` 
          : `${acDisplay}${magicBonus > 0 ? ` +${magicBonus}` : ''}`;
      }
      
      // Build notes from armor properties - type + stealth disadv, NOT weight
      let notes = [];
      notes.push(armorData.type); // Always include type
      if (armorData.stealthDisadvantage) notes.push('Disadv. on Stealth');
      if (armorData.strengthReq) notes.push(`Str ${armorData.strengthReq}`);
      
      const displayName = magicBonus > 0 ? `${armorData.name} +${magicBonus}` : armorData.name;
      
      const equipmentItem = {
        name: displayName,
        baseName: armorData.name,
        acBonus: acDisplay,
        notes: notes.join(', '),
        equipped: false,
        isCustom: false,
        magicBonus: magicBonus,
        armorType: armorData.type,
        proficiencyRequired: armorData.proficiencyRequired
      };
      characters.updateArrayItem(char.id, 'equipmentItems', index, equipmentItem);
    } else {
      // Custom item - just update the name
      updateEquipmentItem(index, 'name', itemName);
    }
  }
  
  // Helper function to handle adding/removing spells from spellbook when items are equipped/unequipped
  function handleItemSpellGrant(item, isEquipping) {
    if (!item?.magicalEffect?.grantsSpell || !item.magicalEffect.spellId) return;
    
    const spellId = item.magicalEffect.spellId;
    const spell = spellsData.find(s => s.id === spellId);
    if (!spell) return;
    
    // Get the linked spellbook
    const spellbook = linkedSpellbook;
    if (!spellbook) return;
    
    // Track which spells were added by items
    const itemGrantedSpells = char.itemGrantedSpellIds || [];
    
    if (isEquipping) {
      // Add spell to spellbook if not already there
      if (!spellbooks.hasSpell(spellbook.id, spellId)) {
        spellbooks.addSpell(spellbook.id, spell);
        // Track that this spell was granted by an item
        if (!itemGrantedSpells.includes(spellId)) {
          characters.updateField(char.id, 'itemGrantedSpellIds', [...itemGrantedSpells, spellId]);
        }
      }
    } else {
      // Remove spell from spellbook only if it was granted by an item (not manually added)
      if (itemGrantedSpells.includes(spellId)) {
        // Check if any other equipped item grants this same spell
        const otherItemsGrantingSpell = [
          ...(char.weapons || []).filter(w => w.equipped && w.magicalEffect?.spellId === spellId && w !== item),
          ...(char.equipmentItems || []).filter(e => e.equipped && e.magicalEffect?.spellId === spellId && e !== item),
          ...(char.trinkets || []).filter(t => t.equipped && t.magicalEffect?.spellId === spellId && t !== item)
        ];
        
        // Only remove if no other equipped items grant this spell
        if (otherItemsGrantingSpell.length === 0) {
          spellbooks.removeSpell(spellbook.id, spellId);
          characters.updateField(char.id, 'itemGrantedSpellIds', itemGrantedSpells.filter(id => id !== spellId));
        }
      }
    }
  }

  function toggleEquipment(index) {
    const item = char.equipmentItems[index];
    const newEquipped = !item.equipped;
    
    // If equipping armor (not shield), unequip other armor
    if (newEquipped && item.armorType && item.armorType !== 'Shield') {
      char.equipmentItems.forEach((otherItem, i) => {
        if (i !== index && otherItem.equipped && otherItem.armorType && otherItem.armorType !== 'Shield') {
          updateEquipmentItem(i, 'equipped', false);
        }
      });
    }
    
    // If equipping shield, unequip other shields
    if (newEquipped && item.armorType === 'Shield') {
      char.equipmentItems.forEach((otherItem, i) => {
        if (i !== index && otherItem.equipped && otherItem.armorType === 'Shield') {
          updateEquipmentItem(i, 'equipped', false);
        }
      });
    }
    
    updateEquipmentItem(index, 'equipped', newEquipped);
    
    // Handle spell granting
    handleItemSpellGrant(item, newEquipped);
  }
  
  function saveEquipmentItem(index) {
    editingEquipmentIndex = -1;
  }
  
  function startEditingEquipment(index) {
    editingEquipmentIndex = index;
  }
  
  function removeEquipmentItem(index) {
    characters.removeFromArray(char.id, 'equipmentItems', index);
    if (editingEquipmentIndex === index) {
      editingEquipmentIndex = -1;
    }
  }
  
  // Check if character is proficient with a piece of equipment
  function isEquipmentProficient(item) {
    if (!item.proficiencyRequired) return true;
    return checkArmorProficiency(
      { proficiencyRequired: item.proficiencyRequired }, 
      allProficiencies
    );
  }
  
  // Trinket management
  function addTrinket() {
    characters.addToArray(char.id, 'trinkets', { 
      name: '', 
      effect: '', 
      notes: '', 
      equipped: false
    });
    // Set new item to editing mode
    editingTrinketIndex = (char.trinkets?.length || 0);
  }
  
  function updateTrinket(index, field, value) {
    const item = { ...char.trinkets[index], [field]: value };
    characters.updateArrayItem(char.id, 'trinkets', index, item);
  }
  
  function toggleTrinket(index) {
    const item = char.trinkets[index];
    const newEquipped = !item.equipped;
    updateTrinket(index, 'equipped', newEquipped);
    
    // Handle spell granting
    handleItemSpellGrant(item, newEquipped);
  }
  
  function saveTrinket(index) {
    editingTrinketIndex = -1;
  }
  
  function startEditingTrinket(index) {
    editingTrinketIndex = index;
  }
  
  function removeTrinket(index) {
    characters.removeFromArray(char.id, 'trinkets', index);
    if (editingTrinketIndex === index) {
      editingTrinketIndex = -1;
    }
  }
  
  // Check if character is proficient with a weapon
  function isWeaponProficient(weapon) {
    // Get weapon type - either stored or look it up dynamically
    let weaponType = weapon.weaponType;
    if (!weaponType && weapon.name) {
      // Try to look up the weapon category from the weapons list
      const baseWeaponName = weapon.name.replace(/\s*\+\d+$/, '').trim();
      const weaponData = getWeaponByName(baseWeaponName);
      weaponType = weaponData?.category || ''; // Use category field from weapons.js
    }
    
    if (!weaponType) return true; // Custom weapons have no type
    
    const profs = allProficiencies.toLowerCase();
    const weaponTypeLower = weaponType.toLowerCase();
    const weaponName = weapon.name?.toLowerCase() || '';
    
    // Check for "All Weapons" or specific weapon type proficiency
    if (profs.includes('all weapons')) return true;
    if (profs.includes('simple weapons') && weaponTypeLower.includes('simple')) return true;
    if (profs.includes('martial weapons') && weaponTypeLower.includes('martial')) return true;
    
    // Check for specific weapon name proficiency
    // Remove +N suffix for matching (e.g., "Longsword +1" -> "longsword")
    const baseWeaponName = weaponName.replace(/\s*\+\d+$/, '').trim();
    if (profs.includes(baseWeaponName)) return true;
    
    // Check plural forms (e.g., "longswords" matches "longsword")
    if (profs.includes(baseWeaponName + 's')) return true;
    
    return false;
  }
  
  // Get weapon type for display (looks up dynamically if not stored)
  function getWeaponType(weapon) {
    if (weapon.weaponType) return weapon.weaponType;
    if (weapon.name) {
      const baseWeaponName = weapon.name.replace(/\s*\+\d+$/, '').trim();
      const weaponData = getWeaponByName(baseWeaponName);
      return weaponData?.category || ''; // Use category field from weapons.js
    }
    return '';
  }
  
  // Toggle weapon equipped state
  function toggleWeaponEquipped(index) {
    const weapon = char.weapons[index];
    const newEquipped = !weapon.equipped;
    updateWeapon(index, 'equipped', newEquipped);
    
    // Handle spell granting
    handleItemSpellGrant(weapon, newEquipped);
  }
  
  // Calculate AC from equipped armor
  function getCalculatedAC() {
    const items = char.equipmentItems || [];
    const { totalAC } = calculateTotalAC(items, dexMod, 10);
    return totalAC;
  }

  // Feature selection management (for features with options like Fighting Style, Pact Boon)
  function updateFeatureSelection(optionKey, value) {
    const currentSelections = char.featureSelections || {};
    characters.updateField(char.id, 'featureSelections', { ...currentSelections, [optionKey]: value });
  }
  
  // Equipment/Features/Inventory list management
  function addListItem(field) {
    if (field === 'features') {
      // Features use object format with title and description
      characters.addToArray(char.id, field, { title: '', description: '' });
    } else {
      characters.addToArray(char.id, field, '');
    }
  }
  
  function updateListItem(field, index, value) {
    characters.updateArrayItem(char.id, field, index, value);
  }
  
  function updateFeatureField(index, fieldName, value) {
    const features = char.features || [];
    const feature = features[index];
    if (feature) {
      characters.updateArrayItem(char.id, 'features', index, { ...feature, [fieldName]: value });
    }
  }
  
  function removeListItem(field, index) {
    characters.removeFromArray(char.id, field, index);
  }
  
  // Feat management
  function openFeatModal() {
    selectedFeat = '';
    showFeatModal = true;
  }
  
  function addFeat() {
    if (selectedFeat) {
      const featData = getFeatByName(selectedFeat);
      if (featData) {
        characters.addToArray(char.id, 'features', { 
          title: selectedFeat, 
          description: featData.description + (featData.prerequisite ? `\n\nPrerequisite: ${featData.prerequisite}` : ''),
          isFeat: true 
        });
      }
    }
    showFeatModal = false;
    selectedFeat = '';
  }
  
  function closeFeatModal() {
    showFeatModal = false;
    selectedFeat = '';
  }
  
  // NPC management
  function addNpc() {
    characters.addToArray(char.id, 'npcs', { name: '', notes: '' });
  }
  
  function updateNpc(index, field, value) {
    const npc = { ...char.npcs[index], [field]: value };
    characters.updateArrayItem(char.id, 'npcs', index, npc);
  }
  
  function removeNpc(index) {
    characters.removeFromArray(char.id, 'npcs', index);
  }
  
  // Magic Item management (with name and description)
  function addMagicItem() {
    const newItem = { 
      id: Date.now() + Math.random(), // Unique ID for Svelte tracking
      name: '', 
      description: '' 
    };
    characters.addToArray(char.id, 'magicItems', newItem);
  }
  
  function updateMagicItem(index, field, value) {
    // Handle migration from string to object format
    const existingItem = char.magicItems[index];
    let item;
    if (typeof existingItem === 'string') {
      // Migrate old string format to new object format
      item = { id: Date.now() + Math.random(), name: existingItem, description: '', [field]: value };
    } else {
      item = { ...existingItem, [field]: value };
    }
    characters.updateArrayItem(char.id, 'magicItems', index, item);
  }
  
  function removeMagicItem(index) {
    characters.removeFromArray(char.id, 'magicItems', index);
  }
  
  // Dice roller - 3D Dice Pool System
  let showDiceOverlay = false;
  let dicePool = []; // Array of { type: 'd20', count: 1 }
  let diceModifier = 0;
  let lastDiceResult = null;
  let showDicePoolBuilder = false;
  let showDicePoolOverlay = false; // For tablet view dice modal
  
  // Add a die to the pool
  function addDieToPool(type) {
    const existing = dicePool.find(d => d.type === type);
    if (existing) {
      existing.count++;
      dicePool = [...dicePool]; // Trigger reactivity
    } else {
      dicePool = [...dicePool, { type, count: 1 }];
    }
  }
  
  // Remove a die from the pool
  function removeDieFromPool(type) {
    const existing = dicePool.find(d => d.type === type);
    if (existing) {
      existing.count--;
      if (existing.count <= 0) {
        dicePool = dicePool.filter(d => d.type !== type);
      } else {
        dicePool = [...dicePool];
      }
    }
  }
  
  // Clear the dice pool
  function clearDicePool() {
    dicePool = [];
    diceModifier = 0;
    advantageMode = null;
  }
  
  // Roll the current dice pool
  function rollDicePool() {
    if (dicePool.length === 0) return;
    showDiceOverlay = true;
  }
  
  // Quick roll a single die type
  function quickRoll(type, count = 1, modifier = 0) {
    dicePool = [{ type, count }];
    diceModifier = modifier;
    showDiceOverlay = true;
  }
  
  // Handle dice roll result
  function handleDiceResult(event) {
    lastDiceResult = event.detail;
    diceResult = {
      rolls: event.detail.dice.map(d => d.value),
      modifier: event.detail.modifier,
      total: event.detail.total,
      expression: event.detail.expression,
      sides: 20,
      count: event.detail.dice.length
    };
  }
  
  // Close dice overlay
  function closeDiceOverlay() {
    showDiceOverlay = false;
  }
  
  // Get total dice count in pool
  function getDicePoolCount() {
    return dicePool.reduce((sum, d) => sum + d.count, 0);
  }
  
  // Format dice pool as string
  function formatDicePool() {
    if (dicePool.length === 0) return 'No dice';
    let str = dicePool.map(d => `${d.count}${d.type}`).join(' + ');
    if (diceModifier > 0) str += ` + ${diceModifier}`;
    else if (diceModifier < 0) str += ` - ${Math.abs(diceModifier)}`;
    return str;
  }

  function rollAttribute(attr) {
    const mod = getModifier(char[attr] || 10);
    quickRoll('d20', 1, mod);
  }
  
  function rollSkill(skillKey) {
    const profLevel = char.skills?.[skillKey] || 0;
    const mod = getSkillModifier(skillKey, profLevel);
    quickRoll('d20', 1, mod);
  }
  
  function rollSave(attr) {
    const mod = getSaveModifier(attr);
    quickRoll('d20', 1, mod);
  }
  
  // Go to linked spellbook
  function goToSpellbook() {
    if (linkedSpellbook && char) {
      referringCharacterId.set(char.id);
      activeSpellbookId.set(linkedSpellbook.id);
      activeTab.set('spellbooks');
    }
  }
  
  function goBack() {
    activeCharacterId.clear();
  }
</script>

{#if char}
  <div class="character-sheet">
    <div class="container">
      <!-- Header -->
      <div class="sheet-header">
        <button class="back-btn" on:click={goBack}>← Back</button>
        
        <!-- Profile Picture -->
        <div class="profile-picture-wrapper">
          <input 
            type="file" 
            accept="image/*" 
            bind:this={profileInput}
            on:change={handleProfileUpload}
            style="display: none;"
          />
          <button class="profile-picture" on:click={handleProfileClick} title="Click to change profile picture">
            <img 
              src={char.profileImage || '/shapes/blankprofile.png'} 
              alt="Profile" 
              class="profile-img"
            />
            <span class="profile-edit-icon">✎</span>
          </button>
          {#if showProfileMenu}
            <div class="profile-menu">
              <button on:click={editExistingProfile}>Edit current</button>
              <button on:click={changeProfile}>Upload new</button>
              <button on:click={() => showProfileMenu = false}>Cancel</button>
            </div>
          {/if}
        </div>
        
        <div class="char-identity">
          <div class="char-name-line">
            <span class="char-name-display">{char.charname || 'Unnamed Character'}</span>
            <button class="edit-info-btn" on:click={() => showCharInfoModal = true} title="Edit character info">✎</button>
          </div>
          <div class="char-summary-line">
            {#if char.charclass || char.race || char.background || char.alignment}
              {#if char.charclass}Lv {char.level || 1} {char.charclass}{/if}{#if char.race}{#if char.charclass} • {/if}{char.race}{/if}{#if char.background}{#if char.charclass || char.race} • {/if}{char.background}{/if}{#if char.alignment}{#if char.charclass || char.race || char.background} • {/if}{char.alignment}{/if}
            {:else}
              <em class="no-info">Click ✎ to add details</em>
            {/if}
          </div>
        </div>
      </div>
      
      <!-- Sub-tabs -->
      <div class="sheet-tabs">
        <button class:active={activeSheetTab === 'stats'} on:click={() => activeSheetTab = 'stats'}>Stats</button>
        <button class:active={activeSheetTab === 'inventory'} on:click={() => activeSheetTab = 'inventory'}>Inventory</button>
        <button class:active={activeSheetTab === 'spells'} on:click={() => activeSheetTab = 'spells'}>Spells</button>
        <button class:active={activeSheetTab === 'backstory'} on:click={() => activeSheetTab = 'backstory'}>Backstory/Notes</button>
        
        <!-- Desktop/Tablet: Conditions & Inspiration in tab bar -->
        <div class="tab-bar-right desktop-only">
          <div class="conditions-wrapper">
            {#if (char.conditions?.length || 0) > 0}
              <div class="active-conditions">
                {#each char.conditions as condName}
                  {@const cond = conditionsList.find(c => c.name === condName)}
                  {#if cond}
                    <div class="condition-badge-wrapper">
                      <div class="condition-badge">
                        <img src={cond.icon} alt={cond.name} class="condition-badge-icon" />
                        <button class="condition-remove" on:click|stopPropagation={() => toggleCondition(cond.name)} title="Remove">×</button>
                        <div class="condition-tooltip">
                          <strong>{cond.name}</strong>
                          <p>{cond.description}</p>
                        </div>
                      </div>
                    </div>
                  {/if}
                {/each}
              </div>
            {/if}
            <button class="conditions-toggle" on:click={() => showConditionsMenu = !showConditionsMenu} title="Conditions">
              {#if (char.conditions?.length || 0) > 0}
                <span class="conditions-count">{char.conditions.length}</span>
              {/if}
              <span class="conditions-text">Conditions</span>
            </button>
            {#if showConditionsMenu}
              <div class="conditions-menu">
                <div class="conditions-menu-header">
                  <span>Conditions</span>
                  <button class="close-btn" on:click={() => showConditionsMenu = false}>×</button>
                </div>
                <div class="conditions-grid">
                  {#each conditionsList as cond}
                    <button 
                      class="condition-option"
                      class:active={char.conditions?.includes(cond.name)}
                      style="--cond-color: {cond.color}"
                      on:click={() => toggleCondition(cond.name)}
                      title={cond.description}
                    >
                      <img src={cond.icon} alt={cond.name} class="cond-icon" />
                      <span class="cond-name">{cond.name}</span>
                    </button>
                  {/each}
                </div>
              </div>
            {/if}
          </div>
          
          <div class="inspiration-wrapper">
            <span class="inspiration-label">Inspiration</span>
            <button 
              class="inspiration-star" 
              class:active={char.inspiration > 0}
              on:click={() => updateField('inspiration', char.inspiration > 0 ? 0 : 1)}
              title={char.inspiration > 0 ? 'Inspired!' : 'Click to gain inspiration'}
            >
              ★
            </button>
          </div>
        </div>
      </div>
      
      <!-- Mobile ONLY: Conditions & Inspiration bar below tabs -->
      <div class="mobile-status-bar mobile-only">
        <div class="conditions-wrapper">
          <button class="conditions-toggle" on:click={() => showConditionsMenu = !showConditionsMenu} title="Conditions">
            {#if (char.conditions?.length || 0) > 0}
              <span class="conditions-count">{char.conditions.length}</span>
            {/if}
            <span class="conditions-text">Conditions</span>
          </button>
        </div>
        
        <div class="inspiration-wrapper">
          <span class="inspiration-label">Inspiration</span>
          <button 
            class="inspiration-star" 
            class:active={char.inspiration > 0}
            on:click={() => updateField('inspiration', char.inspiration > 0 ? 0 : 1)}
            title={char.inspiration > 0 ? 'Inspired!' : 'Click to gain inspiration'}
          >
            ★
          </button>
        </div>
      </div>
      
      <!-- Mobile Conditions Overlay -->
      {#if showConditionsMenu}
        <div class="conditions-overlay mobile-only" on:click={() => showConditionsMenu = false}>
          <div class="conditions-overlay-content" on:click|stopPropagation>
            <button class="conditions-overlay-close" on:click={() => showConditionsMenu = false}>×</button>
            <h3>Conditions</h3>
            <div class="conditions-grid">
              {#each conditionsList as cond}
                <button 
                  class="condition-option"
                  class:active={char.conditions?.includes(cond.name)}
                  style="--cond-color: {cond.color}"
                  on:click={() => toggleCondition(cond.name)}
                  title={cond.description}
                >
                  <img src={cond.icon} alt={cond.name} class="cond-icon" />
                  <span class="cond-name">{cond.name}</span>
                </button>
              {/each}
            </div>
          </div>
        </div>
      {/if}
      
      <!-- Stats Tab -->
      {#if activeSheetTab === 'stats'}
        <div class="tab-content stats-tab">
<!-- Combat Stats Row -->
<section class="combat-stats-row">
  <div class="ac-shield" class:has-magic-bonus={getMagicalBonus('ac', 'other') !== 0}>
    <span class="ac-label">AC</span>
    <span class="ac-value-display">{calculatedAC + (char.ac_bonus || 0) + getMagicalBonus('ac', 'other')}</span>
  </div>
  
  <div class="combat-stats-group">
    <div class="combat-box hp-box">
      <label>Hit Points</label>
      <div class="hp-display">
        <div class="hp-values">
          <input type="number" class="hp-current stat-white" value={char.hp_cur} on:input={(e) => updateField('hp_cur', parseInt(e.target.value) || 0)} />
          <span class="hp-separator">/</span>
          {#if editingHpMax}
            <input 
              type="number" 
              class="hp-max stat-white" 
              value={char.hp_max} 
              on:input={(e) => updateField('hp_max', parseInt(e.target.value) || 0)}
              on:blur={() => editingHpMax = false}
              on:keydown={(e) => e.key === 'Enter' && (editingHpMax = false)}
            />
          {:else}
            <span class="hp-max-display">{char.hp_max || 0}</span>
          {/if}
        </div>
        {#if !editingHpMax}
          <button class="edit-max-btn" on:click={() => editingHpMax = true} title="Edit max HP">✎</button>
        {/if}
      </div>
    </div>
    <div class="combat-box hd-box">
      <label>Hit Dice</label>
      <div class="hd-display">
        <div class="hd-values">
          <input type="number" class="stat-white" value={char.hd_cur} on:input={(e) => updateField('hd_cur', parseInt(e.target.value) || 0)} />
          <span class="hd-separator">/</span>
          {#if editingHdMax}
            <input 
              type="number" 
              class="hd-max stat-white" 
              value={char.hd_max} 
              on:input={(e) => updateField('hd_max', parseInt(e.target.value) || 0)}
              on:blur={() => editingHdMax = false}
              on:keydown={(e) => e.key === 'Enter' && (editingHdMax = false)}
            />
          {:else}
            <span class="hd-max-display">{char.hd_max || 0}</span>
          {/if}
        </div>
        {#if !editingHdMax}
          <button class="edit-max-btn" on:click={() => editingHdMax = true} title="Edit max Hit Dice">✎</button>
        {/if}
      </div>
    </div>
    <div class="combat-box death-box">
      <label>Death Saves</label>
      <div class="death-display">
        <div class="death-values">
          <div class="death-group">
            <span class="death-label">✓</span>
            <input type="number" class="stat-white" min="0" max="3" value={char.deathSave?.success || 0} on:input={(e) => updateNestedField('deathSave', 'success', parseInt(e.target.value) || 0)} />
          </div>
          <div class="death-group">
            <span class="death-label">✗</span>
            <input type="number" class="stat-white" min="0" max="3" value={char.deathSave?.fail || 0} on:input={(e) => updateNestedField('deathSave', 'fail', parseInt(e.target.value) || 0)} />
          </div>
        </div>
      </div>
    </div>
    <div class="combat-box prof-box">
      <label>Prof</label>
      <div class="single-value">
        <span class="computed-large">+{profBonus}</span>
      </div>
    </div>
    <div class="combat-box speed-box">
      <label>Speed</label>
      <div class="single-value">
        <input type="text" class="stat-transparent" value={char.speed} on:input={(e) => updateField('speed', e.target.value)} placeholder="30" />
      </div>
    </div>
  </div>
  
  <!-- Desktop Dice Button (square) -->
  <button class="dice-box dice-box-desktop" on:click={() => showDicePoolOverlay = true} title="Open Dice Roller">
    <img src="/shapes/dice.png" alt="Dice" class="dice-icon" />
    {#if dicePool.length > 0}
      <span class="dice-pool-badge">{getDicePoolCount()}</span>
    {/if}
  </button>
  
  <!-- Tablet collapsed dice button -->
  <button class="dice-box-collapsed" on:click={() => showDicePoolOverlay = true} title="Open Dice Roller">
    <img src="/shapes/dice.png" alt="Dice" class="dice-icon" />
    {#if dicePool.length > 0}
      <span class="dice-pool-badge">{getDicePoolCount()}</span>
    {/if}
  </button>
</section>

<!-- Mobile Floating Dice Button -->
<button class="floating-dice-btn mobile-only" on:click={() => showDicePoolOverlay = true} title="Dice Roller">
  <img src="/shapes/dice.png" alt="Dice" class="dice-icon" />
  {#if dicePool.length > 0}
    <span class="dice-pool-badge">{getDicePoolCount()}</span>
  {/if}
</button>

<!-- Dice Pool Overlay (tablet) -->
{#if showDicePoolOverlay}
  <div class="dice-pool-overlay" on:click|self={() => showDicePoolOverlay = false}>
    <div class="dice-pool-modal">
      <button class="modal-close" on:click={() => showDicePoolOverlay = false}>×</button>
      <h3>Dice Roller</h3>
      
      <div class="dice-modal-buttons">
        <button on:click={() => addDieToPool('d20')}>d20</button>
        <button on:click={() => addDieToPool('d12')}>d12</button>
        <button on:click={() => addDieToPool('d10')}>d10</button>
        <button on:click={() => addDieToPool('d8')}>d8</button>
        <button on:click={() => addDieToPool('d6')}>d6</button>
        <button on:click={() => addDieToPool('d4')}>d4</button>
      </div>
      
      <div class="dice-modal-pool">
        {#if dicePool.length > 0}
          <div class="pool-formula-modal">
            {#each dicePool as poolDie, i}
              <span class="pool-die" on:click={() => removeDieFromPool(poolDie.type)}>
                {poolDie.count}{poolDie.type}
              </span>{#if i < dicePool.length - 1}<span class="pool-sep">+</span>{/if}
            {/each}
          </div>
          
          {#if dicePool.length === 1 && dicePool[0].type === 'd20' && dicePool[0].count === 1}
            <div class="adv-dis-toggles-modal">
              <button 
                class="adv-btn" 
                class:active={advantageMode === 'advantage'}
                on:click={() => advantageMode = advantageMode === 'advantage' ? null : 'advantage'}
              >Advantage</button>
              <button 
                class="dis-btn"
                class:active={advantageMode === 'disadvantage'}
                on:click={() => advantageMode = advantageMode === 'disadvantage' ? null : 'disadvantage'}
              >Disadvantage</button>
            </div>
          {/if}
          
          <div class="dice-modal-actions">
            <button class="btn btn-primary" on:click={() => { rollDicePool(); showDicePoolOverlay = false; }}>Roll Dice</button>
            <button class="btn btn-secondary" on:click={clearDicePool}>Clear</button>
          </div>
        {:else}
          <p class="pool-hint-modal">Tap dice buttons above to build your pool</p>
        {/if}
      </div>
    </div>
  </div>
{/if}

<!-- Mobile Detail Overlay -->
{#if showMobileDetailOverlay}
  <div class="mobile-detail-overlay" on:click|self={closeMobileDetail}>
    <div class="mobile-detail-modal">
      <button class="modal-close" on:click={closeMobileDetail}>×</button>
      
      {#if mobileDetailType === 'feature' && mobileDetailData}
        <h3>{mobileDetailData.title}</h3>
        {#if mobileDetailData.source}
          <span class="detail-source">{mobileDetailData.source}</span>
        {/if}
        <div class="detail-description">
          {@html parseDescriptionWithSpells(mobileDetailData.description || '')}
        </div>
        
        {#if mobileDetailData.hasOptions && mobileDetailData.optionKey}
          {@const selectedOptionName = char.featureSelections?.[mobileDetailData.optionKey]}
          {#if selectedOptionName}
            {@const selectedOption = mobileDetailData.options?.find(o => o.name === selectedOptionName)}
            {#if selectedOption}
              <div class="detail-selected-option">
                <h4>{selectedOption.name}</h4>
                <div class="detail-description">
                  {@html parseDescriptionWithSpells(selectedOption.description || '')}
                </div>
              </div>
            {/if}
          {/if}
        {/if}
      {/if}
      
      {#if mobileDetailType === 'weapon' && mobileDetailData}
        <h3>{mobileDetailData.name || 'Weapon'}</h3>
        <div class="detail-stats">
          <div class="detail-stat-row">
            <span class="detail-label">Attack:</span>
            <span class="detail-value">{mobileDetailData.attack || '—'}</span>
          </div>
          <div class="detail-stat-row">
            <span class="detail-label">Damage:</span>
            <span class="detail-value">{mobileDetailData.damage || '—'}</span>
          </div>
          <div class="detail-stat-row">
            <span class="detail-label">Range:</span>
            <span class="detail-value">{mobileDetailData.range || '—'}</span>
          </div>
          {#if mobileDetailData.notes}
            <div class="detail-stat-row">
              <span class="detail-label">Properties:</span>
              <span class="detail-value">{mobileDetailData.notes}</span>
            </div>
          {/if}
        </div>
      {/if}
      
      {#if mobileDetailType === 'equipment' && mobileDetailData}
        <h3>Equipment</h3>
        <p class="detail-equipment-name">{mobileDetailData}</p>
      {/if}
    </div>
  </div>
{/if}

<!-- Mobile Edit Modal -->
{#if showMobileEditModal}
  <div class="modal-overlay mobile-edit-overlay" on:click|self={closeMobileEdit}>
    <div class="mobile-edit-modal">
      <div class="mobile-edit-header">
        <h3>
          {#if mobileEditType === 'weapon'}Edit Weapon
          {:else if mobileEditType === 'equipment'}Edit Equipment
          {:else if mobileEditType === 'trinket'}Edit Trinket
          {/if}
        </h3>
        <button class="modal-close" on:click={closeMobileEdit}>×</button>
      </div>
      
      <div class="mobile-edit-body">
        {#if mobileEditType === 'weapon'}
          <div class="mobile-edit-field">
            <label>Name</label>
            <input type="text" bind:value={mobileEditData.name} placeholder="Weapon name" />
          </div>
          <div class="mobile-edit-field">
            <label>Attack</label>
            <input type="text" bind:value={mobileEditData.attack} placeholder="+5" />
          </div>
          <div class="mobile-edit-field">
            <label>Damage</label>
            <input type="text" bind:value={mobileEditData.damage} placeholder="1d8+3 slashing" />
          </div>
          <div class="mobile-edit-field">
            <label>Range</label>
            <input type="text" bind:value={mobileEditData.range} placeholder="5 ft." />
          </div>
          <div class="mobile-edit-field">
            <label>Notes</label>
            <input type="text" bind:value={mobileEditData.notes} placeholder="Properties" />
          </div>
        {:else if mobileEditType === 'equipment'}
          <div class="mobile-edit-field">
            <label>Name</label>
            <input type="text" bind:value={mobileEditData.name} placeholder="Equipment name" />
          </div>
          <div class="mobile-edit-field">
            <label>AC Bonus</label>
            <input type="text" bind:value={mobileEditData.acBonus} placeholder="AC or +1" />
          </div>
          <div class="mobile-edit-field">
            <label>Notes</label>
            <input type="text" bind:value={mobileEditData.notes} placeholder="Notes" />
          </div>
        {:else if mobileEditType === 'trinket'}
          <div class="mobile-edit-field">
            <label>Name</label>
            <input type="text" bind:value={mobileEditData.name} placeholder="Trinket name" />
          </div>
          <div class="mobile-edit-field">
            <label>Notes</label>
            <input type="text" bind:value={mobileEditData.notes} placeholder="Notes" />
          </div>
        {/if}
      </div>
      
      <div class="mobile-edit-footer">
        <button class="btn btn-secondary" on:click={closeMobileEdit}>Cancel</button>
        <button class="btn btn-primary" on:click={saveMobileEdit}>Save</button>
      </div>
    </div>
  </div>
{/if}

<!-- Mobile Tooltip Toast -->
{#if showMobileTooltip}
  <div class="mobile-tooltip-toast" on:click={closeMobileTooltip}>
    <div class="mobile-tooltip-content">
      <span class="mobile-tooltip-icon">⚠️</span>
      <span class="mobile-tooltip-text">{mobileTooltipText}</span>
    </div>
    <button class="mobile-tooltip-close">×</button>
  </div>
{/if}
          
<!-- Ability Scores and Saves -->
<section class="abilities-saves-row abilities-saves-desktop">
  <div class="ability-scores card">
    <h3>Ability Scores</h3>
    <div class="attr-grid">
      {#each ['str', 'dex', 'con', 'intel', 'wis', 'cha'] as attr}
        <div class="attr-box">
          <span class="attr-name">{attr === 'intel' ? 'INT' : attr.toUpperCase()}</span>
          <span class="attr-mod">{formatModifier(getModifier(char[attr] || 10))}</span>
          <input 
            type="number" 
            class="attr-score"
            value={char[attr]} 
            min="1" max="30"
            on:input={(e) => updateField(attr, parseInt(e.target.value) || 10)}
          />
        </div>
      {/each}
    </div>
  </div>
  
  <div class="saving-throws card">
    <h3>Saving Throws</h3>
    <div class="saves-list">
      {#each ['str', 'dex', 'con', 'intel', 'wis', 'cha'] as attr}
        {@const magicSaveBonus = getMagicalBonus(attr, 'save')}
        <div class="save-row">
          <button 
            class="prof-dot" 
            class:proficient={char.saves?.[attr] === 1}
            on:click={() => cycleSaveProficiency(attr)}
          ></button>
          <span class="save-mod" class:has-magic-bonus={magicSaveBonus !== 0}>{formatModifier(getModifier(char[attr] || 10) + (char.saves?.[attr] === 1 ? profBonus : 0) + magicSaveBonus)}</span>
          <span class="save-name">{attr === 'intel' ? 'INT' : attr.toUpperCase()}</span>
        </div>
      {/each}
    </div>
  </div>
</section>

<!-- Mobile Combined Abilities + Saves -->
<section class="abilities-saves-mobile card">
  <h3>Abilities & Saves</h3>
  <div class="combined-stats-grid">
    {#each ['str', 'dex', 'con', 'intel', 'wis', 'cha'] as attr}
      {@const abilityMod = getModifier(char[attr] || 10)}
      {@const magicSaveBonus = getMagicalBonus(attr, 'save')}
      {@const saveMod = abilityMod + (char.saves?.[attr] === 1 ? profBonus : 0) + magicSaveBonus}
      {@const isProficient = char.saves?.[attr] === 1}
      <div class="combined-stat-box">
        <div class="combined-stat-header">
          <span class="combined-stat-name">{attr === 'intel' ? 'INT' : attr.toUpperCase()}</span>
          <input 
            type="number" 
            class="combined-stat-score"
            value={char[attr]} 
            min="1" max="30"
            on:input={(e) => updateField(attr, parseInt(e.target.value) || 10)}
          />
        </div>
        <div class="combined-stat-body">
          <span class="combined-stat-mod">{formatModifier(abilityMod)}</span>
          <div class="combined-save-section">
            <button 
              class="prof-dot-small" 
              class:proficient={isProficient}
              on:click={() => cycleSaveProficiency(attr)}
            ></button>
            <span class="combined-save-value" class:proficient={isProficient} class:has-magic-bonus={magicSaveBonus !== 0}>{formatModifier(saveMod)}</span>
            <span class="combined-save-label">Save</span>
          </div>
        </div>
      </div>
    {/each}
  </div>
</section>
          
          <!-- Skills + Features Row -->
          <section class="skills-features-row">
            <div class="skills-profs-column">
              <div class="skills card">
                <h3>Skills</h3>
                <div class="skills-list">
                  {#each Object.entries(skillNames) as [key, name]}
                    {@const profLevel = char.skills?.[key] || 0}
                    {@const attr = skillAttributes[key]}
                    {@const hasMagicBonus = getMagicalBonus(key, 'check') !== 0 || getMagicalBonus(attr, 'check') !== 0}
                    <div class="skill-row">
                      <button 
                        class="prof-dot" 
                        class:proficient={profLevel === 1}
                        class:expert={profLevel === 2}
                        on:click={() => cycleProficiency('skills', key)}
                      ></button>
                      <span class="skill-mod" class:has-magic-bonus={hasMagicBonus}>{formatModifier(getSkillModifier(key, profLevel))}</span>
                      <span class="skill-name">{name}</span>
                      <span class="skill-attr">({skillAttributes[key].substring(0, 3).toUpperCase()})</span>
                    </div>
                  {/each}
                </div>
              </div>
              <div class="proficiencies card">
                <h3>Other Proficiencies</h3>
                
                <!-- Auto-populated proficiencies from class/race/background -->
                {#if autoProficiencies.length > 0}
                  <div class="prof-section">
                    <span class="prof-section-label">From Class/Race/Background:</span>
                    <div class="prof-bubbles">
                      {#each autoProficiencies as prof}
                        <span class="prof-bubble auto">{prof}</span>
                      {/each}
                    </div>
                  </div>
                {/if}
                
                <!-- Manual proficiencies -->
                <div class="prof-section">
                  {#if autoProficiencies.length > 0}
                    <span class="prof-section-label">Additional:</span>
                  {/if}
                  <div class="prof-bubbles">
                    {#each char.manualProficiencies || [] as prof, i}
                      <span class="prof-bubble manual">
                        {prof}
                        <button class="prof-remove" on:click={() => removeManualProficiency(i)} title="Remove">×</button>
                      </span>
                    {/each}
                    
                    {#if showProficiencyInput}
                      <div class="prof-input-wrapper">
                        <input 
                          type="text"
                          class="prof-input"
                          list="proficiency-datalist"
                          bind:value={newProficiencyInput}
                          on:keydown={(e) => {
                            if (e.key === 'Enter') {
                              addManualProficiency(newProficiencyInput);
                            } else if (e.key === 'Escape') {
                              showProficiencyInput = false;
                              newProficiencyInput = '';
                            }
                          }}
                          on:change={(e) => {
                            // Auto-add when selecting from datalist
                            if (proficiencyOptions.includes(e.target.value)) {
                              addManualProficiency(e.target.value);
                            }
                          }}
                          on:blur={() => {
                            if (newProficiencyInput.trim()) {
                              addManualProficiency(newProficiencyInput);
                            } else {
                              showProficiencyInput = false;
                            }
                          }}
                          placeholder="Type or select..."
                          autofocus
                        />
                        <datalist id="proficiency-datalist">
                          {#each proficiencyOptions as opt}
                            <option value={opt}>{opt}</option>
                          {/each}
                        </datalist>
                      </div>
                    {:else}
                      <button class="prof-add-btn" on:click={() => showProficiencyInput = true}>+ Add</button>
                    {/if}
                  </div>
                </div>
              </div>
            </div>
            <div class="features card">
              <h3>Features & Traits</h3>
              
              <!-- Auto-populated features from race/class -->
              {#if autoFeatures.length > 0}
                <div class="auto-features" on:click={handleDescriptionClick}>
                  {#each autoFeatures as feature}
                    {@const hasResource = feature.resource}
                    {@const maxUses = hasResource ? calculateMaxUses(feature.resource, char.level) : 0}
                    {@const resourceKey = hasResource ? (feature.resource.name || feature.title).replace(/\s+/g, '_').toLowerCase() : ''}
                    {@const currentUses = hasResource ? getResourceUses(resourceKey, maxUses) : 0}
                    <div class="feature-item auto" on:click={() => openMobileDetail('feature', feature)}>
                      <div class="feature-header">
                        <span class="feature-title">{feature.title}</span>
                        {#if hasResource && maxUses < 999}
                          <div class="resource-tracker" on:click|stopPropagation>
                            <input 
                              type="number" 
                              class="resource-current"
                              value={currentUses}
                              min="0"
                              max={maxUses}
                              on:change={(e) => updateResourceUses(resourceKey, e.target.value)}
                              on:click|stopPropagation
                            />
                            <span class="resource-separator">/</span>
                            <span class="resource-max">{maxUses}</span>
                          </div>
                        {/if}
                        <span class="feature-source">{feature.source}</span>
                        <span class="mobile-expand-icon">›</span>
                      </div>
                      <p class="feature-description">{@html parseDescriptionWithSpells(feature.description)}</p>
                      
                      {#if feature.hasOptions}
                        <div class="feature-option-select" on:click|stopPropagation>
                          <select 
                            value={char.featureSelections?.[feature.optionKey] || ''}
                            on:change={(e) => updateFeatureSelection(feature.optionKey, e.target.value)}
                          >
                            <option value="">— Select an option —</option>
                            {#each feature.options as opt}
                              <option value={opt.name}>{opt.name}</option>
                            {/each}
                          </select>
                        </div>
                        {#if char.featureSelections?.[feature.optionKey]}
                          {@const selectedOption = feature.options.find(o => o.name === char.featureSelections[feature.optionKey])}
                          {#if selectedOption}
                            <div class="feature-selected-option">
                              <p class="selected-option-desc">{@html parseDescriptionWithSpells(selectedOption.description)}</p>
                            </div>
                          {/if}
                        {/if}
                      {/if}
                    </div>
                  {/each}
                </div>
              {/if}
              
              <!-- Magical effect features from equipped items -->
              {#if magicalFeatures.length > 0}
                <div class="magical-features">
                  {#each magicalFeatures as feature}
                    {@const maxUses = feature.effectUses || 0}
                    {@const currentUses = getSpellFreeUses(feature.usesKey, maxUses)}
                    <div class="feature-item magical" on:click={() => openMobileDetail('feature', feature)}>
                      <div class="feature-header">
                        <span class="feature-title">✦ {feature.title}</span>
                        {#if maxUses > 0}
                          <div class="resource-tracker" on:click|stopPropagation>
                            <input 
                              type="number" 
                              class="resource-current"
                              value={currentUses}
                              min="0"
                              max={maxUses}
                              on:change={(e) => updateSpellFreeUses(feature.usesKey, e.target.value)}
                              on:click|stopPropagation
                            />
                            <span class="resource-separator">/</span>
                            <span class="resource-max">{maxUses}</span>
                          </div>
                        {/if}
                        <span class="feature-source">{feature.source}</span>
                        <span class="mobile-expand-icon">›</span>
                      </div>
                      {#if feature.description}
                        <p class="feature-description">{feature.description}</p>
                      {/if}
                      {#if maxUses > 0}
                        <p class="feature-description granted-spell-note">
                          {maxUses} use{maxUses !== 1 ? 's' : ''} ({feature.effectRechargeOn === 'shortRest' ? 'recharges on short rest' : feature.effectRechargeOn === 'longRest' ? 'recharges on long rest' : feature.effectRechargeOn === 'dawn' ? 'recharges at dawn' : 'no recharge'})
                        </p>
                      {/if}
                    </div>
                  {/each}
                </div>
              {/if}
              
              <!-- Granted spells from equipped magic items -->
              {#if grantedSpells.length > 0}
                <div class="granted-spells">
                  {#each grantedSpells as spell}
                    {@const maxUses = spell.freeUses || 0}
                    {@const currentUses = getSpellFreeUses(spell.usesKey, maxUses)}
                    <div class="feature-item granted-spell" on:click={() => { selectedSpell = spell; showSpellOverlay = true; }}>
                      <div class="feature-header">
                        <span class="feature-title">✦ {spell.name}</span>
                        {#if maxUses > 0}
                          <div class="spell-uses-tracker" on:click|stopPropagation>
                            <input 
                              type="number" 
                              class="resource-current"
                              value={currentUses}
                              min="0"
                              max={maxUses}
                              on:change={(e) => updateSpellFreeUses(spell.usesKey, e.target.value)}
                              on:click|stopPropagation
                            />
                            <span class="resource-separator">/</span>
                            <span class="resource-max">{maxUses}</span>
                          </div>
                        {/if}
                        <span class="feature-source">{spell.sourceName}</span>
                        <span class="mobile-expand-icon">›</span>
                      </div>
                      <p class="feature-description">
                        {spell.level === 0 ? 'Cantrip' : `Level ${spell.level}`} • {spell.school}
                        {#if maxUses > 0}
                          <br/><span class="granted-spell-note">Cast {maxUses}× without a spell slot ({spell.rechargeOn === 'shortRest' ? 'recharges on short rest' : spell.rechargeOn === 'longRest' ? 'recharges on long rest' : spell.rechargeOn === 'dawn' ? 'recharges at dawn' : 'no recharge'}). Always prepared, doesn't count against spells known.</span>
                        {:else}
                          <br/><span class="granted-spell-note">Always prepared, doesn't count against spells known. Uses spell slots to cast.</span>
                        {/if}
                      </p>
                    </div>
                  {/each}
                </div>
              {/if}
              
              <!-- Custom features -->
              <div class="custom-features">
                {#each char.features || [] as feature, i}
                  {@const featureTitle = typeof feature === 'string' ? feature : feature.title || ''}
                  {@const featureDesc = typeof feature === 'string' ? '' : feature.description || ''}
                  {@const isFeat = typeof feature === 'object' && feature.isFeat}
                  {@const isEditing = editingFeatureIndex === i || !featureTitle}
                  
                  <div class="feature-item custom" class:editing={isEditing}>
                    {#if isEditing}
                      <!-- Edit Mode -->
                      <div class="feature-header">
                        <input 
                          type="text" 
                          class="feature-title-input"
                          value={featureTitle} 
                          placeholder="Feature name..."
                          on:input={(e) => {
                            if (typeof feature === 'string') {
                              updateListItem('features', i, { title: e.target.value, description: '' });
                            } else {
                              updateFeatureField(i, 'title', e.target.value);
                            }
                          }} 
                        />
                        <button class="done-btn" on:click={() => editingFeatureIndex = -1} title="Done editing">✓</button>
                        <button class="remove-btn" on:click={() => { removeListItem('features', i); editingFeatureIndex = -1; }}>×</button>
                      </div>
                      <textarea 
                        class="feature-desc-input"
                        value={featureDesc} 
                        placeholder="Description..."
                        on:input={(e) => {
                          if (typeof feature === 'string') {
                            updateListItem('features', i, { title: feature, description: e.target.value });
                          } else {
                            updateFeatureField(i, 'description', e.target.value);
                          }
                        }}
                      ></textarea>
                    {:else}
                      <!-- Display Mode -->
                      <div class="feature-header">
                        <span class="feature-title">{featureTitle}{#if isFeat}<span class="feat-label">(feat)</span>{/if}</span>
                        <button class="edit-btn" on:click={() => editingFeatureIndex = i} title="Edit feature">✎</button>
                        <button class="remove-btn" on:click={() => removeListItem('features', i)}>×</button>
                      </div>
                      {#if featureDesc}
                        <p class="feature-description" on:click={handleDescriptionClick}>{@html parseDescriptionWithSpells(featureDesc)}</p>
                      {/if}
                    {/if}
                  </div>
                {/each}
              </div>
              <div class="feature-buttons">
                <button class="add-btn" on:click={() => { addListItem('features'); editingFeatureIndex = (char.features?.length || 0); }}>+ Add Feature</button>
                <button class="add-btn" on:click={openFeatModal}>+ Add Feat</button>
              </div>
            </div>
          </section>
          
          <!-- Weapons -->
          <section class="weapons card">
            <h3>Weapons & Attacks</h3>
            
            <!-- Desktop/Tablet: Table view -->
            <table class="weapons-table weapons-desktop">
              <thead>
                <tr>
                  <th style={weaponColWidths.equip ? `width: ${weaponColWidths.equip}px` : ''} class="equip-col resizable">
                    Equip
                    <div class="resize-handle" on:mousedown={(e) => startColumnResize(e, 'weapon', 'equip')}></div>
                  </th>
                  <th style={weaponColWidths.name ? `width: ${weaponColWidths.name}px` : ''} class="resizable">
                    Name
                    <div class="resize-handle" on:mousedown={(e) => startColumnResize(e, 'weapon', 'name')}></div>
                  </th>
                  <th style={weaponColWidths.atk ? `width: ${weaponColWidths.atk}px` : ''} class="text-center resizable">
                    Atk
                    <div class="resize-handle" on:mousedown={(e) => startColumnResize(e, 'weapon', 'atk')}></div>
                  </th>
                  <th style={weaponColWidths.damage ? `width: ${weaponColWidths.damage}px` : ''} class="text-center resizable">
                    Damage
                    <div class="resize-handle" on:mousedown={(e) => startColumnResize(e, 'weapon', 'damage')}></div>
                  </th>
                  <th style={weaponColWidths.range ? `width: ${weaponColWidths.range}px` : ''} class="text-center resizable">
                    Range
                    <div class="resize-handle" on:mousedown={(e) => startColumnResize(e, 'weapon', 'range')}></div>
                  </th>
                  <th style={weaponColWidths.notes ? `width: ${weaponColWidths.notes}px` : ''} class="resizable weapon-notes-col">
                    Notes
                    <div class="resize-handle" on:mousedown={(e) => startColumnResize(e, 'weapon', 'notes')}></div>
                  </th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {#each char.weapons || [] as weapon, i}
                  {@const isEditing = editingWeaponIndex === i}
                  {@const isProficient = isWeaponProficient(weapon)}
                  {@const weaponType = getWeaponType(weapon)}
                  {@const autoNotes = getMagicEffectNotes(weapon)}
                  {@const displayNotes = weapon.notesOverride !== undefined ? weapon.notesOverride : (autoNotes || weapon.notes || '')}
                  <tr class="weapon-row" class:editing={isEditing} class:not-proficient={weapon.equipped && !isProficient && weaponType}>
                    <td class="equip-cell">
                      <button 
                        class="equip-checkbox" 
                        class:equipped={weapon.equipped}
                        on:click={() => toggleWeaponEquipped(i)}
                        title={weapon.equipped ? 'Unequip' : 'Equip'}
                      >
                        {#if weapon.equipped}✓{/if}
                      </button>
                    </td>
                    <td class="weapon-name-cell">
                      {#if isEditing}
                        <input 
                          type="text" 
                          class="weapon-input"
                          list="weapons-datalist-{i}"
                          value={weapon.name}
                          on:input={(e) => {
                            updateWeapon(i, 'name', e.target.value);
                            // Check if value matches a weapon - if so, populate immediately
                            const matchedWeapon = weaponsList.find(w => w.name.toLowerCase() === e.target.value.toLowerCase());
                            if (matchedWeapon) {
                              selectWeaponFromList(i, e.target.value);
                            }
                          }}
                          placeholder="Weapon name"
                        />
                        <datalist id="weapons-datalist-{i}">
                          {#each weaponsList as w}
                            <option value={w.name}>{w.name}</option>
                          {/each}
                        </datalist>
                      {:else}
                        <span class="weapon-name">
                          {#if weapon.equipped && !isProficient && weaponType}
                            <span class="proficiency-warning" data-tooltip="You are not proficient with {weaponType}. Your proficiency bonus is not added to your attack modifier." on:click={toggleTooltip}>⚠️</span>
                          {/if}
                          {weapon.name || '—'}
                        </span>
                      {/if}
                    </td>
                    <td class="text-center atk-cell">
                      {#if isEditing}
                        <input type="text" class="weapon-input weapon-input-sm" value={weapon.attack} on:input={(e) => updateWeapon(i, 'attack', e.target.value)} placeholder="+0" />
                      {:else}
                        <span class="weapon-cell-text atk-value" class:has-formula={weapon.attackFormula}>
                          {weapon.attack || '—'}
                          {#if weapon.attackFormula}
                            <span class="atk-tooltip">{weapon.attackFormula}</span>
                          {/if}
                        </span>
                      {/if}
                    </td>
                    <td class="weapon-damage-cell text-center">
                      {#if isEditing}
                        <input type="text" class="weapon-input weapon-input-md" value={weapon.damage} on:input={(e) => updateWeapon(i, 'damage', e.target.value)} placeholder="1d6" />
                      {:else}
                        <span class="weapon-cell-text">{weapon.damage || '—'}</span>
                      {/if}
                    </td>
                    <td class="weapon-range-cell text-center">
                      {#if isEditing}
                        <input type="text" class="weapon-input weapon-input-range" value={weapon.range || ''} on:input={(e) => updateWeapon(i, 'range', e.target.value)} placeholder="—" />
                      {:else}
                        <span class="weapon-cell-text">{weapon.range || '—'}</span>
                      {/if}
                    </td>
                    <td class="notes-cell-with-edit weapon-notes-col">
                      {#if editingWeaponNotesIndex === i}
                        <input type="text" class="weapon-input" value={weapon.notesOverride !== undefined ? weapon.notesOverride : ''} on:input={(e) => updateWeapon(i, 'notesOverride', e.target.value)} placeholder={autoNotes || weapon.notes || 'Notes'} />
                        <button class="save-btn-sm" on:click={() => editingWeaponNotesIndex = -1} title="Done">✓</button>
                        {#if weapon.notesOverride !== undefined}
                          <button class="clear-override-btn" on:click={() => { updateWeapon(i, 'notesOverride', undefined); editingWeaponNotesIndex = -1; }} title="Use auto notes">↺</button>
                        {/if}
                      {:else if autoNotes}
                        <!-- Item has magic effect - show auto notes, pencil to override -->
                        <span class="weapon-cell-text weapon-notes-text" class:has-magic-notes={weapon.notesOverride === undefined}>{displayNotes || '—'}</span>
                        <button class="edit-notes-btn" on:click={() => editingWeaponNotesIndex = i} title="Override notes">✎</button>
                      {:else if isEditing}
                        <!-- No magic effect, row in edit mode - allow normal notes editing -->
                        <input type="text" class="weapon-input" value={weapon.notes || ''} on:input={(e) => updateWeapon(i, 'notes', e.target.value)} placeholder="Properties" />
                      {:else}
                        <!-- No magic effect, not editing - show notes -->
                        <span class="weapon-cell-text weapon-notes-text">{weapon.notes || '—'}</span>
                      {/if}
                    </td>
                    <td class="weapon-actions-cell">
                      <button 
                        class="magic-btn" 
                        class:has-effect={weapon.magicalEffect}
                        on:click={() => openMagicEffectModal('weapon', i)} 
                        title={weapon.magicalEffect ? 'Edit magical effect' : 'Add magical effect'}
                      ><img src="/shapes/magic.png" alt="✦" class="magic-icon" /></button>
                      {#if isEditing}
                        <button class="save-btn-sm" on:click={() => saveWeapon(i)} title="Save">✓</button>
                      {:else}
                        <button class="edit-btn" on:click={() => startEditingWeapon(i)} title="Edit">✎</button>
                      {/if}
                      <button class="remove-btn" on:click={() => removeWeapon(i)}>×</button>
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
            
            <!-- Mobile: Compact list view -->
            <div class="weapons-mobile">
              {#each char.weapons || [] as weapon, i}
                {@const isProficient = isWeaponProficient(weapon)}
                {@const weaponType = weapon.weaponType || (weaponsList.find(w => w.name.toLowerCase() === weapon.name?.replace(/\s*\+\d+$/, '').trim().toLowerCase())?.category) || ''}
                <div class="weapon-mobile-item" class:equipped={weapon.equipped} class:not-proficient={weapon.equipped && !isProficient}>
                  <button 
                    class="equip-checkbox-mobile" 
                    class:equipped={weapon.equipped}
                    on:click|stopPropagation={() => toggleWeaponEquipped(i)}
                  >
                    {#if weapon.equipped}✓{/if}
                  </button>
                  <div class="weapon-mobile-info" on:click={() => openMobileDetail('weapon', weapon)}>
                    <span class="weapon-mobile-name">
                      {#if weapon.equipped && !isProficient}
                        <span class="proficiency-warning" data-tooltip="You are not proficient with {weaponType || 'this weapon'}. Your proficiency bonus is not added to your attack modifier." on:click={toggleTooltip}>⚠️</span>
                      {/if}
                      {weapon.name || 'Unnamed Weapon'}
                    </span>
                    <span class="weapon-mobile-atk">{weapon.attack || ''}</span>
                  </div>
                  <button class="magic-effect-btn-mobile" on:click|stopPropagation={() => openMagicEffectModal('weapon', i)} title="Magic Effects">
                    <img src="/shapes/magic.png" alt="✦" class="magic-icon-mobile" />
                  </button>
                  <button class="edit-btn-mobile" on:click|stopPropagation={() => openMobileEdit('weapon', i)} title="Edit">✎</button>
                  <button class="remove-btn-mobile" on:click|stopPropagation={() => removeWeapon(i)} title="Remove">×</button>
                </div>
              {/each}
            </div>
            
            <button class="add-btn" on:click={addWeapon}>+ Add Weapon</button>
          </section>
          
          <!-- Equipment Section (Full Width) -->
          <section class="equipment-section">
            <div class="equipment card">
              <div class="equipment-header">
                <h3>Equipment</h3>
                <div class="coin-row">
                  <div class="coin-inline" title="Copper">
                    <span class="coin-dot cp"></span>
                    <input type="number" value={char.cp} on:input={(e) => updateField('cp', parseInt(e.target.value) || 0)} />
                  </div>
                  <div class="coin-inline" title="Silver">
                    <span class="coin-dot sp"></span>
                    <input type="number" value={char.sp} on:input={(e) => updateField('sp', parseInt(e.target.value) || 0)} />
                  </div>
                  <div class="coin-inline" title="Gold">
                    <span class="coin-dot gp"></span>
                    <input type="number" value={char.gp} on:input={(e) => updateField('gp', parseInt(e.target.value) || 0)} />
                  </div>
                  <div class="coin-inline" title="Platinum">
                    <span class="coin-dot pp"></span>
                    <input type="number" value={char.pp} on:input={(e) => updateField('pp', parseInt(e.target.value) || 0)} />
                  </div>
                </div>
              </div>
              
              <!-- Equipment Table (Desktop/Tablet) -->
              <table class="equipment-table equipment-desktop">
                <thead>
                  <tr>
                    <th style={equipColWidths.equip ? `width: ${equipColWidths.equip}px` : ''} class="equip-col resizable">
                      Equip
                      <div class="resize-handle" on:mousedown={(e) => startColumnResize(e, 'equip', 'equip')}></div>
                    </th>
                    <th style={equipColWidths.name ? `width: ${equipColWidths.name}px` : ''} class="resizable">
                      Name
                      <div class="resize-handle" on:mousedown={(e) => startColumnResize(e, 'equip', 'name')}></div>
                    </th>
                    <th style={equipColWidths.ac ? `width: ${equipColWidths.ac}px` : ''} class="text-center ac-col resizable">
                      AC
                      <div class="resize-handle" on:mousedown={(e) => startColumnResize(e, 'equip', 'ac')}></div>
                    </th>
                    <th style={equipColWidths.notes ? `width: ${equipColWidths.notes}px` : ''} class="notes-col resizable equipment-notes-col">
                      Notes
                      <div class="resize-handle" on:mousedown={(e) => startColumnResize(e, 'equip', 'notes')}></div>
                    </th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {#each char.equipmentItems || [] as item, i}
                    {@const isEditing = editingEquipmentIndex === i}
                    {@const isProficient = isEquipmentProficient(item)}
                    {@const autoNotes = getMagicEffectNotes(item)}
                    {@const displayNotes = item.notesOverride !== undefined ? item.notesOverride : (autoNotes || item.notes || '')}
                    <tr class="equipment-row" class:editing={isEditing} class:not-proficient={item.equipped && !isProficient}>
                      <td class="equip-cell">
                        <button 
                          class="equip-checkbox" 
                          class:equipped={item.equipped}
                          on:click={() => toggleEquipment(i)}
                          title={item.equipped ? 'Unequip' : 'Equip'}
                        >
                          {#if item.equipped}✓{/if}
                        </button>
                      </td>
                      <td class="equipment-name-cell">
                        {#if isEditing}
                          <input 
                            type="text" 
                            class="equipment-input"
                            list="armor-datalist-{i}"
                            value={item.name}
                            on:input={(e) => {
                              updateEquipmentItem(i, 'name', e.target.value);
                              // Check if value matches an armor item - if so, populate immediately
                              const matchedArmor = armorList.find(a => a.name.toLowerCase() === e.target.value.toLowerCase());
                              if (matchedArmor) {
                                selectEquipmentFromList(i, e.target.value);
                              }
                            }}
                            placeholder="Item name"
                          />
                          <datalist id="armor-datalist-{i}">
                            {#each armorList as a}
                              <option value={a.name}>{a.name}</option>
                            {/each}
                          </datalist>
                        {:else}
                          <span class="equipment-name">
                            {#if item.equipped && !isProficient}
                              <span class="proficiency-warning" data-tooltip="You are not proficient in this equipment. You have disadvantage on all ability checks, saving throws, and attack rolls that involve Strength or Dexterity, and you cannot cast spells while wearing it." on:click={toggleTooltip}>⚠️</span>
                            {/if}
                            {item.name || '—'}
                          </span>
                        {/if}
                      </td>
                      <td class="text-center ac-cell">
                        {#if isEditing}
                          <input type="text" class="equipment-input equipment-input-sm" value={item.acBonus || ''} on:input={(e) => updateEquipmentItem(i, 'acBonus', e.target.value)} placeholder="+0" />
                        {:else}
                          <span class="equipment-cell-text">{item.acBonus || '—'}</span>
                        {/if}
                      </td>
                      <td class="notes-cell-with-edit equipment-notes-col">
                        {#if editingEquipmentNotesIndex === i}
                          <input type="text" class="equipment-input" value={item.notesOverride !== undefined ? item.notesOverride : ''} on:input={(e) => updateEquipmentItem(i, 'notesOverride', e.target.value)} placeholder={autoNotes || item.notes || 'Notes'} />
                          <button class="save-btn-sm" on:click={() => editingEquipmentNotesIndex = -1} title="Done">✓</button>
                          {#if item.notesOverride !== undefined}
                            <button class="clear-override-btn" on:click={() => { updateEquipmentItem(i, 'notesOverride', undefined); editingEquipmentNotesIndex = -1; }} title="Use auto notes">↺</button>
                          {/if}
                        {:else if autoNotes}
                          <!-- Item has magic effect - show auto notes, pencil to override -->
                          <span class="equipment-cell-text equipment-notes-text" class:has-magic-notes={item.notesOverride === undefined}>{displayNotes || '—'}</span>
                          <button class="edit-notes-btn" on:click={() => editingEquipmentNotesIndex = i} title="Override notes">✎</button>
                        {:else if isEditing}
                          <!-- No magic effect, row in edit mode - allow normal notes editing -->
                          <input type="text" class="equipment-input" value={item.notes || ''} on:input={(e) => updateEquipmentItem(i, 'notes', e.target.value)} placeholder="Properties" />
                        {:else}
                          <!-- No magic effect, not editing - show notes -->
                          <span class="equipment-cell-text equipment-notes-text">{displayNotes || '—'}</span>
                        {/if}
                      </td>
                      <td class="equipment-actions-cell">
                        <button 
                          class="magic-btn" 
                          class:has-effect={item.magicalEffect}
                          on:click={() => openMagicEffectModal('equipment', i)} 
                          title={item.magicalEffect ? 'Edit magical effect' : 'Add magical effect'}
                        ><img src="/shapes/magic.png" alt="✦" class="magic-icon" /></button>
                        {#if isEditing}
                          <button class="save-btn-sm" on:click={() => saveEquipmentItem(i)} title="Save">✓</button>
                        {:else}
                          <button class="edit-btn" on:click={() => startEditingEquipment(i)} title="Edit">✎</button>
                        {/if}
                        <button class="remove-btn" on:click={() => removeEquipmentItem(i)}>×</button>
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </table>
              
              <!-- Mobile: Compact list view -->
              <div class="equipment-mobile">
                {#each char.equipmentItems || [] as item, i}
                  {@const isProficient = isEquipmentProficient(item)}
                  <div class="equipment-mobile-item" class:equipped={item.equipped} class:not-proficient={item.equipped && !isProficient}>
                    <button 
                      class="equip-checkbox-mobile" 
                      class:equipped={item.equipped}
                      on:click|stopPropagation={() => toggleEquipment(i)}
                    >
                      {#if item.equipped}✓{/if}
                    </button>
                    <div class="equipment-mobile-info" on:click={() => openMobileDetail('equipment', item)}>
                      <span class="equipment-mobile-name">
                        {#if item.equipped && !isProficient}
                          <span class="proficiency-warning" data-tooltip="You are not proficient in this equipment. You have disadvantage on all ability checks, saving throws, and attack rolls that involve Strength or Dexterity, and you cannot cast spells while wearing it." on:click={toggleTooltip}>⚠️</span>
                        {/if}
                        {item.name || 'Unnamed Item'}
                      </span>
                      <span class="equipment-mobile-ac">{item.acBonus || ''}</span>
                    </div>
                    <button class="magic-effect-btn-mobile" on:click|stopPropagation={() => openMagicEffectModal('equipment', i)} title="Magic Effects">
                      <img src="/shapes/magic.png" alt="✦" class="magic-icon-mobile" />
                    </button>
                    <button class="edit-btn-mobile" on:click|stopPropagation={() => openMobileEdit('equipment', i)} title="Edit">✎</button>
                    <button class="remove-btn-mobile" on:click|stopPropagation={() => removeEquipmentItem(i)} title="Remove">×</button>
                  </div>
                {/each}
              </div>
              
              <button class="add-btn" on:click={addEquipmentItem}>+ Add Equipment</button>
            </div>
          </section>
          
          <!-- Trinkets + Spell Slots Row -->
          <section class="trinkets-spells-row">
            <div class="trinkets card">
              <h3>Trinkets</h3>
              
              <!-- Trinkets Table (Desktop/Tablet) -->
              <table class="equipment-table equipment-desktop">
                <thead>
                  <tr>
                    <th style={trinketColWidths.equip ? `width: ${trinketColWidths.equip}px` : ''} class="equip-col resizable">
                      Equip
                      <div class="resize-handle" on:mousedown={(e) => startColumnResize(e, 'trinket', 'equip')}></div>
                    </th>
                    <th style={trinketColWidths.name ? `width: ${trinketColWidths.name}px` : ''} class="resizable">
                      Name
                      <div class="resize-handle" on:mousedown={(e) => startColumnResize(e, 'trinket', 'name')}></div>
                    </th>
                    <th style={trinketColWidths.notes ? `width: ${trinketColWidths.notes}px` : ''} class="notes-col resizable">
                      Notes
                      <div class="resize-handle" on:mousedown={(e) => startColumnResize(e, 'trinket', 'notes')}></div>
                    </th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {#each char.trinkets || [] as trinket, i}
                    {@const isEditing = editingTrinketIndex === i}
                    {@const autoNotes = getMagicEffectNotes(trinket)}
                    {@const displayNotes = trinket.notesOverride !== undefined ? trinket.notesOverride : (autoNotes || trinket.notes || '')}
                    <tr class="equipment-row" class:editing={isEditing}>
                      <td class="equip-cell">
                        <button 
                          class="equip-checkbox" 
                          class:equipped={trinket.equipped}
                          on:click={() => toggleTrinket(i)}
                          title={trinket.equipped ? 'Unequip' : 'Equip'}
                        >
                          {#if trinket.equipped}✓{/if}
                        </button>
                      </td>
                      <td class="equipment-name-cell">
                        {#if isEditing}
                          <input 
                            type="text" 
                            class="equipment-input"
                            value={trinket.name}
                            on:input={(e) => updateTrinket(i, 'name', e.target.value)}
                            placeholder="Trinket name"
                          />
                        {:else}
                          <span class="equipment-name">{trinket.name || '—'}</span>
                        {/if}
                      </td>
                      <td class="notes-cell-with-edit">
                        {#if editingTrinketNotesIndex === i}
                          <input type="text" class="equipment-input" value={trinket.notesOverride !== undefined ? trinket.notesOverride : ''} on:input={(e) => updateTrinket(i, 'notesOverride', e.target.value)} placeholder={autoNotes || trinket.notes || 'Notes'} />
                          <button class="save-btn-sm" on:click={() => editingTrinketNotesIndex = -1} title="Done">✓</button>
                          {#if trinket.notesOverride !== undefined}
                            <button class="clear-override-btn" on:click={() => { updateTrinket(i, 'notesOverride', undefined); editingTrinketNotesIndex = -1; }} title="Use auto notes">↺</button>
                          {/if}
                        {:else if autoNotes}
                          <!-- Item has magic effect - show auto notes, pencil to override -->
                          <span class="equipment-cell-text equipment-notes-text" class:has-magic-notes={trinket.notesOverride === undefined}>{displayNotes || '—'}</span>
                          <button class="edit-notes-btn" on:click={() => editingTrinketNotesIndex = i} title="Override notes">✎</button>
                        {:else if isEditing}
                          <!-- No magic effect, row in edit mode - allow normal notes editing -->
                          <input type="text" class="equipment-input" value={trinket.notes || ''} on:input={(e) => updateTrinket(i, 'notes', e.target.value)} placeholder="Notes" />
                        {:else}
                          <!-- No magic effect, not editing - show notes -->
                          <span class="equipment-cell-text equipment-notes-text">{trinket.notes || '—'}</span>
                        {/if}
                      </td>
                      <td class="equipment-actions-cell">
                        <button 
                          class="magic-btn" 
                          class:has-effect={trinket.magicalEffect}
                          on:click={() => openMagicEffectModal('trinket', i)} 
                          title={trinket.magicalEffect ? 'Edit magical effect' : 'Add magical effect'}
                        ><img src="/shapes/magic.png" alt="✦" class="magic-icon" /></button>
                        {#if isEditing}
                          <button class="save-btn-sm" on:click={() => saveTrinket(i)} title="Save">✓</button>
                        {:else}
                          <button class="edit-btn" on:click={() => startEditingTrinket(i)} title="Edit">✎</button>
                        {/if}
                        <button class="remove-btn" on:click={() => removeTrinket(i)}>×</button>
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </table>
              
              <!-- Mobile: Compact list view -->
              <div class="equipment-mobile">
                {#each char.trinkets || [] as trinket, i}
                  {@const autoNotes = getMagicEffectNotes(trinket)}
                  {@const displayNotes = trinket.notesOverride !== undefined ? trinket.notesOverride : (autoNotes || trinket.notes || '')}
                  <div class="equipment-mobile-item" class:equipped={trinket.equipped}>
                    <button 
                      class="equip-checkbox-mobile" 
                      class:equipped={trinket.equipped}
                      on:click|stopPropagation={() => toggleTrinket(i)}
                    >
                      {#if trinket.equipped}✓{/if}
                    </button>
                    <div class="equipment-mobile-info" on:click={() => openMobileDetail('trinket', trinket)}>
                      <span class="equipment-mobile-name">{trinket.name || 'Unnamed Trinket'}</span>
                      <span class="equipment-mobile-ac">{displayNotes || ''}</span>
                    </div>
                    <button class="magic-effect-btn-mobile" on:click|stopPropagation={() => openMagicEffectModal('trinket', i)} title="Magic Effects">
                      <img src="/shapes/magic.png" alt="✦" class="magic-icon-mobile" />
                    </button>
                    <button class="edit-btn-mobile" on:click|stopPropagation={() => openMobileEdit('trinket', i)} title="Edit">✎</button>
                    <button class="remove-btn-mobile" on:click|stopPropagation={() => removeTrinket(i)} title="Remove">×</button>
                  </div>
                {/each}
              </div>
              
              <button class="add-btn" on:click={addTrinket}>+ Add Trinket</button>
            </div>
            
            <div class="spellcasting-box card">
              <div class="spellcasting-header">
                <h3>Spellcasting</h3>
                {#if editingSpellStats}
                  <button class="save-btn-sm" on:click={() => editingSpellStats = false} title="Done">✓</button>
                {:else}
                  <button class="edit-btn" on:click={() => editingSpellStats = true} title="Override spellcasting values">✎</button>
                {/if}
              </div>
              <div class="spell-stats-row">
                <div class="spell-stat-box">
                  <span class="spell-stat-label">Ability</span>
                  {#if editingSpellStats}
                    <input 
                      type="text" 
                      class="spell-stat-input spell-ability-text"
                      value={char.spellcastingAbilityOverride || spellAbilityToUse || ''} 
                      on:input={(e) => updateField('spellcastingAbilityOverride', e.target.value.toUpperCase())}
                      placeholder="INT"
                    />
                  {:else}
                    <span class="spell-stat-value">{spellAbilityToUse || '—'}</span>
                  {/if}
                </div>
                <div class="spell-stat-box">
                  <span class="spell-stat-label">Attack</span>
                  {#if editingSpellStats}
                    <input 
                      type="number" 
                      class="spell-stat-input"
                      value={char.spellAttackBonusOverride ?? ''} 
                      on:input={(e) => updateField('spellAttackBonusOverride', e.target.value === '' ? null : parseInt(e.target.value))}
                      placeholder={derivedSpellAttack !== null ? `+${derivedSpellAttack}` : '—'}
                    />
                  {:else}
                    <span class="spell-stat-value" class:has-magic-bonus={getMagicalBonus('spellAttack', 'other') !== 0}>
                      {#if char.spellAttackBonusOverride !== null && char.spellAttackBonusOverride !== undefined}
                        {(char.spellAttackBonusOverride + getMagicalBonus('spellAttack', 'other')) >= 0 ? '+' : ''}{char.spellAttackBonusOverride + getMagicalBonus('spellAttack', 'other')}
                      {:else if derivedSpellAttack !== null}
                        +{derivedSpellAttack + getMagicalBonus('spellAttack', 'other')}
                      {:else}
                        —
                      {/if}
                    </span>
                  {/if}
                </div>
                <div class="spell-stat-box">
                  <span class="spell-stat-label">Save DC</span>
                  {#if editingSpellStats}
                    <input 
                      type="number" 
                      class="spell-stat-input"
                      value={char.spellSaveDCOverride ?? ''} 
                      on:input={(e) => updateField('spellSaveDCOverride', e.target.value === '' ? null : parseInt(e.target.value))}
                      placeholder={derivedSpellSaveDC !== null ? derivedSpellSaveDC : '—'}
                    />
                  {:else}
                    <span class="spell-stat-value" class:has-magic-bonus={getMagicalBonus('spellSaveDC', 'other') !== 0}>
                      {#if char.spellSaveDCOverride !== null && char.spellSaveDCOverride !== undefined}
                        {char.spellSaveDCOverride + getMagicalBonus('spellSaveDC', 'other')}
                      {:else if derivedSpellSaveDC !== null}
                        {derivedSpellSaveDC + getMagicalBonus('spellSaveDC', 'other')}
                      {:else}
                        —
                      {/if}
                    </span>
                  {/if}
                </div>
              </div>
              
              <div class="slots-container">
                <span class="slots-title">Spell Slots</span>
                <div class="slots-grid">
                  {#each [1,2,3,4,5,6,7,8,9] as level}
                    {@const classMax = getClassSpellSlots(char.charclass, char.level, level)}
                    {@const current = char.spellSlots?.[level]?.current ?? classMax}
                    {@const max = classMax}
                    <div class="slot-cell" class:inactive={max === 0}>
                      <span class="slot-num">{level}</span>
                      <div class="slot-dots">
                        {#each Array(max) as _, i}
                          <button 
                            class="slot-dot" 
                            class:filled={i < current}
                            on:click={() => {
                              const slots = char.spellSlots || {};
                              const newCurrent = i < current ? i : i + 1;
                              slots[level] = { current: Math.min(newCurrent, max), max };
                              updateField('spellSlots', slots);
                            }}
                            title="Click to use/restore slot"
                          ></button>
                        {/each}
                      </div>
                    </div>
                  {/each}
                </div>
              </div>
            </div>
          </section>
        </div>
      {/if}
      
      <!-- Notes Tab -->
      {#if activeSheetTab === 'inventory'}
        <div class="tab-content inventory-tab">
          <div class="inventory-grid">
            <!-- Adventuring Gear -->
            <section class="adventuring-gear card">
              <h3>Adventuring Gear</h3>
              <div class="list-items">
                {#each char.adventuringGear || [] as item, i}
                  <div class="list-item">
                    <input type="text" value={item} on:input={(e) => updateListItem('adventuringGear', i, e.target.value)} placeholder="Item..." />
                    <button class="remove-btn" on:click={() => removeListItem('adventuringGear', i)}>×</button>
                  </div>
                {/each}
              </div>
              <button class="add-btn" on:click={() => addListItem('adventuringGear')}>+ Add Item</button>
            </section>
            
            <!-- Magic Items -->
            <section class="magic-items card">
              <h3>Magic Items</h3>
              <div class="magic-items-list">
                {#each char.magicItems || [] as item, i}
                  <div class="magic-item-entry" data-index={i}>
                    <input type="text" value={item.name || (typeof item === 'string' ? item : '')} on:input={(e) => updateMagicItem(i, 'name', e.target.value)} placeholder="Item Name" />
                    <textarea value={item.description || ''} on:input={(e) => updateMagicItem(i, 'description', e.target.value)} placeholder="Description, properties, attunement..."></textarea>
                    <button type="button" class="remove-btn magic-item-remove" data-index={i} on:click={() => removeMagicItem(i)}>× Remove</button>
                  </div>
                {/each}
              </div>
              <button class="add-btn" on:click={addMagicItem}>+ Add Magic Item</button>
            </section>
            
            <!-- Loot -->
            <section class="loot card">
              <h3>Loot</h3>
              <div class="list-items">
                {#each char.loot || [] as item, i}
                  <div class="list-item">
                    <input type="text" value={item} on:input={(e) => updateListItem('loot', i, e.target.value)} placeholder="Item..." />
                    <button class="remove-btn" on:click={() => removeListItem('loot', i)}>×</button>
                  </div>
                {/each}
              </div>
              <button class="add-btn" on:click={() => addListItem('loot')}>+ Add Item</button>
            </section>
            
            <!-- Quest Items -->
            <section class="quest-items card">
              <h3>Quest Items</h3>
              <div class="list-items">
                {#each char.questItems || [] as item, i}
                  <div class="list-item">
                    <input type="text" value={item} on:input={(e) => updateListItem('questItems', i, e.target.value)} placeholder="Item..." />
                    <button class="remove-btn" on:click={() => removeListItem('questItems', i)}>×</button>
                  </div>
                {/each}
              </div>
              <button class="add-btn" on:click={() => addListItem('questItems')}>+ Add Item</button>
            </section>
          </div>
        </div>
      {/if}
      
      <!-- Spells Tab -->
      {#if activeSheetTab === 'spells'}
        <div class="tab-content spells-tab">
          <section class="spellcasting card">
            <div class="spellcasting-header">
              <h3>Spellcasting</h3>
              {#if editingSpellStats}
                <button class="save-btn-sm" on:click={() => editingSpellStats = false} title="Done">✓</button>
              {:else}
                <button class="edit-btn" on:click={() => editingSpellStats = true} title="Override spellcasting values">✎</button>
              {/if}
            </div>
            <div class="spell-stats">
              <div class="spell-stat">
                <label>Spellcasting Ability</label>
                {#if editingSpellStats}
                  <input type="text" value={char.spellcastingAbilityOverride || spellAbilityToUse || ''} on:input={(e) => updateField('spellcastingAbilityOverride', e.target.value.toUpperCase())} placeholder="INT" />
                {:else}
                  <span class="spell-stat-value-mobile">{spellAbilityToUse || '—'}</span>
                {/if}
              </div>
              <div class="spell-stat">
                <label>Spell Attack</label>
                {#if editingSpellStats}
                  <input type="number" value={char.spellAttackBonusOverride ?? ''} on:input={(e) => updateField('spellAttackBonusOverride', e.target.value === '' ? null : parseInt(e.target.value))} placeholder={derivedSpellAttack !== null ? `+${derivedSpellAttack}` : '—'} />
                {:else}
                  <span class="spell-stat-value-mobile" class:has-magic-bonus={getMagicalBonus('spellAttack', 'other') !== 0}>
                    {#if char.spellAttackBonusOverride !== null && char.spellAttackBonusOverride !== undefined}
                      {(char.spellAttackBonusOverride + getMagicalBonus('spellAttack', 'other')) >= 0 ? '+' : ''}{char.spellAttackBonusOverride + getMagicalBonus('spellAttack', 'other')}
                    {:else if derivedSpellAttack !== null}
                      +{derivedSpellAttack + getMagicalBonus('spellAttack', 'other')}
                    {:else}
                      —
                    {/if}
                  </span>
                {/if}
              </div>
              <div class="spell-stat">
                <label>Spell Save DC</label>
                {#if editingSpellStats}
                  <input type="number" value={char.spellSaveDCOverride ?? ''} on:input={(e) => updateField('spellSaveDCOverride', e.target.value === '' ? null : parseInt(e.target.value))} placeholder={derivedSpellSaveDC !== null ? derivedSpellSaveDC : '—'} />
                {:else}
                  <span class="spell-stat-value-mobile" class:has-magic-bonus={getMagicalBonus('spellSaveDC', 'other') !== 0}>
                    {#if char.spellSaveDCOverride !== null && char.spellSaveDCOverride !== undefined}
                      {char.spellSaveDCOverride + getMagicalBonus('spellSaveDC', 'other')}
                    {:else if derivedSpellSaveDC !== null}
                      {derivedSpellSaveDC + getMagicalBonus('spellSaveDC', 'other')}
                    {:else}
                      —
                    {/if}
                  </span>
                {/if}
              </div>
            </div>
            
            <h4>Spell Slots</h4>
            <div class="spell-slots-grid">
              {#each [1,2,3,4,5,6,7,8,9] as level}
                <div class="slot-row">
                  <span class="slot-level">{level}{level === 1 ? 'st' : level === 2 ? 'nd' : level === 3 ? 'rd' : 'th'}</span>
                  <input 
                    type="number" 
                    min="0" 
                    value={char.spell_slots_cur?.[level] || 0}
                    on:input={(e) => updateNestedField('spell_slots_cur', level, parseInt(e.target.value) || 0)}
                  />
                  <span>/</span>
                  <input 
                    type="number" 
                    min="0" 
                    value={char.spell_slots?.[level] || 0}
                    on:input={(e) => updateNestedField('spell_slots', level, parseInt(e.target.value) || 0)}
                  />
                </div>
              {/each}
            </div>
            
            {#if grantedSpells.length > 0}
              <h4>Item Spells</h4>
              <div class="granted-spells-list">
                {#each grantedSpells as spell}
                  {@const usesRemaining = getSpellFreeUses(spell.usesKey, spell.freeUses)}
                  <div class="granted-spell-item" on:click={() => { selectedSpell = spell; showSpellOverlay = true; }}>
                    <div class="granted-spell-info">
                      <span class="granted-spell-name">{spell.name}</span>
                      <span class="granted-spell-level">
                        {spell.level === 0 ? 'Cantrip' : `Level ${spell.level}`}
                      </span>
                    </div>
                    <div class="granted-spell-source">
                      <span class="granted-spell-item-name">from {spell.sourceName}</span>
                      {#if spell.freeUses > 0}
                        <div class="granted-spell-uses">
                          <span class="uses-label">Uses:</span>
                          <div class="uses-pips">
                            {#each Array(spell.freeUses) as _, i}
                              <button 
                                class="use-pip" 
                                class:used={i >= usesRemaining}
                                on:click|stopPropagation={() => {
                                  const newUses = i >= usesRemaining ? i + 1 : i;
                                  updateNestedField('itemSpellUses', spell.usesKey, newUses);
                                }}
                                title={i >= usesRemaining ? 'Restore use' : 'Use spell'}
                              ></button>
                            {/each}
                          </div>
                          <span class="recharge-label">
                            ({spell.rechargeOn === 'shortRest' ? 'Short Rest' : spell.rechargeOn === 'longRest' ? 'Long Rest' : spell.rechargeOn === 'dawn' ? 'Dawn' : 'No Recharge'})
                          </span>
                        </div>
                      {/if}
                    </div>
                  </div>
                {/each}
              </div>
            {/if}
            
            {#if linkedSpellbook}
              <div class="linked-spellbook">
                <p>This character has a linked spellbook.</p>
                <button class="btn btn-primary" on:click={goToSpellbook}>
                  Open Spellbook ({linkedSpellbook.spells?.length || 0} spells)
                </button>
              </div>
            {:else}
              <p class="no-spellbook">No linked spellbook. Change class to a spellcasting class to create one.</p>
            {/if}
          </section>
        </div>
      {/if}
      
      <!-- Backstory/Notes Tab -->
      {#if activeSheetTab === 'backstory'}
        <div class="tab-content backstory-tab">
          <div class="backstory-top-row">
            <!-- Character Notes (Left) -->
            <section class="general-notes card">
              <h3>Character Notes</h3>
              <textarea 
                use:autoResize
                value={char.notes} 
                on:input={(e) => updateField('notes', e.target.value)}
                placeholder="General notes..."
              ></textarea>
            </section>
            
            <!-- Personality (Right) -->
            <section class="personality card">
              <h3>Personality</h3>
              <div class="personality-field">
                <label>Traits</label>
                <textarea use:autoResize value={char.traits} on:input={(e) => updateField('traits', e.target.value)} placeholder="Personality traits..."></textarea>
              </div>
              <div class="personality-field">
                <label>Ideals</label>
                <textarea use:autoResize value={char.ideals} on:input={(e) => updateField('ideals', e.target.value)} placeholder="Ideals..."></textarea>
              </div>
              <div class="personality-field">
                <label>Bonds</label>
                <textarea use:autoResize value={char.bonds} on:input={(e) => updateField('bonds', e.target.value)} placeholder="Bonds..."></textarea>
              </div>
              <div class="personality-field">
                <label>Flaws</label>
                <textarea use:autoResize value={char.flaws} on:input={(e) => updateField('flaws', e.target.value)} placeholder="Flaws..."></textarea>
              </div>
              <div class="personality-field">
                <label>Appearance</label>
                <textarea use:autoResize value={char.appearance} on:input={(e) => updateField('appearance', e.target.value)} placeholder="Physical description..."></textarea>
              </div>
            </section>
          </div>
          
          <!-- Backstory (Full Width Below) -->
          <section class="backstory card">
            <h3>Backstory</h3>
            <textarea 
              use:autoResize
              class="backstory-textarea"
              value={char.backstory} 
              on:input={(e) => updateField('backstory', e.target.value)}
              placeholder="Write your character's backstory here..."
            ></textarea>
          </section>
        </div>
      {/if}
    </div>
    
    <!-- 3D Dice Roller -->
    <DiceRoller3D 
  visible={showDiceOverlay} 
  diceToRoll={dicePool} 
  modifier={diceModifier}
  advantageMode={advantageMode}
on:close={() => { 
  showDiceOverlay = false; 
  clearDicePool();
}}
  on:result={handleDiceResult}
/>
  </div>
  
  <!-- Profile Picture Crop Modal -->
  {#if showCropModal}
    <div class="modal-overlay crop-modal-overlay">
      <div class="modal crop-modal">
        <button class="modal-close" on:click={closeCropModal}>×</button>
        <h3>Adjust Picture</h3>
        
        <div 
          class="crop-container"
          bind:this={cropContainer}
          on:mousedown={handleCropMouseDown}
          on:mousemove={handleCropMouseMove}
          on:mouseup={handleCropMouseUp}
          on:mouseleave={handleCropMouseUp}
          on:wheel={handleCropWheel}
          on:touchstart={handleCropTouchStart}
          on:touchmove={handleCropTouchMove}
          on:touchend={handleCropTouchEnd}
        >
          <img 
            src={cropImageSrc} 
            alt="Crop preview" 
            class="crop-image" 
            draggable="false"
            style="transform: translate(calc(-50% + {cropPosition.x}px), calc(-50% + {cropPosition.y}px)) scale({cropZoom});"
          />
          <div class="crop-circle-mask"></div>
        </div>
        
        <input 
          type="range" 
          min="0.1" 
          max="3" 
          step="0.05" 
          value={cropZoom}
          on:input={handleZoomSlider}
          class="crop-zoom-slider"
        />
        
        <div class="crop-actions">
          <button class="btn btn-secondary btn-sm" on:click={closeCropModal}>Cancel</button>
          <button class="btn btn-primary btn-sm" on:click={saveCroppedImage}>Save</button>
        </div>
      </div>
    </div>
  {/if}
  
  <!-- Feat Selection Modal -->
  {#if showFeatModal}
    <div class="modal-overlay" on:click={closeFeatModal}>
      <div class="modal feat-modal" on:click|stopPropagation>
        <button class="modal-close" on:click={closeFeatModal}>×</button>
        <h3>Add Feat</h3>
        <div class="feat-select-wrapper">
          <select bind:value={selectedFeat} class="feat-select">
            <option value="">Select a feat...</option>
            {#each featsList as feat}
              <option value={feat}>{feat}</option>
            {/each}
          </select>
        </div>
        {#if selectedFeat}
          {@const featData = getFeatByName(selectedFeat)}
          {#if featData}
            <div class="feat-preview">
              {#if featData.prerequisite}
                <p class="feat-prereq"><em>Prerequisite: {featData.prerequisite}</em></p>
              {/if}
              <p class="feat-desc">{featData.description}</p>
            </div>
          {/if}
        {/if}
        <div class="modal-actions">
          <button class="btn btn-secondary" on:click={closeFeatModal}>Cancel</button>
          <button class="btn btn-primary" on:click={addFeat} disabled={!selectedFeat}>Add Feat</button>
        </div>
      </div>
    </div>
  {/if}
  
  <!-- Character Info Edit Modal -->
  {#if showCharInfoModal}
    <div class="modal-overlay" on:click={() => showCharInfoModal = false}>
      <div class="modal char-info-modal" on:click|stopPropagation>
        <button class="modal-close" on:click={() => showCharInfoModal = false}>×</button>
        <h3>Edit Character Info</h3>
        
        <div class="char-info-form">
          <div class="form-group">
            <label for="char-name">Character Name</label>
            <input 
              id="char-name"
              type="text" 
              value={char.charname}
              on:input={(e) => updateField('charname', e.target.value)}
              placeholder="Character Name"
            />
          </div>
          
          <div class="form-row">
            <div class="form-group">
              <label for="char-race">Race</label>
              <select id="char-race" value={char.race} on:change={(e) => updateField('race', e.target.value)}>
                <option value="">Select Race</option>
                {#each races as race}
                  <option value={race}>{race}</option>
                {/each}
              </select>
            </div>
            
            <div class="form-group">
              <label for="char-class">Class</label>
              <select id="char-class" value={char.charclass} on:change={(e) => updateField('charclass', e.target.value)}>
                <option value="">Select Class</option>
                {#each allClasses as cls}
                  <option value={cls}>{cls}</option>
                {/each}
              </select>
            </div>
            
            <div class="form-group form-group-sm">
              <label for="char-level">Level</label>
              <select id="char-level" value={char.level} on:change={(e) => updateField('level', parseInt(e.target.value))}>
                {#each Array(20).fill().map((_, i) => i + 1) as lvl}
                  <option value={lvl}>{lvl}</option>
                {/each}
              </select>
            </div>
          </div>
          
          <div class="form-row">
            <div class="form-group">
              <label for="char-bg">Background</label>
              {#if editingCustomBackground || isCustomBackground}
                <div class="custom-input-row">
                  <input 
                    id="char-bg"
                    type="text" 
                    value={char.background || ''} 
                    on:input={(e) => updateField('background', e.target.value)}
                    placeholder="Custom background"
                  />
                  <button type="button" class="back-to-list-btn" on:click={() => { editingCustomBackground = false; updateField('background', 'Folk Hero'); }} title="Back to list">↩</button>
                </div>
              {:else}
                <select 
                  id="char-bg"
                  value={char.background || ''} 
                  on:change={(e) => {
                    if (e.target.value === '__custom__') {
                      editingCustomBackground = true;
                      updateField('background', '');
                    } else {
                      updateField('background', e.target.value);
                    }
                  }}
                >
                  <option value="">Select Background</option>
                  {#each defaultBackgrounds as bg}
                    <option value={bg}>{bg}</option>
                  {/each}
                  <option value="__custom__">Custom...</option>
                </select>
              {/if}
            </div>
            
            <div class="form-group">
              <label for="char-align">Alignment</label>
              <select id="char-align" value={char.alignment || ''} on:change={(e) => updateField('alignment', e.target.value)}>
                <option value="">Select Alignment</option>
                {#each alignments as align}
                  <option value={align}>{align}</option>
                {/each}
              </select>
            </div>
          </div>
        </div>
        
        <div class="modal-actions">
          <button class="btn btn-primary" on:click={() => showCharInfoModal = false}>Done</button>
        </div>
      </div>
    </div>
  {/if}
  
  <!-- Magical Effect Modal -->
  {#if showMagicEffectModal}
    <div class="modal-overlay" on:click={closeMagicEffectModal}>
      <div class="modal magic-effect-modal" on:click|stopPropagation>
        <button class="modal-close" on:click={closeMagicEffectModal}>×</button>
        
        <h2>Magical Effect</h2>
        <p class="modal-subtitle">Configure the magical properties of this item</p>
        
        <div class="magic-effect-form">
          <div class="form-row">
            <label>Modifier</label>
            <select bind:value={magicEffectData.modifier}>
              <option value="">— Select —</option>
              {#each ['+5', '+4', '+3', '+2', '+1', '-1', '-2', '-3', '-4', '-5'] as mod}
                <option value={mod}>{mod}</option>
              {/each}
            </select>
          </div>
          
          <div class="form-row">
            <label>Target</label>
            <select bind:value={magicEffectData.target}>
              <option value="">— Select —</option>
              <optgroup label="Abilities">
                {#each magicEffectTargets.filter(t => t.type === 'ability') as target}
                  <option value={target.value}>{target.label}</option>
                {/each}
              </optgroup>
              <optgroup label="Skills">
                {#each magicEffectTargets.filter(t => t.type === 'skill') as target}
                  <option value={target.value}>{target.label}</option>
                {/each}
              </optgroup>
              <optgroup label="Other">
                {#each magicEffectTargets.filter(t => t.type === 'other') as target}
                  <option value={target.value}>{target.label}</option>
                {/each}
              </optgroup>
            </select>
          </div>
          
          {#if magicEffectData.target && magicEffectTargets.find(t => t.value === magicEffectData.target)?.type === 'ability'}
            <div class="form-row">
              <label>Apply To</label>
              <div class="radio-group">
                <label class="radio-label">
                  <input type="radio" bind:group={magicEffectData.applyTo} value="checks" />
                  Checks
                </label>
                <label class="radio-label">
                  <input type="radio" bind:group={magicEffectData.applyTo} value="saves" />
                  Saves
                </label>
                <label class="radio-label">
                  <input type="radio" bind:group={magicEffectData.applyTo} value="both" />
                  Both
                </label>
              </div>
            </div>
          {/if}
          
          <div class="form-row">
            <label>Effect Name</label>
            <input 
              type="text" 
              class="effect-name-input"
              bind:value={magicEffectData.effectName}
              placeholder="e.g., Relentless Endurance"
            />
          </div>
          
          <div class="form-row">
            <label>Effect Description</label>
            <textarea 
              class="effect-description-input"
              bind:value={magicEffectData.effectDescription}
              placeholder="Describe what this effect does..."
              rows="3"
            ></textarea>
            <span class="form-hint">This will appear in Features & Traits when equipped</span>
          </div>
          
          <div class="form-row-inline">
            <div class="form-row half">
              <label>Uses</label>
              <input 
                type="number" 
                min="0" 
                max="99"
                class="free-uses-input"
                bind:value={magicEffectData.effectUses}
              />
              <span class="form-hint">0 = unlimited</span>
            </div>
            
            <div class="form-row half">
              <label>Recharges</label>
              <select bind:value={magicEffectData.effectRechargeOn}>
                <option value="shortRest">Short Rest</option>
                <option value="longRest">Long Rest</option>
                <option value="dawn">At Dawn</option>
                <option value="never">Never</option>
              </select>
            </div>
          </div>
          
          <!-- Spell Granting Section -->
          <div class="form-section-divider"></div>
          
          <div class="form-row">
            <label class="checkbox-label">
              <input type="checkbox" bind:checked={magicEffectData.grantsSpell} />
              Grants a Spell
            </label>
          </div>
          
          {#if magicEffectData.grantsSpell}
            <div class="form-row">
              <label>Spell</label>
              <div class="spell-search-wrapper">
                <input 
                  type="text"
                  class="spell-search-input"
                  bind:value={spellSearchQuery}
                  placeholder="Search for a spell..."
                  on:input={() => {
                    // Clear selection if user is typing a different name
                    if (spellSearchQuery !== magicEffectData.spellName) {
                      magicEffectData.spellId = '';
                      magicEffectData.spellName = '';
                    }
                  }}
                />
                {#if filteredSpellsForItem.length > 0 && spellSearchQuery !== magicEffectData.spellName}
                  <div class="spell-search-results">
                    {#each filteredSpellsForItem as spell}
                      <button 
                        class="spell-search-result"
                        on:click={() => selectSpellForItem(spell)}
                      >
                        <span class="spell-result-name">{spell.name}</span>
                        <span class="spell-result-level">
                          {spell.level === 0 ? 'Cantrip' : `Level ${spell.level}`}
                        </span>
                      </button>
                    {/each}
                  </div>
                {/if}
              </div>
              {#if magicEffectData.spellId}
                <span class="form-hint success">✓ {magicEffectData.spellName} selected</span>
              {/if}
            </div>
            
            <div class="form-row-inline">
              <div class="form-row half">
                <label>Free Uses</label>
                <input 
                  type="number" 
                  min="0" 
                  max="99"
                  class="free-uses-input"
                  bind:value={magicEffectData.freeUses}
                />
                <span class="form-hint">Casts without spell slot</span>
              </div>
              
              <div class="form-row half">
                <label>Recharges</label>
                <select bind:value={magicEffectData.rechargeOn}>
                  <option value="shortRest">Short Rest</option>
                  <option value="longRest">Long Rest</option>
                  <option value="dawn">At Dawn</option>
                  <option value="never">Never</option>
                </select>
              </div>
            </div>
            
            <p class="spell-grant-note">Granted spells are always prepared, don't count against spells known, and can still be cast using spell slots after free uses are exhausted.</p>
          {/if}
        </div>
        
        <div class="modal-actions">
          {#if (magicEffectItemType === 'weapon' ? char.weapons?.[magicEffectItemIndex]?.magicalEffect : magicEffectItemType === 'trinket' ? char.trinkets?.[magicEffectItemIndex]?.magicalEffect : char.equipmentItems?.[magicEffectItemIndex]?.magicalEffect)}
            <button class="btn btn-danger" on:click={removeMagicEffect}>Remove Effect</button>
          {/if}
          <button class="btn btn-secondary" on:click={closeMagicEffectModal}>Cancel</button>
          <button class="btn btn-primary" on:click={saveMagicEffect}>Save</button>
        </div>
      </div>
    </div>
  {/if}
  
  <!-- Spell Overlay -->
  {#if showSpellOverlay && selectedSpell}
    <div class="modal-overlay spell-overlay-bg" on:click={closeSpellOverlay}>
      <div class="spell-overlay-content" on:click|stopPropagation>
        <div class="spell-overlay-header">
          <h2 class="spell-overlay-title">{selectedSpell.name}</h2>
          <button class="modal-close" on:click={closeSpellOverlay}>×</button>
        </div>
        
        <div class="spell-overlay-body">
          <div class="spell-stats-card">
            <div class="spell-stat-row">
              <span class="spell-stat-label">Level & School</span>
              <span class="spell-stat-value">
                {selectedSpell.level === 0 ? 'Cantrip' : `${selectedSpell.level}${selectedSpell.level === 1 ? 'st' : selectedSpell.level === 2 ? 'nd' : selectedSpell.level === 3 ? 'rd' : 'th'}-level`} {selectedSpell.school.toLowerCase()}
              </span>
            </div>
            <div class="spell-stat-row">
              <span class="spell-stat-label">Casting Time</span>
              <span class="spell-stat-value">{selectedSpell.castingTime}</span>
            </div>
            <div class="spell-stat-row">
              <span class="spell-stat-label">Range</span>
              <span class="spell-stat-value">{selectedSpell.range}</span>
            </div>
            <div class="spell-stat-row">
              <span class="spell-stat-label">Components</span>
              <span class="spell-stat-value">{selectedSpell.components.join(', ')}</span>
            </div>
            <div class="spell-stat-row">
              <span class="spell-stat-label">Duration</span>
              <span class="spell-stat-value">{selectedSpell.duration}</span>
            </div>
            <div class="spell-stat-row">
              <span class="spell-stat-label">Classes</span>
              <span class="spell-stat-value">{selectedSpell.classes.join(', ')}</span>
            </div>
          </div>
          
          <div class="spell-description">
            <p>{selectedSpell.description}</p>
            
            {#if selectedSpell.atHigherLevels}
              <p class="spell-higher-levels">
                <strong>At Higher Levels.</strong> {selectedSpell.atHigherLevels}
              </p>
            {/if}
          </div>
        </div>
      </div>
    </div>
  {/if}
{:else}
  <div class="no-character">
    <p>No character selected. Go back to choose or create a character.</p>
    <button class="btn btn-primary" on:click={goBack}>← Back to Characters</button>
  </div>
{/if}

<style>
  .character-sheet {
    padding: 20px 0 60px;
  }
  
  .sheet-header {
    display: flex;
    align-items: flex-start;
    gap: 16px;
    margin-bottom: 20px; }
  /* Dice box - fixed size, content clips if too long */
  .combat-box.dice-box {
    flex: 0 0 auto;
    min-width: 160px;
    padding: 6px 10px;
  }
  
  /* Fixed height area for the pool - prevents box from resizing */
  .dice-pool-area {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    margin-top: 6px;
    min-height: 24px;
  }
  
  /* Formula text clips if too long */
  .pool-formula {
    display: flex;
    align-items: center;
    gap: 1px;
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--color-text);
    overflow: hidden;
    flex: 1;
    min-width: 0;
  }
  
  .pool-die {
    cursor: pointer;
    padding: 1px 2px;
    border-radius: 2px;
    transition: background 0.15s;
    white-space: nowrap;
  }
  
  .pool-die:hover {
    background: rgba(0, 0, 0, 0.1);
    text-decoration: line-through;
  }
  
  .pool-sep {
    color: var(--color-text-muted);
    margin: 0 1px;
  }
  
  .pool-hint {
    font-size: 0.65rem;
    color: var(--color-text-muted);
    font-style: italic;
  }
  
  .pool-actions {
    display: flex;
    gap: 3px;
    flex-shrink: 0;
  }
  
  .pool-roll-btn {
    padding: 3px 10px;
    background: var(--color-accent);
    color: white;
    border: none;
    border-radius: var(--radius-sm);
    font-size: 0.75rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s;
  }
  
  .pool-roll-btn:hover {
    background: var(--color-accent-hover, #6b3a3a);
  }
  
  .pool-clear-btn {
    padding: 3px 6px;
    background: transparent;
    color: var(--color-text-muted);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 0.8rem;
    line-height: 1;
    cursor: pointer;
    transition: all 0.15s;
  }
  
  .pool-clear-btn:hover {
    background: var(--color-bg);
    color: var(--color-text);
  }
  
  /* Advantage/Disadvantage toggles */
  .adv-dis-toggles {
    display: flex;
    gap: 4px;
    margin-top: 6px;
  }
  
  .adv-btn, .dis-btn {
    flex: 1;
    padding: 3px 6px;
    font-size: 0.65rem;
    font-weight: 600;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--color-text-muted);
    cursor: pointer;
    transition: all 0.15s;
  }
  
  .adv-btn:hover {
    border-color: #22c55e;
    color: #22c55e;
  }
  
  .adv-btn.active {
    background: #22c55e;
    border-color: #22c55e;
    color: white;
  }
  
  .dis-btn:hover {
    border-color: #ef4444;
    color: #ef4444;
  }
  
  .dis-btn.active {
    background: #ef4444;
    border-color: #ef4444;
    color: white;
  }

  .back-btn {
    background: none;
    border: none;
    color: var(--color-accent);
    font-size: 0.9rem;
    cursor: pointer;
    padding: 8px 0;
    flex-shrink: 0;
  }
  
  .back-btn:hover {
    text-decoration: underline;
  }
  
  /* Profile Picture */
  .profile-picture-wrapper {
    display: block; /* Show on all screen sizes */
    flex-shrink: 0;
    position: relative;
  }
  
  .profile-picture {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    border: 2px solid var(--color-border);
    padding: 0;
    background: var(--color-bg);
    cursor: pointer;
    position: relative;
    overflow: hidden;
    transition: border-color 0.15s;
  }
  
  .profile-picture:hover {
    border-color: var(--color-accent);
  }
  
  .profile-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 50%;
  }
  
  .profile-edit-icon {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    background: rgba(0, 0, 0, 0.6);
    color: white;
    font-size: 0.7rem;
    padding: 2px 0;
    text-align: center;
    opacity: 0;
    transition: opacity 0.15s;
  }
  
  .profile-picture:hover .profile-edit-icon {
    opacity: 1;
  }
  
  /* Profile menu dropdown */
  .profile-menu {
    position: absolute;
    top: 100%;
    left: 0;
    margin-top: 4px;
    background: white;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    z-index: 200;
    min-width: 120px;
    overflow: hidden;
  }
  
  .profile-menu button {
    display: block;
    width: 100%;
    padding: 8px 12px;
    border: none;
    background: none;
    text-align: left;
    font-size: 0.85rem;
    cursor: pointer;
    color: var(--color-text);
  }
  
  .profile-menu button:hover {
    background: var(--color-bg);
  }
  
  .profile-menu button:not(:last-child) {
    border-bottom: 1px solid var(--color-border);
  }
  
  /* Visibility utility classes */
  .desktop-only {
    display: flex;
  }
  
  .mobile-only {
    display: none;
  }
  
  /* Mobile status bar (shown only on mobile) */
  .mobile-status-bar {
    display: none;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    padding: 4px 6px;
    margin-bottom: 8px;
    background: var(--color-bg-card);
    border-radius: var(--radius-md);
  }
  
  .char-identity {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  
  .char-name-line {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  
  .char-name-display {
    font-family: var(--font-display);
    font-size: 1.5rem;
    font-weight: 600;
    color: var(--color-text);
    white-space: nowrap;
  }
  
  .char-summary-line {
    font-size: 0.85rem;
    color: var(--color-text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  
  .char-summary-line .no-info {
    opacity: 0.6;
    font-style: italic;
  }
  
  .name-input-edit {
    font-family: var(--font-display);
    font-size: 1.1rem;
    font-weight: 600;
    padding: 6px 10px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: white;
    width: 200px;
  }
  
  .char-summary {
    font-size: 0.85rem;
    color: var(--color-text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-left: 8px;
  }
  
  .char-summary .no-info {
    opacity: 0.6;
  }
  
  .edit-info-btn {
    background: none;
    border: none;
    color: var(--color-text-muted);
    cursor: pointer;
    padding: 2px 6px;
    font-size: 1rem;
    opacity: 0.6;
    transition: opacity 0.15s;
    flex-shrink: 0;
  }
  
  .edit-info-btn:hover {
    opacity: 1;
    color: var(--color-accent);
  }
  
  .char-info-edit {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  
  .char-info-edit select,
  .char-info-edit input {
    padding: 6px 10px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 0.85rem;
    background: white;
  }
  
  .char-info-edit select {
    cursor: pointer;
  }
  
  .custom-bg-input {
    width: 120px;
  }
  
  .char-info-edit input {
    width: 120px;
  }
  
  .back-to-list-btn {
    padding: 6px 10px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: var(--color-bg);
    cursor: pointer;
    font-size: 0.85rem;
  }
  
  .back-to-list-btn:hover {
    border-color: var(--color-accent);
    color: var(--color-accent);
  }
  
  .done-edit-btn {
    background: var(--color-accent);
    border: none;
    color: white;
    cursor: pointer;
    padding: 6px 12px;
    font-size: 0.85rem;
    border-radius: var(--radius-sm);
  }
  
  .done-edit-btn:hover {
    background: var(--color-accent-hover);
  }
  
  /* Quick Stats Bar */
  .quick-stats {
    grid-column: span 2;
  }
  
  .quick-stats-grid {
    display: flex;
    gap: 20px;
    align-items: center;
    justify-content: flex-start;
  }
  
  .quick-stat {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  
  .quick-stat label {
    font-size: 0.75rem;
    color: var(--color-text-muted);
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }
  
  .quick-stat .computed {
    font-size: 1.1rem;
    font-weight: 700;
    color: var(--color-accent);
  }
  
  .quick-stat input {
    width: 60px;
    padding: 6px 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 0.9rem;
    text-align: center;
  }
  
  .sheet-tabs {
    display: flex;
    gap: 8px;
    margin-bottom: 20px;
    border-bottom: 1px solid var(--color-border);
    padding-bottom: 8px;
    align-items: center;
    position: relative;
    z-index: 100;
  }
  
  .sheet-tabs > button {
    padding: 8px 16px;
    border: none;
    background: none;
    font-size: 0.9rem;
    color: var(--color-text-muted);
    cursor: pointer;
    border-radius: var(--radius-sm);
    white-space: nowrap;
  }
  
  .sheet-tabs > button.active {
    background: var(--color-accent);
    color: white;
  }
  
  .sheet-tabs > button:hover:not(.active) {
    background: var(--color-bg-card);
  }
  
  /* Tab bar right side - conditions & inspiration */
  .tab-bar-right {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 12px;
  }
  
  /* Dice buttons in combat row */
  .dice-buttons-row {
    display: flex;
    gap: 4px;
  }
  
  .dice-buttons-row button {
    padding: 6px 10px;
    border: 1px solid var(--color-accent);
    background: var(--color-accent);
    border-radius: var(--radius-sm);
    cursor: pointer;
    font-size: 0.75rem;
    font-weight: 600;
    color: white;
    transition: all 0.15s;
  }
  
  .dice-buttons-row button:hover {
    background: var(--color-bg-card);
    color: var(--color-text);
    border-color: var(--color-border);
  }
  
  /* Dice pool preview */
  .dice-pool-preview {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 6px;
    padding: 4px 6px;
    background: rgba(139, 69, 69, 0.1);
    border-radius: var(--radius-sm);
    font-size: 0.7rem;
  }
  
  .pool-text {
    flex: 1;
    font-weight: 500;
    color: var(--color-accent);
  }
  
  .pool-roll-btn {
    padding: 2px 8px;
    background: var(--color-accent);
    color: white;
    border: none;
    border-radius: var(--radius-sm);
    font-size: 0.65rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s;
  }
  
  .pool-roll-btn:hover {
    background: #6b3a3a;
  }
  
  .pool-clear-btn {
    padding: 2px 6px;
    background: transparent;
    color: var(--color-text-muted);
    border: none;
    font-size: 0.9rem;
    cursor: pointer;
    line-height: 1;
  }
  
  .pool-clear-btn:hover {
    color: var(--color-accent);
  }
  
  /* Inspiration wrapper in tab bar */
  .inspiration-wrapper {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }
  
  .inspiration-label {
    font-size: 0.6rem;
    font-weight: 600;
    color: var(--color-text-muted);
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }
  
  .inspiration-star {
    background: none;
    border: none;
    font-size: 2rem;
    color: #ccc;
    cursor: pointer;
    padding: 0;
    line-height: 1;
    transition: all 0.2s ease;
  }
  
  .inspiration-star:hover {
    color: #d4a516;
    transform: scale(1.15);
  }
  
  .inspiration-star.active {
    color: #d4a516;
  }
  
  .tab-content {
    display: grid;
    gap: 16px;
  }
  
  /* Inventory Tab - 2x2 Grid Layout */
  .inventory-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }
  
  .inventory-grid .card {
    min-height: 200px;
    display: flex;
    flex-direction: column;
  }
  
  .inventory-grid .list-items,
  .inventory-grid .magic-items-list {
    flex: 1;
    overflow-y: auto;
    max-height: 500px; /* Allow more space for magic items with remove buttons */
  }
  
  .inventory-grid .add-btn {
    margin-top: auto;
  }
  
  .card {
    background: var(--color-bg-card);
    border-radius: var(--radius-md);
    padding: 12px;
  }
  
  .card h3 {
    font-family: var(--font-display);
    font-size: 0.95rem;
    margin-bottom: 10px;
    color: var(--color-accent);
  }
  
  .card h4 {
    font-size: 0.85rem;
    margin: 12px 0 6px;
  }
  
  /* Number inputs - hide spinners completely */
  input[type="number"] {
    -moz-appearance: textfield;
    appearance: textfield;
  }
  
  input[type="number"]::-webkit-inner-spin-button,
  input[type="number"]::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
    display: none;
  }
  
  .computed {
    font-size: 1rem;
    font-weight: 600;
  }
  
  /* Combat Stats Row */
  .combat-stats-row {
    display: flex;
    gap: 6px;
    grid-column: span 2;
    flex-wrap: wrap;
    position: relative;
    z-index: 1;
  }
  
/* AC Shield */
.ac-shield {
  width: 100px;
  align-self: stretch;
  margin-top: -5px;
  margin-bottom: 0px;
  margin-right: 0px; /* Adjust this to control spacing to the right box */
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
  border: none;
  border-radius: 0;
  filter: drop-shadow(0 0 0.5px #B9ADA0);
}

.ac-shield::before {
  content: '';
  position: absolute;
  inset: 0;
  background-color: var(--color-bg-card);
  -webkit-mask-image: url('/shapes/shield.svg');
  mask-image: url('/shapes/shield.svg');
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  -webkit-mask-position: center;
  mask-position: center;
  z-index: -1;
}
  .ac-shield .ac-label {
    font-size: 0.85rem;
    font-weight: 700;
    color: var(--color-text-muted);
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
  
  .ac-shield.has-magic-bonus .ac-value-display {
    color: #f59e0b;
  }
  
.ac-shield .ac-value {
  width: 40px;
  border: none;
  background: transparent;
  font-size: 1.6rem;
  font-weight: 650;
  text-align: center;
  color: var(--color-text);
  -moz-appearance: textfield;
  transform: translateX(-1px); /* Nudge left - adjust as needed */
}

.ac-shield .ac-value-display {
  font-size: 1.6rem;
  font-weight: 650;
  text-align: center;
  color: var(--color-text);
  transform: translateX(-1px);
}
  
  .ac-shield .ac-value::-webkit-outer-spin-button,
  .ac-shield .ac-value::-webkit-inner-spin-button {
    -webkit-appearance: none;
  }
  
  .ac-shield .ac-value:focus {
    outline: none;
  }
  /* Combat Stats Group - contains HP, HD, Death Saves, Prof, Speed */
.combat-stats-group {
  display: flex;
  gap: 6px;
  background: var(--color-bg-card);
  border-radius: var(--radius-md);
  padding: 8px;
  flex: 1;
}

/* Combat boxes inside the group have subtle inner styling */
.combat-stats-group .combat-box {
  background: var(--color-bg);
  border: 1px solid var(--color-border);
}

/* ============================================
   COMBAT STAT BOX WIDTHS (Desktop)
   Adjust these flex values to change relative widths
   Format: flex: grow shrink basis
   ============================================ */

/* Prof and Speed boxes - WIDER */
.combat-stats-group .prof-box,
.combat-stats-group .speed-box {
  flex: 0 1 75px; /* PROF/SPEED WIDTH: increase to widen, decrease to narrow */
  min-width: 60px; /* PROF/SPEED MIN: minimum width before shrinking */
}

/* HP box - NARROWER to compensate */
.combat-stats-group .hp-box {
  flex: 1 1 80px; /* HP WIDTH: decrease to narrow, increase to widen */
}

/* HD and Death boxes - NARROWER to compensate */
.combat-stats-group .hd-box,
.combat-stats-group .death-box {
  flex: 1 1 70px; /* HD/DEATH WIDTH: decrease to narrow, increase to widen */
}
/* All combat boxes - uniform styling */
.combat-box {
    flex: 1 1 60px;
    min-width: 55px;
    background: var(--color-bg-card);
    border-radius: var(--radius-md);
    padding: 6px 6px;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }
  
  
  .combat-box.hp-box {
    flex: 1 1 80px; /* HP WIDTH (alternate selector) - should match above */
    min-width: 75px; /* HP MIN WIDTH */
  }
  
  .combat-box.dice-box {
    flex: 0 0 auto;
    min-width: auto;
    padding: 6px 10px;
  }
  
  .combat-box label {
    display: block;
    font-size: 0.65rem;
    font-weight: 600;
    color: var(--color-text-muted);
    margin-bottom: 4px;
    text-transform: uppercase;
    letter-spacing: 0.6px;
  }
  
  .combat-box.dice-box label {
    margin-bottom: 6px;
  }
  
  .combat-box input {
    width: 100%;
    max-width: 50px;
    margin: 0 auto;
    padding: 0 4px;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    font-size: 1.2rem;
    font-weight: 700;
    text-align: center;
    background: transparent;
  }
  
  .combat-box input:focus {
    border-color: var(--color-accent);
    background: white;
    outline: none;
  }
  
  .hp-box .hp-display {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    position: relative;
  }
  
  /* ============================================
     HP/HD/DEATH SAVES VALUE SPACING (Desktop)
     These control the gaps between elements
     ============================================ */
  .hp-values, .hd-values {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px; /* DESKTOP: HP/HD value spacing (current / max) */
  }
  
  .death-values {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px; /* DESKTOP: Death saves group spacing (✓0 and ✗0 groups) */
  }
  
  .death-group {
    display: flex;
    align-items: center;
    gap: 2px; /* DESKTOP: Death saves symbol spacing (✓/✗ and number) */
  }
  
  .hp-display .hp-current,
  .hp-display .hp-max {
    width: 36px;
    padding: 6px 2px;
    font-size: 1.1rem;
    font-weight: 600;
    max-width: 36px;
    color: var(--color-text);
  }
  
  .hp-display .hp-separator {
    font-size: 1rem;
    color: var(--color-text-muted);
    font-weight: 600;
  }
  
  /* Max value display (non-editable state) */
  .hp-max-display,
  .hd-max-display {
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--color-text);
    min-width: 20px;
    text-align: center;
  }
  
  /* Edit max button (pencil) - small and subtle */
  .edit-max-btn {
    background: none;
    border: none;
    color: var(--color-text-muted);
    font-size: 0.6rem;
    cursor: pointer;
    padding: 2px;
    opacity: 0.3;
    transition: opacity 0.15s;
  }
  
  .edit-max-btn:hover {
    opacity: 1;
    color: var(--color-accent);
  }
  
  /* Stat input styles - transparent (for static values like AC, HP max) */
  .stat-transparent {
    background: transparent !important;
    border-color: transparent !important;
  }
  
  .stat-transparent:focus {
    background: white !important;
    border-color: var(--color-accent) !important;
  }
  
  /* Stat input styles - white (for current/mutable values like HP current, death saves) */
  .stat-white {
    background: white !important;
    border-color: var(--color-border) !important;
  }
  
  .single-value {
    display: flex;
    align-items: center;
    justify-content: center;
  }
  
  .single-value .computed-large {
    font-size: 1.2rem;
    font-weight: 700;
    color: var(--color-accent);
  }
  
  .single-value input {
    width: 50px;
    padding: 6px 4px;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    font-size: 1rem;
    font-weight: 600;
    text-align: center;
    background: transparent;
  }

  .speed-box .single-value input {
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--color-text);
    padding: 2px 4px;
  }
  
  .prof-box .single-value .computed-large {
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--color-text);
  }
  
  .single-value input:focus {
    border-color: var(--color-accent);
    background: white;
    outline: none;
  }
  
  .hd-display {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    position: relative;
  }
  
  .hd-display input {
    width: 36px;
    padding: 6px 2px;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    font-size: 1.1rem;
    font-weight: 600;
    text-align: center;
    background: transparent;
    color: var(--color-text);
  }
  
  .hd-display input:focus {
    border-color: var(--color-accent);
    background: white;
    outline: none;
  }
  
  .hd-display .hd-separator {
    color: var(--color-text-muted);
    font-size: 1rem;
    font-weight: 600;
  }
  
.death-display {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  position: relative;
}
  
  .death-display .death-label {
    font-size: 0.85rem;
    width: 14px;
  }
  
  .death-display input {
    width: 28px;
    padding: 5px 2px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 1.1rem;
    font-weight: 600;
    text-align: center;
    background: white;
    color: var(--color-text);
  }
  
/* Ability Scores and Saves Row */
.abilities-saves-row {
  grid-column: span 2;
  display: flex;
  gap: 12px;
}

.abilities-saves-row .ability-scores {
  flex: 2;
}

.abilities-saves-row .saving-throws {
  flex: 1;
  min-width: 140px;
}

.attr-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 8px;
}

.attr-box {
  text-align: center;
  padding: 5px 4px; /* Increased vertical padding for taller boxes */
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
}

.attr-name {
  display: block;
  font-size: 0.75rem; /* Ability score label size - adjust here */
  font-weight: 700;
  color: var(--color-accent);
  letter-spacing: 0.5px;
  margin-bottom: 6px;
}

.attr-mod {
  display: block;
  font-size: 1.1rem; /* Match HP box value size */
  font-weight: 600; /* Match HP box value weight */
  color: var(--color-text);
  line-height: 1;
  margin-bottom: 6px;
  margin-left: -2px; /* ABILITY MODIFIER NUDGE LEFT - adjust to shift modifier position */
}

.attr-score {
  width: 28px;
  text-align: center;
  font-size: 0.8rem; /* Ability score number size - adjust here */
  font-weight: 500;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  padding: 2px 2px;
  background: transparent;
  margin: 0 auto;
  display: block;
  color: var(--color-text-muted);
}

.attr-score:focus {
  border-color: var(--color-accent);
  background: white;
  outline: none;
  color: var(--color-text);
}

/* Saving Throws */
.saves-list {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.save-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border);
  background: var(--color-bg);
}

.save-mod {
  font-weight: 500;
  font-size: 0.95rem;
  color: var(--color-text);
  min-width: 24px;
}

.save-mod.has-magic-bonus,
.skill-mod.has-magic-bonus {
  color: #f59e0b;
}

.save-name {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-text-muted);
}

/* Mobile Combined Abilities + Saves - hidden by default */
.abilities-saves-mobile {
  display: none;
}

.combined-stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.combined-stat-box {
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  padding: 8px;
  text-align: center;
}

.combined-stat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--color-border);
}

.combined-stat-name {
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--color-accent);
  letter-spacing: 0.5px;
}

.combined-stat-mod {
  font-size: 1.1rem; /* Match HP box value size */
  font-weight: 600; /* Match HP box value weight */
  color: var(--color-text);
  line-height: 1;
}

.combined-stat-body {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}

.combined-stat-score {
  width: 32px;
  text-align: center;
  font-size: 0.85rem;
  font-weight: 600;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  padding: 4px 2px;
  background: white;
  color: var(--color-text);
}

.combined-stat-score:focus {
  border-color: var(--color-accent);
  outline: none;
}

.combined-save-section {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  background: var(--color-bg-card);
  border-radius: var(--radius-sm);
}

.prof-dot-small {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 2px solid var(--color-border);
  background: transparent;
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
}

.prof-dot-small.proficient {
  background: var(--color-accent);
  border-color: var(--color-accent);
}

.combined-save-value {
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--color-text);
  line-height: 1;
}

.combined-save-value.proficient {
  color: var(--color-accent);
}

.combined-save-label {
  font-size: 0.5rem;
  font-weight: 600;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.3px;
}
  
  /* Skills + Features Row */
  .skills-features-row {
    display: flex;
    gap: 12px;
    grid-column: span 2;
  }
  
  .skills-profs-column {
    display: flex;
    flex-direction: column;
    gap: 12px;
    flex: 1;
    min-width: 180px;
  }
  
  .skills-profs-column .skills {
    flex: 0 0 auto;
  }
  
  .skills-profs-column .proficiencies {
    flex: 1;
    display: flex;
    flex-direction: column;
  }
  
  /* Proficiency Bubbles */
  .prof-section {
    margin-bottom: 10px;
  }
  
  .prof-section:last-child {
    margin-bottom: 0;
  }
  
  .prof-section-label {
    display: block;
    font-size: 0.7rem;
    font-weight: 600;
    color: var(--color-text-muted);
    text-transform: uppercase;
    letter-spacing: 0.3px;
    margin-bottom: 6px;
  }
  
  .prof-bubbles {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }
  
  .prof-bubble {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 10px;
    background: #f4f0e8; /* Match Feature/Trait background color */
    border: 1px solid var(--color-border);
    border-radius: 20px;
    font-size: 0.8rem; /* Match feature-description font size */
    color: var(--color-text-muted); /* Match feature-description color */
    line-height: 1.4; /* Match feature-description line-height */
  }
  
  .prof-bubble.auto {
    background: #f4f0e8; /* Match Feature/Trait background color */
  }
  
  .prof-bubble.manual {
    background: #f4f0e8; /* Match Feature/Trait background color */
  }
  
  .prof-remove {
    background: none;
    border: none;
    padding: 0;
    margin: 0 -4px 0 2px;
    font-size: 1rem;
    line-height: 1;
    color: var(--color-text-muted);
    cursor: pointer;
    opacity: 0.6;
    transition: opacity 0.15s;
  }
  
  .prof-remove:hover {
    opacity: 1;
    color: #ef4444;
  }
  
  .prof-input-wrapper {
    display: inline-flex;
  }
  
  .prof-input {
    padding: 4px 10px;
    border: 1px solid var(--color-accent);
    border-radius: 20px;
    font-size: 0.8rem;
    min-width: 140px;
    background: white;
    outline: none;
  }
  
  .prof-input:focus {
    border-color: var(--color-accent);
    box-shadow: 0 0 0 2px rgba(139, 92, 246, 0.1);
  }
  
  .prof-add-btn {
    padding: 4px 12px;
    background: transparent;
    border: 1px dashed var(--color-border);
    border-radius: 20px;
    font-size: 0.8rem;
    color: var(--color-text-muted);
    cursor: pointer;
    transition: all 0.15s;
  }
  
  .prof-add-btn:hover {
    border-color: var(--color-accent);
    color: var(--color-accent);
    background: rgba(139, 92, 246, 0.05);
  }
  
  .skills-features-row .features {
    flex: 3;
    min-width: 0;
    overflow: hidden;
  }
  
  /* Equipment Section (Full Width) */
  .equipment-section {
    grid-column: span 2;
    width: 100%;
  }
  
  .equipment-section .equipment {
    width: 100%;
  }
  
  /* Trinkets + Spell Slots Row */
  .trinkets-spells-row {
    display: flex;
    gap: 12px;
    grid-column: span 2;
    width: 100%;
  }
  
  .trinkets-spells-row .trinkets {
    flex: 1 1 auto; /* TRINKETS BOX WIDTH - takes remaining space after spellcasting */
    min-width: 0;
  }
  
  .trinkets-spells-row .spellcasting-box {
    flex: 0 0 auto; /* SPELLCASTING BOX WIDTH - fixed width */
    width: 220px; /* SPELLCASTING WIDTH - adjust to make narrower/wider */
    min-width: 180px;
    max-width: 250px;
  }
  
  /* Legacy: Equipment + Spell Slots Row (for backwards compatibility) */
  .equipment-spells-row {
    display: flex;
    gap: 12px;
    grid-column: span 2;
  }
  
  .equipment-spells-row .equipment {
    flex: 1 1 75%; /* EQUIPMENT BOX WIDTH - takes 75% of available space */
    min-width: 0;
  }
  
  .equipment-spells-row .spellcasting-box {
    flex: 0 0 22%; /* SPELLCASTING BOX WIDTH - takes ~22% of available space */
    min-width: 180px; /* Minimum width to fit spell slots */
    max-width: 220px; /* SPELLCASTING MAX WIDTH - adjust to make narrower/wider */
  }
  
  /* Equipment List */
  .equipment-list {
    display: flex;
    flex-direction: column;
    gap: 1px;
    margin-bottom: 12px;
  }
  
  .equipment-item {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  
  .equipment-input {
    flex: 1;
    border: none;
    border-bottom: 1px solid transparent;
    background: transparent;
    font-size: 0.85rem;
    padding: 4px 2px;
  }
  
  .equipment-input:focus {
    border-bottom-color: var(--color-accent);
    outline: none;
  }
  
  .remove-btn-subtle {
    background: none;
    border: none;
    color: var(--color-text-muted);
    opacity: 0;
    cursor: pointer;
    font-size: 1rem;
    padding: 0 4px;
    transition: opacity 0.15s;
  }
  
  .equipment-item:hover .remove-btn-subtle {
    opacity: 0.6;
  }
  
  .remove-btn-subtle:hover {
    opacity: 1 !important;
    color: var(--color-accent);
  }
  
  .add-btn-inline {
    background: none;
    border: none;
    color: var(--color-text-muted);
    padding: 4px 0;
    font-size: 0.75rem;
    cursor: pointer;
    text-align: left;
    transition: color 0.15s;
  }
  
  .add-btn-inline:hover {
    color: var(--color-accent);
  }
  
  /* Equipment Header with inline coins */
  .equipment-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
  }
  
  .equipment-header h3 {
    margin-bottom: 0;
  }
  
  .coin-row {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  
  .coin-inline {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  
  .coin-dot {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  
  .coin-dot.cp { background: linear-gradient(135deg, #cd7f32 0%, #8b4513 100%); }
  .coin-dot.sp { background: linear-gradient(135deg, #d4d4d4 0%, #a8a8a8 100%); }
  .coin-dot.gp { background: linear-gradient(135deg, #ffd700 0%, #daa520 100%); }
  .coin-dot.pp { background: linear-gradient(135deg, #e8e8e8 0%, #b8b8b8 100%); }
  
  .coin-inline input {
    width: 36px;
    padding: 2px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 0.7rem; /* COIN INPUT FONT SIZE - same across all viewports */
    text-align: center;
    background: transparent;
    -moz-appearance: textfield;
  }
  
  .coin-inline input::-webkit-outer-spin-button,
  .coin-inline input::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  
  .coin-inline input:focus {
    background: white;
    outline: none;
    border-color: var(--color-accent);
  }
  
  /* Spellcasting Box */
  .spellcasting-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }
  
  .spellcasting-header h3 {
    margin-bottom: 0;
  }
  
  .spellcasting-header .edit-btn,
  .spellcasting-header .save-btn-sm {
    padding: 2px 6px;
    font-size: 0.75rem;
  }
  
  .spell-stats-row {
    display: flex;
    flex-wrap: nowrap; /* SPELLCASTING BOXES - always on same line, boxes shrink to fit */
    gap: 6px;
    margin-bottom: 12px;
  }
  
  .spell-stat-box {
    flex: 1 1 0;
    min-width: 0; /* Allow shrinking below content size */
    text-align: center;
    padding: 4px 2px;
    background: var(--color-bg);
    border-radius: var(--radius-md);
    border: 1px solid var(--color-border);
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    overflow: hidden;
  }
  
  .spell-stat-box .spell-stat-label {
    display: block;
    font-size: 0.55rem;
    font-weight: 600;
    color: var(--color-text-muted);
    text-transform: uppercase;
    letter-spacing: 0.3px;
    margin-bottom: 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    text-align: center;
  }
  
  .spell-stat-value {
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--color-text);
    text-align: center;
    padding: 2px 0;
  }
  
  .spell-stat-value.has-magic-bonus {
    color: #f59e0b;
  }
  
  .spell-stat-value-mobile {
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--color-text);
    display: block;
    padding: 6px 0;
  }
  
  .spell-stat-value-mobile.has-magic-bonus {
    color: #f59e0b;
  }
  
  .spell-stat-input {
    width: 100%;
    max-width: 40px;
    margin: 0 auto;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    background: transparent;
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--color-text);
    text-align: center;
    padding: 2px 0;
    -moz-appearance: textfield;
  }
  
  .spell-stat-input::-webkit-outer-spin-button,
  .spell-stat-input::-webkit-inner-spin-button {
    -webkit-appearance: none;
  }
  
  .spell-stat-input:focus {
    outline: none;
    border-color: var(--color-accent);
    background: white;
  }
  
  .spell-stat-input::placeholder {
    color: var(--color-text-muted);
    font-weight: 400;
  }
  
  /* Spell Slots Container */
  .slots-container {
    border-top: 1px solid var(--color-border);
    padding-top: 10px;
  }
  
  .slots-title {
    display: block;
    font-size: 0.6rem;
    font-weight: 600;
    color: var(--color-text-muted);
    text-transform: uppercase;
    letter-spacing: 0.3px;
    margin-bottom: 8px;
  }
  
  .slots-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(18px, 1fr));
    gap: 2px;
  }
  
  .slot-cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    padding: 3px 1px;
    border-radius: var(--radius-sm);
    transition: background 0.15s;
  }
  
  .slot-cell.inactive {
    display: none;
  }
  
  .slot-num {
    font-size: 0.7rem;
    font-weight: 700;
    color: var(--color-accent);
  }
  
  .slot-dots {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  
  .slot-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 2px solid var(--color-accent);
    background: transparent;
    cursor: pointer;
    padding: 0;
    transition: all 0.15s;
    box-shadow: 0 1px 2px rgba(0,0,0,0.1);
  }
  
  .slot-dot:hover {
    border-color: var(--color-accent);
    transform: scale(1.15);
    box-shadow: 0 0 6px rgba(139, 69, 69, 0.4);
  }
  
  .slot-dot.filled {
    background: var(--color-accent);
    border-color: var(--color-accent);
    box-shadow: 0 1px 3px rgba(139, 69, 69, 0.4);
  }
  
  /* Conditions */
  .conditions-wrapper {
    position: relative;
    display: flex;
    align-items: center;
    gap: 6px;
    z-index: 50;
  }
  
  .conditions-toggle {
    background: none;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    padding: 4px 8px;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--color-text-muted);
  }
  
  .conditions-toggle:hover {
    background: var(--color-bg-card);
  }
  
  .conditions-count {
    background: var(--color-accent);
    color: white;
    font-size: 0.65rem;
    font-weight: 600;
    padding: 1px 5px;
    border-radius: 10px;
  }
  
  .conditions-text {
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }
  
  .active-conditions {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  
  .condition-badge-wrapper {
    position: relative;
  }
  
  .condition-badge {
    position: relative;
    cursor: pointer;
    transition: transform 0.15s;
    padding: 0;
    background: none;
    border: none;
  }
  
  .condition-badge:hover {
    transform: scale(1.1);
  }
  
  .condition-badge-icon {
    width: 28px;
    height: 28px;
    object-fit: contain;
  }
  
  .condition-remove {
    position: absolute;
    top: -6px;
    right: -8px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: #374151;
    color: white;
    border: none;
    font-size: 10px;
    line-height: 1;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transition: opacity 0.15s;
    padding: 0;
  }
  
  .condition-badge:hover .condition-remove {
    opacity: 1;
  }
  
  .condition-remove:hover {
    background: #1f2937;
  }
  
  .condition-tooltip {
    position: absolute;
    top: 100%;
    left: 50%;
    transform: translateX(-50%);
    background: #1f2937;
    color: white;
    padding: 8px 10px;
    border-radius: 6px;
    font-size: 0.75rem;
    line-height: 1.4;
    width: 220px;
    opacity: 0;
    visibility: hidden;
    transition: opacity 0.2s, visibility 0.2s;
    z-index: 1000;
    pointer-events: none;
    margin-top: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
  }
  
  .condition-tooltip::after {
    content: '';
    position: absolute;
    bottom: 100%;
    left: 50%;
    transform: translateX(-50%);
    border: 6px solid transparent;
    border-bottom-color: #1f2937;
  }
  
  .condition-badge:hover .condition-tooltip {
    opacity: 1;
    visibility: visible;
  }
  
  .condition-tooltip strong {
    display: block;
    margin-bottom: 4px;
    font-size: 0.8rem;
  }
  
  .condition-tooltip p {
    margin: 0;
    color: #d1d5db;
  }
  
  .conditions-menu {
    position: absolute;
    top: 100%;
    right: 0;
    margin-top: 8px;
    background: white;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    z-index: 1000;
    min-width: 280px;
  }
  
  .conditions-menu-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 12px;
    border-bottom: 1px solid var(--color-border);
    font-weight: 600;
    font-size: 0.85rem;
  }
  
  .conditions-menu-header .close-btn {
    background: none;
    border: none;
    font-size: 1.2rem;
    color: var(--color-text-muted);
    cursor: pointer;
  }
  
  .conditions-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 4px;
    padding: 8px;
  }
  
  .condition-option {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 8px;
    border: 2px solid #d1d5db;
    border-radius: var(--radius-sm);
    background: white;
    cursor: pointer;
    transition: all 0.15s;
    position: relative;
  }
  
  .condition-option:hover {
    background: var(--color-bg-card);
    border-color: #9ca3af;
  }
  
  .condition-option.active {
    border-color: #374151;
    background: #f9fafb;
  }
  
  .condition-option.active::after {
    content: '✓';
    position: absolute;
    right: 6px;
    font-size: 0.75rem;
    font-weight: 700;
    color: #374151;
  }
  
  .condition-option .cond-icon {
    width: 20px;
    height: 20px;
    object-fit: contain;
    flex-shrink: 0;
  }
  

  .cond-name {
    font-size: 0.75rem;
    font-weight: 500;
    color: var(--color-text);
  }
  
  .condition-option.active .cond-name {
    font-weight: 600;
  }
  
  /* Mobile Conditions Overlay */
  .conditions-overlay {
    display: none;
  }
  
  .conditions-overlay-content {
    background: white;
    border-radius: var(--radius-md);
    padding: 16px;
    position: relative;
    width: 90%;
    max-width: 320px;
    max-height: 80vh;
    overflow-y: auto;
  }
  
  .conditions-overlay-content h3 {
    margin: 0 0 12px;
    font-family: var(--font-display);
    font-size: 1.1rem;
    color: var(--color-accent);
    text-align: center;
  }
  
  .conditions-overlay-close {
    position: absolute;
    top: 8px;
    right: 8px;
    background: none;
    border: none;
    font-size: 1.5rem;
    color: var(--color-text-muted);
    cursor: pointer;
    padding: 4px 8px;
    line-height: 1;
  }
  
  .conditions-overlay-close:hover {
    color: var(--color-accent);
  }
  
  .conditions-overlay .conditions-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 6px;
    padding: 0;
  }

  /* Skills */
  .skills-list {
    display: grid;
    gap: 2px;
  }
  
  .skill-row {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 3px 6px;
    border-radius: var(--radius-sm);
  }
  
  .prof-dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: 2px solid var(--color-text-muted);
    background: transparent;
    cursor: pointer;
    padding: 0;
    flex-shrink: 0;
  }
  
  .prof-dot.proficient {
    background: var(--color-text);
    border-color: var(--color-text);
  }
  
  .prof-dot.expert {
    background: var(--color-accent);
    border-color: var(--color-accent);
  }
  
  .skill-mod {
    min-width: 26px;
    font-weight: 600;
    font-size: 0.85rem;
  }
  
  .skill-name {
    flex: 1;
    font-size: 0.8rem;
  }
  
  .skill-attr {
    font-size: 0.65rem;
    color: var(--color-text-muted);
  }
  
  /* Dice Roller */
  .dice-roller .dice-buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  
  .dice-buttons button {
    flex: 1;
    min-width: 40px;
    padding: 8px 4px;
    background: var(--color-accent);
    color: white;
    border: none;
    border-radius: var(--radius-sm);
    cursor: pointer;
    font-size: 0.75rem;
    font-weight: 600;
  }
  
  .dice-buttons button:hover {
    background: var(--color-accent-hover);
  }
  
  
  /* Dice Overlay - Simple Clean Display */
  .dice-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.85);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    cursor: pointer;
  }
  
  .dice-display {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 24px;
  }
  
  .dice-row {
    display: flex;
    gap: 16px;
  }
  
  /* Individual die */
  .die {
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
    color: white;
    text-shadow: 1px 1px 3px rgba(0,0,0,0.5);
    box-shadow: 
      0 4px 12px rgba(0,0,0,0.4),
      inset 0 2px 4px rgba(255,255,255,0.2),
      inset 0 -2px 4px rgba(0,0,0,0.2);
  }
  
  .die-value {
    font-size: 1.6rem;
  }
  
  /* Rolling animation */
  .die.rolling {
    animation: dieShake 0.1s ease-in-out infinite;
  }
  
  @keyframes dieShake {
    0%, 100% { transform: rotate(-5deg) scale(1); }
    50% { transform: rotate(5deg) scale(1.05); }
  }
  
  /* Landed animation */
  .die.landed {
    animation: dieLand 0.3s ease-out forwards;
  }
  
  @keyframes dieLand {
    0% { transform: scale(1.1); }
    50% { transform: scale(0.95); }
    100% { transform: scale(1); }
  }
  
  /* Die colors and shapes */
  .die.d20 {
    width: 60px;
    height: 60px;
    background: linear-gradient(135deg, #ef4444 0%, #b91c1c 100%);
    border-radius: 8px;
  }
  
  .die.d12 {
    width: 58px;
    height: 58px;
    background: linear-gradient(135deg, #a855f7 0%, #7c3aed 100%);
    border-radius: 8px;
  }
  
  .die.d10 {
    width: 55px;
    height: 55px;
    background: linear-gradient(135deg, #22d3ee 0%, #0891b2 100%);
    border-radius: 8px;
  }
  
  .die.d8 {
    width: 52px;
    height: 52px;
    background: linear-gradient(135deg, #34d399 0%, #10b981 100%);
    border-radius: 8px;
  }
  
  .die.d6 {
    width: 50px;
    height: 50px;
    background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%);
    border-radius: 8px;
  }
  
  .die.d4 {
    width: 48px;
    height: 48px;
    background: linear-gradient(135deg, #f472b6 0%, #ec4899 100%);
    border-radius: 8px;
  }
  
  /* Results display */
  .dice-results {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    opacity: 0;
    transform: translateY(20px) scale(0.9);
    transition: all 0.4s ease-out;
  }
  
  .dice-results.show {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  
  .result-modifier {
    font-size: 1.2rem;
    color: rgba(255,255,255,0.7);
    font-weight: 500;
  }
  
  .result-total {
    font-size: 4rem;
    font-weight: 800;
    color: white;
    line-height: 1;
    text-shadow: 0 4px 20px rgba(0,0,0,0.5);
  }
  
  .result-expression {
    font-size: 0.9rem;
    color: rgba(255,255,255,0.5);
    margin-top: 4px;
  }

  /* Weapons Table - Feature-like row styling */
  .weapons-table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0 6px;
    font-size: 0.85rem;
    overflow: visible;
  }
  
  /* Allow tooltip to escape card boundaries */
  .weapons.card {
    overflow: visible !important;
  }
  
  .weapons-table th {
    padding: 6px 10px;
    text-align: left;
    font-weight: 600;
    color: var(--color-text-muted);
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.3px;
    position: relative;
  }
  
  .weapons-table th.text-center {
    text-align: center;
  }
  
  .weapons-table th.equip-col {
    width: 50px;
    text-align: center;
  }
  
  /* Resizable column headers */
  th.resizable {
    position: relative;
    user-select: none;
  }
  
  .resize-handle {
    position: absolute;
    right: 0;
    top: 0;
    bottom: 0;
    width: 6px;
    cursor: col-resize;
    background: transparent;
    z-index: 10;
  }
  
  .resize-handle:hover {
    background: var(--color-accent);
    opacity: 0.3;
  }
  
  .resize-handle:active {
    background: var(--color-accent);
    opacity: 0.5;
  }
  
  /* Global style applied to body during column resize */
  :global(body.col-resizing) {
    cursor: col-resize !important;
    user-select: none !important;
  }
  
  :global(body.col-resizing *) {
    cursor: col-resize !important;
  }
  
  .weapon-row {
    background: var(--color-bg);
  }
  
  .weapon-row td {
    padding: 2px 10px;
    border-top: 1px solid transparent;
    border-bottom: 1px solid transparent;
  }
  
  .weapon-row td:first-child {
    border-left: 3px solid var(--color-accent);
    border-radius: 0;
  }
  
  .weapon-row td:last-child {
    border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  }
  
  .weapon-row.editing {
    background: white;
  }
  
  .weapon-row.editing td {
    border-top: 1px solid var(--color-border);
    border-bottom: 1px solid var(--color-border);
  }
  
  .weapon-row.editing td:first-child {
    border-left: 3px solid var(--color-accent);
  }
  
  .weapon-row.editing td:last-child {
    border-right: 1px solid var(--color-border);
  }
  
  .weapon-row.not-proficient {
    background: rgba(234, 179, 8, 0.1);
  }
  
  .weapon-row.not-proficient td:first-child {
    border-left: 3px solid #eab308;
  }
  
  .weapon-name {
    font-weight: 600;
    font-size: 0.9rem;
    color: var(--color-accent);
    display: flex;
    align-items: center;
    gap: 6px;
  }
  
  .weapon-cell-text {
    display: block;
    color: var(--color-text);
  }
  
  /* ATK value with tooltip */
  .atk-cell {
    overflow: visible;
    position: relative;
  }
  
  .atk-value {
    position: relative;
    cursor: default;
    display: inline-block;
  }
  
  .atk-value.has-formula {
    cursor: help;
    border-bottom: 1px dotted var(--color-text-muted);
  }
  
  .atk-tooltip {
    position: absolute;
    bottom: 100%;
    left: 50%;
    transform: translateX(-50%);
    background: #1f2937;
    color: white;
    padding: 6px 10px;
    border-radius: 6px;
    font-size: 0.75rem;
    font-weight: 500;
    white-space: nowrap;
    opacity: 0;
    visibility: hidden;
    transition: opacity 0.15s, visibility 0.15s;
    z-index: 1000;
    margin-bottom: 6px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    pointer-events: none;
  }
  
  .atk-tooltip::after {
    content: '';
    position: absolute;
    top: 100%;
    left: 50%;
    transform: translateX(-50%);
    border: 5px solid transparent;
    border-top-color: #1f2937;
  }
  
  .atk-value:hover .atk-tooltip {
    opacity: 1;
    visibility: visible;
  }
  
  .weapon-notes-text {
    color: var(--color-text-muted);
    font-size: 0.8rem;
    font-style: italic;
  }
  
  .weapon-notes-text.has-magic-notes {
    color: var(--color-accent); /* Accent color to indicate magic effect */
  }
  
  .weapon-input {
    width: 100%;
    padding: 6px 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: white;
    font-size: 0.85rem;
  }
  
  .weapon-input:focus {
    border-color: var(--color-accent);
    outline: none;
  }
  
  .weapon-input-sm {
    width: 50px;
  }
  
  .weapon-input-md {
    width: 131px; /* WEAPON DAMAGE INPUT WIDTH - 25% wider than original 105px */
  }
  
  .weapon-input-range {
    width: 68px;
  }
  
  .text-center {
    text-align: center;
  }
  
  .text-center .weapon-input {
    text-align: center;
    margin: 0 auto;
    display: block;
  }
  
  .text-center .weapon-cell-text {
    text-align: center;
  }
  
  .weapon-actions-cell {
    white-space: nowrap;
    width: 75px; /* <-- ACTION COLUMN WIDTH: adjust if icons don't fit */
  }
  
  .weapon-actions-cell button,
  .equipment-actions-cell button {
    display: inline-flex;
    vertical-align: middle;
  }
  
  .weapon-name-cell {
    min-width: 120px;
  }
  
  .weapon-damage-cell {
    min-width: 110px;
  }
  
  .weapon-range-cell {
    min-width: 75px;
  }
  
  /* Weapons mobile view - hidden by default */
  .weapons-mobile {
    display: none;
  }
  
  .weapon-mobile-item {
    display: flex;
    align-items: center;
    gap: 6px; /* <-- ROW ITEM SPACING: adjust gap between all row elements */
    padding: 10px 12px;
    background: var(--color-bg);
    border-left: 3px solid var(--color-accent);
    margin-bottom: 6px;
    border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  }
  
  .weapon-mobile-item.equipped {
    background: rgba(139, 92, 42, 0.1);
  }
  
  .weapon-mobile-item.not-proficient {
    background: rgba(234, 179, 8, 0.15);
    border-left-color: #eab308;
  }
  
  .weapon-mobile-info {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    cursor: pointer;
  }
  
  .weapon-mobile-name {
    flex: 1;
    font-weight: 600;
    color: var(--color-accent);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  
  .weapon-mobile-atk {
    font-size: 0.85rem;
    color: var(--color-text-muted);
    flex-shrink: 0;
  }
  
  /* ===== MOBILE ACTION BUTTONS (magic, edit, remove) =====
     Adjust padding to control spacing between icons */
  
  /* Edit button for mobile views */
  .edit-btn-mobile {
    background: none;
    border: none;
    padding: 2px; /* <-- ICON SPACING: adjust padding to change gap between icons */
    cursor: pointer;
    opacity: 0.6;
    flex-shrink: 0;
    font-size: 0.9rem;
    color: var(--color-text-muted);
  }
  
  .edit-btn-mobile:hover {
    opacity: 1;
  }
  
  /* Remove button for mobile views */
  .remove-btn-mobile {
    background: none;
    border: none;
    padding: 2px; /* <-- ICON SPACING: adjust padding to change gap between icons */
    cursor: pointer;
    opacity: 0.6;
    flex-shrink: 0;
    font-size: 1rem;
    color: var(--color-text-muted);
    line-height: 1;
  }
  
  .remove-btn-mobile:hover {
    opacity: 1;
    color: #dc2626;
  }
  
  /* Magic effect button for mobile views */
  .magic-effect-btn-mobile {
    background: none;
    border: none;
    padding: 2px; /* <-- ICON SPACING: adjust padding to change gap between icons */
    margin-left: 6px; /* <-- SPACE BEFORE MAGIC ICON: adjust to add gap before wand icon */
    cursor: pointer;
    opacity: 0.7;
    flex-shrink: 0;
  }
  
  .magic-effect-btn-mobile:hover {
    opacity: 1;
  }
  
  .magic-icon-mobile {
    width: 20px;
    height: 20px;
  }
  
  .mobile-expand-icon {
    display: none;
  }
  
  /* ========== EQUIPMENT TABLE STYLES ========== */
  .equipment-table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0 6px;
    font-size: 0.85rem;
    margin-top: 12px;
  }
  
  .equipment-table th {
    padding: 6px 10px;
    text-align: left;
    font-weight: 600;
    color: var(--color-text-muted);
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.3px;
    position: relative;
  }
  
  .equipment-table th.text-center {
    text-align: center;
  }
  
  .equipment-table th.equip-col {
    width: 50px;
    text-align: center;
  }
  
  .equipment-table th.ac-col {
    width: 150px; /* EQUIPMENT AC COLUMN WIDTH - default width */
  }
  
  .equipment-table th.notes-col {
    width: 200px; /* EQUIPMENT NOTES COLUMN WIDTH - default width */
  }
  
  .equipment-row {
    background: var(--color-bg);
  }
  
  .equipment-row td {
    padding: 2px 10px;
    border-top: 1px solid transparent;
    border-bottom: 1px solid transparent;
  }
  
  .equipment-row td:first-child {
    border-left: 3px solid var(--color-accent);
    border-radius: 0;
  }
  
  .equipment-row td:last-child {
    border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  }
  
  .equipment-row.editing {
    background: white;
  }
  
  .equipment-row.editing td {
    border-top: 1px solid var(--color-border);
    border-bottom: 1px solid var(--color-border);
  }
  
  .equipment-row.editing td:first-child {
    border-left: 3px solid var(--color-accent);
  }
  
  .equipment-row.editing td:last-child {
    border-right: 1px solid var(--color-border);
  }
  
  .equipment-row.not-proficient {
    background: rgba(234, 179, 8, 0.1);
  }
  
  .equipment-row.not-proficient td:first-child {
    border-left: 3px solid #eab308;
  }
  
  .equip-cell {
    text-align: center;
    width: 50px;
  }
  
  .equip-checkbox {
    width: 22px;
    height: 22px;
    border: 2px solid var(--color-border);
    border-radius: 4px;
    background: white;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.8rem;
    color: var(--color-accent);
    transition: all 0.15s ease;
  }
  
  .equip-checkbox:hover {
    border-color: var(--color-accent);
  }
  
  .equip-checkbox.equipped {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: white;
  }
  
  .equipment-name {
    font-weight: 600;
    font-size: 0.9rem;
    color: var(--color-accent);
    display: flex;
    align-items: center;
    gap: 6px;
  }
  
  .proficiency-warning {
    font-size: 0.85rem;
    cursor: help;
    position: relative;
  }
  
  /* Custom tooltip for proficiency warnings - desktop hover only */
  .proficiency-warning[data-tooltip]:hover::after {
    content: attr(data-tooltip);
    position: absolute;
    left: 50%;
    top: 100%;
    transform: translateX(-50%);
    margin-top: 8px;
    padding: 10px 14px;
    background: #1f2937;
    color: white;
    font-size: 0.8rem;
    font-weight: normal;
    line-height: 1.4;
    border-radius: var(--radius-md);
    white-space: normal;
    width: max-content;
    max-width: min(280px, 80vw); /* <-- TOOLTIP MAX WIDTH: limits width and respects viewport */
    z-index: 1200;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    text-align: left;
  }
  
  /* Tooltip arrow */
  .proficiency-warning[data-tooltip]:hover::before {
    content: '';
    position: absolute;
    left: 50%;
    top: 100%;
    transform: translateX(-50%);
    border: 6px solid transparent;
    border-bottom-color: #1f2937;
    z-index: 1201;
  }
  
  .equipment-cell-text {
    display: block;
    color: var(--color-text);
  }
  
  .equipment-notes-text {
    color: var(--color-text-muted);
    font-size: 0.8rem;
    font-style: italic;
  }
  
  .equipment-notes-text.has-magic-notes {
    color: var(--color-accent); /* Accent color to indicate magic effect */
  }
  
  /* Magic effect notes styling */
  .notes-cell-with-edit {
    position: relative;
    display: flex;
    align-items: center;
    gap: 4px;
  }
  
  .has-magic-notes {
    color: var(--color-accent) !important; /* Accent color to indicate magic effect */
  }
  
  .edit-notes-btn {
    background: none;
    border: none;
    color: var(--color-text-muted);
    font-size: 0.75rem;
    cursor: pointer;
    padding: 2px 4px;
    opacity: 0.5;
    transition: opacity 0.15s;
    flex-shrink: 0;
  }
  
  .edit-notes-btn:hover {
    opacity: 1;
    color: var(--color-accent);
  }
  
  .clear-override-btn {
    background: none;
    border: none;
    color: var(--color-text-muted);
    font-size: 1rem;
    cursor: pointer;
    padding: 2px 6px;
    opacity: 0.7;
    transition: opacity 0.15s;
  }
  
  .clear-override-btn:hover {
    opacity: 1;
    color: var(--color-accent);
  }

  .equipment-input {
    width: 100%;
    padding: 6px 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: white;
    font-size: 0.85rem;
  }
  
  .equipment-input:focus {
    border-color: var(--color-accent);
    outline: none;
  }
  
  .equipment-input-sm {
    width: 120px; /* EQUIPMENT AC INPUT WIDTH - 50% wider than original */
    font-size: 0.85rem; /* EQUIPMENT AC INPUT TEXT SIZE - text size when editing AC values */
  }
  
  .text-center .equipment-input {
    text-align: center;
    margin: 0 auto;
    display: block;
  }
  
  .text-center .equipment-cell-text {
    text-align: center;
  }
  
  .equipment-actions-cell {
    white-space: nowrap;
    width: 75px; /* <-- ACTION COLUMN WIDTH: adjust if icons don't fit */
  }
  
  .equipment-name-cell {
    min-width: 120px;
  }
  
  .ac-cell {
    min-width: 130px;
  }
  
  .ac-cell .equipment-cell-text {
    font-size: 0.85rem; /* EQUIPMENT AC TEXT SIZE - adjust to make AC values larger/smaller */
    color: var(--color-text); /* Matches weapon ATK/Damage column color */
  }
  
  /* Equipment mobile view - hidden by default */
  .equipment-mobile {
    display: none;
  }
  
  .equipment-mobile-item {
    display: flex;
    align-items: center;
    gap: 6px; /* <-- ROW ITEM SPACING: adjust gap between all row elements */
    padding: 10px 12px;
    background: var(--color-bg);
    border-left: 3px solid var(--color-accent);
    margin-bottom: 6px;
    border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  }
  
  .equipment-mobile-item.equipped {
    background: rgba(139, 92, 42, 0.1);
  }
  
  .equipment-mobile-item.not-proficient {
    background: rgba(234, 179, 8, 0.15);
    border-left-color: #eab308;
  }
  
  .equip-checkbox-mobile {
    width: 24px;
    height: 24px;
    border: 2px solid var(--color-border);
    border-radius: 4px;
    background: white;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.9rem;
    color: var(--color-accent);
    flex-shrink: 0;
  }
  
  .equip-checkbox-mobile.equipped {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: white;
  }
  
  .equipment-mobile-info {
    flex: 1;
    display: flex;
    justify-content: space-between;
    align-items: center;
    cursor: pointer;
  }
  
  .equipment-mobile-name {
    font-weight: 600;
    color: var(--color-accent);
    display: flex;
    align-items: center;
    gap: 6px;
  }
  
  .equipment-mobile-ac {
    color: var(--color-text-muted);
    font-size: 0.85rem;
  }
  
  /* Equipment desktop - show by default */
  .equipment-desktop {
    display: table;
  }

  /* Mobile Detail Overlay */
  .mobile-detail-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    padding: 20px;
  }
  
  .mobile-detail-modal {
    background: white;
    border-radius: var(--radius-lg);
    padding: 20px;
    width: 100%;
    max-width: 400px;
    max-height: 80vh;
    overflow-y: auto;
    position: relative;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
  }
  
  .mobile-detail-modal h3 {
    font-size: 1.1rem;
    margin-bottom: 8px;
    padding-right: 30px;
  }
  
  .detail-source {
    display: inline-block;
    font-size: 0.75rem;
    color: var(--color-text-muted);
    background: var(--color-bg);
    padding: 2px 8px;
    border-radius: var(--radius-sm);
    margin-bottom: 12px;
  }
  
  .detail-description {
    font-size: 0.9rem;
    line-height: 1.6;
    color: var(--color-text);
  }
  
  .detail-selected-option {
    margin-top: 16px;
    padding: 12px;
    background: var(--color-bg);
    border-left: 3px solid var(--color-accent);
    border-radius: var(--radius-sm);
  }
  
  .detail-selected-option h4 {
    font-family: var(--font-display);
    font-size: 1rem;
    color: var(--color-accent);
    margin: 0 0 8px;
  }
  
  .detail-selected-option .detail-description {
    font-size: 0.85rem;
  }
  
  .detail-stats {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  
  .detail-stat-row {
    display: flex;
    gap: 12px;
    padding: 8px 0;
    border-bottom: 1px solid var(--color-border);
  }
  
  .detail-stat-row:last-child {
    border-bottom: none;
  }
  
  .detail-label {
    font-weight: 600;
    color: var(--color-text-muted);
    min-width: 80px;
  }
  
  .detail-value {
    flex: 1;
  }
  
  .detail-equipment-name {
    font-size: 1rem;
    padding: 12px 0;
  }
  
  /* Mobile Edit Modal */
  .mobile-edit-overlay {
    z-index: 1100;
  }
  
  .mobile-edit-modal {
    background: white;
    border-radius: var(--radius-lg);
    width: 100%;
    max-width: 400px;
    max-height: 85vh;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
  }
  
  .mobile-edit-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 20px;
    border-bottom: 1px solid var(--color-border);
    flex-shrink: 0;
  }
  
  .mobile-edit-header h3 {
    font-family: var(--font-display);
    font-size: 1.2rem;
    color: var(--color-accent);
    margin: 0;
  }
  
  .mobile-edit-body {
    padding: 20px;
    overflow-y: auto;
    flex: 1;
  }
  
  .mobile-edit-field {
    margin-bottom: 16px;
  }
  
  .mobile-edit-field:last-child {
    margin-bottom: 0;
  }
  
  .mobile-edit-field label {
    display: block;
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--color-text-muted);
    text-transform: uppercase;
    letter-spacing: 0.3px;
    margin-bottom: 6px;
  }
  
  .mobile-edit-field input {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    font-size: 0.95rem;
  }
  
  .mobile-edit-field input:focus {
    outline: none;
    border-color: var(--color-accent);
  }
  
  .mobile-edit-footer {
    display: flex;
    gap: 12px;
    padding: 16px 20px;
    border-top: 1px solid var(--color-border);
    flex-shrink: 0;
  }
  
  .mobile-edit-footer .btn {
    flex: 1;
    padding: 10px 16px;
    border-radius: var(--radius-md);
    font-size: 0.9rem;
    font-weight: 600;
    cursor: pointer;
  }
  
  .mobile-edit-footer .btn-secondary {
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    color: var(--color-text);
  }
  
  .mobile-edit-footer .btn-primary {
    background: var(--color-accent);
    border: 1px solid var(--color-accent);
    color: white;
  }

  /* Mobile Tooltip Toast */
  .mobile-tooltip-toast {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: calc(100% - 32px);
    max-width: 320px;
    background: #1f2937;
    color: white;
    padding: 16px 18px;
    border-radius: var(--radius-lg);
    display: flex;
    align-items: flex-start;
    gap: 12px;
    z-index: 1300;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
    animation: fadeInToast 0.2s ease-out;
  }
  
  @keyframes fadeInToast {
    from {
      opacity: 0;
      transform: translate(-50%, -50%) scale(0.95);
    }
    to {
      opacity: 1;
      transform: translate(-50%, -50%) scale(1);
    }
  }
  
  .mobile-tooltip-content {
    flex: 1;
    display: flex;
    gap: 10px;
    align-items: flex-start;
  }
  
  .mobile-tooltip-icon {
    font-size: 1.1rem;
    flex-shrink: 0;
  }
  
  .mobile-tooltip-text {
    font-size: 0.85rem;
    line-height: 1.5;
  }
  
  .mobile-tooltip-close {
    background: none;
    border: none;
    color: rgba(255, 255, 255, 0.6);
    font-size: 1.2rem;
    cursor: pointer;
    padding: 0;
    line-height: 1;
    flex-shrink: 0;
  }
  
  .mobile-tooltip-close:hover {
    color: white;
  }

  .save-btn-sm {
    background: var(--color-accent);
    color: white;
    border: none;
    border-radius: var(--radius-sm);
    padding: 4px 8px;
    cursor: pointer;
    font-size: 0.85rem;
  }
  
  .save-btn-sm:hover {
    background: var(--color-accent-hover);
  }
  
  /* Lists */
  .list-items {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  
  .list-item {
    display: flex;
    gap: 8px;
  }
  
  .list-item input {
    flex: 1;
    padding: 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
  }
  
  .add-btn {
    margin-top: 8px;
    padding: 8px 16px;
    background: transparent;
    border: 1px dashed var(--color-border);
    border-radius: var(--radius-sm);
    color: var(--color-text-muted);
    cursor: pointer;
    font-size: 0.85rem;
  }
  
  .add-btn:hover {
    border-color: var(--color-accent);
    color: var(--color-accent);
  }
  
  .feature-buttons {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  
  .feature-buttons .add-btn {
    margin-top: 8px;
  }
  
  .remove-btn {
    background: none;
    border: none;
    color: var(--color-text-muted);
    cursor: pointer;
    padding: 4px 4px; /* <-- ICON SPACING: adjust padding to change gap between action icons */
    font-size: 1rem;
  }
  
  .remove-btn:hover {
    color: #c00;
  }
  
  /* Magic Effect Button */
  .magic-btn {
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px 2px; /* <-- ICON SPACING: adjust padding to change gap between action icons */
    margin-left: 4px; /* <-- SPACE BEFORE MAGIC ICON: adjust to add gap before wand icon */
    opacity: 0.5;
    transition: opacity 0.15s, transform 0.15s;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    vertical-align: middle;
  }
  
  .magic-btn .magic-icon {
    width: 20px;   /* MAGIC ICON SIZE - adjust to make icon larger/smaller */
    height: 20px;  /* MAGIC ICON SIZE - adjust to make icon larger/smaller */
    object-fit: contain;
  }
  
  .magic-btn:hover {
    opacity: 1;
    transform: scale(1.1);
  }
  
  .magic-btn.has-effect {
    opacity: 1;
  }
  
  .magic-btn.has-effect .magic-icon {
    filter: brightness(1.1);
  }
  
  /* Magical Effect Modal */
  .magic-effect-modal {
    max-width: 480px;
    width: 90%;
  }
  
  .magic-effect-modal h2 {
    margin: 0 0 4px 0;
    font-size: 1.25rem;
    color: var(--color-text);
  }
  
  .modal-subtitle {
    margin: 0 0 20px 0;
    font-size: 0.85rem;
    color: var(--color-text-muted);
  }
  
  .magic-effect-form {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  
  .magic-effect-form .form-row {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  
  .magic-effect-form label {
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--color-text-muted);
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }
  
  .magic-effect-form select,
  .magic-effect-form .effect-name-input {
    padding: 8px 12px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 0.9rem;
    background: white;
  }
  
  .magic-effect-form .effect-description-input {
    width: 100%;
    padding: 8px 12px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 0.9rem;
    background: white;
    font-family: inherit;
    resize: none;
    min-height: 60px;
  }
  
  .magic-effect-form select:focus,
  .magic-effect-form .effect-name-input:focus,
  .magic-effect-form .effect-description-input:focus {
    outline: none;
    border-color: var(--color-accent);
  }
  
  .radio-group {
    display: flex;
    gap: 16px;
  }
  
  .radio-label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.9rem !important;
    font-weight: 400 !important;
    text-transform: none !important;
    color: var(--color-text) !important;
    cursor: pointer;
  }
  
  .radio-label input[type="radio"] {
    margin: 0;
  }
  
  .checkbox-group {
    display: flex;
    gap: 16px;
  }
  
  .checkbox-label-inline {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.9rem !important;
    font-weight: 400 !important;
    text-transform: none !important;
    color: var(--color-text) !important;
    cursor: pointer;
  }
  
  .checkbox-label-inline input[type="checkbox"] {
    width: 16px;
    height: 16px;
    margin: 0;
    accent-color: var(--color-accent);
  }
  
  .form-hint {
    font-size: 0.75rem;
    color: var(--color-text-muted);
    font-style: italic;
  }
  
  .btn-danger {
    background: #ef4444;
    color: white;
    border: none;
    padding: 8px 16px;
    border-radius: var(--radius-sm);
    cursor: pointer;
    font-size: 0.85rem;
  }
  
  .btn-danger:hover {
    background: #dc2626;
  }
  
  /* Spell Search in Magic Effect Modal */
  .form-section-divider {
    border-top: 1px solid var(--color-border);
    margin: 8px 0;
  }
  
  .checkbox-label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.9rem !important;
    font-weight: 500 !important;
    text-transform: none !important;
    color: var(--color-text) !important;
    cursor: pointer;
  }
  
  .checkbox-label input[type="checkbox"] {
    width: 18px;
    height: 18px;
    margin: 0;
    accent-color: var(--color-accent);
  }
  
  .spell-search-wrapper {
    position: relative;
  }
  
  .spell-search-input {
    width: 100%;
    padding: 8px 12px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 0.9rem;
    background: white;
  }
  
  .spell-search-input:focus {
    outline: none;
    border-color: var(--color-accent);
  }
  
  .spell-search-results {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    background: white;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    max-height: 200px;
    overflow-y: auto;
    z-index: 100;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  }
  
  .spell-search-result {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    padding: 8px 12px;
    border: none;
    background: none;
    cursor: pointer;
    text-align: left;
    font-size: 0.85rem;
  }
  
  .spell-search-result:hover {
    background: var(--color-bg);
  }
  
  .spell-result-name {
    font-weight: 500;
    color: var(--color-text);
  }
  
  .spell-result-level {
    font-size: 0.75rem;
    color: var(--color-text-muted);
  }
  
  .form-hint.success {
    color: #22c55e;
    font-style: normal;
  }
  
  .form-row-inline {
    display: flex;
    gap: 16px;
  }
  
  .form-row.half {
    flex: 1;
  }
  
  .form-row.half select {
    width: 100%;
  }
  
  .free-uses-input {
    width: 60px;
    padding: 8px 12px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 0.9rem;
    text-align: center;
  }
  
  .free-uses-input:focus {
    outline: none;
    border-color: var(--color-accent);
  }
  
  /* Granted Spells in Features */
  .granted-spells {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  
  .magical-features + .granted-spells {
    margin-top: 8px;
  }
  
  .auto-features + .granted-spells {
    margin-top: 8px;
  }
  
  .granted-spells + .custom-features {
    margin-top: 8px;
  }
  
  .feature-item.granted-spell {
    background: rgba(139, 92, 246, 0.08);
    border-left: 3px solid var(--color-accent);
    cursor: pointer;
  }
  
  .feature-item.granted-spell:hover {
    background: rgba(139, 92, 246, 0.12);
  }
  
  .feature-item.granted-spell .feature-title {
    color: var(--color-accent);
  }
  
  .spell-uses-tracker {
    display: flex;
    align-items: center;
    gap: 2px;
    font-size: 0.8rem;
    background: var(--color-border);
    padding: 2px 6px;
    border-radius: 4px;
    flex-shrink: 0;
  }
  
  .spell-uses-tracker .resource-current {
    width: 32px;
    padding: 3px 4px;
    border: 1px solid var(--color-border);
    border-radius: 3px;
    text-align: center;
    font-size: 0.8rem;
    font-weight: 600;
    background: white;
  }
  
  .spell-uses-tracker .resource-separator {
    color: var(--color-text-muted);
  }
  
  .spell-uses-tracker .resource-max {
    font-weight: 600;
    color: var(--color-text-muted);
  }
  
  .granted-spell-note {
    font-style: italic;
    opacity: 0.85;
  }
  
  .spell-grant-note {
    font-size: 0.75rem;
    color: var(--color-text-muted);
    background: var(--color-bg);
    padding: 8px 10px;
    border-radius: var(--radius-sm);
    margin: 0;
    line-height: 1.4;
  }
  
  /* Features */
  .auto-features {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  
  .custom-features {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  
  .auto-features + .custom-features {
    margin-top: 8px;
  }
  
  .magical-features {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 8px;
  }
  
  .auto-features + .magical-features {
    margin-top: 8px;
  }
  
  .magical-features + .custom-features {
    margin-top: 8px;
  }
  
  .feature-item {
    background: var(--color-bg);
    border-radius: var(--radius-sm);
    padding: 10px 12px;
    border: 1px solid var(--color-border);
    border-left: 3px solid var(--color-accent);
    min-width: 0;
  }
  
  .feature-item.magical {
    background: rgba(139, 92, 246, 0.08);
    border-left: 3px solid var(--color-accent);
  }
  
  .feature-item.magical .feature-header {
    margin-bottom: 0;
  }
  
  .feature-item.magical .feature-title {
    color: var(--color-accent);
  }
  
  .feature-item.custom.editing {
    background: white;
    border: 1px dashed var(--color-border);
    border-left: 3px solid var(--color-border);
  }
  
  .feature-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 6px;
    min-width: 0;
    flex-wrap: wrap;
  }
  
  .feature-title {
    font-weight: 600;
    font-size: 0.9rem;
    color: var(--color-accent);
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  
  /* Resource Tracker */
  .resource-tracker {
    display: flex;
    align-items: center;
    gap: 2px;
    background: var(--color-border);
    padding: 2px 6px;
    border-radius: 4px;
    flex-shrink: 0;
  }
  
  .resource-current {
    width: 32px;
    padding: 3px 4px;
    border: 1px solid var(--color-border);
    border-radius: 3px;
    font-size: 0.8rem;
    font-weight: 600;
    text-align: center;
    background: white;
    color: var(--color-text);
    -moz-appearance: textfield;
  }
  
  .resource-current::-webkit-outer-spin-button,
  .resource-current::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  
  .resource-current:focus {
    outline: none;
    border-color: var(--color-accent);
  }
  
  .resource-separator {
    font-size: 0.8rem;
    color: var(--color-text-muted);
    font-weight: 500;
  }
  
  .resource-max {
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--color-text-muted);
    min-width: 16px;
    text-align: center;
  }
  
  .feat-label {
    font-size: 0.7rem;
    font-weight: 500;
    color: var(--color-text-muted);
    margin-left: 6px;
  }
  
  .feature-source {
    font-size: 0.65rem;
    color: var(--color-text-muted);
    background: var(--color-border);
    padding: 2px 6px;
    border-radius: 3px;
    text-transform: uppercase;
    letter-spacing: 0.3px;
    flex-shrink: 0;
    margin-left: auto;
  }
  
  .feature-description {
    font-size: 0.8rem;
    color: var(--color-text-muted);
    line-height: 1.4;
    margin: 0;
    word-wrap: break-word;
    overflow-wrap: break-word;
  }
  
  /* Feature option selection (for Fighting Style, Pact Boon, etc.) */
  .feature-option-select {
    margin-top: 8px;
  }
  
  .feature-option-select select {
    padding: 6px 10px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 0.85rem;
    background: white;
    cursor: pointer;
    min-width: 180px;
  }
  
  .feature-option-select select:focus {
    outline: none;
    border-color: var(--color-accent);
  }
  
  .feature-selected-option {
    margin-top: 10px;
    padding: 6px 12px;
    background: #E6DFD6;
    border-left: 2px solid #B9ADA0;
    border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  }
  
  .selected-option-desc {
    font-size: 0.8rem;
    color: var(--color-text);
    line-height: 1.5;
    margin: 0;
  }
  
  .edit-btn {
    background: none;
    border: none;
    color: var(--color-text-muted);
    cursor: pointer;
    padding: 2px 2px; /* <-- ICON SPACING: adjust padding to change gap between action icons */
    font-size: 0.9rem;
    opacity: 0.6;
    transition: opacity 0.15s;
  }
  
  .edit-btn:hover {
    opacity: 1;
    color: var(--color-accent);
  }
  
  .done-btn {
    background: var(--color-accent);
    border: none;
    color: white;
    cursor: pointer;
    padding: 4px 8px;
    font-size: 0.8rem;
    border-radius: var(--radius-sm);
  }
  
  .done-btn:hover {
    background: var(--color-accent-hover);
  }
  
  .feature-title-input {
    flex: 1;
    font-weight: 600;
    font-size: 0.9rem;
    padding: 6px 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: white;
  }
  
  .feature-title-input:focus {
    outline: none;
    border-color: var(--color-accent);
  }
  
  .feature-desc-input {
    width: 100%;
    min-height: 60px;
    padding: 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 0.8rem;
    line-height: 1.4;
    resize: none;
    font-family: inherit;
    background: white;
  }
  
  .feature-desc-input:focus {
    outline: none;
    border-color: var(--color-accent);
  }
  
  .feature-desc-input::placeholder {
    color: var(--color-text-muted);
  }
  
  /* Money */
  .money-row {
    display: flex;
    gap: 12px;
    margin-top: 16px;
    padding-top: 16px;
    border-top: 1px solid var(--color-border);
  }
  
  .money-field label {
    display: block;
    font-size: 0.75rem;
    color: var(--color-text-muted);
    margin-bottom: 4px;
  }
  
  .money-field input {
    width: 60px;
    padding: 6px 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
  }
  
  /* Textareas */
  textarea {
    width: 100%;
    min-height: 80px;
    padding: 10px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-family: inherit;
    font-size: 0.9rem;
    resize: none;
    overflow: hidden; /* For auto-resize to work properly */
  }
  
  .backstory-textarea {
    min-height: 300px;
  }
  
  /* Backstory/Notes Tab Layout */
  .backstory-top-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
    margin-bottom: 16px;
    align-items: stretch; /* Make both columns same height */
  }
  
  /* Character Notes - stretch textarea to fill card on desktop */
  .general-notes {
    display: flex;
    flex-direction: column;
  }
  
  .general-notes h3 {
    flex-shrink: 0;
  }
  
  .general-notes textarea {
    min-height: 200px;
    width: 100%;
    flex: 1; /* Fill remaining space in card */
  }
  
  /* Personality */
  .personality-field {
    margin-bottom: 12px;
  }
  
  .personality-field label {
    display: block;
    font-weight: 500;
    font-size: 0.85rem;
    margin-bottom: 4px;
  }
  
  .personality-field textarea {
    min-height: 60px;
  }
  
  /* NPCs */
  .npc-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  
  .npc-item {
    padding: 12px;
    background: var(--color-bg);
    border-radius: var(--radius-sm);
  }
  
  .npc-item input {
    width: 100%;
    padding: 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-weight: 600;
    margin-bottom: 8px;
  }
  
  .npc-item textarea {
    min-height: 60px;
    margin-bottom: 8px;
  }
  
  /* Magic Items (Inventory Tab) */
  .magic-items-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  
  .magic-item-entry {
    padding: 12px;
    background: var(--color-bg);
    border-radius: var(--radius-sm);
    border-left: 3px solid var(--color-accent);
  }
  
  .magic-item-entry input {
    width: 100%;
    padding: 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-weight: 600;
    margin-bottom: 8px;
    font-size: 0.9rem;
  }
  
  .magic-item-entry textarea {
    width: 100%;
    min-height: 50px;
    padding: 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 0.85rem;
    resize: none;
    margin-bottom: 8px;
  }
  
  .magic-item-entry .remove-btn,
  .magic-item-entry .magic-item-remove {
    display: block;
    font-size: 0.8rem;
    color: var(--color-text-muted);
    background: none;
    border: none;
    padding: 4px 8px;
    margin-top: 4px;
    cursor: pointer;
  }
  
  .magic-item-entry .remove-btn:hover,
  .magic-item-entry .magic-item-remove:hover {
    color: #c00;
  }
  
  /* Special Items */
  .special-item {
    margin-bottom: 16px;
    padding-bottom: 16px;
    border-bottom: 1px solid var(--color-border);
  }
  
  .special-item:last-child {
    border-bottom: none;
    margin-bottom: 0;
    padding-bottom: 0;
  }
  
  .special-item input {
    width: 100%;
    padding: 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-weight: 600;
    margin-bottom: 8px;
  }
  
  /* Spellcasting */
  .spell-stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
  }
  
  .spell-stat label {
    display: block;
    font-size: 0.75rem;
    color: var(--color-text-muted);
    margin-bottom: 4px;
  }
  
  .spell-stat input {
    width: 100%;
    padding: 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    text-align: center;
  }
  
  .spell-slots-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  
  .slot-row {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 0.85rem;
  }
  
  .slot-level {
    min-width: 30px;
    font-weight: 500;
  }
  
  .slot-row input {
    width: 40px;
    padding: 4px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    text-align: center;
  }
  
  /* Granted Spells from Magic Items */
  .granted-spells-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 12px;
  }
  
  .granted-spell-item {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 10px 12px;
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    cursor: pointer;
    transition: border-color 0.15s, background 0.15s;
  }
  
  .granted-spell-item:hover {
    border-color: var(--color-accent);
    background: var(--color-bg-card);
  }
  
  .granted-spell-info {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  
  .granted-spell-name {
    font-weight: 600;
    color: var(--color-accent);
    font-size: 0.95rem;
  }
  
  .granted-spell-level {
    font-size: 0.75rem;
    color: var(--color-text-muted);
    font-style: italic;
  }
  
  .granted-spell-source {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    font-size: 0.8rem;
  }
  
  .granted-spell-item-name {
    color: var(--color-text-muted);
    font-style: italic;
  }
  
  .granted-spell-uses {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-left: auto;
  }
  
  .uses-label {
    font-weight: 500;
    color: var(--color-text-muted);
  }
  
  .uses-pips {
    display: flex;
    gap: 4px;
  }
  
  .use-pip {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    border: 2px solid var(--color-accent);
    background: var(--color-accent);
    cursor: pointer;
    transition: background 0.15s;
    padding: 0;
  }
  
  .use-pip.used {
    background: transparent;
  }
  
  .use-pip:hover {
    transform: scale(1.1);
  }
  
  .recharge-label {
    font-size: 0.7rem;
    color: var(--color-text-muted);
  }

  .linked-spellbook {
    margin-top: 20px;
    padding: 16px;
    background: var(--color-bg);
    border-radius: var(--radius-sm);
    text-align: center;
  }
  
  .linked-spellbook p {
    margin-bottom: 12px;
    color: var(--color-text-muted);
  }
  
  .no-spellbook {
    margin-top: 16px;
    color: var(--color-text-muted);
    font-style: italic;
  }
  
  /* Buttons */
  .btn {
    padding: 10px 20px;
    border-radius: var(--radius-md);
    font-family: var(--font-display);
    font-weight: 600;
    cursor: pointer;
    border: none;
  }
  
  .btn-primary {
    background: var(--color-accent);
    color: white;
  }
  
  .btn-primary:hover {
    background: var(--color-accent-hover);
  }
  
  /* No character */
  .no-character {
    text-align: center;
    padding: 60px 20px;
  }
  
  .no-character p {
    color: var(--color-text-muted);
    margin-bottom: 20px;
  }
  
  /* Stats tab grid layout */
  .stats-tab {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  
  .stats-tab .dice-row,
  .stats-tab .combat-stats-row,
  .stats-tab .ability-scores,
  .stats-tab .skills-features-row,
  .stats-tab .weapons,
  .stats-tab .equipment-section,
  .stats-tab .trinkets-spells-row {
    grid-column: span 2;
  }
  
  /* Grid ordering for two-column layout */
  .stats-tab .proficiencies { grid-column: 1; }
  
  /* Desktop Dice Button (square) */
  .dice-box-desktop {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100px; /* DICE BUTTON WIDTH - make it square by matching row height */
    min-width: 100px;
    align-self: stretch; /* Match height of combat stats row */
    background: var(--color-accent);
    border: none;
    border-radius: var(--radius-md);
    cursor: pointer;
    position: relative;
    transition: background 0.15s;
    flex-shrink: 0;
  }
  
  .dice-box-desktop:hover {
    background: var(--color-bg-card);
  }
  
  .dice-box-desktop .dice-icon {
    width: 50px;
    height: 50px;
    object-fit: contain;
    transition: transform 0.15s;
  }
  
  .dice-box-desktop:hover .dice-icon {
    transform: scale(1.1);
  }
  
  .dice-box-desktop .dice-pool-badge {
    position: absolute;
    top: -4px;
    right: -4px;
    background: var(--color-text);
    color: white;
    font-size: 0.7rem;
    font-weight: 700;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  
  /* Collapsed dice button - hidden by default (desktop shows square button instead) */
  .dice-box-collapsed {
    display: none;
    align-items: center;
    justify-content: center;
    background: var(--color-accent);
    border: none;
    border-radius: var(--radius-md);
    padding: 8px 12px;
    cursor: pointer;
    position: relative;
    transition: background 0.15s;
  }
  
  .dice-box-collapsed:hover {
    background: var(--color-bg-card);
  }
  
  .dice-box-collapsed .dice-icon {
    width: 32px;
    height: 32px;
    object-fit: contain;
    transition: transform 0.15s;
  }
  
  .dice-box-collapsed:hover .dice-icon {
    transform: scale(1.1);
  }

  .dice-pool-badge {
    position: absolute;
    top: -4px;
    right: -4px;
    background: var(--color-accent);
    color: white;
    font-size: 0.7rem;
    font-weight: 700;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  
  /* Floating Dice Button (mobile) */
  .floating-dice-btn {
    display: none;
    position: fixed;
    bottom: 24px;
    right: 20px;
    width: 52px;
    height: 52px;
    border-radius: 50%;
    background: var(--color-accent);
    border: none;
    box-shadow: 
      0 4px 12px rgba(122, 54, 54, 0.4),
      0 2px 4px rgba(0,0,0,0.2);
    cursor: pointer;
    z-index: 100;
    align-items: center;
    justify-content: center;
    transition: all 0.2s ease;
  }
  
  .floating-dice-btn:hover {
    transform: translateY(-2px);
    box-shadow: 
      0 6px 16px rgba(122, 54, 54, 0.5),
      0 3px 6px rgba(0,0,0,0.25);
  }
  
  .floating-dice-btn:active {
    transform: translateY(0) scale(0.96);
  }
  
  .floating-dice-btn .dice-icon {
    width: 28px;
    height: 28px;
    object-fit: contain;
  }
  
  .floating-dice-btn .dice-pool-badge {
    top: -2px;
    right: -2px;
  }
  
  /* Dice Pool Overlay Modal */
  .dice-pool-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    padding: 20px;
  }
  
  .dice-pool-modal {
    background: white;
    border-radius: var(--radius-lg);
    padding: 24px;
    max-width: 360px;
    width: 100%;
    position: relative;
  }
  
  .dice-pool-modal h3 {
    margin: 0 0 16px;
    font-family: var(--font-display);
    color: var(--color-accent);
    text-align: center;
  }
  
  .dice-modal-buttons {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    margin-bottom: 16px;
  }
  
  .dice-modal-buttons button {
    padding: 12px 8px;
    border: 1px solid var(--color-accent);
    background: var(--color-accent);
    border-radius: var(--radius-sm);
    cursor: pointer;
    font-size: 0.9rem;
    font-weight: 600;
    color: white;
    transition: all 0.15s;
  }
  
  .dice-modal-buttons button:hover {
    background: var(--color-bg-card);
    color: var(--color-text);
    border-color: var(--color-border);
  }
  
  .dice-modal-pool {
    background: var(--color-bg);
    border-radius: var(--radius-md);
    padding: 16px;
    min-height: 100px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
  }
  
  .pool-formula-modal {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    justify-content: center;
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--color-accent);
  }
  
  .pool-formula-modal .pool-die {
    background: white;
    padding: 4px 10px;
    border-radius: var(--radius-sm);
    cursor: pointer;
    border: 1px solid var(--color-border);
  }
  
  .pool-formula-modal .pool-die:hover {
    background: #fee;
    border-color: var(--color-accent);
  }
  
  .pool-formula-modal .pool-sep {
    color: var(--color-text-muted);
  }
  
  .adv-dis-toggles-modal {
    display: flex;
    gap: 8px;
  }
  
  .adv-dis-toggles-modal button {
    padding: 6px 12px;
    border: 1px solid var(--color-border);
    background: white;
    border-radius: var(--radius-sm);
    font-size: 0.8rem;
    cursor: pointer;
    transition: all 0.15s;
  }
  
  .adv-dis-toggles-modal .adv-btn.active {
    background: #22c55e;
    color: white;
    border-color: #22c55e;
  }
  
  .adv-dis-toggles-modal .dis-btn.active {
    background: #ef4444;
    color: white;
    border-color: #ef4444;
  }
  
  .dice-modal-actions {
    display: flex;
    gap: 8px;
    width: 100%;
    justify-content: center;
  }
  
  .dice-modal-actions .btn {
    flex: 1;
    max-width: 120px;
  }
  
  .pool-hint-modal {
    color: var(--color-text-muted);
    font-size: 0.9rem;
    text-align: center;
    margin: 0;
  }
  
  /* ============================================
     TABLET BREAKPOINT (640px - 991px)
     ============================================ */
  @media (min-width: 640px) and (max-width: 991px) {
    /* Hide hover tooltip on tablet - use toast instead */
    .proficiency-warning[data-tooltip]:hover::after,
    .proficiency-warning[data-tooltip]:hover::before {
      display: none !important;
    }
    
    /* Coin inputs - FORCE same font size as desktop */
    .coin-inline input {
      font-size: 0.7rem !important;
    }
    
    /* Inventory grid - single column on tablet */
    .inventory-grid {
      grid-template-columns: 1fr;
    }
    
    /* Backstory/Notes tab - single column, reorder sections */
    .backstory-tab {
      display: flex;
      flex-direction: column;
    }
    
    .backstory-top-row {
      display: flex;
      flex-direction: column;
      gap: 16px;
      order: 1;
    }
    
    .backstory-top-row .general-notes {
      order: 1; /* Character Notes first */
    }
    
    /* Don't stretch textarea on tablet - use min-height only */
    .backstory-top-row .general-notes textarea {
      flex: none;
    }
    
    .backstory-top-row .personality {
      order: 2; /* Personality second */
    }
    
    .backstory-tab .backstory {
      order: 2; /* Backstory last */
    }
    
    /* Profile picture - tablet size */
    .profile-picture {
      width: 54px;
      height: 54px;
    }
    
    /* Keep main grid but ensure no overflow */
    .stats-tab {
      grid-template-columns: 1fr 1fr;
      overflow-x: hidden;
    }
    
    /* Combat Stats Row - keep horizontal, allow compression */
    .combat-stats-row {
      flex-wrap: nowrap;
      gap: 4px;
    }
    
    /* AC Shield - maintain size, do not shrink */
    .ac-shield {
      width: 90px;
      min-width: 90px;
      flex-shrink: 0;
    }
    
    /* Combat Stats Group - allow compression */
    .combat-stats-group {
      flex: 1;
      min-width: 0;
      gap: 4px;
      padding: 6px;
    }
    
    .combat-stats-group .combat-box {
      padding: 4px;
    }
    
    /* TABLET COMBAT STAT BOX WIDTHS - adjust independently from desktop */
    .combat-stats-group .prof-box,
    .combat-stats-group .speed-box {
      flex: 0 1 50px; /* TABLET PROF/SPEED WIDTH */
      min-width: 45px;
    }
    
    .combat-stats-group .hp-box {
      flex: 1 0 85px; /* TABLET HP WIDTH */
    }
    
    .combat-stats-group .hd-box,
    .combat-stats-group .death-box {
      flex: 1 0 70px; /* TABLET HD/DEATH WIDTH */
    }
    
    /* TABLET: HP/HD/Death Saves value spacing */
    .hp-values, .hd-values {
      gap: 3px; /* TABLET: HP/HD value spacing (current / max) */
    }
    
    .death-values {
      gap: 6px; /* TABLET: Death saves group spacing (✓0 and ✗0 groups) */
    }
    
    .death-group {
      gap: 2px; /* TABLET: Death saves symbol spacing (✓/✗ and number) */
    }
    
    /* TABLET: Hide Notes column in Weapons and Equipment tables */
    .weapon-notes-col,
    .equipment-notes-col {
      display: none !important;
    }
    
    /* Hide desktop dice box, show collapsed version */
    .dice-box-desktop {
      display: none !important;
    }
    
    .dice-box-collapsed {
      display: flex;
      flex-shrink: 0;
    }
    
    /* Ability Scores - 3 columns × 2 rows */
    .attr-grid {
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
    }
    
    .attr-box {
      padding: 4px 3px;
    }
    
    .attr-name {
      font-size: 0.7rem;
      margin-bottom: 4px;
    }
    
    .attr-mod {
      font-size: 1rem; /* Reduced to match prof-box proportion on mobile */
      margin-bottom: 4px;
    }
    
    .attr-score {
      width: 26px;
      font-size: 0.75rem;
    }
    
    /* Abilities + Saves Row - keep side by side */
    .abilities-saves-row {
      flex-direction: row;
      gap: 8px;
    }
    
    .abilities-saves-row .ability-scores {
      flex: 1.5;
      min-width: 0;
    }
    
    .abilities-saves-row .saving-throws {
      flex: 1;
      min-width: 120px;
      display: flex;
      flex-direction: column;
    }
    
    /* Saving Throws - 2 columns × 3 rows, fill container */
    .saving-throws .saves-list {
      grid-template-columns: repeat(2, 1fr);
      gap: 4px;
      flex: 1;
    }
    
    .saving-throws .save-row {
      padding: 8px 6px;
      gap: 4px;
      height: 100%;
      align-items: center;
    }
    
    .save-mod {
      font-size: 0.85rem;
      min-width: 20px;
    }
    
    .save-name {
      font-size: 0.7rem;
    }
    
    /* Skills + Features Row - keep side by side */
    .skills-features-row {
      flex-direction: row;
      gap: 8px;
    }
    
    .skills-profs-column {
      min-width: 160px;
      flex: 1;
    }
    
    .skills-features-row .features {
      flex: 2;
      min-width: 0;
    }
    
    /* Skills list - slightly compressed */
    .skill-row {
      padding: 4px 6px;
      gap: 4px;
    }
    
    .skill-mod {
      font-size: 0.8rem;
      min-width: 22px;
    }
    
    .skill-name {
      font-size: 0.8rem;
    }
    
    .skill-attr {
      font-size: 0.65rem;
    }
    
    /* Features - compressed text */
    .feature-item {
      padding: 8px;
    }
    
    .feature-title {
      font-size: 0.85rem;
    }
    
    .feature-description {
      font-size: 0.8rem;
    }
    
    .feature-source {
      display: none;
    }
    
    /* Equipment and Spellcasting - stack vertically, full width */
    .equipment-spells-row {
      flex-direction: column;
      gap: 12px;
    }
    
    .equipment-spells-row .equipment,
    .equipment-spells-row .spellcasting-box {
      flex: none;
      width: 100%;
      max-width: none; /* Override desktop max-width so it stretches full width */
    }
    
    /* Equipment Section - full width */
    .equipment-section {
      grid-column: span 1;
    }
    
    /* Trinkets and Spellcasting - stack vertically */
    .trinkets-spells-row {
      flex-direction: column;
      gap: 12px;
    }
    
    .trinkets-spells-row .trinkets,
    .trinkets-spells-row .spellcasting-box {
      flex: none;
      width: 100%;
      max-width: none;
    }
    
    /* Weapons table - compressed */
    .weapons-table th,
    .weapons-table td {
      padding: 6px 4px;
      font-size: 0.8rem;
    }
    
    /* Ensure nothing overflows */
    .container {
      overflow-x: hidden;
    }
    
    .card {
      overflow: hidden;
    }
  }

  /* ============================================
     MOBILE BREAKPOINT (under 640px)
     ============================================ */
  @media (max-width: 639px) {
    /* Hide hover tooltip on mobile - use toast instead */
    .proficiency-warning[data-tooltip]:hover::after,
    .proficiency-warning[data-tooltip]:hover::before {
      display: none !important;
    }
    
    /* Inventory grid - single column on mobile */
    .inventory-grid {
      grid-template-columns: 1fr;
    }
    
    /* Backstory/Notes tab - single column, reorder sections */
    .backstory-tab {
      display: flex;
      flex-direction: column;
    }
    
    .backstory-top-row {
      display: flex;
      flex-direction: column;
      gap: 16px;
      order: 1;
    }
    
    .backstory-top-row .general-notes {
      order: 1; /* Character Notes first */
    }
    
    /* Don't stretch textarea on mobile - use min-height only */
    .backstory-top-row .general-notes textarea {
      flex: none;
    }
    
    .backstory-top-row .personality {
      order: 2; /* Personality second */
    }
    
    .backstory-tab .backstory {
      order: 2; /* Backstory last */
    }
    
    /* Prevent any horizontal overflow */
    .character-sheet,
    .container,
    .stats-tab,
    .card {
      max-width: 100%;
      overflow-x: hidden;
    }
    
    /* ===== VISIBILITY: Hide desktop elements, show mobile ===== */
    .desktop-only {
      display: none !important;
    }
    
    .mobile-only {
      display: flex !important;
    }
    
    .mobile-status-bar {
      display: flex !important;
      justify-content: flex-end;
      align-items: center;
      padding: 12px 0;
      gap: 8px;
      background: none;
      margin-bottom: 0;
    }
    
    /* Hide inspiration label on mobile, just show star */
    .mobile-status-bar .inspiration-label {
      display: none;
    }
    
    /* Bigger star on mobile */
    .mobile-status-bar .inspiration-star {
      font-size: 2.2rem;
    }
    
    /* ===== MOBILE: Hide character summary line ===== */
    .char-summary-line {
      display: none;
    }
    
    /* ===== MOBILE: Compact header ===== */
    .sheet-header {
      gap: 8px;
      margin-bottom: 0;
      align-items: flex-end;
    }
    
    .back-btn {
      padding: 6px 0;
      font-size: 0.85rem;
      align-self: center;
    }
    
    .char-identity {
      gap: 0;
      padding-bottom: 6px;
    }
    
    .char-name-display {
      font-size: 1.5rem;
      line-height: 1;
    }
    
    /* Profile picture large on mobile - stretches to tabs */
    .profile-picture {
      width: 72px;
      height: 72px;
    }
    
    /* ===== MOBILE: Hide condition icons, just show count ===== */
    .mobile-status-bar .active-conditions {
      display: none;
    }
    
    /* ===== MOBILE: Conditions Overlay ===== */
    .conditions-overlay {
      display: flex !important;
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.4);
      z-index: 1000;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    
    /* ===== TABS - MOBILE ===== */
    .sheet-tabs {
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 0;
      margin-top: 0;
    }
    
    .sheet-tabs > button {
      padding: 6px 10px;
      font-size: 0.85rem;
    }
    
    .conditions-wrapper {
      flex: none;
    }
    
    .inspiration-wrapper {
      flex-shrink: 0;
    }
    
    .conditions-grid {
      grid-template-columns: repeat(2, 1fr);
    }
    
    /* Single column layout with flex for ordering */
    .stats-tab {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    
    .stats-tab > section,
    .stats-tab > .card {
      width: 100%;
      box-sizing: border-box;
    }
    
    /* ===== SECTION ORDERING ===== */
    .combat-stats-row { order: 1; }
    .abilities-saves-row { order: 2; }
    .skills-features-row { order: 3; }
    .weapons { order: 4; }
    .equipment-section { order: 5; }
    .trinkets-spells-row { order: 6; }
    .equipment-spells-row { order: 6; } /* Legacy fallback */
    
    /* Trinkets and Spellcasting - stack vertically on mobile */
    .trinkets-spells-row {
      flex-direction: column;
      gap: 12px;
    }
    
    .trinkets-spells-row .trinkets,
    .trinkets-spells-row .spellcasting-box {
      flex: none;
      width: 100%;
      max-width: none;
    }
    
    /* ===== FLOATING DICE BUTTON ===== */
    .floating-dice-btn {
      display: flex !important;
    }
    
    /* ===== COMBAT STATS ROW ===== */
    .combat-stats-row {
      display: grid !important;
      grid-template-columns: 0.85fr 1fr 1fr; /* MOBILE: Col 1 narrower, Cols 2&3 wider for Prof/Speed */
      grid-template-rows: auto auto;
      gap: 6px;
      background: var(--color-bg-card);
      border-radius: var(--radius-md);
      padding: 12px;
    }
    
    /* Hide grid dice button on mobile - use floating instead */
    .dice-box-collapsed {
      display: none !important;
    }
    
    .dice-box-desktop {
      display: none !important;
    }
    
    /* AC - remove shield shape, make regular box */
    .ac-shield {
      grid-column: 1;
      grid-row: 1;
      width: auto;
      min-width: 0;
      position: static;
      margin: 0;
      filter: none;
      background: var(--color-bg);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-md);
      padding: 6px 6px;
    }
    
    /* Hide the shield mask on mobile */
    .ac-shield::before {
      display: none !important;
    }
    
    .ac-shield .ac-label {
      font-size: 0.65rem;
      font-weight: 600;
      color: var(--color-text-muted);
      text-transform: uppercase;
      letter-spacing: 0.6px;
      margin-bottom: 4px;
    }
    
    .ac-shield .ac-value {
      font-size: 1.3rem;
      width: 50px;
      transform: none;
    }
    
    .ac-shield .ac-value-display {
      font-size: 1.3rem;
      transform: none;
    }
    
    /* Combat stats group flattens */
    .combat-stats-group {
      display: contents;
    }
    
    /* Row 1: AC, HP, Hit Dice */
    .combat-stats-group .hp-box {
      grid-column: 2;
      grid-row: 1;
    }
    
    .combat-stats-group .hd-box {
      grid-column: 3;
      grid-row: 1;
    }
    
    /* Row 2: Death Saves, Prof, Speed */
    .combat-stats-group .death-box {
      grid-column: 1;
      grid-row: 2;
    }
    
    .combat-stats-group .prof-box {
      grid-column: 2;
      grid-row: 2;
    }
    
    .combat-stats-group .speed-box {
      grid-column: 3;
      grid-row: 2;
    }
    
    /* MOBILE: HP/HD/Death Saves value spacing */
    .hp-values, .hd-values {
      gap: 8px; /* MOBILE: HP/HD value spacing (current / max) */
    }
    
    .death-values {
      gap: 10px; /* MOBILE: Death saves group spacing (✓0 and ✗0 groups) */
    }
    
    .death-group {
      gap: 4px; /* MOBILE: Death saves symbol spacing (✓/✗ and number) */
    }
    
    /* MOBILE: Hide Notes column in Weapons and Equipment tables */
    .weapon-notes-col,
    .equipment-notes-col {
      display: none !important;
    }
    
    /* ===== ABILITY SCORES + SAVING THROWS - COMBINED MOBILE VIEW ===== */
    /* Hide desktop view */
    .abilities-saves-desktop {
      display: none !important;
    }
    
    /* Show mobile combined view */
    .abilities-saves-mobile {
      display: block !important;
      order: 2;
    }
    
    .abilities-saves-mobile h3 {
      font-size: 0.85rem;
      margin-bottom: 10px;
    }
    
    .combined-stats-grid {
      grid-template-columns: repeat(2, 1fr);
      gap: 6px;
    }
    
    .combined-stat-box {
      padding: 10px 6px;  /* <-- BOX HEIGHT (increase top/bottom padding to make taller) */
    }
    
    .combined-stat-header {
      margin-bottom: 2px;
      padding-bottom: 0;
      border-bottom: none;
    }
    
    .combined-stat-name {
      font-size: 0.65rem;
    }
    
    /* ========== MOBILE: SCORE (the "10" in top-right corner) ========== */
    /* ADJUST font-size to change score number size */
    /* ADJUST width to change box width */
    .combined-stat-score {
      width: 30px !important;
      font-size: 0.72rem !important;  /* <-- SCORE FONT SIZE (20% larger) */
      padding: 2px 3px !important;
      border: 1px solid var(--color-border) !important;
    }
    
    /* ========== MOBILE: MODIFIER (the "+0" in center) ========== */
    /* ADJUST font-size to change modifier number size */
    /* ADJUST margin-top (negative = move up, positive = move down) */
    .combined-stat-mod {
      font-size: 1.5rem !important;  /* <-- MODIFIER FONT SIZE */
      font-weight: 600 !important;  /* Match HP box value weight */
      padding: 0 !important;
      margin-top: -16px !important;  /* <-- MODIFIER VERTICAL POSITION (negative = up) */
      margin-bottom: 12px !important;  /* <-- SPACE BETWEEN MODIFIER AND SAVE (increase for more gap) */
      margin-left: -8px !important;  /* <-- MODIFIER HORIZONTAL POSITION (negative = left) */
    }
    
    .combined-stat-body {
      flex-direction: column;
      align-items: center;
      gap: 0;
    }
    
    .combined-save-section {
      padding: 2px 6px;
      gap: 3px;
    }
    
    .combined-save-value {
      font-size: 0.85rem;
    }
    
    .combined-save-label {
      font-size: 0.45rem;
    }
    
    .prof-dot-small {
      width: 8px;
      height: 8px;
      border-width: 1.5px;
    }
    
    /* ===== SKILLS + FEATURES - REORDER FOR MOBILE ===== */
    .skills-features-row {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    
    .skills-profs-column {
      display: contents;
    }
    
    .skills-profs-column .skills {
      order: 1;
      width: 100%;
    }
    
    .skills-features-row .features {
      order: 2;
      width: 100%;
    }
    
    .skills-profs-column .proficiencies {
      order: 3;
      width: 100%;
    }
    
    .skills-list {
      display: flex !important;
      flex-direction: column !important;
      gap: 2px;
    }
    
    .skill-row {
      display: flex;
      align-items: center;
      padding: 4px 6px;
      gap: 6px;
      border-radius: var(--radius-sm);
    }
    
    .skill-row:hover {
      background: var(--color-bg);
    }
    
    .skill-mod {
      font-size: 0.85rem;
      font-weight: 700;
      min-width: 26px;
      color: var(--color-text);
    }
    
    .skill-name {
      font-size: 0.85rem;
      flex: 1;
    }
    
    .skill-attr {
      display: inline;
      font-size: 0.7rem;
      color: var(--color-text-muted);
    }
    
    .prof-dot {
      width: 16px;
      height: 16px;
      min-width: 16px;
      flex-shrink: 0;
    }
    
    /* ===== FEATURES - MOBILE COMPACT VIEW ===== */
    .feature-item {
      padding: 8px 10px;
      cursor: pointer;
    }
    
    .feature-header {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    
    .feature-title {
      font-size: 0.85rem;
      flex: 1;
    }
    
    .feature-source {
      display: none;
    }
    
    /* Resource tracker sizing for features on mobile */
    .resource-tracker {
      padding: 2px 6px;
    }
    
    .resource-tracker .resource-current {
      width: 24px;
      padding: 2px 4px;
      font-size: 0.75rem;
    }
    
    .resource-tracker .resource-separator,
    .resource-tracker .resource-max {
      font-size: 0.75rem;
    }
    
    .spell-uses-tracker {
      padding: 2px 6px;
    }
    
    .spell-uses-tracker .resource-current {
      width: 24px;
      padding: 2px 4px;
      font-size: 0.75rem;
    }
    
    .spell-uses-tracker .resource-separator,
    .spell-uses-tracker .resource-max {
      font-size: 0.75rem;
    }
    
    .mobile-expand-icon {
      display: inline-block;
      font-size: 1.2rem;
      color: var(--color-text-muted);
      margin-left: auto;
    }
    
    .feature-description {
      display: none !important;
    }
    
    .feature-option-select,
    .feature-selected-option {
      display: none !important;
    }
    
    /* ===== WEAPONS - MOBILE VIEW ===== */
    .weapons-desktop {
      display: none !important;
    }
    
    .weapons-mobile {
      display: flex !important;
      flex-direction: column;
      gap: 4px;
    }
    
    .weapon-mobile-item {
      display: flex;
      align-items: center;
      padding: 10px 12px;
      background: var(--color-bg);
      border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
      border-left: 3px solid var(--color-accent);
      cursor: pointer;
      gap: 6px; /* <-- ROW ITEM SPACING: adjust gap between all row elements */
    }
    
    .weapon-mobile-item.equipped {
      background: rgba(139, 92, 42, 0.1);
    }
    
    .weapon-mobile-item.not-proficient {
      background: rgba(234, 179, 8, 0.15);
      border-left-color: #eab308;
    }
    
    .weapon-mobile-info {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    
    .weapon-mobile-name {
      flex: 1;
      font-weight: 600;
      font-size: 0.9rem;
      color: var(--color-accent);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    
    .weapon-mobile-atk {
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--color-accent);
      flex-shrink: 0;
    }
    
    /* ===== EQUIPMENT - MOBILE VIEW ===== */
    .equipment-desktop {
      display: none !important;
    }
    
    .equipment-mobile {
      display: flex !important;
      flex-direction: column;
      gap: 4px;
      margin-top: 12px;
    }
    
    /* ===== EQUIPMENT & SPELLCASTING ===== */
    .equipment-spells-row {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    
    .equipment-spells-row .equipment {
      order: 1;
      width: 100%;
    }
    
    .equipment-spells-row .spellcasting-box {
      order: 2;
      width: 100%;
      max-width: none; /* Override desktop max-width */
    }
    
    /* Equipment list */
    .equipment-list {
      max-width: 100%;
    }
    
    .equipment-input {
      max-width: calc(100% - 30px);
    }
    
    /* Spellcasting - prevent overflow */
    .spellcasting-box {
      overflow-x: hidden;
    }
    
    .spell-stats-row {
      flex-wrap: nowrap; /* Keep on same line even on mobile */
      gap: 4px;
    }
    
    .spell-stat-box {
      flex: 1 1 0;
      min-width: 0;
      text-align: center;
      align-items: center;
      padding: 3px 2px;
    }
    
    .spell-stat-box .spell-stat-label {
      text-align: center !important;
      width: 100%;
      display: block;
      font-size: 0.5rem;
    }
    
    .spell-stat-input {
      text-align: center;
      font-size: 0.95rem;
      max-width: 35px;
      margin: 0 auto;
    }
    
    .slots-row {
      flex-wrap: wrap;
      justify-content: flex-start;
      gap: 8px;
    }
    
    .slot-box {
      min-width: auto;
    }
    
    /* Equipment header - title left, coins right on mobile */
    .equipment-header {
      display: flex !important;
      flex-direction: row !important;
      align-items: center;
      justify-content: space-between !important;
      gap: 8px;
      flex-wrap: nowrap;
    }
    
    .equipment-header h3 {
      margin: 0;
      flex-shrink: 0;
    }
    
    /* Coin row - compact for mobile */
    .coin-row {
      display: flex !important;
      flex-wrap: nowrap;
      gap: 4px;
      width: auto;
      justify-content: flex-end;
      margin-left: auto;
    }
    
    .coin-inline {
      flex: 0 0 auto;
    }
    
    .coin-inline input {
      width: 36px;
      font-size: 0.7rem !important; /* FORCE same size as desktop */
      padding: 2px;
    }
    
    .coin-dot {
      width: 12px;
      height: 12px;
    }
    
    /* ===== DICE MODAL ===== */
    .dice-pool-overlay {
      padding: 12px;
      align-items: center;
    }
    
    .dice-pool-modal {
      max-width: 100%;
      border-radius: var(--radius-lg);
      padding: 20px 16px 24px;
      max-height: 80vh;
    }
    
    .dice-modal-buttons {
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
    }
    
    .dice-modal-buttons button {
      padding: 14px 8px;
      font-size: 1rem;
    }
    
    /* ===== DICE - 50% smaller on mobile ===== */
    .die.d20 {
      width: 30px;
      height: 30px;
    }
    
    .die.d12 {
      width: 29px;
      height: 29px;
    }
    
    .die.d10 {
      width: 28px;
      height: 28px;
    }
    
    .die.d8 {
      width: 26px;
      height: 26px;
    }
    
    .die.d6 {
      width: 25px;
      height: 25px;
    }
    
    .die.d4 {
      width: 24px;
      height: 24px;
    }
    
    .die-value {
      font-size: 0.8rem;
    }
    
    /* ===== GENERAL MOBILE IMPROVEMENTS ===== */
    .card {
      padding: 10px;
      overflow: hidden;
    }
    
    .card h3 {
      font-size: 0.9rem;
      margin-bottom: 8px;
    }
    
    input[type="number"],
    input[type="text"] {
      font-size: 16px; /* Prevents iOS zoom on focus */
    }
    
    /* Coin inputs - FORCE 0.7rem, override the 16px rule above */
    .coin-inline input,
    .coin-inline input[type="number"] {
      font-size: 0.7rem !important;
    }
    
    /* Tables - prevent overflow */
    table {
      width: 100%;
      table-layout: fixed;
    }
  }
  
  /* ============================================
     SMALL MOBILE BREAKPOINT (under 480px)
     ============================================ */
  @media (max-width: 480px) {
    .character-sheet {
      padding: 12px 0 80px;
    }
    
    /* Header adjustments */
    .char-name-display {
      font-size: 1.3rem;
    }
    
    .char-summary-line {
      font-size: 0.7rem;
    }
    
    /* Tabs become scrollable */
    .sheet-tabs {
      overflow-x: auto;
      flex-wrap: nowrap;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
    }
    
    .sheet-tabs::-webkit-scrollbar {
      display: none;
    }
    
    .sheet-tabs > button {
      padding: 6px 10px;
      font-size: 0.8rem;
      flex-shrink: 0;
    }
    
    /* Status bar adjustments for small screens */
    .mobile-status-bar {
      padding: 10px 0;
      gap: 6px;
    }
    
    .conditions-toggle {
      padding: 4px 8px;
      font-size: 0.75rem;
    }
    
    .mobile-status-bar .inspiration-star {
      font-size: 2rem;
    }
    
    /* Profile picture on very small screens */
    .profile-picture {
      width: 56px;
      height: 56px;
    }
    
    /* Combat stats - keep font sizes consistent with desktop */
    .combat-stats-row {
      gap: 4px;
    }
    
    .ac-shield .ac-value,
    .ac-shield .ac-value-display {
      font-size: 1.3rem; /* Match mobile 639px breakpoint */
    }
    
    .hp-display .hp-current,
    .hp-display .hp-max {
      width: 34px;
      font-size: 1.1rem; /* Match desktop */
    }
    
    .hd-display input {
      width: 34px;
      font-size: 1.1rem; /* Match desktop */
    }
    
    .death-display input {
      width: 28px;
      font-size: 1.1rem; /* Match desktop */
    }
    
    /* Combined abilities+saves - 2 columns on tiny screens */
    .combined-stats-grid {
      grid-template-columns: repeat(2, 1fr);
      gap: 4px;
    }
    
    .combined-stat-box {
      padding: 8px 5px;  /* <-- BOX HEIGHT (tiny screens) */
    }
    
    .combined-stat-name {
      font-size: 0.55rem;
    }
    
    /* ========== TINY SCREENS: MODIFIER ========== */
    .combined-stat-mod {
      font-size: 1.3rem !important;  /* <-- MODIFIER FONT SIZE (tiny screens) */
      padding: 0 !important;
      margin-top: -14px !important;  /* <-- MODIFIER VERTICAL POSITION */
      margin-bottom: 10px !important;  /* <-- SPACE BETWEEN MODIFIER AND SAVE (increase for more gap) */
      margin-left: -6px !important;  /* <-- MODIFIER HORIZONTAL POSITION (negative = left) */
    }
    
    /* ========== TINY SCREENS: SCORE ========== */
    .combined-stat-score {
      width: 26px !important;
      font-size: 0.6rem !important;  /* <-- SCORE FONT SIZE (tiny screens, 20% larger) */
    }
    
    .combined-save-value {
      font-size: 0.8rem;
    }
    
    .combined-save-label {
      font-size: 0.4rem;
    }
    
    /* Conditions menu */
    .conditions-grid {
      grid-template-columns: repeat(2, 1fr);
    }
    
    .quick-stats-grid {
      flex-direction: column;
      align-items: flex-start;
    }
    
    /* Coin row - FORCE same font size as desktop */
    .coin-inline input {
      width: 36px;
      font-size: 0.7rem !important; /* FORCE same size as desktop */
    }
    
    .coin-dot {
      width: 10px;
      height: 10px;
    }
  }
  
  /* Feat Modal */
  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    padding: 20px;
  }
  
  .modal {
    background: white;
    border-radius: var(--radius-md);
    padding: 24px;
    max-width: 500px;
    width: 100%;
    max-height: 80vh;
    overflow-y: auto;
    cursor: default;
    position: relative;
  }
  
  .modal-close {
    position: absolute;
    top: 12px;
    right: 12px;
    background: none;
    border: none;
    font-size: 1.5rem;
    color: var(--color-text-muted);
    cursor: pointer;
    padding: 4px 8px;
    line-height: 1;
  }
  
  .modal-close:hover {
    color: var(--color-accent);
  }
  
  .modal h3 {
    margin: 0 0 16px;
    font-family: var(--font-display);
    color: var(--color-accent);
  }
  
  .feat-select-wrapper {
    margin-bottom: 16px;
  }
  
  .feat-select {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 0.95rem;
    cursor: pointer;
  }
  
  .feat-select:focus {
    outline: none;
    border-color: var(--color-accent);
  }
  
  .feat-preview {
    background: var(--color-bg);
    border-radius: var(--radius-sm);
    padding: 12px;
    margin-bottom: 16px;
  }
  
  .feat-prereq {
    color: var(--color-text-muted);
    font-size: 0.85rem;
    margin: 0 0 8px;
  }
  
  .feat-desc {
    font-size: 0.9rem;
    line-height: 1.5;
    margin: 0;
    color: var(--color-text);
  }
  
  .modal-actions {
    display: flex;
    gap: 10px;
    justify-content: flex-end;
  }
  
  .btn-secondary {
    background: transparent;
    border: 1px solid var(--color-border);
    color: var(--color-text);
  }
  
  .btn-secondary:hover {
    background: var(--color-bg);
  }
  
  .btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  
  /* Profile Picture Crop Modal */
  .crop-modal {
    max-width: 280px;
    padding: 16px;
    overflow: visible;
  }
  
  .crop-modal h3 {
    margin: 0 0 12px;
    font-size: 1rem;
  }
  
  .crop-container {
    width: 180px;
    height: 180px;
    margin: 0 auto 12px;
    position: relative;
    overflow: hidden;
    border-radius: 50%;
    /* Checkerboard pattern for transparency */
    background-color: #fff;
    background-image: 
      linear-gradient(45deg, #e0e0e0 25%, transparent 25%),
      linear-gradient(-45deg, #e0e0e0 25%, transparent 25%),
      linear-gradient(45deg, transparent 75%, #e0e0e0 75%),
      linear-gradient(-45deg, transparent 75%, #e0e0e0 75%);
    background-size: 16px 16px;
    background-position: 0 0, 0 8px, 8px -8px, -8px 0px;
    cursor: grab;
    touch-action: none;
  }
  
  .crop-container:active {
    cursor: grabbing;
  }
  
  .crop-image {
    position: absolute;
    top: 50%;
    left: 50%;
    max-width: none;
    user-select: none;
    -webkit-user-drag: none;
    transform-origin: center center;
  }
  
  .crop-circle-mask {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    box-shadow: 0 0 0 1000px rgba(0, 0, 0, 0.5);
    pointer-events: none;
  }
  
  .crop-zoom-slider {
    width: 100%;
    height: 4px;
    margin-bottom: 12px;
    -webkit-appearance: none;
    appearance: none;
    background: var(--color-border);
    border-radius: 2px;
    outline: none;
  }
  
  .crop-zoom-slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--color-accent);
    cursor: pointer;
    border: none;
  }
  
  .crop-zoom-slider::-moz-range-thumb {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--color-accent);
    cursor: pointer;
    border: none;
  }
  
  .crop-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
  
  .crop-actions .btn-sm {
    padding: 6px 14px;
    font-size: 0.85rem;
  }
  
  /* Character Info Modal */
  .char-info-modal {
    max-width: 550px;
  }
  
  .char-info-form {
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin-bottom: 20px;
  }
  
  .form-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
    flex: 1;
  }
  
  .form-group-sm {
    flex: 0 0 80px;
  }
  
  .form-group label {
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--color-text-muted);
    text-transform: uppercase;
  }
  
  .form-group input,
  .form-group select {
    padding: 10px 12px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 0.95rem;
    background: white;
  }
  
  .form-group input:focus,
  .form-group select:focus {
    outline: none;
    border-color: var(--color-accent);
  }
  
  .form-row {
    display: flex;
    gap: 12px;
  }
  
  .custom-input-row {
    display: flex;
    gap: 8px;
  }
  
  .custom-input-row input {
    flex: 1;
  }
  
  /* Spell Link Buttons */
  .spell-link {
    background: none;
    border: none;
    padding: 0;
    font: inherit;
    color: var(--color-accent);
    cursor: pointer;
    text-decoration: none;
  }
  
  .spell-link:hover {
    text-decoration: underline;
  }
  
  .spell-link em {
    font-style: italic;
  }
  
  /* Spell Overlay */
  .spell-overlay-bg {
    z-index: 1100;
  }
  
  .spell-overlay-content {
    background: white;
    border-radius: var(--radius-lg);
    max-width: 600px;
    width: 100%;
    max-height: 85vh;
    overflow: hidden;
    position: relative;
    display: flex;
    flex-direction: column;
  }
  
  .spell-overlay-header {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px 24px 16px;
    background: white;
    border-bottom: 1px solid var(--color-border);
    position: relative;
    flex-shrink: 0;
  }
  
  .spell-overlay-header .modal-close {
    position: absolute;
    right: 16px;
    top: 50%;
    transform: translateY(-50%);
  }
  
  .spell-overlay-body {
    padding: 20px 24px 24px;
    overflow-y: auto;
    flex: 1;
  }
  
  .spell-overlay-title {
    font-family: var(--font-display);
    font-size: 1.8rem;
    color: var(--color-accent);
    text-align: center;
    margin: 0;
  }
  
  .spell-stats-card {
    background: var(--color-bg);
    border-radius: var(--radius-md);
    padding: 16px;
    margin-bottom: 20px;
  }
  
  .spell-stat-row {
    display: flex;
    padding: 6px 0;
    border-bottom: 1px solid var(--color-border);
  }
  
  .spell-stat-row:last-child {
    border-bottom: none;
  }
  
  .spell-stat-label {
    width: 130px;
    font-weight: 600;
    font-size: 0.85rem;
    color: var(--color-text);
    flex-shrink: 0;
  }
  
  .spell-stat-value {
    font-size: 0.85rem;
    color: var(--color-text-muted);
  }
  
  .spell-description {
    line-height: 1.7;
    font-size: 0.95rem;
  }
  
  .spell-description p {
    margin: 0 0 12px;
  }
  
  .spell-higher-levels {
    margin-top: 16px;
    padding-top: 12px;
    border-top: 1px solid var(--color-border);
  }
  
  @media (max-width: 600px) {
    .form-row {
      flex-direction: column;
    }
    
    .form-group-sm {
      flex: 1;
    }
    
    .spell-overlay-content {
      max-height: 90vh;
    }
    
    .spell-overlay-header {
      padding: 16px;
    }
    
    .spell-overlay-body {
      padding: 16px;
    }
    
    .spell-overlay-title {
      font-size: 1.4rem;
    }
    
    .spell-stat-label {
      width: 100px;
    }
  }
</style>
