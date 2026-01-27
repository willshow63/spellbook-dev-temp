<script>
  import { characters, activeCharacterId, activeCharacter, isSpellcastingClass } from '$lib/stores/characters.js';
  import { activeTab } from '$lib/stores/spellbook.js';
  import { getSpellcastingClasses } from '$lib/data/classes.js';
  
  let showCreateModal = false;
  let newCharName = '';
  let newCharClass = '';
  let newCharRace = '';
  let newCharLevel = 1;
  let newCharBackground = '';
  let newCharAlignment = 'True Neutral';
  
  let editingId = null;
  let editName = '';
  let editRace = '';
  let editClass = '';
  let editLevel = 1;
  let editBackground = '';
  let editAlignment = '';
  let showCustomBg = false;
  
  const allClasses = [
    'Barbarian', 'Bard', 'Cleric', 'Druid', 'Fighter', 'Monk',
    'Paladin', 'Ranger', 'Rogue', 'Sorcerer', 'Warlock', 'Wizard'
  ];
  
  const races = [
    // Core Races
    'Dragonborn', 'Dwarf', 'Elf', 'Gnome', 'Half-Elf', 'Halfling', 'Half-Orc', 'Human', 'Tiefling',
    // Expanded Races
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
    'Sailor', 'Soldier', 'Urchin', 'Custom...'
  ];
  
  let showCustomBackground = false;
  
  const spellcastingClasses = getSpellcastingClasses();
  
  function openCreateModal() {
    newCharName = '';
    newCharClass = 'Fighter';
    newCharRace = 'Human';
    newCharLevel = 1;
    newCharBackground = 'Folk Hero';
    newCharAlignment = 'True Neutral';
    showCustomBackground = false;
    showCreateModal = true;
  }
  
  function handleBackgroundChange(e) {
    if (e.target.value === 'Custom...') {
      showCustomBackground = true;
      newCharBackground = '';
    } else {
      showCustomBackground = false;
      newCharBackground = e.target.value;
    }
  }
  
  function createCharacter() {
    const id = characters.create(newCharName, newCharClass, newCharRace, newCharLevel, newCharBackground, newCharAlignment);
    activeCharacterId.set(id);
    showCreateModal = false;
    // Stay on 'characters' tab - the page router will show CharacterSheet since we have an activeCharacterId
  }
  
  function selectCharacter(id) {
    activeCharacterId.set(id);
    // Stay on 'characters' tab - the page router will show CharacterSheet since we have an activeCharacterId
  }
  
  function startEditing(char) {
    editingId = char.id;
    editName = char.charname;
    editRace = char.race || '';
    editClass = char.charclass || '';
    editLevel = char.level || 1;
    editBackground = char.background || '';
    editAlignment = char.alignment || '';
    showCustomBg = editBackground && !defaultBackgrounds.filter(b => b !== 'Custom...').includes(editBackground);
  }
  
  function saveEdit() {
    if (editingId) {
      characters.updateField(editingId, 'charname', editName.trim() || 'Unnamed Character');
      characters.updateField(editingId, 'race', editRace);
      characters.updateField(editingId, 'charclass', editClass);
      characters.updateField(editingId, 'level', editLevel);
      characters.updateField(editingId, 'background', editBackground);
      characters.updateField(editingId, 'alignment', editAlignment);
    }
    editingId = null;
  }
  
  function cancelEdit() {
    editingId = null;
  }
  
  function handleEditKeydown(e) {
    if (e.key === 'Escape') cancelEdit();
  }
  
  function handleBgChange(e) {
    if (e.target.value === 'Custom...') {
      showCustomBg = true;
      editBackground = '';
    } else {
      showCustomBg = false;
      editBackground = e.target.value;
    }
  }
  
  function deleteCharacter(id) {
    if (confirm('Are you sure you want to delete this character?')) {
      characters.delete(id);
      if ($activeCharacterId === id) activeCharacterId.clear();
    }
  }
  
  function formatCharMeta(char) {
    const parts = [];
    if (char.race) parts.push(char.race);
    if (char.charclass) parts.push(`${char.charclass} ${char.level}`);
    return parts.join(' · ') || 'No class/race set';
  }
</script>

