<script>
  import { spellbooks } from '$lib/stores/spellbook.js';
  
  let ruleset = '2024';
  let selectedSpellbooks = new Set();
  let selectedNotes = new Set();
  
  // Color customization
  let colorSpellbookId = null;
  let tempColor = '#b63d3d';
  
  $: allSpellbookIds = $spellbooks.map(b => b.id);
  $: allNotes = $spellbooks.flatMap(b => 
    Object.entries(b.notes || {})
      .filter(([_, note]) => note)
      .map(([spellId, note]) => ({
        spellId,
        note,
        bookId: b.id,
        spellName: b.spells.find(s => s.id === spellId)?.name || spellId
      }))
  );
  
  function selectSpellbookForColor(id) {
    colorSpellbookId = id;
    const book = $spellbooks.find(b => b.id === id);
    tempColor = book?.color || '#b63d3d';
  }
  
  function saveColor() {
    if (colorSpellbookId) {
      spellbooks.setColor(colorSpellbookId, tempColor);
    }
  }
  
  function resetColor() {
    tempColor = '#b63d3d';
    if (colorSpellbookId) {
      spellbooks.setColor(colorSpellbookId, '#b63d3d');
    }
  }
  
  function toggleSpellbook(id) {
    if (selectedSpellbooks.has(id)) {
      selectedSpellbooks.delete(id);
    } else {
      selectedSpellbooks.add(id);
    }
    selectedSpellbooks = selectedSpellbooks;
  }
  
  function selectAllSpellbooks() {
    selectedSpellbooks = new Set(allSpellbookIds);
  }
  
  function toggleNote(key) {
    if (selectedNotes.has(key)) {
      selectedNotes.delete(key);
    } else {
      selectedNotes.add(key);
    }
    selectedNotes = selectedNotes;
  }
  
  function selectAllNotes() {
    selectedNotes = new Set(allNotes.map(n => `${n.bookId}-${n.spellId}`));
  }
  
  function exportData() {
    const data = {
      spellbooks: $spellbooks.filter(b => selectedSpellbooks.has(b.id)),
      exportedAt: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'spellbook-export.json';
    a.click();
    URL.revokeObjectURL(url);
  }
  
  let fileInput;
  
  function handleImport(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (data.spellbooks && Array.isArray(data.spellbooks)) {
          data.spellbooks.forEach(book => {
            const id = spellbooks.create(book.name);
            if (book.color) spellbooks.setColor(id, book.color);
            book.spells?.forEach(spell => spellbooks.addSpell(id, spell));
            Object.entries(book.notes || {}).forEach(([spellId, note]) => {
              if (note) spellbooks.setNote(id, spellId, note);
            });
          });
          alert('Import successful!');
        }
      } catch (err) {
        alert('Failed to import: Invalid file format');
      }
    };
    reader.readAsText(file);
  }
</script>

