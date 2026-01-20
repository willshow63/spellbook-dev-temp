<script>
  import { characters, activeCharacterId, activeCharacter, skillAttributes, skillNames, attributeNames, getModifier, getProficiencyBonus } from '$lib/stores/characters.js';
  import { spellbooks, activeSpellbookId, activeTab } from '$lib/stores/spellbook.js';
  
  // Sub-tabs within the character sheet
  let activeSheetTab = 'stats';
  
  // Dice roller state
  let diceResult = null;
  let diceExpression = '';
  
  $: char = $activeCharacter;
  $: profBonus = char ? getProficiencyBonus(char.level) : 2;
  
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
  
  function getSkillModifier(skillKey) {
    if (!char) return 0;
    const attr = skillAttributes[skillKey];
    const attrMod = getModifier(char[attr] || 10);
    const profLevel = char.skills?.[skillKey] || 0;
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
    characters.addToArray(char.id, 'weapons', { name: '', attack: '', damage: '', notes: '' });
  }
  
  function updateWeapon(index, field, value) {
    const weapon = { ...char.weapons[index], [field]: value };
    characters.updateArrayItem(char.id, 'weapons', index, weapon);
  }
  
  function removeWeapon(index) {
    characters.removeFromArray(char.id, 'weapons', index);
  }
  
  // Equipment/Features/Inventory list management
  function addListItem(field) {
    characters.addToArray(char.id, field, '');
  }
  
  function updateListItem(field, index, value) {
    characters.updateArrayItem(char.id, field, index, value);
  }
  
  function removeListItem(field, index) {
    characters.removeFromArray(char.id, field, index);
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
  
  // Dice roller
  function rollDice(expression) {
    diceExpression = expression;
    const match = expression.match(/(\d+)d(\d+)([+-]\d+)?/);
    if (!match) return;
    
    const count = parseInt(match[1]);
    const sides = parseInt(match[2]);
    const modifier = match[3] ? parseInt(match[3]) : 0;
    
    let total = modifier;
    const rolls = [];
    for (let i = 0; i < count; i++) {
      const roll = Math.floor(Math.random() * sides) + 1;
      rolls.push(roll);
      total += roll;
    }
    
    diceResult = { rolls, modifier, total, expression };
  }
  
  function rollAttribute(attr) {
    const mod = getModifier(char[attr] || 10);
    rollDice(`1d20${mod >= 0 ? '+' + mod : mod}`);
  }
  
  function rollSkill(skillKey) {
    const mod = getSkillModifier(skillKey);
    rollDice(`1d20${mod >= 0 ? '+' + mod : mod}`);
  }
  
  function rollSave(attr) {
    const mod = getSaveModifier(attr);
    rollDice(`1d20${mod >= 0 ? '+' + mod : mod}`);
  }
  
  // Go to linked spellbook
  function goToSpellbook() {
    if (linkedSpellbook) {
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
        <div class="char-title">
          <input 
            type="text" 
            class="name-input" 
            value={char.charname}
            on:input={(e) => updateField('charname', e.target.value)}
            placeholder="Character Name"
          />
        </div>
      </div>
      
      <!-- Sub-tabs -->
      <div class="sheet-tabs">
        <button class:active={activeSheetTab === 'stats'} on:click={() => activeSheetTab = 'stats'}>Stats</button>
        <button class:active={activeSheetTab === 'notes'} on:click={() => activeSheetTab = 'notes'}>Notes</button>
        <button class:active={activeSheetTab === 'spells'} on:click={() => activeSheetTab = 'spells'}>Spells</button>
        <button class:active={activeSheetTab === 'backstory'} on:click={() => activeSheetTab = 'backstory'}>Backstory</button>
      </div>
      
      <!-- Stats Tab -->
      {#if activeSheetTab === 'stats'}
        <div class="tab-content stats-tab">
          <!-- Basic Info -->
          <section class="basic-info card">
            <div class="info-grid">
              <div class="info-field">
                <label>Class</label>
                <input type="text" value={char.charclass} on:input={(e) => updateField('charclass', e.target.value)} />
              </div>
              <div class="info-field">
                <label>Race</label>
                <input type="text" value={char.race} on:input={(e) => updateField('race', e.target.value)} />
              </div>
              <div class="info-field">
                <label>Background</label>
                <input type="text" value={char.background} on:input={(e) => updateField('background', e.target.value)} />
              </div>
              <div class="info-field">
                <label>Alignment</label>
                <input type="text" value={char.alignment} on:input={(e) => updateField('alignment', e.target.value)} />
              </div>
              <div class="info-field small">
                <label>Level</label>
                <input type="number" value={char.level} min="1" max="20" on:input={(e) => updateField('level', parseInt(e.target.value) || 1)} />
              </div>
              <div class="info-field small">
                <label>XP</label>
                <input type="number" value={char.experience} on:input={(e) => updateField('experience', parseInt(e.target.value) || 0)} />
              </div>
              <div class="info-field small">
                <label>Prof. Bonus</label>
                <span class="computed">+{profBonus}</span>
              </div>
              <div class="info-field small">
                <label>Inspiration</label>
                <input type="number" value={char.inspiration} min="0" on:input={(e) => updateField('inspiration', parseInt(e.target.value) || 0)} />
              </div>
              <div class="info-field small">
                <label>Speed</label>
                <input type="text" value={char.speed} on:input={(e) => updateField('speed', e.target.value)} />
              </div>
            </div>
          </section>
          
          <!-- Combat Stats -->
          <section class="combat-stats card">
            <h3>Combat</h3>
            <div class="combat-grid">
              <div class="combat-box">
                <label>Armor Class</label>
                <input type="number" value={char.armor_class} on:input={(e) => updateField('armor_class', parseInt(e.target.value) || 10)} />
              </div>
              <div class="combat-box hp-box">
                <label>Hit Points</label>
                <div class="hp-inputs">
                  <input type="number" value={char.hp_cur} on:input={(e) => updateField('hp_cur', parseInt(e.target.value) || 0)} placeholder="Cur" />
                  <span>/</span>
                  <input type="number" value={char.hp_max} on:input={(e) => updateField('hp_max', parseInt(e.target.value) || 0)} placeholder="Max" />
                </div>
              </div>
              <div class="combat-box">
                <label>Hit Dice</label>
                <div class="hp-inputs">
                  <input type="number" value={char.hd_cur} on:input={(e) => updateField('hd_cur', parseInt(e.target.value) || 0)} />
                  <span>/</span>
                  <input type="number" value={char.hd_max} on:input={(e) => updateField('hd_max', parseInt(e.target.value) || 0)} />
                </div>
              </div>
              <div class="combat-box death-saves">
                <label>Death Saves</label>
                <div class="death-grid">
                  <span>✓</span>
                  <input type="number" min="0" max="3" value={char.deathSave?.success || 0} on:input={(e) => updateNestedField('deathSave', 'success', parseInt(e.target.value) || 0)} />
                  <span>✗</span>
                  <input type="number" min="0" max="3" value={char.deathSave?.fail || 0} on:input={(e) => updateNestedField('deathSave', 'fail', parseInt(e.target.value) || 0)} />
                </div>
              </div>
            </div>
          </section>
          
          <!-- Attributes -->
          <section class="attributes card">
            <h3>Attributes</h3>
            <div class="attr-grid">
              {#each ['str', 'dex', 'con', 'intel', 'wis', 'cha'] as attr}
                <div class="attr-box" on:click={() => rollAttribute(attr)}>
                  <span class="attr-name">{attr.toUpperCase()}</span>
                  <input 
                    type="number" 
                    class="attr-score"
                    value={char[attr]} 
                    min="1" max="30"
                    on:input={(e) => updateField(attr, parseInt(e.target.value) || 10)}
                    on:click|stopPropagation
                  />
                  <span class="attr-mod">{formatModifier(getModifier(char[attr] || 10))}</span>
                </div>
              {/each}
            </div>
          </section>
          
          <!-- Saving Throws -->
          <section class="saves card">
            <h3>Saving Throws</h3>
            <div class="saves-list">
              {#each ['str', 'dex', 'con', 'intel', 'wis', 'cha'] as attr}
                <div class="save-row" on:click={() => rollSave(attr)}>
                  <button 
                    class="prof-dot" 
                    class:proficient={char.saves?.[attr] === 1}
                    on:click|stopPropagation={() => cycleSaveProficiency(attr)}
                  ></button>
                  <span class="save-mod">{formatModifier(getSaveModifier(attr))}</span>
                  <span class="save-name">{attributeNames[attr]}</span>
                </div>
              {/each}
            </div>
          </section>
          
          <!-- Skills -->
          <section class="skills card">
            <h3>Skills</h3>
            <div class="skills-list">
              {#each Object.entries(skillNames) as [key, name]}
                <div class="skill-row" on:click={() => rollSkill(key)}>
                  <button 
                    class="prof-dot" 
                    class:proficient={char.skills?.[key] === 1}
                    class:expert={char.skills?.[key] === 2}
                    on:click|stopPropagation={() => cycleProficiency('skills', key)}
                  ></button>
                  <span class="skill-mod">{formatModifier(getSkillModifier(key))}</span>
                  <span class="skill-name">{name}</span>
                  <span class="skill-attr">({skillAttributes[key].substring(0, 3).toUpperCase()})</span>
                </div>
              {/each}
            </div>
          </section>
          
          <!-- Dice Roller -->
          <section class="dice-roller card">
            <h3>Dice Roller</h3>
            <div class="dice-buttons">
              <button on:click={() => rollDice('1d20')}>d20</button>
              <button on:click={() => rollDice('1d12')}>d12</button>
              <button on:click={() => rollDice('1d10')}>d10</button>
              <button on:click={() => rollDice('1d8')}>d8</button>
              <button on:click={() => rollDice('1d6')}>d6</button>
              <button on:click={() => rollDice('1d4')}>d4</button>
            </div>
            {#if diceResult}
              <div class="dice-result">
                <span class="result-expr">{diceResult.expression}:</span>
                <span class="result-total">{diceResult.total}</span>
                <span class="result-detail">({diceResult.rolls.join(' + ')}{diceResult.modifier ? (diceResult.modifier > 0 ? ' + ' : ' - ') + Math.abs(diceResult.modifier) : ''})</span>
              </div>
            {/if}
          </section>
          
          <!-- Weapons -->
          <section class="weapons card">
            <h3>Weapons & Attacks</h3>
            <table class="weapons-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Atk</th>
                  <th>Damage</th>
                  <th>Notes</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {#each char.weapons || [] as weapon, i}
                  <tr>
                    <td><input type="text" value={weapon.name} on:input={(e) => updateWeapon(i, 'name', e.target.value)} /></td>
                    <td><input type="text" value={weapon.attack} on:input={(e) => updateWeapon(i, 'attack', e.target.value)} /></td>
                    <td><input type="text" value={weapon.damage} on:input={(e) => updateWeapon(i, 'damage', e.target.value)} /></td>
                    <td><input type="text" value={weapon.notes} on:input={(e) => updateWeapon(i, 'notes', e.target.value)} /></td>
                    <td><button class="remove-btn" on:click={() => removeWeapon(i)}>×</button></td>
                  </tr>
                {/each}
              </tbody>
            </table>
            <button class="add-btn" on:click={addWeapon}>+ Add Weapon</button>
          </section>
          
          <!-- Features -->
          <section class="features card">
            <h3>Features & Traits</h3>
            <div class="list-items">
              {#each char.features || [] as item, i}
                <div class="list-item">
                  <input type="text" value={item} on:input={(e) => updateListItem('features', i, e.target.value)} />
                  <button class="remove-btn" on:click={() => removeListItem('features', i)}>×</button>
                </div>
              {/each}
            </div>
            <button class="add-btn" on:click={() => addListItem('features')}>+ Add Feature</button>
          </section>
          
          <!-- Equipment -->
          <section class="equipment card">
            <h3>Equipment</h3>
            <div class="list-items">
              {#each char.equipment || [] as item, i}
                <div class="list-item">
                  <input type="text" value={item} on:input={(e) => updateListItem('equipment', i, e.target.value)} />
                  <button class="remove-btn" on:click={() => removeListItem('equipment', i)}>×</button>
                </div>
              {/each}
            </div>
            <button class="add-btn" on:click={() => addListItem('equipment')}>+ Add Equipment</button>
            
            <div class="money-row">
              <div class="money-field">
                <label>CP</label>
                <input type="number" value={char.cp} on:input={(e) => updateField('cp', parseInt(e.target.value) || 0)} />
              </div>
              <div class="money-field">
                <label>SP</label>
                <input type="number" value={char.sp} on:input={(e) => updateField('sp', parseInt(e.target.value) || 0)} />
              </div>
              <div class="money-field">
                <label>GP</label>
                <input type="number" value={char.gp} on:input={(e) => updateField('gp', parseInt(e.target.value) || 0)} />
              </div>
              <div class="money-field">
                <label>PP</label>
                <input type="number" value={char.pp} on:input={(e) => updateField('pp', parseInt(e.target.value) || 0)} />
              </div>
            </div>
          </section>
          
          <!-- Proficiencies -->
          <section class="proficiencies card">
            <h3>Other Proficiencies</h3>
            <textarea 
              value={char.proficiencies_other} 
              on:input={(e) => updateField('proficiencies_other', e.target.value)}
              placeholder="Languages, tools, armor, etc."
            ></textarea>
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
                <label>Spell Ability</label>
                <input type="text" value={char.spell_ability} on:input={(e) => updateField('spell_ability', e.target.value)} />
              </div>
              <div class="spell-stat">
                <label>Spell Save DC</label>
                <input type="text" value={char.spell_save} on:input={(e) => updateField('spell_save', e.target.value)} />
              </div>
              <div class="spell-stat">
                <label>Spell Attack</label>
                <input type="text" value={char.spell_attack} on:input={(e) => updateField('spell_attack', e.target.value)} />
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
  </div>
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
    align-items: center;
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
  }
  
  .back-btn:hover {
    text-decoration: underline;
  }
  
  .char-title {
    flex: 1;
  }
  
  .name-input {
    font-family: var(--font-display);
    font-size: 1.5rem;
    font-weight: 600;
    border: none;
    border-bottom: 2px solid transparent;
    background: transparent;
    width: 100%;
    padding: 4px 0;
  }
  
  .name-input:focus {
    outline: none;
    border-bottom-color: var(--color-accent);
  }
  
  .sheet-tabs {
    display: flex;
    gap: 8px;
    margin-bottom: 20px;
    border-bottom: 1px solid var(--color-border);
    padding-bottom: 8px;
    overflow-x: auto;
  }
  
  .sheet-tabs button {
    padding: 8px 16px;
    border: none;
    background: none;
    font-size: 0.9rem;
    color: var(--color-text-muted);
    cursor: pointer;
    border-radius: var(--radius-sm);
    white-space: nowrap;
  }
  
  .sheet-tabs button.active {
    background: var(--color-accent);
    color: white;
  }
  
  .sheet-tabs button:hover:not(.active) {
    background: var(--color-bg-card);
  }
  
  .tab-content {
    display: grid;
    gap: 16px;
  }
  
  .card {
    background: var(--color-bg-card);
    border-radius: var(--radius-md);
    padding: 16px;
  }
  
  .card h3 {
    font-family: var(--font-display);
    font-size: 1rem;
    margin-bottom: 12px;
    color: var(--color-accent);
  }
  
  .card h4 {
    font-size: 0.9rem;
    margin: 16px 0 8px;
  }
  
  /* Basic Info */
  .info-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
    gap: 12px;
  }
  
  .info-field label {
    display: block;
    font-size: 0.75rem;
    color: var(--color-text-muted);
    margin-bottom: 4px;
  }
  
  .info-field input {
    width: 100%;
    padding: 6px 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 0.9rem;
  }
  
  .info-field.small input {
    width: 60px;
  }
  
  .computed {
    font-size: 1.1rem;
    font-weight: 600;
  }
  
  /* Combat */
  .combat-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
    gap: 12px;
  }
  
  .combat-box label {
    display: block;
    font-size: 0.75rem;
    color: var(--color-text-muted);
    margin-bottom: 4px;
  }
  
  .combat-box input {
    width: 100%;
    padding: 6px 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    font-size: 0.9rem;
  }
  
  .hp-inputs {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  
  .hp-inputs input {
    width: 50px;
  }
  
  .death-grid {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  
  .death-grid input {
    width: 40px;
  }
  
  /* Attributes */
  .attr-grid {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 8px;
  }
  
  .attr-box {
    text-align: center;
    padding: 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    cursor: pointer;
  }
  
  .attr-box:hover {
    background: var(--color-border);
  }
  
  .attr-name {
    display: block;
    font-size: 0.7rem;
    font-weight: 600;
    color: var(--color-text-muted);
  }
  
  .attr-score {
    width: 40px;
    text-align: center;
    font-size: 1.2rem;
    font-weight: 600;
    border: none;
    background: transparent;
    padding: 4px;
  }
  
  .attr-mod {
    display: block;
    font-size: 0.9rem;
    color: var(--color-accent);
  }
  
  /* Saves & Skills */
  .saves-list, .skills-list {
    display: grid;
    gap: 4px;
  }
  
  .save-row, .skill-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px 8px;
    border-radius: var(--radius-sm);
    cursor: pointer;
  }
  
  .save-row:hover, .skill-row:hover {
    background: var(--color-border);
  }
  
  .prof-dot {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 2px solid var(--color-text-muted);
    background: transparent;
    cursor: pointer;
    padding: 0;
  }
  
  .prof-dot.proficient {
    background: var(--color-text);
    border-color: var(--color-text);
  }
  
  .prof-dot.expert {
    background: var(--color-accent);
    border-color: var(--color-accent);
  }
  
  .save-mod, .skill-mod {
    min-width: 30px;
    font-weight: 600;
  }
  
  .save-name, .skill-name {
    flex: 1;
    font-size: 0.85rem;
  }
  
  .skill-attr {
    font-size: 0.7rem;
    color: var(--color-text-muted);
  }
  
  /* Dice Roller */
  .dice-buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 12px;
  }
  
  .dice-buttons button {
    padding: 8px 16px;
    background: var(--color-accent);
    color: white;
    border: none;
    border-radius: var(--radius-sm);
    cursor: pointer;
    font-size: 0.85rem;
  }
  
  .dice-buttons button:hover {
    background: var(--color-accent-hover);
  }
  
  .dice-result {
    padding: 12px;
    background: var(--color-bg);
    border-radius: var(--radius-sm);
    text-align: center;
  }
  
  .result-total {
    font-size: 1.5rem;
    font-weight: 600;
    color: var(--color-accent);
    margin: 0 8px;
  }
  
  .result-detail {
    font-size: 0.8rem;
    color: var(--color-text-muted);
  }
  
  /* Weapons Table */
  .weapons-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.85rem;
  }
  
  .weapons-table th, .weapons-table td {
    padding: 6px 8px;
    text-align: left;
    border-bottom: 1px solid var(--color-border);
  }
  
  .weapons-table th {
    font-weight: 600;
    color: var(--color-text-muted);
    font-size: 0.75rem;
  }
  
  .weapons-table input {
    width: 100%;
    padding: 4px 6px;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    background: transparent;
  }
  
  .weapons-table input:focus {
    border-color: var(--color-border);
    background: white;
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
    gap: 16px;
  }
  
  .stats-tab .basic-info,
  .stats-tab .combat-stats,
  .stats-tab .weapons,
  .stats-tab .proficiencies {
    grid-column: span 2;
  }
  
  /* Mobile */
  @media (max-width: 768px) {
    .stats-tab {
      grid-template-columns: 1fr;
    }
    
    .stats-tab .basic-info,
    .stats-tab .combat-stats,
    .stats-tab .weapons,
    .stats-tab .proficiencies {
      grid-column: span 1;
    }
    
    .attr-grid {
      grid-template-columns: repeat(3, 1fr);
    }
    
    .spell-stats {
      grid-template-columns: 1fr;
    }
    
    .spell-slots-grid {
      grid-template-columns: repeat(2, 1fr);
    }
  }
  
  @media (max-width: 480px) {
    .character-sheet {
      padding: 12px 0 80px;
    }
    
    .name-input {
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
      grid-template-columns: 1fr 1fr;
    }
    
    .info-grid {
      grid-template-columns: 1fr 1fr;
    }
  }
</style>