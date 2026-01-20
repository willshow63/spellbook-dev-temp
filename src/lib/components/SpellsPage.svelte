<script>
  import { spellbooks, activeSpellbookId, activeSpellbook, activeTab, selectedSpell, showAddedSpells, filters } from '$lib/stores/spellbook.js';
  import { getMaxSpellLevel } from '$lib/data/classes.js';
  import spellsData from '$lib/data/spells.json';
  import SpellDetail from './SpellDetail.svelte';
  
  // Spellbook-based filter options (default checked)
  let filterByClass = true;
  let filterByLevel = true;
  
  // Local filter state (not applied until Search is clicked)
  let localSearch = '';
  let localLevelMin = 0;
  let localLevelMax = 9;
  let localSchool = 'any';
  let localConcentration = 'any';
  let localRitual = 'any';
  
  // Applied filters (what actually filters the list)
  let appliedFilters = {
    search: '',
    levelMin: 0,
    levelMax: 9,
    school: 'any',
    concentration: 'any',
    ritual: 'any'
  };
  
  // Mobile filter dropdown state
  let mobileFiltersOpen = false;
  
  $: hasSpellbook = $spellbooks.length > 0;
  $: currentBook = $activeSpellbook;
  $: addedSpellIds = new Set(currentBook?.spells?.map(s => s.id) || []);
  
  // Get max spell level for current spellbook
  $: maxSpellLevelForBook = currentBook?.className && currentBook?.level 
    ? getMaxSpellLevel(currentBook.className, currentBook.level) 
    : 9;
  
  $: filteredSpells = filterSpells(spellsData, appliedFilters, currentBook, filterByClass, filterByLevel, maxSpellLevelForBook);
  
  // Auto-select first spellbook if none selected but spellbooks exist
  $: if (hasSpellbook && !$activeSpellbookId) {
    activeSpellbookId.set($spellbooks[0].id);
  }
  
  // Level display text
  $: levelText = localLevelMin === localLevelMax 
    ? (localLevelMin === 0 ? 'Cantrip' : `Level ${localLevelMin}`)
    : `${localLevelMin === 0 ? 'Cantrip' : localLevelMin} - ${localLevelMax}`;
  
  function filterSpells(spells, f, book, byClass, byLevel, maxSpellLevel) {
    return spells.filter(spell => {
      if (f.search && !spell.name.toLowerCase().includes(f.search.toLowerCase())) return false;
      if (f.levelMin > spell.level || f.levelMax < spell.level) return false;
      if (f.school !== 'any' && spell.school.toLowerCase() !== f.school.toLowerCase()) return false;
      if (f.concentration === 'yes' && !spell.concentration) return false;
      if (f.concentration === 'no' && spell.concentration) return false;
      if (f.ritual === 'yes' && !spell.ritual) return false;
      if (f.ritual === 'no' && spell.ritual) return false;
      
      // Spellbook-based filters
      if (book && byClass && book.className) {
        const matchesClass = spell.classes.map(c => c.toLowerCase()).includes(book.className.toLowerCase());
        if (!matchesClass) return false;
      }
      if (book && byLevel && book.level) {
        // Allow cantrips (level 0) and spells up to max spell level
        if (spell.level > maxSpellLevel) return false;
      }
      
      return true;
    });
  }
  
  function selectSpell(spell) {
    selectedSpell.set(spell);
  }
  
  function applyFilters() {
    appliedFilters = {
      search: localSearch,
      levelMin: localLevelMin,
      levelMax: localLevelMax,
      school: localSchool,
      concentration: localConcentration,
      ritual: localRitual
    };
    
    // On mobile, scroll to results to indicate search worked
    if (typeof window !== 'undefined' && window.innerWidth <= 600 && resultsEl) {
      setTimeout(() => {
        resultsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }
  
  let resultsEl;
  
  function clearFilters() {
    localSearch = '';
    localLevelMin = 0;
    localLevelMax = 9;
    localSchool = 'any';
    localConcentration = 'any';
    localRitual = 'any';
    appliedFilters = {
      search: '',
      levelMin: 0,
      levelMax: 9,
      school: 'any',
      concentration: 'any',
      ritual: 'any'
    };
  }
  
  function handleLevelMinChange(e) {
    const val = parseInt(e.target.value);
    localLevelMin = val;
    if (val > localLevelMax) {
      localLevelMax = val;
    }
  }
  
  function handleLevelMaxChange(e) {
    const val = parseInt(e.target.value);
    localLevelMax = val;
    if (val < localLevelMin) {
      localLevelMin = val;
    }
  }
  
  function addSpellToBook(spell, e) {
    e.stopPropagation();
    if ($activeSpellbookId && !addedSpellIds.has(spell.id)) {
      spellbooks.addSpell($activeSpellbookId, spell);
    }
  }
  
  function removeFromSpellbook(spellId) {
    if ($activeSpellbookId) {
      spellbooks.removeSpell($activeSpellbookId, spellId);
    }
  }
  
  function goToSpellbook() {
    if ($activeSpellbookId) {
      activeTab.set('spellbooks');
    }
  }
  
  // Get unique values for filters
  const allSchools = [...new Set(spellsData.map(s => s.school))].sort();
</script>

<div class="spells-page">
  <div class="container">
    {#if $selectedSpell}
      <SpellDetail 
        spell={$selectedSpell} 
        onClose={() => selectedSpell.set(null)}
        isInSpellbook={addedSpellIds.has($selectedSpell.id)}
        onAdd={() => {
          if ($activeSpellbookId) {
            spellbooks.addSpell($activeSpellbookId, $selectedSpell);
          }
        }}
        onRemove={() => removeFromSpellbook($selectedSpell.id)}
        hasSpellbook={hasSpellbook}
      />
    {:else}
      {#if currentBook}
        <div class="page-header">
          <div class="header-spacer"></div>
          <h2 class="page-title-centered">Add/Remove Spells</h2>
          <button class="btn btn-secondary back-btn" on:click={goToSpellbook}>
            ← Back to Spellbook
          </button>
        </div>
        
        <div class="spellbook-filters">
          <span class="filter-context">Adding to: <strong>{currentBook.name}</strong> ({currentBook.className || 'No class'} {currentBook.level || 1})</span>
          <div class="filter-checks">
            <label class="check-label">
              <input type="checkbox" bind:checked={filterByClass} on:change={applyFilters} />
              Only {currentBook.className || 'class'} spells
            </label>
            <label class="check-label">
              <input type="checkbox" bind:checked={filterByLevel} on:change={applyFilters} />
              Only spells I can cast (up to level {maxSpellLevelForBook})
            </label>
          </div>
        </div>
      {:else}
        <h1 class="page-title">5e Spell List</h1>
      {/if}
      
      <div class="filters" class:mobile-open={mobileFiltersOpen}>
        <button class="mobile-filter-toggle" on:click={() => mobileFiltersOpen = !mobileFiltersOpen}>
          <span>Filters</span>
          <svg class="chevron" class:open={mobileFiltersOpen} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </button>
        
        <div class="filter-content">
          <div class="filter-row">
            <label class="filter-label">Name</label>
            <input 
              type="text" 
              placeholder="Search spells" 
              bind:value={localSearch}
              class="filter-input"
            />
          </div>
          
          <div class="filter-row">
            <label class="filter-label">Level</label>
            <div class="level-slider-container">
              <span class="level-text">{levelText}</span>
              <div class="dual-slider">
                <input 
                  type="range" 
                  min="0" 
                  max="9" 
                  value={localLevelMin}
                  on:input={handleLevelMinChange}
                  class="level-slider slider-min"
                />
                <input 
                  type="range" 
                  min="0" 
                  max="9" 
                  value={localLevelMax}
                  on:input={handleLevelMaxChange}
                  class="level-slider slider-max"
                />
              </div>
            </div>
          </div>
          
          <div class="filter-row">
            <label class="filter-label">School</label>
            <select bind:value={localSchool} class="filter-select">
              <option value="any">Any</option>
              {#each allSchools as school}
                <option value={school.toLowerCase()}>{school}</option>
              {/each}
            </select>
          </div>
          
          <div class="filter-row">
            <label class="filter-label">Concentration</label>
            <select bind:value={localConcentration} class="filter-select">
              <option value="any">Any</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </div>
          
          <div class="filter-row">
            <label class="filter-label">Ritual</label>
            <select bind:value={localRitual} class="filter-select">
              <option value="any">Any</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </div>
          
          <div class="filter-actions">
            <button class="clear-filters" on:click={clearFilters}>Clear</button>
            <button class="search-btn" on:click={applyFilters}>Search</button>
          </div>
        </div>
      </div>
      
      <p class="results-count" bind:this={resultsEl}>Showing {filteredSpells.length} of {spellsData.length} spells.</p>
      
      <div class="spell-grid">
        {#each filteredSpells as spell (spell.id)}
          {@const inBook = addedSpellIds.has(spell.id)}
          <div 
            class="spell-item" 
            class:in-book={inBook}
          >
            {#if hasSpellbook}
              {#if inBook}
                <span class="added-badge">✓</span>
              {:else}
                <button class="add-btn" on:click={(e) => addSpellToBook(spell, e)} title="Add to spellbook">
                  +
                </button>
              {/if}
            {/if}
            <button class="spell-item-btn" on:click={() => selectSpell(spell)}>
              <div class="spell-info">
                <span class="spell-name">{spell.name}</span>
                <span class="spell-meta">Level {spell.level === 0 ? 'Cantrip' : spell.level}</span>
                <span class="spell-school">{spell.school}</span>
              </div>
            </button>
          </div>
        {/each}
      </div>
      
      {#if hasSpellbook}
        <div class="drop-zone">
          <p class="drop-text">
            <em>Click the + button on any spell to add it to your spellbook</em>
          </p>
        </div>
      {:else}
        <div class="no-spellbook-notice">
          <p>Create a spellbook first to start adding spells</p>
        </div>
      {/if}
    {/if}
  </div>
  
  {#if hasSpellbook && currentBook && currentBook.spells.length > 0}
    <div class="bottom-bar">
      <div class="added-spells-panel" class:expanded={$showAddedSpells}>
        {#if $showAddedSpells}
          <div class="added-spells-list">
            {#each currentBook.spells as spell (spell.id)}
              <span class="added-spell-tag">
                {spell.name}
                <button class="remove-tag" on:click={() => removeFromSpellbook(spell.id)}>×</button>
              </span>
            {/each}
          </div>
        {/if}
      </div>
      
      <div class="bottom-actions">
        <button 
          class="btn btn-primary" 
          on:click={() => showAddedSpells.update(v => !v)}
        >
          {$showAddedSpells ? 'Hide' : 'Show'} added spells
        </button>
        <button class="btn btn-primary" on:click={goToSpellbook}>
          Use →
        </button>
      </div>
    </div>
  {/if}
</div>

<style>
  .spells-page {
    padding: 20px 0 120px;
  }
  
  .page-title {
    text-align: center;
    font-size: 2rem;
    margin-bottom: 32px;
  }
  
  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
  }
  
  .header-spacer {
    width: 150px;
  }
  
  .page-title-centered {
    text-align: center;
    font-size: 1.3rem;
    font-weight: 600;
    margin: 0;
    color: var(--color-text);
    flex: 1;
  }
  
  .page-header .page-title {
    margin-bottom: 0;
    text-align: left;
  }
  
  .back-btn {
    white-space: nowrap;
  }
  
  .spellbook-filters {
    max-width: 600px;
    margin: 0 auto 20px;
    background: var(--color-bg-card);
    border-radius: var(--radius-md);
    padding: 16px 20px;
  }
  
  .filter-context {
    display: block;
    font-size: 0.9rem;
    color: var(--color-text-muted);
    margin-bottom: 12px;
  }
  
  .filter-context strong {
    color: var(--color-accent);
  }
  
  .filter-checks {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
  }
  
  .check-label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.9rem;
    cursor: pointer;
  }
  
  .check-label input[type="checkbox"] {
    width: 18px;
    height: 18px;
    accent-color: var(--color-accent);
  }
  
  .filters {
    max-width: 600px;
    margin: 0 auto 24px;
  }
  
  .filter-row {
    display: flex;
    align-items: center;
    margin-bottom: 12px;
    gap: 16px;
  }
  
  .filter-label {
    width: 120px;
    font-weight: 500;
    color: var(--color-text);
    flex-shrink: 0;
  }
  
  .filter-input,
  .filter-select {
    flex: 1;
    padding: 8px 12px;
    border: none;
    border-bottom: 1px solid var(--color-border);
    background: white;
    font-size: 1rem;
    color: var(--color-text);
  }
  
  .filter-input:focus,
  .filter-select:focus {
    outline: none;
    border-bottom-color: var(--color-accent);
  }
  
  .level-slider-container {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  
  .level-text {
    font-size: 0.9rem;
    color: var(--color-text-muted);
  }
  
  .level-slider {
    width: 100%;
    height: 4px;
    -webkit-appearance: none;
    appearance: none;
    background: var(--color-border);
    border-radius: 2px;
    cursor: pointer;
  }
  
  .level-slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 16px;
    height: 16px;
    background: var(--color-text);
    border-radius: 50%;
    cursor: pointer;
  }
  
  .level-slider::-moz-range-thumb {
    width: 16px;
    height: 16px;
    background: var(--color-text);
    border-radius: 50%;
    cursor: pointer;
    border: none;
  }
  
  /* Mobile filter toggle - hidden on desktop */
  .mobile-filter-toggle {
    display: none;
  }
  
  /* Filter content always visible on desktop */
  .filter-content {
    display: block;
  }
  
  /* Dual range slider */
  .dual-slider {
    position: relative;
    height: 20px;
    background: var(--color-border);
    border-radius: 2px;
    margin-top: 4px;
  }
  
  .dual-slider .level-slider {
    position: absolute;
    width: 100%;
    pointer-events: none;
    background: transparent;
    top: 50%;
    transform: translateY(-50%);
    height: 4px;
  }
  
  .dual-slider .level-slider::-webkit-slider-runnable-track {
    background: transparent;
  }
  
  .dual-slider .level-slider::-moz-range-track {
    background: transparent;
  }
  
  .dual-slider .level-slider::-webkit-slider-thumb {
    pointer-events: auto;
    -webkit-appearance: none;
    appearance: none;
    width: 18px;
    height: 18px;
    background: var(--color-accent);
    border-radius: 50%;
    cursor: pointer;
    border: 2px solid white;
    box-shadow: 0 1px 3px rgba(0,0,0,0.2);
  }
  
  .dual-slider .level-slider::-moz-range-thumb {
    pointer-events: auto;
    width: 18px;
    height: 18px;
    background: var(--color-accent);
    border-radius: 50%;
    cursor: pointer;
    border: 2px solid white;
    box-shadow: 0 1px 3px rgba(0,0,0,0.2);
  }
  
  .dual-slider .slider-min {
    z-index: 2;
  }
  
  .dual-slider .slider-max {
    z-index: 1;
  }
  
  .filter-actions {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 12px;
    margin-top: 12px;
  }
  
  .clear-filters {
    font-size: 0.9rem;
    color: var(--color-accent);
    background: none;
    border: none;
    cursor: pointer;
    padding: 8px 16px;
  }
  
  .clear-filters:hover {
    text-decoration: underline;
  }
  
  .search-btn {
    padding: 10px 24px;
    background: var(--color-accent);
    color: white;
    border: none;
    border-radius: var(--radius-md);
    font-family: var(--font-display);
    font-size: 0.9rem;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.15s;
  }
  
  .search-btn:hover {
    background: var(--color-accent-hover);
  }
  
  .results-count {
    text-align: center;
    font-size: 0.9rem;
    color: var(--color-text-muted);
    margin-bottom: 24px;
  }
  
  .spell-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 12px;
    margin-bottom: 32px;
  }
  
  .spell-item {
    display: flex;
    align-items: stretch;
    background: var(--color-bg-card);
    border-radius: var(--radius-md);
    overflow: hidden;
    transition: all var(--transition-fast);
  }
  
  .spell-item:hover {
    background: var(--color-border);
  }
  
  .spell-item.in-book {
    opacity: 0.6;
  }
  
  .spell-item-btn {
    flex: 1;
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 12px;
    background: none;
    border: none;
    text-align: left;
    cursor: pointer;
  }
  
  .spell-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  
  .spell-name {
    font-family: var(--font-display);
    font-size: 0.95rem;
    font-weight: 600;
    color: var(--color-accent);
  }
  
  .spell-meta {
    font-size: 0.8rem;
    color: var(--color-text-muted);
  }
  
  .spell-school {
    font-size: 0.8rem;
    color: var(--color-text-muted);
  }
  
  .add-btn {
    width: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.5rem;
    font-weight: 300;
    color: var(--color-accent);
    background: none;
    border: none;
    border-right: 1px solid var(--color-border);
    cursor: pointer;
    transition: all var(--transition-fast);
    flex-shrink: 0;
  }
  
  .add-btn:hover {
    background: var(--color-accent);
    color: white;
  }
  
  .added-badge {
    width: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1rem;
    font-weight: bold;
    color: #1e8449;
    border-right: 1px solid var(--color-border);
    flex-shrink: 0;
  }
  
  .drop-zone {
    background: var(--color-bg-card);
    border-radius: var(--radius-lg);
    padding: 40px;
    text-align: center;
  }
  
  .drop-text {
    color: var(--color-accent);
    font-style: italic;
  }
  
  .no-spellbook-notice {
    background: var(--color-bg-card);
    border-radius: var(--radius-lg);
    padding: 40px;
    text-align: center;
  }
  
  .no-spellbook-notice p {
    color: var(--color-text-muted);
  }
  
  .bottom-bar {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    background: var(--color-bg);
    border-top: 1px solid var(--color-border);
    padding: 16px;
  }
  
  .added-spells-panel {
    max-height: 0;
    overflow: hidden;
    transition: max-height 0.3s ease;
  }
  
  .added-spells-panel.expanded {
    max-height: 200px;
    overflow-y: auto;
    margin-bottom: 16px;
  }
  
  .added-spells-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 8px 0;
  }
  
  .added-spell-tag {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: var(--color-bg-card);
    padding: 6px 12px;
    border-radius: var(--radius-sm);
    font-size: 0.9rem;
  }
  
  .remove-tag {
    background: none;
    border: none;
    color: var(--color-accent);
    font-size: 1.1rem;
    cursor: pointer;
    padding: 0;
    line-height: 1;
  }
  
  .bottom-actions {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
  }
  
  /* Mobile responsive */
  @media (max-width: 600px) {
    .spells-page {
      padding: 12px 0 100px;
    }
    
    .page-header {
      flex-direction: column;
      gap: 8px;
      align-items: stretch;
    }
    
    .header-spacer {
      display: none;
    }
    
    .page-title-centered {
      font-size: 1.1rem;
      order: 1;
    }
    
    .back-btn {
      order: 2;
      text-align: center;
      font-size: 0.85rem;
    }
    
    .spellbook-filters {
      padding: 12px 16px;
    }
    
    .filter-context {
      font-size: 0.85rem;
    }
    
    .filter-checks {
      flex-direction: column;
      gap: 10px;
    }
    
    .check-label {
      font-size: 0.85rem;
    }
    
    .filters {
      padding: 0;
      background: var(--color-bg-card);
      border-radius: var(--radius-md);
      margin: 0 12px 16px;
      overflow: hidden;
    }
    
    .mobile-filter-toggle {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      padding: 12px 16px;
      background: none;
      border: none;
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--color-text);
      cursor: pointer;
    }
    
    .mobile-filter-toggle .chevron {
      transition: transform 0.2s ease;
    }
    
    .mobile-filter-toggle .chevron.open {
      transform: rotate(180deg);
    }
    
    .filter-content {
      display: none;
      padding: 0 16px 16px;
    }
    
    .filters.mobile-open .filter-content {
      display: block;
    }
    
    .filter-row {
      flex-direction: column;
      align-items: stretch;
      gap: 6px;
    }
    
    .filter-label {
      width: 100%;
      font-size: 0.85rem;
    }
    
    .filter-input,
    .filter-select {
      padding: 10px 12px;
    }
    
    .filter-actions {
      justify-content: space-between;
      margin-top: 16px;
    }
    
    .search-btn {
      flex: 1;
      max-width: 150px;
    }
    
    .spell-count {
      font-size: 0.85rem;
    }
    
    /* Spell grid mobile */
    .spell-grid {
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
    }
    
    .spell-card-mini {
      padding: 10px;
    }
    
    .spell-card-mini h3 {
      font-size: 0.85rem;
    }
    
    .spell-card-mini p {
      font-size: 0.75rem;
    }
    
    .add-btn {
      width: 22px;
      height: 22px;
      font-size: 1rem;
    }
    
    /* Spell detail slide-up */
    .detail-panel {
      max-height: 85vh;
    }
    
    .bottom-actions {
      flex-direction: column;
    }
    
    .bottom-actions .btn {
      width: 100%;
    }
  }
  
  @media (max-width: 400px) {
    .spell-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
