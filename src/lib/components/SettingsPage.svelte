<script>
  import { spellbooks, showSettings } from '$lib/stores/spellbook.js';
  import { diceSettings, DICE_COLORS } from '$lib/stores/diceSettings.js';
  import { diceAssetManager } from '$lib/diceAssetManager.js';
  
  let selectedSpellbooks = new Set();
  let selectedNotes = new Set();
  
  // Color customization
  let colorSpellbookId = null;
  let tempColor = '#b63d3d';
  
  // Dice settings - local copies for editing
  let selectedDiceSet = $diceSettings.diceSet;
  let selectedAlbedoColor = $diceSettings.albedoColor;
  let rainbowMode = $diceSettings.rainbowMode;
  
  // Get available colors for current dice set
  $: availableColors = DICE_COLORS[selectedDiceSet] || DICE_COLORS.resin;
  
  // When dice set changes, reset to first color of that set and disable rainbow if not resin
  // Also preload the dice assets immediately
  $: if (selectedDiceSet) {
    const colors = DICE_COLORS[selectedDiceSet];
    if (colors && !colors.find(c => c.hex === selectedAlbedoColor)) {
      selectedAlbedoColor = colors[0].hex;
    }
    // Disable rainbow mode if not resin
    if (selectedDiceSet !== 'resin') {
      rainbowMode = false;
    }
    // Preload dice assets when selection changes
    diceAssetManager.loadSet(selectedDiceSet).catch(e => {
      console.warn('Failed to preload dice set:', e);
    });
  }
  
  // Loading state
  let isSaving = false;
  let saveMessage = '';
  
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
  
  // Check if settings have changed
  $: hasChanges = selectedDiceSet !== $diceSettings.diceSet || 
                  selectedAlbedoColor !== $diceSettings.albedoColor ||
                  rainbowMode !== $diceSettings.rainbowMode;
  
  function closeModal() {
    showSettings.set(false);
  }
  
  function handleOverlayClick(e) {
    if (e.target === e.currentTarget) {
      closeModal();
    }
  }
  
  function handleKeydown(e) {
    if (e.key === 'Escape') {
      closeModal();
    }
  }
  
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
  
  // Save dice settings and preload assets in background
  async function saveDiceSettings() {
    isSaving = true;
    saveMessage = 'Saving...';
    
    // Update the store
    diceSettings.setDiceSet(selectedDiceSet);
    diceSettings.setAlbedoColor(selectedAlbedoColor);
    diceSettings.setRainbowMode(rainbowMode);
    
    // Preload the dice assets in background
    try {
      saveMessage = 'Loading dice assets...';
      await diceAssetManager.loadSet(selectedDiceSet);
      saveMessage = 'Saved!';
      setTimeout(() => {
        saveMessage = '';
      }, 2000);
    } catch (e) {
      console.error('Failed to preload dice:', e);
      saveMessage = 'Saved (assets will load on roll)';
      setTimeout(() => {
        saveMessage = '';
      }, 3000);
    }
    
    isSaving = false;
  }
  
  function resetDiceSettings() {
    selectedDiceSet = 'wood';
    selectedAlbedoColor = DICE_COLORS.wood[0].hex;
    rainbowMode = false;
  }
</script>

<svelte:window on:keydown={handleKeydown} />

