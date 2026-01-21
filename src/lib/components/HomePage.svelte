<script>
  import { spellbooks, activeSpellbookId, activeTab } from '$lib/stores/spellbook.js';
  import { characters } from '$lib/stores/characters.js';
  import { getSpellcastingClasses, getMaxSpellLevel, needsAutoSpellPopulation, classPreparesSpells, getMaxPreparedSpells } from '$lib/data/classes.js';
  import spellsData from '$lib/data/spells.json';
  
  let editingId = null;
  let editName = '';
  
  // Create spellbook modal
  let showCreateModal = false;
  let newBookName = 'My Spellbook';
  let newBookClass = 'Wizard';
  let newBookLevel = 1;
  let newBookAbilityMod = 3;
  let createLinkedCharacter = true;
  
  const spellcastingClasses = getSpellcastingClasses();
  
  function openCreateModal() {
    newBookName = 'My Spellbook';
    newBookClass = 'Wizard';
    newBookLevel = 1;
    newBookAbilityMod = 3;
    createLinkedCharacter = true;
    showCreateModal = true;
  }
  
  function createSpellbook() {
    const id = spellbooks.create(newBookName, newBookClass, newBookLevel, newBookAbilityMod);
    
    // Auto-populate spells for classes with full spell list access
    if (needsAutoSpellPopulation(newBookClass)) {
      const maxLevel = getMaxSpellLevel(newBookClass, newBookLevel);
      const classSpells = spellsData.filter(spell => {
        // Include spells for this class up to max spell level (exclude cantrips from auto-add)
        const matchesClass = spell.classes.map(c => c.toLowerCase()).includes(newBookClass.toLowerCase());
        const matchesLevel = spell.level > 0 && spell.level <= maxLevel;
        return matchesClass && matchesLevel;
      });
      spellbooks.addSpells(id, classSpells);
    }
    
    // Create linked character if option is checked
    if (createLinkedCharacter) {
      // Extract character name from spellbook name (remove "'s Spellbook" if present)
      const charName = newBookName.replace(/'s Spellbook$/i, '').trim() || 'New Character';
      const charId = characters.create(charName, newBookClass, '', newBookLevel, '', '');
      
      // Link them together
      characters.linkSpellbook(charId, id);
      spellbooks.linkCharacter(id, charId);
    }
    
    showCreateModal = false;
  }
  
  function useSpellbook(id) {
    activeSpellbookId.set(id);
  }
  
  function editSpellbook(id) {
    activeSpellbookId.set(id);
    activeTab.set('spells');
  }
  
  function startRenaming(book) {
    editingId = book.id;
    editName = book.name;
  }
  
  function saveRename() {
    if (editingId && editName.trim()) {
      spellbooks.rename(editingId, editName.trim());
    }
    editingId = null;
    editName = '';
  }
  
  function cancelRename() {
    editingId = null;
    editName = '';
  }
  
  function handleKeydown(e) {
    if (e.key === 'Enter') saveRename();
    if (e.key === 'Escape') cancelRename();
  }
  
  function deleteSpellbook(id) {
    if (confirm('Are you sure you want to delete this spellbook?')) {
      spellbooks.delete(id);
      if ($activeSpellbookId === id) activeSpellbookId.clear();
    }
  }
  
  function formatBookMeta(book) {
    const spellCount = `${book.spells.length} spell${book.spells.length !== 1 ? 's' : ''}`;
    const classLevel = book.className ? `${book.className} ${book.level || 1}` : '';
    return classLevel ? `${classLevel} · ${spellCount}` : spellCount;
  }
</script>

<div class="home-page">
  <div class="container">
    <header class="hero">
      <h1>Build your D&D 5e Spellbooks</h1>
      <p>Prepare perfect 2024 and 2014 edition spellbooks you<br>can use at the table with drag-and-drop.</p>
    </header>
    
    {#if $spellbooks.length > 0}
      <section class="books-section">
        <h2>Your Spellbooks</h2>
        
        {#each $spellbooks as book (book.id)}
          <div class="book-card" style="--book-color: {book.color || '#b63d3d'}">
            <div class="book-drag">
              <svg width="12" height="18" viewBox="0 0 12 18" fill="currentColor" opacity="0.35">
                <circle cx="3" cy="3" r="1.5"/><circle cx="9" cy="3" r="1.5"/>
                <circle cx="3" cy="9" r="1.5"/><circle cx="9" cy="9" r="1.5"/>
                <circle cx="3" cy="15" r="1.5"/><circle cx="9" cy="15" r="1.5"/>
              </svg>
            </div>
            
            <div class="book-content">
              <div class="book-title-row">
                {#if editingId === book.id}
                  <input type="text" bind:value={editName} on:keydown={handleKeydown} on:blur={saveRename} class="edit-input" autofocus/>
                {:else}
                  <span class="book-name">{book.name}</span>
                  <button class="rename-btn" on:click={() => startRenaming(book)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                      <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                  </button>
                {/if}
              </div>
              <div class="book-meta">{formatBookMeta(book)}</div>
              <div class="book-actions">
                <button on:click={() => editSpellbook(book.id)}>Edit</button>
                <button on:click={() => deleteSpellbook(book.id)}>Delete</button>
                <button>Print</button>
                <button>Share</button>
              </div>
            </div>
            
            <button class="use-btn" on:click={() => useSpellbook(book.id)}>Use <span>→</span></button>
          </div>
        {/each}
      </section>
    {/if}
    
    <div class="actions">
      <button class="btn btn-primary" on:click={openCreateModal}>
        {$spellbooks.length > 0 ? 'Create another Spellbook' : 'Create your first Spellbook'}
      </button>
    </div>
    
    <div class="features">
      <div class="feature">
        <h3>What you can do</h3>
        <p>Create and manage spellbooks for your D&D 5e characters. Browse 339 SRD spells, add them to your spellbook, track prepared spells, and filter by level, casting time, concentration, and more. Your data saves locally in your browser—no account needed.</p>
        <p class="coming-soon">More features coming soon!</p>
      </div>
    </div>
  </div>
</div>

<!-- Create Spellbook Modal -->
{#if showCreateModal}
  <div class="modal-bg" on:click={() => showCreateModal = false}>
    <div class="modal" on:click|stopPropagation>
      <div class="modal-head">
        <h2>Create Spellbook</h2>
        <button class="close-x" on:click={() => showCreateModal = false}>×</button>
      </div>
      <div class="modal-body">
        <div class="field">
          <label>Name</label>
          <input type="text" bind:value={newBookName} placeholder="My Spellbook" />
        </div>
        <div class="field">
          <label>Class</label>
          <select bind:value={newBookClass}>
            {#each spellcastingClasses as cls}<option value={cls}>{cls}</option>{/each}
          </select>
        </div>
        <div class="field">
          <label>Level</label>
          <select bind:value={newBookLevel}>
            {#each Array(20).fill().map((_, i) => i + 1) as lvl}
              <option value={lvl}>{lvl}</option>
            {/each}
          </select>
        </div>
        <div class="field">
          <label>Spellcasting Ability Modifier</label>
          <select bind:value={newBookAbilityMod}>
            {#each [-1, 0, 1, 2, 3, 4, 5] as mod}
              <option value={mod}>{mod >= 0 ? '+' : ''}{mod}</option>
            {/each}
          </select>
        </div>
        {#if needsAutoSpellPopulation(newBookClass)}
          <p class="auto-add-note">
            ✨ As a {newBookClass}, all available spells for your class and level will be automatically added to your spellbook.
          </p>
        {/if}
        <div class="field checkbox-field">
          <label class="checkbox-label">
            <input type="checkbox" bind:checked={createLinkedCharacter} />
            Also create a linked character sheet
          </label>
        </div>
      </div>
      <div class="modal-foot">
        <button class="btn btn-secondary" on:click={() => showCreateModal = false}>Cancel</button>
        <button class="btn btn-primary" on:click={createSpellbook}>Create</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .home-page { padding: 40px 0 60px; }
  
  .hero { text-align: center; margin-bottom: 40px; }
  .hero h1 { font-family: var(--font-display); font-size: 2rem; margin-bottom: 12px; }
  .hero p { color: var(--color-text-muted); font-size: 1rem; line-height: 1.5; }
  
  /* Spellbook cards */
  .books-section { margin-bottom: 32px; }
  .books-section h2 { font-family: var(--font-display); font-size: 1.25rem; margin-bottom: 16px; }
  
  .book-card {
    display: flex;
    align-items: center;
    background: var(--color-bg-card);
    border-radius: 6px;
    border-left: 4px solid var(--book-color, var(--color-accent));
    padding: 14px 16px;
    margin-bottom: 12px;
    gap: 12px;
  }
  
  .book-drag { flex-shrink: 0; cursor: grab; color: var(--color-text-muted); }
  
  .book-content { flex: 1; min-width: 0; }
  
  .book-title-row { display: flex; align-items: center; gap: 6px; margin-bottom: 2px; }
  .book-name { font-family: var(--font-display); font-size: 1rem; font-weight: 600; }
  .rename-btn { padding: 2px; background: none; border: none; color: var(--color-text-muted); cursor: pointer; display: flex; }
  .rename-btn:hover { color: var(--book-color, var(--color-accent)); }
  
  .edit-input { font-family: var(--font-display); font-size: 1rem; font-weight: 600; padding: 2px 6px; border: 1px solid var(--book-color, var(--color-accent)); border-radius: 4px; width: 180px; }
  
  .book-meta { font-size: 0.85rem; color: var(--color-text-muted); margin-bottom: 6px; }
  
  .book-actions { display: flex; gap: 12px; }
  .book-actions button { background: none; border: none; padding: 0; font-size: 0.85rem; color: var(--book-color, var(--color-accent)); cursor: pointer; }
  .book-actions button:hover { text-decoration: underline; }
  .book-actions button:nth-child(2) { color: var(--color-text-muted); }
  
  .use-btn {
    flex-shrink: 0;
    background: var(--book-color, var(--color-accent));
    color: white;
    border: none;
    border-radius: 6px;
    padding: 10px 18px;
    font-weight: 600;
    font-size: 0.95rem;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 6px;
    transition: background 0.15s, filter 0.15s;
  }
  .use-btn:hover { filter: brightness(0.9); }
  .use-btn span { font-size: 1.1rem; }
  
  /* Actions */
  .actions { display: flex; justify-content: center; gap: 16px; margin-bottom: 48px; flex-wrap: wrap; }
  .btn-text { background: none; border: none; color: var(--color-accent); font-size: 0.95rem; cursor: pointer; padding: 10px 16px; }
  .btn-text:hover { text-decoration: underline; }
  
  /* Features */
  .features { max-width: 600px; margin: 0 auto 48px; }
  .feature { background: var(--color-bg-card); border-radius: 8px; padding: 20px; }
  .feature h3 { font-family: var(--font-display); font-size: 1rem; margin-bottom: 8px; }
  .feature p { font-size: 0.88rem; color: var(--color-text-muted); line-height: 1.5; margin-bottom: 12px; }
  .feature .coming-soon { font-style: italic; color: var(--color-accent); margin-bottom: 0; }
  
  /* Mobile */
  @media (max-width: 600px) {
    .home-page { padding: 20px 0 40px; }
    .hero h1 { font-size: 1.5rem; }
    .hero p { font-size: 0.9rem; }
    .hero p br { display: none; }
    
    .book-card {
      flex-wrap: nowrap;
      padding: 12px;
      gap: 8px;
      align-items: stretch;
    }
    .book-drag { display: none; }
    .book-content { 
      flex: 1;
      min-width: 0;
    }
    .book-name {
      font-size: 0.9rem;
    }
    .book-meta {
      font-size: 0.75rem;
    }
    .book-actions { 
      gap: 6px;
      flex-wrap: wrap;
    }
    .book-actions button { font-size: 0.75rem; }
    .use-btn { 
      flex-shrink: 0;
      padding: 10px 14px;
      font-size: 0.85rem;
      writing-mode: vertical-lr;
      text-orientation: mixed;
      transform: rotate(180deg);
    }
    .use-btn span { display: none; }
    
    .actions { flex-direction: column; align-items: center; gap: 8px; }
    .actions .btn { width: 100%; }
    .btn-text { padding: 8px; }
    
    .feature { padding: 16px; }
  }
  
  /* Modal */
  .modal-bg { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px; }
  .modal { background: var(--color-bg); border-radius: 10px; width: 100%; max-width: 400px; }
  .modal-head { display: flex; justify-content: space-between; align-items: center; padding: 18px 20px; border-bottom: 1px solid var(--color-border); }
  .modal-head h2 { font-size: 1.15rem; margin: 0; }
  .close-x { background: none; border: none; font-size: 1.4rem; color: var(--color-text-muted); cursor: pointer; }
  .modal-body { padding: 18px 20px; }
  .modal-foot { display: flex; justify-content: flex-end; gap: 10px; padding: 14px 20px; border-top: 1px solid var(--color-border); }
  .field { margin-bottom: 14px; }
  .field label { display: block; font-weight: 500; margin-bottom: 6px; font-size: 0.9rem; }
  .field select, .field input[type="text"] { width: 100%; padding: 10px; border: 1px solid var(--color-border); border-radius: 6px; font-size: 0.95rem; background: white; }
  
  .auto-add-note {
    background: var(--color-bg-card);
    padding: 12px;
    border-radius: 6px;
    font-size: 0.85rem;
    color: var(--color-text-muted);
    margin-top: 8px;
  }
  
  .checkbox-field {
    margin-top: 16px;
  }
  
  .checkbox-label {
    display: flex !important;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    font-weight: 400 !important;
  }
  
  .checkbox-label input[type="checkbox"] {
    width: 18px;
    height: 18px;
    cursor: pointer;
  }
</style>