<div class="settings-page">
  <div class="container">
    <h1 class="page-title">Settings</h1>
    
    {#if $spellbooks.length > 0}
    <div class="color-section">
      <h2>Spellbook Colors</h2>
      <p>Customize the accent color for each spellbook's cards and highlights.</p>
      
      <div class="color-grid">
        {#each $spellbooks as book (book.id)}
          <button 
            class="color-book-item" 
            class:selected={colorSpellbookId === book.id}
            on:click={() => selectSpellbookForColor(book.id)}
          >
            <span class="color-swatch" style="background: {book.color || '#b63d3d'}"></span>
            <span class="color-book-name">{book.name}</span>
          </button>
        {/each}
      </div>
      
      {#if colorSpellbookId}
        {@const selectedBook = $spellbooks.find(b => b.id === colorSpellbookId)}
        <div class="color-editor">
          <label class="color-picker-label">
            <span>Color for "{selectedBook?.name}":</span>
            <label class="color-box" style="background:{tempColor}">
              <input type="color" bind:value={tempColor} on:input={saveColor} />
            </label>
          </label>
          <button class="reset-link" on:click={resetColor}>Reset to Default</button>
        </div>
      {/if}
    </div>
    {/if}
    
    <div class="settings-grid">
      <div class="settings-section">
        <h2>Default Ruleset</h2>
        <p>Choose which ruleset version to display by default if both are available.</p>
        <div class="radio-group">
          <label class="radio-label">
            <input type="radio" name="ruleset" value="2024" bind:group={ruleset} />
            2024 rules
          </label>
          <label class="radio-label">
            <input type="radio" name="ruleset" value="2014" bind:group={ruleset} />
            2014 rules
          </label>
        </div>
      </div>
      
      <div class="settings-section">
        <h2>Import Data</h2>
        <p>Import spellbooks, custom spells, and notes.</p>
        <input 
          type="file" 
          accept=".json" 
          on:change={handleImport}
          bind:this={fileInput}
          style="display: none;"
        />
        <button class="btn btn-primary" on:click={() => fileInput.click()}>
          Upload file
        </button>
      </div>
    </div>
    
    <div class="export-section">
      <h2>Export Data</h2>
      <p>Spellbooks, custom spells, and notes you've created are bound to your device and can be lost if you clear your browser cache.</p>
      <p>Export to keep data saved and import to share with other devices.</p>
      
      <div class="export-grid">
        <div class="export-card">
          <h3>Spellbooks</h3>
          <button class="select-all" on:click={selectAllSpellbooks}>Select All</button>
          
          <div class="checkbox-list">
            {#each $spellbooks as book (book.id)}
              <label class="checkbox-item">
                <input 
                  type="checkbox" 
                  checked={selectedSpellbooks.has(book.id)}
                  on:change={() => toggleSpellbook(book.id)}
                />
                <span class="item-name">{book.name}</span>
                <span class="item-count">{book.spells.length} spells</span>
              </label>
            {/each}
            {#if $spellbooks.length === 0}
              <p class="empty-text">No spellbooks yet</p>
            {/if}
          </div>
        </div>
        
        <div class="export-card">
          <h3>Notes</h3>
          <button class="select-all" on:click={selectAllNotes}>Select All</button>
          
          <div class="checkbox-list">
            {#each allNotes as note}
              <label class="checkbox-item">
                <input 
                  type="checkbox" 
                  checked={selectedNotes.has(`${note.bookId}-${note.spellId}`)}
                  on:change={() => toggleNote(`${note.bookId}-${note.spellId}`)}
                />
                <span class="item-name">{note.spellName}</span>
                <span class="item-count">{note.note.length} chars</span>
              </label>
            {/each}
            {#if allNotes.length === 0}
              <p class="empty-text">No notes yet</p>
            {/if}
          </div>
        </div>
      </div>
      
      {#if selectedSpellbooks.size > 0 || selectedNotes.size > 0}
        <div class="export-action">
          <button class="btn btn-primary" on:click={exportData}>
            Export Selected
          </button>
        </div>
      {:else}
        <div class="export-action">
          <button class="btn btn-primary" disabled>
            No data to export
          </button>
        </div>
      {/if}
    </div>
  </div>
</div>

<style>
  .settings-page {
    padding: 40px 0 60px;
  }
  
  .page-title {
    text-align: center;
    font-size: 2.2rem;
    margin-bottom: 40px;
  }
  
  .settings-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 40px;
    margin-bottom: 40px;
    padding-bottom: 40px;
    border-bottom: 1px solid var(--color-border);
  }
  
  .settings-section h2 {
    font-size: 1.3rem;
    margin-bottom: 12px;
  }
  
  .settings-section p {
    font-size: 0.95rem;
    color: var(--color-text-muted);
    margin-bottom: 16px;
    line-height: 1.5;
  }
  
  .radio-group {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  
  .radio-label {
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
  }
  
  .radio-label input {
    width: 18px;
    height: 18px;
    accent-color: var(--color-accent);
  }
  
  .export-section h2 {
    font-size: 1.3rem;
    margin-bottom: 12px;
  }
  
  .export-section > p {
    font-size: 0.95rem;
    color: var(--color-text-muted);
    margin-bottom: 8px;
    line-height: 1.5;
  }
  
  .export-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    margin-top: 24px;
  }
  
  .export-card {
    background: var(--color-bg-card);
    border-radius: var(--radius-md);
    padding: 20px;
  }
  
  .export-card h3 {
    font-size: 1.1rem;
    margin-bottom: 4px;
  }
  
  .select-all {
    background: none;
    border: none;
    color: var(--color-accent);
    font-size: 0.9rem;
    cursor: pointer;
    padding: 0;
    margin-bottom: 16px;
  }
  
  .select-all:hover {
    text-decoration: underline;
  }
  
  .checkbox-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  
  .checkbox-item {
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
  }
  
  .checkbox-item input {
    width: 16px;
    height: 16px;
    accent-color: var(--color-accent);
  }
  
  .item-name {
    flex: 1;
  }
  
  .item-count {
    font-size: 0.85rem;
    color: var(--color-text-muted);
  }
  
  .empty-text {
    color: var(--color-text-muted);
    font-size: 0.9rem;
    font-style: italic;
  }
  
  .export-action {
    margin-top: 24px;
    text-align: center;
  }
  
  .export-action .btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  
  @media (max-width: 700px) {
    .settings-grid,
    .export-grid {
      grid-template-columns: 1fr;
    }
  }
  
  /* Color customization */
  .color-section {
    padding-bottom: 40px;
    margin-bottom: 40px;
    border-bottom: 1px solid var(--color-border);
  }
  
  .color-section h2 {
    font-size: 1.3rem;
    margin-bottom: 12px;
  }
  
  .color-section > p {
    font-size: 0.95rem;
    color: var(--color-text-muted);
    margin-bottom: 20px;
    line-height: 1.5;
  }
  
  .color-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 20px;
  }
  
  .color-book-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 16px;
    background: var(--color-bg-card);
    border: 2px solid transparent;
    border-radius: var(--radius-md);
    cursor: pointer;
    transition: all 0.15s;
  }
  
  .color-book-item:hover {
    background: var(--color-border);
  }
  
  .color-book-item.selected {
    border-color: var(--color-accent);
  }
  
  .color-swatch {
    width: 24px;
    height: 24px;
    border-radius: 4px;
    flex-shrink: 0;
  }
  
  .color-book-name {
    font-size: 0.95rem;
  }
  
  .color-editor {
    display: flex;
    align-items: center;
    gap: 20px;
    flex-wrap: wrap;
  }
  
  .color-picker-label {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  
  .color-picker-label span {
    font-size: 0.95rem;
  }
  
  .color-box {
    display: block;
    width: 60px;
    height: 36px;
    border-radius: 6px;
    cursor: pointer;
    overflow: hidden;
    border: 1px solid var(--color-border);
  }
  
  .color-box input {
    width: 100%;
    height: 100%;
    border: none;
    cursor: pointer;
    opacity: 0;
  }
  
  .reset-link {
    background: none;
    border: none;
    color: var(--color-accent);
    font-size: 0.9rem;
    cursor: pointer;
    padding: 0;
  }
  
  .reset-link:hover {
    text-decoration: underline;
  }
</style>