<div class="modal-overlay" on:click={handleOverlayClick} role="dialog" aria-modal="true">
  <div class="modal-content">
    <button class="close-btn" on:click={closeModal} aria-label="Close settings">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M18 6L6 18M6 6l12 12"/>
      </svg>
    </button>
    
    <h1 class="modal-title">Settings</h1>
    
    <div class="modal-body">
      <!-- Dice Settings Section -->
      <div class="settings-section">
        <h2>Dice</h2>
        <p class="section-desc">Customize the appearance of your dice when rolling.</p>
        
        <div class="dice-settings-row">
          <div class="dice-setting">
            <label for="dice-set">Dice Set</label>
            <div class="select-wrapper">
              <select id="dice-set" bind:value={selectedDiceSet}>
                <option value="wood">Wood</option>
                <option value="metallic">Metallic</option>
                <option value="resin">Resin</option>
              </select>
            </div>
          </div>
        </div>
        
        <div class="dice-setting" style="margin-top: 16px;">
          <label>Dice Color</label>
          <div class="color-presets" class:greyed-out={rainbowMode}>
            {#each availableColors as color (color.hex)}
              <button 
                class="color-preset" 
                class:active={selectedAlbedoColor === color.hex && !rainbowMode}
                style="background: {color.hex};{color.hex === '#FFFFFF' || color.hex === '#DBE4EB' || color.hex === '#E5E4E2' ? ' border: 1px solid var(--color-border);' : ''}"
                title={color.name}
                on:click={() => { if (!rainbowMode) selectedAlbedoColor = color.hex; }}
                disabled={rainbowMode}
              ></button>
            {/each}
          </div>
          
          <!-- Rainbow Mode Toggle (only for Resin) -->
          {#if selectedDiceSet === 'resin'}
            <label class="rainbow-toggle">
              <input type="checkbox" bind:checked={rainbowMode} />
              <span class="rainbow-label">🌈 Taste the Rainbow</span>
            </label>
          {/if}
        </div>
        
        <div class="dice-actions">
          <button 
            class="btn btn-primary save-btn" 
            on:click={saveDiceSettings}
            disabled={isSaving || !hasChanges}
          >
            {isSaving ? 'Saving...' : 'Save Dice Settings'}
          </button>
          <button class="reset-link" on:click={resetDiceSettings}>Reset to Defaults</button>
          {#if saveMessage}
            <span class="save-message">{saveMessage}</span>
          {/if}
        </div>
      </div>
      
      {#if $spellbooks.length > 0}
      <div class="settings-section">
        <h2>Spellbook Colors</h2>
        <p class="section-desc">Customize the accent color for each spellbook's cards and highlights.</p>
        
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
      
      <div class="settings-section">
        <h2>Import / Export</h2>
        <p class="section-desc">Backup your data or transfer to another device.</p>
        
        <div class="import-export-row">
          <div class="ie-item">
            <input 
              type="file" 
              accept=".json" 
              on:change={handleImport}
              bind:this={fileInput}
              style="display: none;"
            />
            <button class="btn btn-secondary" on:click={() => fileInput.click()}>
              Import Data
            </button>
          </div>
          
          <div class="ie-item">
            {#if $spellbooks.length > 0}
              <button class="btn btn-secondary" on:click={selectAllSpellbooks}>
                Select All Spellbooks
              </button>
            {/if}
          </div>
        </div>
        
        {#if $spellbooks.length > 0}
        <div class="export-list">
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
          </div>
          
          {#if selectedSpellbooks.size > 0}
            <button class="btn btn-primary export-btn" on:click={exportData}>
              Export Selected ({selectedSpellbooks.size})
            </button>
          {/if}
        </div>
        {/if}
      </div>
    </div>
  </div>
</div>

<style>
  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.6);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
    padding: 20px;
    overflow-y: auto;
  }
  
  .modal-content {
    background: var(--color-bg);
    border-radius: var(--radius-lg);
    width: 100%;
    max-width: 600px;
    max-height: 90vh;
    overflow-y: auto;
    position: relative;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  }
  
  .close-btn {
    position: absolute;
    top: 16px;
    right: 16px;
    background: none;
    border: none;
    color: var(--color-text-muted);
    cursor: pointer;
    padding: 4px;
    border-radius: var(--radius-sm);
    transition: all 0.15s;
  }
  
  .close-btn:hover {
    color: var(--color-text);
    background: var(--color-bg-card);
  }
  
  .modal-title {
    font-size: 1.5rem;
    padding: 24px 24px 0;
    margin: 0;
  }
  
  .modal-body {
    padding: 24px;
  }
  
  .settings-section {
    padding-bottom: 24px;
    margin-bottom: 24px;
    border-bottom: 1px solid var(--color-border);
  }
  
  .settings-section:last-child {
    border-bottom: none;
    margin-bottom: 0;
    padding-bottom: 0;
  }
  
  .settings-section h2 {
    font-size: 1.1rem;
    margin: 0 0 8px;
  }
  
  .section-desc {
    font-size: 0.9rem;
    color: var(--color-text-muted);
    margin: 0 0 16px;
  }
  
  /* Dice Settings */
  .dice-settings-row {
    display: flex;
    gap: 20px;
    margin-bottom: 16px;
  }
  
  .dice-setting {
    flex: 1;
  }
  
  .dice-setting.disabled {
    opacity: 0.6;
  }
  
  .dice-setting label {
    display: block;
    font-weight: 500;
    margin-bottom: 6px;
    font-size: 0.9rem;
  }
  
  .select-wrapper select {
    width: 100%;
    padding: 8px 12px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: var(--color-bg-card);
    color: var(--color-text);
    font-size: 0.95rem;
    cursor: pointer;
  }
  
  /* Compact rainbow toggle - below color presets */
  .rainbow-toggle {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    font-size: 0.9rem;
    font-weight: 500;
    padding: 6px 12px;
    margin-top: 12px;
    border-radius: var(--radius-sm);
    background: linear-gradient(135deg, rgba(255,0,0,0.1), rgba(255,127,0,0.1), rgba(255,255,0,0.1), rgba(0,255,0,0.1), rgba(0,0,255,0.1), rgba(148,0,211,0.1));
    border: 1px solid var(--color-border);
    transition: all 0.15s;
  }
  
  .rainbow-toggle:hover {
    border-color: var(--color-accent);
  }
  
  .rainbow-toggle input[type="checkbox"] {
    width: 16px;
    height: 16px;
    accent-color: var(--color-accent);
    cursor: pointer;
    margin: 0;
  }
  
  .rainbow-label {
    white-space: nowrap;
  }
  
  .color-presets {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    transition: opacity 0.2s;
  }
  
  .color-presets.greyed-out {
    opacity: 0.4;
    pointer-events: none;
  }
  
  .color-preset {
    width: 32px;
    height: 32px;
    border-radius: 6px;
    border: 2px solid transparent;
    cursor: pointer;
    transition: all 0.15s;
    outline: none;
  }
  
  .color-preset:hover:not(:disabled) {
    transform: scale(1.1);
  }
  
  .color-preset:disabled {
    cursor: not-allowed;
  }
  
  .color-preset.active {
    border-color: var(--color-text);
    box-shadow: 0 0 0 3px var(--color-bg), 0 0 0 5px var(--color-text);
    transform: scale(1.05);
  }
  
  .dice-actions {
    display: flex;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
    margin-top: 20px;
  }
  
  .save-btn {
    padding: 8px 20px;
  }
  
  .save-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  
  .save-message {
    font-size: 0.85rem;
    color: var(--color-accent);
  }
  
  .reset-link {
    background: none;
    border: none;
    color: var(--color-accent);
    font-size: 0.85rem;
    cursor: pointer;
    padding: 0;
  }
  
  .reset-link:hover {
    text-decoration: underline;
  }
  
  /* Spellbook Colors */
  .color-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 16px;
  }
  
  .color-book-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    background: var(--color-bg-card);
    border: 2px solid transparent;
    border-radius: var(--radius-sm);
    cursor: pointer;
    transition: all 0.15s;
    font-size: 0.9rem;
  }
  
  .color-book-item:hover {
    background: var(--color-border);
  }
  
  .color-book-item.selected {
    border-color: var(--color-accent);
  }
  
  .color-swatch {
    width: 20px;
    height: 20px;
    border-radius: 4px;
    flex-shrink: 0;
  }
  
  .color-book-name {
    font-size: 0.9rem;
  }
  
  .color-editor {
    display: flex;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
  }
  
  .color-picker-label {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 0.9rem;
  }
  
  .color-box {
    display: block;
    width: 50px;
    height: 30px;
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
  
  /* Import/Export */
  .import-export-row {
    display: flex;
    gap: 12px;
    margin-bottom: 16px;
  }
  
  .btn {
    padding: 8px 16px;
    border-radius: var(--radius-sm);
    font-size: 0.9rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.15s;
    border: none;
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
  
  .export-list {
    background: var(--color-bg-card);
    border-radius: var(--radius-sm);
    padding: 12px;
  }
  
  .checkbox-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: 150px;
    overflow-y: auto;
  }
  
  .checkbox-item {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    font-size: 0.9rem;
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
    font-size: 0.8rem;
    color: var(--color-text-muted);
  }
  
  .export-btn {
    margin-top: 12px;
    width: 100%;
  }
  
  @media (max-width: 500px) {
    .modal-content {
      max-height: 95vh;
    }
    
    .modal-body {
      padding: 16px;
    }
    
    .dice-settings-row {
      flex-direction: column;
      gap: 16px;
    }
    
    .import-export-row {
      flex-direction: column;
    }
  }
</style>