<div class="characters-page">
  <div class="container">
    <header class="hero">
      <h1>Characters</h1>
      <p>Create and manage your D&D 5e characters</p>
    </header>
    
    {#if $characters.length > 0}
      <section class="chars-section">
        <h2>Your Characters</h2>
        
        {#each $characters as char}
          <div class="char-card" class:active={$activeCharacterId === char.id} class:editing={editingId === char.id}>
            {#if editingId === char.id}
              <div class="char-edit-form" on:click|stopPropagation on:keydown={handleEditKeydown}>
                <div class="edit-row">
                  <input 
                    type="text" 
                    bind:value={editName}
                    class="edit-name-input"
                    placeholder="Character Name"
                    autofocus
                  />
                </div>
                <div class="edit-row">
                  <select bind:value={editRace}>
                    <option value="">Race</option>
                    {#each races as race}
                      <option value={race}>{race}</option>
                    {/each}
                  </select>
                  <select bind:value={editClass}>
                    <option value="">Class</option>
                    {#each allClasses as cls}
                      <option value={cls}>{cls}</option>
                    {/each}
                  </select>
                  <select bind:value={editLevel}>
                    {#each Array(20).fill().map((_, i) => i + 1) as lvl}
                      <option value={lvl}>Lvl {lvl}</option>
                    {/each}
                  </select>
                </div>
                <div class="edit-row">
                  {#if showCustomBg}
                    <input type="text" bind:value={editBackground} placeholder="Custom background" class="edit-bg-input" />
                    <button type="button" class="back-btn-small" on:click={() => { showCustomBg = false; editBackground = ''; }}>↩</button>
                  {:else}
                    <select on:change={handleBgChange} value={editBackground}>
                      <option value="">Background</option>
                      {#each defaultBackgrounds as bg}
                        <option value={bg}>{bg}</option>
                      {/each}
                    </select>
                  {/if}
                  <select bind:value={editAlignment}>
                    <option value="">Alignment</option>
                    {#each alignments as align}
                      <option value={align}>{align}</option>
                    {/each}
                  </select>
                </div>
                <div class="edit-actions">
                  <button class="btn btn-sm btn-secondary" on:click={cancelEdit}>Cancel</button>
                  <button class="btn btn-sm btn-primary" on:click={saveEdit}>Save</button>
                </div>
              </div>
            {:else}
              <!-- Profile Picture -->
              <div class="char-profile" on:click={() => selectCharacter(char.id)}>
                <img 
                  src={char.profileImage || '/shapes/blankprofile.png'} 
                  alt="{char.charname}'s portrait" 
                  class="char-profile-img"
                />
              </div>
              
              <div class="char-info" on:click={() => selectCharacter(char.id)}>
                <span class="char-name">{char.charname || 'Unnamed Character'}</span>
                <span class="char-meta">{formatCharMeta(char)}</span>
                {#if char.linkedSpellbookId}
                  <span class="spellbook-badge">📖 Linked Spellbook</span>
                {/if}
              </div>
              <div class="char-actions">
                <button class="action-btn" title="Edit" on:click|stopPropagation={() => startEditing(char)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                </button>
                <button class="action-btn delete" title="Delete" on:click|stopPropagation={() => deleteCharacter(char.id)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                  </svg>
                </button>
              </div>
            {/if}
          </div>
        {/each}
      </section>
    {/if}
    
    <div class="actions">
      <button class="btn btn-primary" on:click={openCreateModal}>
        {$characters.length > 0 ? 'Create another Character' : 'Create your first Character'}
      </button>
    </div>
    
    <div class="features">
      <div class="feature">
        <h3>Character Sheet Features</h3>
        <p>Track your character's stats, abilities, skills, equipment, spells, and backstory. Spellcasting classes automatically get a linked spellbook for managing their spells.</p>
      </div>
    </div>
  </div>
</div>

<!-- Create Character Modal -->
{#if showCreateModal}
  <div class="modal-bg" on:click={() => showCreateModal = false}>
    <div class="modal" on:click|stopPropagation>
      <div class="modal-head">
        <h2>Create Character</h2>
        <button class="close-x" on:click={() => showCreateModal = false}>×</button>
      </div>
      <div class="modal-body">
        <div class="field">
          <label for="char-name">Character Name</label>
          <input type="text" id="char-name" bind:value={newCharName} placeholder="Enter name" />
        </div>
        <div class="field-row">
          <div class="field">
            <label for="char-race">Race</label>
            <select id="char-race" bind:value={newCharRace}>
              {#each races as race}
                <option value={race}>{race}</option>
              {/each}
            </select>
          </div>
          <div class="field">
            <label for="char-class">Class</label>
            <select id="char-class" bind:value={newCharClass}>
              {#each allClasses as cls}
                <option value={cls}>{cls}</option>
              {/each}
            </select>
          </div>
          <div class="field small">
            <label for="char-level">Level</label>
            <select id="char-level" bind:value={newCharLevel}>
              {#each Array(20).fill().map((_, i) => i + 1) as lvl}
                <option value={lvl}>{lvl}</option>
              {/each}
            </select>
          </div>
        </div>
        {#if spellcastingClasses.includes(newCharClass)}
          <p class="hint">✨ A linked spellbook will be created for this character</p>
        {/if}
        <div class="field-row">
          <div class="field">
            <label for="char-background">Background</label>
            {#if showCustomBackground}
              <div class="custom-input-row">
                <input type="text" id="char-background" bind:value={newCharBackground} placeholder="Enter custom background" />
                <button type="button" class="back-to-list" on:click={() => { showCustomBackground = false; newCharBackground = 'Folk Hero'; }}>↩</button>
              </div>
            {:else}
              <select id="char-background" on:change={handleBackgroundChange}>
                {#each defaultBackgrounds as bg}
                  <option value={bg} selected={bg === newCharBackground}>{bg}</option>
                {/each}
              </select>
            {/if}
          </div>
          <div class="field">
            <label for="char-alignment">Alignment</label>
            <select id="char-alignment" bind:value={newCharAlignment}>
              {#each alignments as align}
                <option value={align}>{align}</option>
              {/each}
            </select>
          </div>
        </div>
      </div>
      <div class="modal-foot">
        <button class="btn btn-secondary" on:click={() => showCreateModal = false}>Cancel</button>
        <button class="btn btn-primary" on:click={createCharacter}>Create</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .characters-page { padding: 40px 0 60px; }
  
  .hero { text-align: center; margin-bottom: 40px; }
  .hero h1 { font-family: var(--font-display); font-size: 2rem; margin-bottom: 12px; }
  .hero p { color: var(--color-text-muted); font-size: 1rem; line-height: 1.5; }
  
  .chars-section { margin-bottom: 32px; }
  .chars-section h2 { font-family: var(--font-display); font-size: 1.25rem; margin-bottom: 16px; }
  
  .char-card {
    display: flex;
    align-items: center;
    background: var(--color-bg-card);
    border-radius: 6px;
    border-left: 4px solid var(--color-accent);
    padding: 14px 16px;
    margin-bottom: 12px;
    gap: 12px;
    cursor: pointer;
    transition: transform 0.1s, box-shadow 0.1s;
  }
  
  .char-card:hover {
    transform: translateX(2px);
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  }
  
  .char-card.active {
    border-left-color: var(--color-accent);
    background: rgba(182, 61, 61, 0.1);
  }
  
  .char-card.editing {
    flex-direction: column;
    padding: 16px;
  }
  
  /* Profile Picture in Card */
  .char-profile {
    flex-shrink: 0;
    width: 48px;
    height: 48px;
  }
  
  .char-profile-img {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid var(--color-border);
    transition: border-color 0.15s;
  }
  
  .char-card:hover .char-profile-img {
    border-color: var(--color-accent);
  }
  
  .char-edit-form {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  
  .edit-row {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  
  .edit-name-input {
    font-family: var(--font-display);
    font-size: 1.1rem;
    font-weight: 600;
    border: 1px solid var(--color-border);
    border-radius: 4px;
    padding: 8px 12px;
    width: 100%;
    max-width: 300px;
  }
  
  .edit-name-input:focus {
    outline: none;
    border-color: var(--color-accent);
  }
  
  .edit-row select {
    padding: 6px 10px;
    border: 1px solid var(--color-border);
    border-radius: 4px;
    font-size: 0.9rem;
    background: white;
    cursor: pointer;
  }
  
  .edit-row select:focus {
    outline: none;
    border-color: var(--color-accent);
  }
  
  .edit-bg-input {
    padding: 6px 10px;
    border: 1px solid var(--color-border);
    border-radius: 4px;
    font-size: 0.9rem;
    width: 140px;
  }
  
  .back-btn-small {
    padding: 6px 10px;
    border: 1px solid var(--color-border);
    border-radius: 4px;
    background: var(--color-bg);
    cursor: pointer;
  }
  
  .back-btn-small:hover {
    border-color: var(--color-accent);
    color: var(--color-accent);
  }
  
  .edit-actions {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    margin-top: 4px;
  }
  
  .btn-sm {
    padding: 6px 14px;
    font-size: 0.85rem;
  }
  
  .char-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }
  
  .char-name {
    font-family: var(--font-display);
    font-weight: 600;
    font-size: 1.1rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  
  .char-meta {
    font-size: 0.85rem;
    color: var(--color-text-muted);
  }
  
  .spellbook-badge {
    font-size: 0.75rem;
    color: var(--color-accent);
    margin-top: 2px;
  }
  
  .rename-input {
    font-family: var(--font-display);
    font-size: 1.1rem;
    font-weight: 600;
    border: 1px solid var(--color-accent);
    border-radius: 4px;
    padding: 4px 8px;
    width: 100%;
    max-width: 250px;
  }
  
  .char-actions {
    display: flex;
    gap: 8px;
    flex-shrink: 0;
  }
  
  .action-btn {
    background: none;
    border: none;
    padding: 6px;
    cursor: pointer;
    color: var(--color-text-muted);
    border-radius: 4px;
    transition: all 0.15s;
  }
  
  .action-btn:hover {
    background: var(--color-border);
    color: var(--color-text);
  }
  
  .action-btn.delete:hover {
    background: #fee;
    color: #c00;
  }
  
  .actions {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    margin-bottom: 40px;
  }
  
  .features {
    background: var(--color-bg-card);
    border-radius: 8px;
    padding: 24px;
  }
  
  .feature h3 {
    font-family: var(--font-display);
    font-size: 1.1rem;
    margin-bottom: 8px;
  }
  
  .feature p {
    font-size: 0.95rem;
    color: var(--color-text-muted);
    line-height: 1.5;
  }
  
  /* Modal */
  .modal-bg {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0,0,0,0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    padding: 20px;
  }
  
  .modal {
    background: var(--color-bg);
    border-radius: 8px;
    width: 100%;
    max-width: 500px;
    max-height: 90vh;
    overflow-y: auto;
  }
  
  .modal-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 20px;
    border-bottom: 1px solid var(--color-border);
  }
  
  .modal-head h2 {
    font-size: 1.2rem;
    margin: 0;
  }
  
  .close-x {
    background: none;
    border: none;
    font-size: 1.5rem;
    cursor: pointer;
    color: var(--color-text-muted);
    line-height: 1;
  }
  
  .modal-body {
    padding: 20px;
  }
  
  .field {
    margin-bottom: 16px;
  }
  
  .field.small {
    flex: 0 0 80px;
  }
  
  .field-row {
    display: flex;
    gap: 12px;
    margin-bottom: 16px;
  }
  
  .field-row .field {
    flex: 1;
    margin-bottom: 0;
  }
  
  .field label {
    display: block;
    font-weight: 500;
    margin-bottom: 6px;
  }
  
  .field input,
  .field select {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid var(--color-border);
    border-radius: 4px;
    font-size: 1rem;
    background-color: var(--color-bg);
    color: var(--color-text);
  }
  
  .field select {
    cursor: pointer;
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23666' d='M6 8L1 3h10z'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 12px center;
    padding-right: 36px;
  }
  
  .field input:focus,
  .field select:focus {
    outline: none;
    border-color: var(--color-accent);
  }
  
  .hint {
    font-size: 0.85rem;
    color: var(--color-accent);
    margin-top: 6px;
  }
  
  .custom-input-row {
    display: flex;
    gap: 6px;
  }
  
  .custom-input-row input {
    flex: 1;
  }
  
  .back-to-list {
    padding: 8px 12px;
    border: 1px solid var(--color-border);
    border-radius: 4px;
    background: var(--color-bg);
    cursor: pointer;
    font-size: 1rem;
  }
  
  .back-to-list:hover {
    border-color: var(--color-accent);
    color: var(--color-accent);
  }
  
  .modal-foot {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    padding: 16px 20px;
    border-top: 1px solid var(--color-border);
  }
  
  .btn {
    padding: 10px 20px;
    border-radius: 6px;
    font-family: var(--font-display);
    font-weight: 600;
    cursor: pointer;
    border: none;
    transition: all 0.15s;
  }
  
  .btn-primary {
    background: var(--color-accent);
    color: white;
  }
  
  .btn-primary:hover {
    background: var(--color-accent-hover);
  }
  
  .btn-secondary {
    background: var(--color-bg-card);
    color: var(--color-text);
    border: 1px solid var(--color-border);
  }
  
  .btn-secondary:hover {
    background: var(--color-border);
  }
  
  @media (max-width: 600px) {
    .characters-page { padding: 20px 0 80px; }
    .hero h1 { font-size: 1.5rem; }
    
    .char-card {
      flex-wrap: wrap;
    }
    
    .char-profile {
      width: 40px;
      height: 40px;
    }
    
    .char-profile-img {
      width: 40px;
      height: 40px;
    }
    
    .char-info {
      flex: 1 1 calc(100% - 120px);
    }
    
    .char-actions {
      flex: 0 0 auto;
    }
  }
</style>
