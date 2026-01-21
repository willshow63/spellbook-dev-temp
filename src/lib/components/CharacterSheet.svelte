<script>
  import { characters, activeCharacterId, activeCharacter, skillAttributes, skillNames, attributeNames, getModifier, getProficiencyBonus } from '$lib/stores/characters.js';
  import { spellbooks, activeSpellbookId, activeTab, referringCharacterId } from '$lib/stores/spellbook.js';
  import { getAutoFeatures } from '$lib/data/features.js';
  import { getAllWeapons, getWeaponByName, calculateAttackBonus, calculateDamage, formatAttackBonus } from '$lib/data/weapons.js';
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
  
  // Character info editing state (now uses modal)
  let showCharInfoModal = false;
  
  // Proficiencies editing state
  let editingProficiencies = false;
  
  // Spell overlay state
  let showSpellOverlay = false;
  let selectedSpell = null;
  
  // Feat selection state
  let showFeatModal = false;
  let selectedFeat = '';
  
  // Conditions with icons and colors
  const conditionsList = [
    { name: 'Blinded', icon: '👁️', color: '#6B7280' },
    { name: 'Charmed', icon: '💕', color: '#EC4899' },
    { name: 'Deafened', icon: '🔇', color: '#6B7280' },
    { name: 'Frightened', icon: '😨', color: '#8B5CF6' },
    { name: 'Grappled', icon: '🤝', color: '#F59E0B' },
    { name: 'Incapacitated', icon: '💫', color: '#EF4444' },
    { name: 'Invisible', icon: '👻', color: '#A5B4FC' },
    { name: 'Paralyzed', icon: '⚡', color: '#FBBF24' },
    { name: 'Petrified', icon: '🗿', color: '#78716C' },
    { name: 'Poisoned', icon: '☠️', color: '#22C55E' },
    { name: 'Prone', icon: '🔻', color: '#F97316' },
    { name: 'Restrained', icon: '⛓️', color: '#64748B' },
    { name: 'Stunned', icon: '💥', color: '#FACC15' },
    { name: 'Unconscious', icon: '😵', color: '#1F2937' },
    { name: 'Exhaustion', icon: '😩', color: '#7C3AED' },
    { name: 'Concentrating', icon: '🎯', color: '#3B82F6' }
  ];
  
  let showConditionsMenu = false;
  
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
  
  // Auto-populated features based on class/race/level
  $: autoFeatures = char ? getAutoFeatures(char.charclass, char.race, char.level || 1) : [];
  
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
    return attrMod + profMod;
  }
  
  function getSaveModifier(attr) {
    if (!char) return 0;
    const attrMod = getModifier(char[attr] || 10);
    const isProficient = char.saves?.[attr] === 1;
    return attrMod + (isProficient ? profBonus : 0);
  }
  
  function formatModifier(mod) {
    return mod >= 0 ? `+${mod}` : `${mod}`;
  }
  
  // Weapon management
  function addWeapon() {
    characters.addToArray(char.id, 'weapons', { name: '', attack: '', damage: '', range: '', notes: '', isCustom: true });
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
      // Calculate attack bonus (includes magic bonus) and damage (no magic bonus)
      const attackBonus = calculateAttackBonus(weaponData, strMod, dexMod, profBonus, true) + magicBonus;
      const damage = calculateDamage(weaponData, strMod, dexMod);
      
      // Use the full name with +N if it was a magic weapon
      const displayName = magicBonus > 0 ? `${weaponData.name} +${magicBonus}` : weaponData.name;
      
      const weapon = {
        name: displayName,
        attack: formatAttackBonus(attackBonus),
        damage: damage,
        range: weaponData.range || '—',
        notes: weaponData.properties || '',
        isCustom: false,
        magicBonus: magicBonus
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
  
  // Dice roller - 3D Dice Pool System
  let showDiceOverlay = false;
  let dicePool = []; // Array of { type: 'd20', count: 1 }
  let diceModifier = 0;
  let lastDiceResult = null;
  let showDicePoolBuilder = false;
  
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
        <div class="char-identity">
          <div class="char-name-line">
            <span class="char-name-display">{char.charname || 'Unnamed Character'}</span>
            <span class="char-summary">
              {#if char.charclass || char.race || char.background || char.alignment}
                {#if char.charclass}Lv {char.level || 1} {char.charclass}{/if}{#if char.race}{#if char.charclass} • {/if}{char.race}{/if}{#if char.background}{#if char.charclass || char.race} • {/if}{char.background}{/if}{#if char.alignment}{#if char.charclass || char.race || char.background} • {/if}{char.alignment}{/if}
              {:else}
                <em class="no-info">Click ✎ to add details</em>
              {/if}
            </span>
            <button class="edit-info-btn" on:click={() => showCharInfoModal = true} title="Edit character info">✎</button>
          </div>
        </div>
      </div>
      
      <!-- Sub-tabs -->
      <div class="sheet-tabs">
        <button class:active={activeSheetTab === 'stats'} on:click={() => activeSheetTab = 'stats'}>Stats</button>
        <button class:active={activeSheetTab === 'notes'} on:click={() => activeSheetTab = 'notes'}>Notes</button>
        <button class:active={activeSheetTab === 'spells'} on:click={() => activeSheetTab = 'spells'}>Spells</button>
        <button class:active={activeSheetTab === 'backstory'} on:click={() => activeSheetTab = 'backstory'}>Backstory</button>
        
        <!-- Status and Inspiration in tab bar -->
        <div class="tab-bar-right">
          <div class="conditions-wrapper">
            {#if (char.conditions?.length || 0) > 0}
              <div class="active-conditions">
                {#each char.conditions as condName}
                  {@const cond = conditionsList.find(c => c.name === condName)}
                  {#if cond}
                    <span 
                      class="condition-badge" 
                      style="background-color: {cond.color}"
                      title={cond.name}
                      on:click={() => toggleCondition(cond.name)}
                    >{cond.icon}</span>
                  {/if}
                {/each}
              </div>
            {/if}
            <button class="conditions-toggle" on:click={() => showConditionsMenu = !showConditionsMenu} title="Conditions">
              {#if (char.conditions?.length || 0) > 0}
                <span class="conditions-count">{char.conditions.length}</span>
              {/if}
              <span class="conditions-text">Status</span>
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
                      class:active={hasCondition(cond.name)}
                      style="--cond-color: {cond.color}"
                      on:click={() => toggleCondition(cond.name)}
                    >
                      <span class="cond-icon">{cond.icon}</span>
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
      
      <!-- Stats Tab -->
      {#if activeSheetTab === 'stats'}
        <div class="tab-content stats-tab">
          <!-- Combat Stats Row -->
          <section class="combat-stats-row">
            <div class="ac-shield">
              <span class="ac-label">AC</span>
              <input type="number" class="ac-value" value={char.armor_class} on:input={(e) => updateField('armor_class', parseInt(e.target.value) || 0)} />
            </div>
            <div class="combat-box hp-box">
              <label>HP</label>
              <div class="hp-display">
                <input type="number" class="hp-current stat-white" value={char.hp_cur} on:input={(e) => updateField('hp_cur', parseInt(e.target.value) || 0)} />
                <span class="hp-separator">/</span>
                <input type="number" class="hp-max stat-transparent" value={char.hp_max} on:input={(e) => updateField('hp_max', parseInt(e.target.value) || 0)} />
              </div>
            </div>
            <div class="combat-box hd-box">
              <label>Hit Dice</label>
              <div class="hd-display">
                <input type="number" class="stat-white" value={char.hd_cur} on:input={(e) => updateField('hd_cur', parseInt(e.target.value) || 0)} />
                <span>/</span>
                <input type="number" class="stat-transparent" value={char.hd_max} on:input={(e) => updateField('hd_max', parseInt(e.target.value) || 0)} />
              </div>
            </div>
            <div class="combat-box death-box">
              <label>Death Saves</label>
              <div class="death-display">
                <span class="death-label">✓</span>
                <input type="number" class="stat-white" min="0" max="3" value={char.deathSave?.success || 0} on:input={(e) => updateNestedField('deathSave', 'success', parseInt(e.target.value) || 0)} />
                <span class="death-label">✗</span>
                <input type="number" class="stat-white" min="0" max="3" value={char.deathSave?.fail || 0} on:input={(e) => updateNestedField('deathSave', 'fail', parseInt(e.target.value) || 0)} />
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
            <div class="combat-box dice-box">
              <label>Dice</label>
              <div class="dice-buttons-row">
                <button on:click={() => quickRoll('d20')}>d20</button>
                <button on:click={() => quickRoll('d12')}>d12</button>
                <button on:click={() => quickRoll('d10')}>d10</button>
                <button on:click={() => quickRoll('d8')}>d8</button>
                <button on:click={() => quickRoll('d6')}>d6</button>
                <button on:click={() => quickRoll('d4')}>d4</button>
              </div>
            </div>
          </section>
          
          <!-- Ability Scores (combined with Saves) -->
          <section class="ability-scores">
            {#key JSON.stringify(char.saves)}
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
                  <div class="attr-save">
                    <button 
                      class="prof-dot" 
                      class:proficient={char.saves?.[attr] === 1}
                      on:click={() => cycleSaveProficiency(attr)}
                    ></button>
                    <span class="save-value">{formatModifier(getModifier(char[attr] || 10) + (char.saves?.[attr] === 1 ? profBonus : 0))}</span>
                    <span class="save-label">SAVE</span>
                  </div>
                </div>
              {/each}
            </div>
            {/key}
          </section>
          
          <!-- Skills + Features Row -->
          <section class="skills-features-row">
            <div class="skills-profs-column">
              <div class="skills card">
                <h3>Skills</h3>
                <div class="skills-list">
                  {#each Object.entries(skillNames) as [key, name]}
                    {@const profLevel = char.skills?.[key] || 0}
                    <div class="skill-row">
                      <button 
                        class="prof-dot" 
                        class:proficient={profLevel === 1}
                        class:expert={profLevel === 2}
                        on:click={() => cycleProficiency('skills', key)}
                      ></button>
                      <span class="skill-mod">{formatModifier(getSkillModifier(key, profLevel))}</span>
                      <span class="skill-name">{name}</span>
                      <span class="skill-attr">({skillAttributes[key].substring(0, 3).toUpperCase()})</span>
                    </div>
                  {/each}
                </div>
              </div>
              <div class="proficiencies card">
                <h3>Other Proficiencies</h3>
                {#if editingProficiencies}
                  <textarea 
                    class="proficiencies-textarea"
                    value={char.proficiencies_other} 
                    on:input={(e) => updateField('proficiencies_other', e.target.value)}
                    on:blur={() => editingProficiencies = false}
                    placeholder="Languages, tools, armor, etc."
                    autofocus
                  ></textarea>
                {:else}
                  <div 
                    class="proficiencies-display"
                    on:click={() => editingProficiencies = true}
                  >
                    {#if char.proficiencies_other}
                      {char.proficiencies_other}
                    {:else}
                      <span class="placeholder-text">Click to add proficiencies...</span>
                    {/if}
                  </div>
                {/if}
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
                    <div class="feature-item auto">
                      <div class="feature-header">
                        <span class="feature-title">{feature.title}</span>
                        {#if hasResource && maxUses < 999}
                          <div class="resource-tracker">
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
                      </div>
                      <p class="feature-description">{@html parseDescriptionWithSpells(feature.description)}</p>
                      
                      {#if feature.hasOptions}
                        <div class="feature-option-select">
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
            <table class="weapons-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th class="text-center">Atk</th>
                  <th class="text-center">Damage</th>
                  <th class="text-center">Range</th>
                  <th>Notes</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {#each char.weapons || [] as weapon, i}
                  {@const isEditing = editingWeaponIndex === i}
                  <tr class="weapon-row" class:editing={isEditing}>
                    <td class="weapon-name-cell">
                      {#if isEditing}
                        <input 
                          type="text" 
                          class="weapon-input"
                          list="weapons-datalist-{i}"
                          value={weapon.name}
                          on:input={(e) => updateWeapon(i, 'name', e.target.value)}
                          on:change={(e) => selectWeaponFromList(i, e.target.value)}
                          placeholder="Weapon name"
                        />
                        <datalist id="weapons-datalist-{i}">
                          {#each weaponsList as w}
                            <option value={w.name}>{w.name}</option>
                          {/each}
                        </datalist>
                      {:else}
                        <span class="weapon-name">{weapon.name || '—'}</span>
                      {/if}
                    </td>
                    <td class="text-center">
                      {#if isEditing}
                        <input type="text" class="weapon-input weapon-input-sm" value={weapon.attack} on:input={(e) => updateWeapon(i, 'attack', e.target.value)} placeholder="+0" />
                      {:else}
                        <span class="weapon-cell-text">{weapon.attack || '—'}</span>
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
                    <td>
                      {#if isEditing}
                        <input type="text" class="weapon-input" value={weapon.notes || ''} on:input={(e) => updateWeapon(i, 'notes', e.target.value)} placeholder="Properties" />
                      {:else}
                        <span class="weapon-cell-text weapon-notes-text">{weapon.notes || '—'}</span>
                      {/if}
                    </td>
                    <td class="weapon-actions-cell">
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
            <button class="add-btn" on:click={addWeapon}>+ Add Weapon</button>
          </section>
          
          <!-- Equipment + Spell Slots Row -->
          <section class="equipment-spells-row">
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
              <div class="equipment-list">
                {#each char.equipment || [] as item, i}
                  <div class="equipment-item">
                    <input 
                      type="text" 
                      class="equipment-input"
                      value={item} 
                      on:input={(e) => updateListItem('equipment', i, e.target.value)} 
                      placeholder="Item..."
                    />
                    <button class="remove-btn-subtle" on:click={() => removeListItem('equipment', i)}>×</button>
                  </div>
                {/each}
                <button class="add-btn-inline" on:click={() => addListItem('equipment')}>+ Add</button>
              </div>
            </div>
            
            <div class="spellcasting-box card">
              <h3>Spellcasting</h3>
              <div class="spell-stats-row">
                <div class="spell-stat-box">
                  <span class="spell-stat-label">Ability</span>
                  <input 
                    type="text" 
                    class="spell-stat-input spell-ability-text"
                    value={char.spellcastingAbility || ''} 
                    on:input={(e) => updateField('spellcastingAbility', e.target.value)}
                    placeholder="INT"
                  />
                </div>
                <div class="spell-stat-box">
                  <span class="spell-stat-label">Attack</span>
                  <input 
                    type="number" 
                    class="spell-stat-input"
                    value={char.spellAttackBonus || ''} 
                    on:input={(e) => updateField('spellAttackBonus', parseInt(e.target.value) || 0)}
                    placeholder="—"
                  />
                </div>
                <div class="spell-stat-box">
                  <span class="spell-stat-label">Save DC</span>
                  <input 
                    type="number" 
                    class="spell-stat-input"
                    value={char.spellSaveDC || ''} 
                    on:input={(e) => updateField('spellSaveDC', parseInt(e.target.value) || 0)}
                    placeholder="—"
                  />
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
      {#if activeSheetTab === 'notes'}
        <div class="tab-content notes-tab">
          <!-- Personality -->
          <section class="personality card">
            <h3>Personality</h3>
            <div class="personality-field">
              <label>Traits</label>
              <textarea value={char.traits} on:input={(e) => updateField('traits', e.target.value)} placeholder="Personality traits..."></textarea>
            </div>
            <div class="personality-field">
              <label>Ideals</label>
              <textarea value={char.ideals} on:input={(e) => updateField('ideals', e.target.value)} placeholder="Ideals..."></textarea>
            </div>
            <div class="personality-field">
              <label>Bonds</label>
              <textarea value={char.bonds} on:input={(e) => updateField('bonds', e.target.value)} placeholder="Bonds..."></textarea>
            </div>
            <div class="personality-field">
              <label>Flaws</label>
              <textarea value={char.flaws} on:input={(e) => updateField('flaws', e.target.value)} placeholder="Flaws..."></textarea>
            </div>
            <div class="personality-field">
              <label>Appearance</label>
              <textarea value={char.appearance} on:input={(e) => updateField('appearance', e.target.value)} placeholder="Physical description..."></textarea>
            </div>
          </section>
          
          <!-- Languages -->
          <section class="languages card">
            <h3>Languages</h3>
            <textarea value={char.languages} on:input={(e) => updateField('languages', e.target.value)} placeholder="Common, Elvish, etc."></textarea>
          </section>
          
          <!-- NPCs -->
          <section class="npcs card">
            <h3>NPCs</h3>
            <div class="npc-list">
              {#each char.npcs || [] as npc, i}
                <div class="npc-item">
                  <input type="text" value={npc.name} on:input={(e) => updateNpc(i, 'name', e.target.value)} placeholder="NPC Name" />
                  <textarea value={npc.notes} on:input={(e) => updateNpc(i, 'notes', e.target.value)} placeholder="Notes about this NPC..."></textarea>
                  <button class="remove-btn" on:click={() => removeNpc(i)}>× Remove</button>
                </div>
              {/each}
            </div>
            <button class="add-btn" on:click={addNpc}>+ Add NPC</button>
          </section>
          
          <!-- Inventory -->
          <section class="inventory card">
            <h3>Inventory</h3>
            <div class="list-items">
              {#each char.inventory || [] as item, i}
                <div class="list-item">
                  <input type="text" value={item} on:input={(e) => updateListItem('inventory', i, e.target.value)} />
                  <button class="remove-btn" on:click={() => removeListItem('inventory', i)}>×</button>
                </div>
              {/each}
            </div>
            <button class="add-btn" on:click={() => addListItem('inventory')}>+ Add Item</button>
          </section>
          
          <!-- Special Items -->
          <section class="special-items card">
            <h3>Special Items</h3>
            {#each char.special_items || [] as item, i}
              <div class="special-item">
                <input type="text" value={item.name} on:input={(e) => characters.updateSpecialItem(char.id, i, e.target.value, item.desc)} placeholder="Item Name" />
                <textarea value={item.desc} on:input={(e) => characters.updateSpecialItem(char.id, i, item.name, e.target.value)} placeholder="Description..."></textarea>
              </div>
            {/each}
          </section>
          
          <!-- General Notes -->
          <section class="general-notes card">
            <h3>Character Notes</h3>
            <textarea value={char.notes} on:input={(e) => updateField('notes', e.target.value)} placeholder="General notes..."></textarea>
          </section>
        </div>
      {/if}
      
      <!-- Spells Tab -->
      {#if activeSheetTab === 'spells'}
        <div class="tab-content spells-tab">
          <section class="spellcasting card">
            <h3>Spellcasting</h3>
            <div class="spell-stats">
              <div class="spell-stat">
                <label>Spellcasting Ability</label>
                <input type="text" value={char.spell_ability} on:input={(e) => updateField('spell_ability', e.target.value)} placeholder="INT" />
              </div>
              <div class="spell-stat">
                <label>Spell Attack</label>
                <input type="text" value={char.spell_attack} on:input={(e) => updateField('spell_attack', e.target.value)} placeholder="+5" />
              </div>
              <div class="spell-stat">
                <label>Spell Save DC</label>
                <input type="text" value={char.spell_save} on:input={(e) => updateField('spell_save', e.target.value)} placeholder="13" />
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
      
      <!-- Backstory Tab -->
      {#if activeSheetTab === 'backstory'}
        <div class="tab-content backstory-tab">
          <section class="backstory card">
            <h3>Backstory</h3>
            <textarea 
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
      on:result={handleDiceResult}
      on:close={closeDiceOverlay}
    />
  </div>
  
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
  
  <!-- Spell Overlay -->
  {#if showSpellOverlay && selectedSpell}
    <div class="modal-overlay spell-overlay-bg" on:click={closeSpellOverlay}>
      <div class="spell-overlay-content" on:click|stopPropagation>
        <button class="modal-close" on:click={closeSpellOverlay}>×</button>
        
        <h2 class="spell-overlay-title">{selectedSpell.name}</h2>
        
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
    margin-bottom: 20px;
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
  
  .char-identity {
    flex: 1;
    min-width: 0;
  }
  
  .char-name-line {
    display: flex;
    align-items: baseline;
    gap: 8px;
    flex-wrap: wrap;
  }
  
  .char-name-display {
    font-family: var(--font-display);
    font-size: 1.5rem;
    font-weight: 600;
    color: var(--color-text);
    white-space: nowrap;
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
    font-size: 0.85rem;
    opacity: 0.5;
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
  
  /* Tab bar right side - inspiration */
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
    text-shadow: 0 0 8px rgba(212, 165, 22, 0.6);
  }
  
  .tab-content {
    display: grid;
    gap: 16px;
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
    width: 60px;
    height: 65px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    position: relative;
    background: var(--color-bg-card);
    border: 2px solid var(--color-border);
    border-radius: 50% 50% 50% 50% / 25% 25% 75% 75%;
  }
  
  .ac-shield .ac-label {
    font-size: 0.65rem;
    font-weight: 700;
    color: var(--color-text-muted);
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
  
  .ac-shield .ac-value {
    width: 40px;
    border: none;
    background: transparent;
    font-size: 1.3rem;
    font-weight: 700;
    text-align: center;
    color: var(--color-text);
    -moz-appearance: textfield;
  }
  
  .ac-shield .ac-value::-webkit-outer-spin-button,
  .ac-shield .ac-value::-webkit-inner-spin-button {
    -webkit-appearance: none;
  }
  
  .ac-shield .ac-value:focus {
    outline: none;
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
    justify-content: center;
  }
  
  .combat-box.hp-box {
    flex: 1 1 90px;
    min-width: 85px;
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
    margin-bottom: 2px;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }
  
  .combat-box.dice-box label {
    margin-bottom: 6px;
  }
  
  .combat-box.hp-box label {
    color: var(--color-accent);
    font-family: var(--font-display);
    font-size: 0.75rem;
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
    gap: 2px;
  }
  
  .hp-display .hp-current,
  .hp-display .hp-max {
    width: 38px;
    padding: 6px 2px;
    font-size: 1.1rem;
    max-width: 38px;
  }
  
  .hp-display .hp-separator {
    font-size: 1rem;
    color: var(--color-text-muted);
    font-weight: 600;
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
  
  .single-value input:focus {
    border-color: var(--color-accent);
    background: white;
    outline: none;
  }
  
  .hd-display {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2px;
  }
  
  .hd-display input {
    width: 32px;
    padding: 6px 2px;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    font-size: 0.95rem;
    font-weight: 600;
    text-align: center;
    background: transparent;
  }
  
  .hd-display input:focus {
    border-color: var(--color-accent);
    background: white;
    outline: none;
  }
  
  .hd-display span {
    color: var(--color-text-muted);
  }
  
  .death-display {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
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
    font-size: 0.85rem;
    text-align: center;
    background: white;
  }
  
  /* Ability Scores (combined with saves) */
  .ability-scores {
    grid-column: span 2;
  }
  
  .attr-grid {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 8px;
  }
  
  .attr-box {
    text-align: center;
    padding: 8px 4px 6px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: var(--color-bg-card);
  }
  
  .attr-name {
    display: block;
    font-size: 0.65rem;
    font-weight: 700;
    color: var(--color-accent);
    letter-spacing: 0.5px;
    margin-bottom: 4px;
  }
  
  .attr-mod {
    display: block;
    font-size: 1.1rem;
    font-weight: 700;
    color: var(--color-text);
    line-height: 1;
    margin-bottom: 4px;
  }
  
  .attr-score {
    width: 28px;
    text-align: center;
    font-size: 0.65rem;
    font-weight: 500;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    padding: 0px 2px;
    background: transparent;
    margin: 0 auto 4px;
    display: block;
    color: var(--color-text-muted);
  }
  
  .attr-score:focus {
    border-color: var(--color-accent);
    background: white;
    outline: none;
    color: var(--color-text);
  }
  
  .attr-save {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 3px;
    padding-top: 4px;
    margin-top: 4px;
    border-top: 1px solid var(--color-border);
  }
  
  .attr-save .prof-dot {
    width: 8px;
    height: 8px;
  }
  
  .attr-save .save-value {
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--color-text);
  }
  
  .attr-save .save-label {
    font-size: 0.55rem;
    font-weight: 600;
    color: var(--color-text-muted);
    letter-spacing: 0.5px;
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
  
  .proficiencies-textarea {
    flex: 1;
    width: 100%;
    padding: 8px;
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-sm);
    font-size: 0.85rem;
    resize: none;
    background: white;
    box-sizing: border-box;
    font-family: inherit;
    line-height: 1.4;
  }
  
  .proficiencies-textarea:focus {
    outline: none;
    border-color: var(--color-accent);
  }
  
  .proficiencies-display {
    flex: 1;
    padding: 4px;
    font-size: 0.85rem;
    color: var(--color-text);
    cursor: pointer;
    white-space: pre-wrap;
    line-height: 1.4;
  }
  
  .proficiencies-display:hover {
    background: rgba(0,0,0,0.02);
    border-radius: var(--radius-sm);
  }
  
  .proficiencies-display .placeholder-text {
    color: var(--color-text-muted);
    font-style: italic;
  }
  
  .skills-features-row .features {
    flex: 3;
    min-width: 0;
    overflow: hidden;
  }
  
  /* Equipment + Spell Slots Row */
  .equipment-spells-row {
    display: flex;
    gap: 12px;
    grid-column: span 2;
  }
  
  .equipment-spells-row .equipment {
    flex: 1;
  }
  
  .equipment-spells-row .spellcasting-box {
    flex: 1;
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
    width: 32px;
    padding: 2px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 0.75rem;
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
  .spell-stats-row {
    display: flex;
    gap: 12px;
    margin-bottom: 12px;
  }
  
  .spell-stat-box {
    flex: 1;
    text-align: center;
    padding: 8px;
    background: var(--color-bg);
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border);
  }
  
  .spell-stat-label {
    display: block;
    font-size: 0.6rem;
    font-weight: 600;
    color: var(--color-text-muted);
    text-transform: uppercase;
    letter-spacing: 0.3px;
    margin-bottom: 2px;
  }
  
  .spell-stat-input {
    width: 50px;
    border: none;
    background: transparent;
    font-size: 1.3rem;
    font-weight: 700;
    color: var(--color-accent);
    text-align: center;
    -moz-appearance: textfield;
  }
  
  .spell-stat-input::-webkit-outer-spin-button,
  .spell-stat-input::-webkit-inner-spin-button {
    -webkit-appearance: none;
  }
  
  .spell-stat-input:focus {
    outline: none;
  }
  
  .spell-stat-input::placeholder {
    color: var(--color-text-muted);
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
    grid-template-columns: repeat(9, 1fr);
    gap: 4px;
  }
  
  .slot-cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 4px 2px;
    border-radius: var(--radius-sm);
    transition: background 0.15s;
  }
  
  .slot-cell.inactive {
    display: none;
  }
  
  .slot-num {
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--color-accent);
  }
  
  .slot-dots {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  
  .slot-dot {
    width: 14px;
    height: 14px;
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
    gap: 4px;
  }
  
  .condition-badge {
    width: 26px;
    height: 26px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.75rem;
    cursor: pointer;
    transition: transform 0.15s;
    box-shadow: inset 0 0 0 2px rgba(255,255,255,0.3), 0 1px 3px rgba(0,0,0,0.2);
  }
  
  .condition-badge:hover {
    transform: scale(1.15);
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
    max-height: 300px;
    overflow-y: auto;
  }
  
  .condition-option {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: white;
    cursor: pointer;
    transition: all 0.15s;
  }
  
  .condition-option:hover {
    background: var(--color-bg-card);
  }
  
  .condition-option.active {
    background: var(--cond-color);
    color: white;
    border-color: var(--cond-color);
  }
  
  .cond-icon {
    font-size: 1rem;
  }
  
  .cond-name {
    font-size: 0.75rem;
    font-weight: 500;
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
  }
  
  .weapons-table th {
    padding: 6px 10px;
    text-align: left;
    font-weight: 600;
    color: var(--color-text-muted);
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }
  
  .weapons-table th.text-center {
    text-align: center;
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
  
  .weapon-name {
    font-weight: 600;
    font-size: 0.9rem;
    color: var(--color-accent);
  }
  
  .weapon-cell-text {
    display: block;
    color: var(--color-text);
  }
  
  .weapon-notes-text {
    color: var(--color-text-muted);
    font-size: 0.8rem;
    font-style: italic;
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
    width: 105px;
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
    width: 60px;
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
    padding: 4px 8px;
    font-size: 1rem;
  }
  
  .remove-btn:hover {
    color: #c00;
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
  
  .feature-item {
    background: var(--color-bg);
    border-radius: var(--radius-sm);
    padding: 10px 12px;
    border: 1px solid var(--color-border);
    border-left: 3px solid var(--color-accent);
    min-width: 0;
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
    color: var(--color-text);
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
    padding: 2px 6px;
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
    resize: vertical;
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
    resize: vertical;
  }
  
  .backstory-textarea {
    min-height: 300px;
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
  .stats-tab .weapons {
    grid-column: span 2;
  }
  
  /* Grid ordering for two-column layout */
  .stats-tab .proficiencies { grid-column: 1; }
  .stats-tab .equipment { grid-column: 2; }
  
  /* Mobile */
  @media (max-width: 768px) {
    .stats-tab {
      grid-template-columns: 1fr;
    }
    
    .stats-tab .dice-row,
    .stats-tab .combat-stats-row,
    .stats-tab .ability-scores,
    .stats-tab .skills-features-row,
    .stats-tab .weapons {
      grid-column: span 1;
    }
    
    .stats-tab .proficiencies,
    .stats-tab .equipment {
      grid-column: 1;
    }
    
    .combat-stats-row {
      flex-wrap: wrap;
    }
    
    .combat-box-large {
      flex: 1 1 calc(50% - 5px);
      min-width: 100px;
    }
    
    .combat-box-large.ac-box {
      flex: 0 0 80px;
      min-width: 80px;
    }
    
    .combat-box-large.hp-box {
      flex: 1 1 calc(50% - 5px);
      min-width: 120px;
    }
    
    .combat-box-small {
      flex: 1 1 calc(33% - 7px);
      min-width: 70px;
    }
    
    .skills-features-row {
      flex-direction: column;
    }
    
    .skills-profs-column {
      flex-direction: row;
      flex-wrap: wrap;
    }
    
    .skills-profs-column .skills,
    .skills-profs-column .proficiencies {
      flex: 1;
      min-width: 200px;
    }
    
    .equipment-spells-row {
      flex-direction: column;
    }
    
    .attr-grid {
      grid-template-columns: repeat(3, 1fr);
    }
    .skills-features-row .skills,
    .skills-features-row .features {
      flex: 1;
    }
    
    .attr-grid {
      grid-template-columns: repeat(3, 1fr);
    }
    
    .spellcasting-stats {
      justify-content: flex-start;
    }
    
    .slots-row {
      flex-wrap: wrap;
      justify-content: flex-start;
      gap: 10px;
    }
    
    .conditions-menu {
      right: -50px;
    }
  }
  
  @media (max-width: 480px) {
    .character-sheet {
      padding: 12px 0 80px;
    }
    
    .char-name-display {
      font-size: 1.2rem;
    }
    
    .sheet-tabs button {
      padding: 6px 12px;
      font-size: 0.8rem;
    }
    
    .attr-grid {
      grid-template-columns: repeat(2, 1fr);
    }
    
    .combat-grid {
      flex-direction: column;
    }
    
    .combat-box {
      width: 100%;
    }
    
    .char-info-edit {
      flex-direction: column;
      align-items: stretch;
    }
    
    .char-info-edit select,
    .char-info-edit input {
      width: 100%;
    }
    
    .char-name-line {
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
    }
    
    .char-name-display {
      font-size: 1.2rem;
    }
    
    .char-summary {
      margin-left: 0;
      font-size: 0.75rem;
    }
    
    .quick-stats-grid {
      flex-direction: column;
      align-items: flex-start;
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
    padding: 24px;
    max-width: 600px;
    width: 100%;
    max-height: 85vh;
    overflow-y: auto;
    position: relative;
  }
  
  .spell-overlay-title {
    font-family: var(--font-display);
    font-size: 1.8rem;
    color: var(--color-accent);
    text-align: center;
    margin: 0 0 20px;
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
      padding: 16px;
      max-height: 90vh;
    }
    
    .spell-overlay-title {
      font-size: 1.4rem;
    }
    
    .spell-stat-label {
      width: 100px;
    }
  }
</style>