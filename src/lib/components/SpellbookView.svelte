<script>
  import { onMount, onDestroy } from 'svelte';
  import { activeSpellbook, activeSpellbookId, spellbooks, viewMode, currentCardIndex, activeTab, referringCharacterId } from '$lib/stores/spellbook.js';
  import { activeCharacterId } from '$lib/stores/characters.js';
  import { classPreparesSpells, getMaxPreparedSpells, getMaxSpellLevel, needsAutoSpellPopulation, getSpellcastingClasses } from '$lib/data/classes.js';
  import spellsData from '$lib/data/spells.json';
  import SpellCard from './SpellCard.svelte';
  import SpellListItem from './SpellListItem.svelte';
  
  let isAnimating = false;
  let exitingCard = null;
  let enteringCard = null;
  let animationDirection = null; // 'next' or 'prev'
  let previousViewMode = null;
  
  // Modal states
  let showEditModal = false;
  let selectedSpell = null;
  
  // Filter state - inline dropdowns
  let filterPrepared = 'all'; // 'all', 'prepared', 'unprepared'
  let filterLevel = 'all'; // 'all' or specific level
  let filterCastingTime = 'all'; // 'all', 'action', 'bonus', 'reaction', 'ritual'
  let filterConcentration = 'all'; // 'all', 'yes', 'no'
  let mobileFiltersOpen = false;
  
  // Edit spellbook state
  let editClass = 'Wizard';
  let editLevel = 1;
  let editAbilityMod = 3;
  
  // Confirm remove spells modal
  let showRemoveSpellsModal = false;
  let spellsToRemove = [];
  let pendingEditClass = '';
  let pendingEditLevel = null;
  
  // Confirm add spells modal
  let showAddSpellsModal = false;
  let spellsToAdd = [];
  
  const spellcastingClasses = getSpellcastingClasses();
  
  $: spells = $activeSpellbook?.spells || [];
  $: color = $activeSpellbook?.color || '#b63d3d';
  $: notes = $activeSpellbook?.notes || {};
  $: spellLevels = [...new Set(spells.map(s => s.level))].sort((a, b) => a - b);
  $: bookName = $activeSpellbook?.name || 'My Spellbook';
  $: bookClassName = $activeSpellbook?.className || 'Wizard';
  $: bookLevel = $activeSpellbook?.level || 1;
  $: bookAbilityMod = $activeSpellbook?.abilityModifier || 3;
  $: preparedSpells = $activeSpellbook?.preparedSpells || [];
  
  // Prepared spell logic
  $: usesPreparedSpells = classPreparesSpells(bookClassName);
  $: maxPrepared = usesPreparedSpells ? getMaxPreparedSpells(bookClassName, bookLevel, bookAbilityMod) : null;
  $: preparedCount = preparedSpells.filter(id => spells.some(s => s.id === id && s.level > 0)).length;
  
  // Lock body scroll on mobile when in card view
  $: if (typeof document !== 'undefined') {
    const isMobile = window.innerWidth <= 600;
    if ($viewMode === 'card' && isMobile) {
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.width = '100%';
    } else {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
    }
  }
  
  onDestroy(() => {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
    }
  });

  function categorizeCastingTime(spell) {
    const t = spell.castingTime.toLowerCase();
    if (t.includes('bonus')) return 'bonus';
    if (t.includes('reaction')) return 'reaction';
    if (t === '1 action' || t === 'action') return 'action';
    if (spell.ritual) return 'ritual';
    return 'other';
  }
  
  $: filteredSpells = spells.filter(spell => {
    // Prepared filter
    if (filterPrepared === 'prepared' && !preparedSpells.includes(spell.id)) return false;
    if (filterPrepared === 'unprepared' && preparedSpells.includes(spell.id)) return false;
    
    // Level filter
    if (filterLevel !== 'all' && spell.level !== parseInt(filterLevel)) return false;
    
    // Casting time filter (includes ritual as an option)
    if (filterCastingTime !== 'all') {
      const spellCastType = categorizeCastingTime(spell);
      if (filterCastingTime === 'ritual') {
        if (!spell.ritual) return false;
      } else if (spellCastType !== filterCastingTime) {
        return false;
      }
    }
    
    // Concentration filter
    if (filterConcentration === 'yes' && !spell.concentration) return false;
    if (filterConcentration === 'no' && spell.concentration) return false;
    
    return true;
  });
  
  $: filteredGroupedSpells = groupByLevel(filteredSpells);
  
  // Current card spell (reactive)
  $: currentCardSpell = filteredSpells[$currentCardIndex];
  
  // Reset to first card when entering card view
  $: if ($viewMode === 'card' && previousViewMode !== 'card') {
    currentCardIndex.set(0);
  }
  $: previousViewMode = $viewMode;
  
  $: if ($currentCardIndex >= filteredSpells.length && filteredSpells.length > 0) {
    currentCardIndex.set(filteredSpells.length - 1);
  }
  
  function groupByLevel(spells) {
    const groups = {};
    spells.forEach(spell => {
      if (!groups[spell.level]) groups[spell.level] = [];
      groups[spell.level].push(spell);
    });
    Object.keys(groups).forEach(level => {
      groups[level].sort((a, b) => a.name.localeCompare(b.name));
    });
    return groups;
  }
  
  function formatLevelHeader(level) {
    return level === '0' || level === 0 ? 'Cantrips' : `Level ${level}`;
  }
  
  function formatLevelLabel(level) {
    return level === 0 ? 'Cantrip' : `Level ${level}`;
  }
  
  function resetFilters() {
    filterPrepared = 'all';
    filterLevel = 'all';
    filterCastingTime = 'all';
    filterConcentration = 'all';
  }
  
  function goToAddSpells() {
    activeTab.set('spells');
  }
  
  function goBackToCharacter() {
    const charId = $referringCharacterId;
    if (charId) {
      activeCharacterId.set(charId);
      activeSpellbookId.clear();
      activeTab.set('characters');
      referringCharacterId.set(null);
    }
  }
  
  function openEditModal() {
    editClass = bookClassName;
    editLevel = bookLevel;
    editAbilityMod = bookAbilityMod;
    showEditModal = true;
  }
  
  function saveEdit() {
    if ($activeSpellbookId) {
      const oldClass = bookClassName;
      const oldLevel = bookLevel;
      const oldMaxLevel = getMaxSpellLevel(oldClass, oldLevel);
      const newMaxLevel = getMaxSpellLevel(editClass, editLevel);
      
      // Check if level decreased and there are spells that would be too high
      if (editLevel < oldLevel || editClass !== oldClass) {
        const tooHighSpells = spells.filter(s => s.level > newMaxLevel && s.level > 0);
        if (tooHighSpells.length > 0) {
          // Show custom modal instead of confirm()
          spellsToRemove = tooHighSpells;
          pendingEditClass = editClass;
          pendingEditLevel = editLevel;
          showRemoveSpellsModal = true;
          return; // Don't close edit modal yet
        }
      }
      
      // Check if level increased for auto-populate classes
      if (needsAutoSpellPopulation(editClass) && (editLevel > oldLevel || editClass !== oldClass)) {
        const currentSpellIds = spells.map(s => s.id);
        const newSpells = spellsData.filter(spell => {
          const matchesClass = spell.classes.map(c => c.toLowerCase()).includes(editClass.toLowerCase());
          const matchesLevel = spell.level > 0 && spell.level <= newMaxLevel;
          const notAlreadyInBook = !currentSpellIds.includes(spell.id);
          // Only count spells that are new (above old max level or from class change)
          const isNewlyAvailable = spell.level > oldMaxLevel || editClass !== oldClass;
          return matchesClass && matchesLevel && notAlreadyInBook && isNewlyAvailable;
        });
        
        if (newSpells.length > 0) {
          spellsToAdd = newSpells;
          pendingEditClass = editClass;
          pendingEditLevel = editLevel;
          showAddSpellsModal = true;
          return;
        }
      }
      
      applyEditChanges(false, false);
    }
  }
  
  function applyEditChanges(removeSpells, addSpells) {
    if ($activeSpellbookId) {
      const finalClass = pendingEditClass || editClass;
      const finalLevel = pendingEditLevel || editLevel;
      const newMaxLevel = getMaxSpellLevel(finalClass, finalLevel);
      
      if (removeSpells && spellsToRemove.length > 0) {
        const keepSpells = spells.filter(s => s.level <= newMaxLevel || s.level === 0);
        spellbooks.setSpells($activeSpellbookId, keepSpells);
        // Also remove from prepared
        const keepPrepared = preparedSpells.filter(id => keepSpells.some(s => s.id === id));
        spellbooks.setPreparedSpells($activeSpellbookId, keepPrepared);
      }
      
      spellbooks.setClass($activeSpellbookId, finalClass);
      spellbooks.setLevel($activeSpellbookId, finalLevel);
      spellbooks.setAbilityModifier($activeSpellbookId, editAbilityMod);
      
      // Add new spells if requested
      if (addSpells && spellsToAdd.length > 0) {
        spellbooks.addSpells($activeSpellbookId, spellsToAdd);
      }
      
      // Reset state
      spellsToRemove = [];
      spellsToAdd = [];
      pendingEditClass = '';
      pendingEditLevel = null;
      showRemoveSpellsModal = false;
      showAddSpellsModal = false;
    }
    showEditModal = false;
  }
  
  function cancelAddSpells() {
    showAddSpellsModal = false;
    spellsToAdd = [];
    pendingEditClass = '';
    pendingEditLevel = null;
  }
  
  function cancelRemoveSpells() {
    showRemoveSpellsModal = false;
    spellsToRemove = [];
    pendingEditClass = '';
    pendingEditLevel = null;
  }
  
  function togglePrepared(spellId) {
    if ($activeSpellbookId) {
      spellbooks.togglePrepared($activeSpellbookId, spellId);
    }
  }
  
  function isSpellPrepared(spellId) {
    return preparedSpells.includes(spellId);
  }
  
  function nextCard() {
    if ($currentCardIndex < filteredSpells.length - 1 && !isAnimating) {
      isAnimating = true;
      animationDirection = 'next';
      exitingCard = filteredSpells[$currentCardIndex];
      
      setTimeout(() => {
        currentCardIndex.set($currentCardIndex + 1);
        exitingCard = null;
        animationDirection = null;
        isAnimating = false;
      }, 450);
    }
  }
  
  function prevCard() {
    if ($currentCardIndex > 0 && !isAnimating) {
      isAnimating = true;
      animationDirection = 'prev';
      enteringCard = filteredSpells[$currentCardIndex - 1];
      currentCardIndex.set($currentCardIndex - 1);
      
      setTimeout(() => {
        enteringCard = null;
        animationDirection = null;
        isAnimating = false;
      }, 450);
    }
  }
  
  function handleCardClick(e) {
    // Don't advance if clicking on the tap link
    if (e.target.closest('.tap-link')) return;
    if (filteredSpells.length <= 1) return;
    
    // Get click position relative to the card
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const cardCenter = rect.width / 2;
    
    // Right side = next, Left side = prev
    if (clickX > cardCenter) {
      nextCard();
    } else {
      prevCard();
    }
  }
  
  function handleKeydown(e) {
    if ($viewMode !== 'card') return;
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); nextCard(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prevCard(); }
  }
  
  function showSpellDetail(e) {
    selectedSpell = e.detail;
  }
  
  function closeSpellDetail() {
    selectedSpell = null;
  }
  
  function formatSpellLevel(level, school) {
    if (level === 0) return `${school} cantrip`;
    const suffix = level === 1 ? 'st' : level === 2 ? 'nd' : level === 3 ? 'rd' : 'th';
    return `${level}${suffix}-level ${school.toLowerCase()}`;
  }
  
  let touchStartX = 0;
  let touchStartY = 0;
  function handleTouchStart(e) { 
    touchStartX = e.touches[0].clientX; 
    touchStartY = e.touches[0].clientY;
  }
  function handleTouchMove(e) {
    // Prevent page scroll during horizontal swipe
    const diffX = Math.abs(e.touches[0].clientX - touchStartX);
    const diffY = Math.abs(e.touches[0].clientY - touchStartY);
    if (diffX > diffY) {
      e.preventDefault();
    }
  }
  function handleTouchEnd(e) {
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) diff > 0 ? prevCard() : nextCard();
  }
</script>

<svelte:window on:keydown={handleKeydown} />

<div class="spellbook-view" class:card-mode={$viewMode === 'card'}>
  <!-- Spellbook header with class/level info -->
  <div class="book-header container">
    {#if $referringCharacterId}
      <button class="back-to-char-btn" on:click={goBackToCharacter}>
        ← Back to Character
      </button>
    {/if}
    <div class="book-info">
      <span class="book-name-display">{bookName}</span>
      <span class="book-class-level">{bookClassName} {bookLevel}</span>
      <button class="edit-book-btn" on:click={openEditModal} title="Edit spellbook">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
          <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
        </svg>
      </button>
    </div>
    <div class="header-right">
      {#if usesPreparedSpells && spells.some(s => s.level > 0)}
        <div class="prepared-count" class:over-limit={preparedCount > maxPrepared}>
          {preparedCount}/{maxPrepared} Prepared
        </div>
      {/if}
      <button class="btn btn-primary btn-small" style="background: {color};" on:click={goToAddSpells}>Add/Remove Spells</button>
      <div class="view-toggle">
        <button class="toggle-btn" class:active={$viewMode === 'card'} style={$viewMode === 'card' ? `color: ${color};` : ''} on:click={() => viewMode.set('card')} title="Card view">
          <svg viewBox="0 0 24 24" width="20" height="20">
            <rect x="2" y="2" width="13" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/>
            <rect x="6" y="5" width="13" height="17" rx="2" fill="currentColor" stroke="currentColor" stroke-width="1"/>
          </svg>
        </button>
        <button class="toggle-btn" class:active={$viewMode === 'list'} style={$viewMode === 'list' ? `color: ${color};` : ''} on:click={() => viewMode.set('list')} title="List view">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <rect x="3" y="5" width="18" height="2" rx="1"/>
            <rect x="3" y="11" width="18" height="2" rx="1"/>
            <rect x="3" y="17" width="18" height="2" rx="1"/>
          </svg>
        </button>
      </div>
    </div>
  </div>
  
  {#if spells.length === 0}
    <div class="empty-state container">
      <p>Your spellbook is empty.</p>
      <p>Go to the Spells tab to add some spells!</p>
    </div>
  {:else if $viewMode === 'card'}
    <div class="container">
      <!-- Filter bar for card view -->
      <div class="filter-bar" class:mobile-open={mobileFiltersOpen}>
        <button class="mobile-filter-toggle" on:click={() => mobileFiltersOpen = !mobileFiltersOpen}>
          <span>Filters</span>
          {#if filterPrepared !== 'all' || filterLevel !== 'all' || filterCastingTime !== 'all' || filterConcentration !== 'all'}
            <span class="filter-active-dot"></span>
          {/if}
          <svg class="chevron" class:open={mobileFiltersOpen} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </button>
        <div class="filter-content">
          <div class="filter-group">
            <label>Level:</label>
            <select bind:value={filterLevel}>
              <option value="all">All Levels</option>
              {#each spellLevels as level}
                <option value={level}>{level === 0 ? 'Cantrip' : `Level ${level}`}</option>
              {/each}
            </select>
          </div>
          <div class="filter-group">
            <label>Cast Time:</label>
            <select bind:value={filterCastingTime}>
              <option value="all">Any</option>
              <option value="action">Action</option>
              <option value="bonus">Bonus Action</option>
              <option value="reaction">Reaction</option>
              <option value="ritual">Ritual</option>
            </select>
          </div>
          <div class="filter-group">
            <label>Concentration:</label>
            <select bind:value={filterConcentration}>
              <option value="all">Any</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </div>
          {#if usesPreparedSpells}
            <div class="filter-group">
              <label>Prepared:</label>
              <select bind:value={filterPrepared}>
                <option value="all">Any</option>
                <option value="prepared">Prepared</option>
                <option value="unprepared">Unprepared</option>
              </select>
            </div>
          {/if}
          {#if filterPrepared !== 'all' || filterLevel !== 'all' || filterCastingTime !== 'all' || filterConcentration !== 'all'}
            <button class="clear-filters-btn" on:click={resetFilters}>Clear</button>
          {/if}
        </div>
      </div>
    </div>
    
    <div class="card-area" on:touchstart={handleTouchStart} on:touchmove={handleTouchMove} on:touchend={handleTouchEnd}>
      <div class="deck" on:click={handleCardClick}>
        <!-- NEXT ANIMATION: Future back card visible from start (at very back) -->
        {#if exitingCard && filteredSpells[$currentCardIndex + 2]}
          <div class="card-slot next-card">
            <SpellCard spell={filteredSpells[$currentCardIndex + 2]} {color} showBackCard={false} />
          </div>
        {/if}
        
        <!-- Static back card (rotated behind) - show only when no animation -->
        <!-- Show next card if available, OR previous card if on last card -->
        {#if !exitingCard && !enteringCard}
          {#if filteredSpells[$currentCardIndex + 1]}
            <div class="card-slot next-card">
              <SpellCard spell={filteredSpells[$currentCardIndex + 1]} {color} showBackCard={false} />
            </div>
          {:else if filteredSpells[$currentCardIndex - 1]}
            <div class="card-slot next-card">
              <SpellCard spell={filteredSpells[$currentCardIndex - 1]} {color} showBackCard={false} />
            </div>
          {/if}
        {/if}
        
        <!-- NEXT ANIMATION: Card becoming the new front (animates from rotated to straight) -->
        {#if exitingCard && filteredSpells[$currentCardIndex + 1]}
          <div class="card-slot rising-card">
            <SpellCard spell={filteredSpells[$currentCardIndex + 1]} {color} showBackCard={false} />
          </div>
        {/if}
        
        <!-- NEXT ANIMATION: Top card moving around to the back (ends behind future back card) -->
        {#if exitingCard}
          <div class="card-slot exiting">
            <SpellCard spell={exitingCard} {color} showBackCard={false} />
          </div>
        {/if}
        
        <!-- PREV ANIMATION: Old front card sliding to back position -->
        {#if enteringCard && animationDirection === 'prev' && filteredSpells[$currentCardIndex + 1]}
          <div class="card-slot falling-card">
            <SpellCard spell={filteredSpells[$currentCardIndex + 1]} {color} showBackCard={false} />
          </div>
        {/if}
        
        <!-- PREV ANIMATION: Back card sliding around to front -->
        {#if enteringCard && animationDirection === 'prev'}
          <div class="card-slot entering">
            <SpellCard spell={enteringCard} {color} showBackCard={false} />
          </div>
        {/if}
        
        <!-- Current front card (static, shown when no animation) -->
        {#if filteredSpells[$currentCardIndex] && !exitingCard && !enteringCard}
          <div class="card-slot front">
            <SpellCard 
              spell={filteredSpells[$currentCardIndex]} 
              {color}
              showBackCard={false}
              on:showDetail={showSpellDetail}
            />
          </div>
        {/if}
      </div>
      
      {#if filteredSpells.length > 1}
        <div class="nav">
          <button class="nav-btn" style="--btn-color: {color}" on:click|stopPropagation={prevCard} disabled={$currentCardIndex === 0}>‹</button>
          <span class="nav-text">{$currentCardIndex + 1} / {filteredSpells.length}</span>
          <button class="nav-btn" style="--btn-color: {color}" on:click|stopPropagation={nextCard} disabled={$currentCardIndex === filteredSpells.length - 1}>›</button>
        </div>
      {/if}
      
      <!-- Prepare button for card view -->
      {#if usesPreparedSpells && currentCardSpell && currentCardSpell.level > 0}
        {#key currentCardSpell.id}
          <button 
            class="prepare-btn" 
            class:prepared={preparedSpells.includes(currentCardSpell.id)}
            style="--btn-color: {color}"
            on:click={() => togglePrepared(currentCardSpell.id)}
          >
            {#if preparedSpells.includes(currentCardSpell.id)}
              ✓ Prepared
            {:else}
              Prepare Spell
            {/if}
          </button>
        {/key}
      {/if}
    </div>
  {:else}
    <div class="list-view container">
      <!-- Filter bar -->
      <div class="filter-bar" class:mobile-open={mobileFiltersOpen}>
        <button class="mobile-filter-toggle" on:click={() => mobileFiltersOpen = !mobileFiltersOpen}>
          <span>Filters</span>
          {#if filterPrepared !== 'all' || filterLevel !== 'all' || filterCastingTime !== 'all' || filterConcentration !== 'all'}
            <span class="filter-active-dot"></span>
          {/if}
          <svg class="chevron" class:open={mobileFiltersOpen} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </button>
        <div class="filter-content">
          <div class="filter-group">
            <label>Level:</label>
            <select bind:value={filterLevel}>
              <option value="all">All Levels</option>
              {#each spellLevels as level}
                <option value={level}>{level === 0 ? 'Cantrip' : `Level ${level}`}</option>
              {/each}
            </select>
          </div>
          <div class="filter-group">
            <label>Cast Time:</label>
            <select bind:value={filterCastingTime}>
              <option value="all">Any</option>
              <option value="action">Action</option>
              <option value="bonus">Bonus Action</option>
              <option value="reaction">Reaction</option>
              <option value="ritual">Ritual</option>
            </select>
          </div>
          <div class="filter-group">
            <label>Concentration:</label>
            <select bind:value={filterConcentration}>
              <option value="all">Any</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </div>
          {#if usesPreparedSpells}
            <div class="filter-group">
              <label>Prepared:</label>
              <select bind:value={filterPrepared}>
                <option value="all">Any</option>
                <option value="prepared">Prepared</option>
                <option value="unprepared">Unprepared</option>
              </select>
            </div>
          {/if}
          {#if filterPrepared !== 'all' || filterLevel !== 'all' || filterCastingTime !== 'all' || filterConcentration !== 'all'}
            <button class="clear-filters-btn" on:click={resetFilters}>Clear</button>
          {/if}
        </div>
      </div>
      
      {#each Object.entries(filteredGroupedSpells).sort((a, b) => Number(a[0]) - Number(b[0])) as [level, levelSpells], groupIndex}
        <div class="level-group">
          <div class="level-header-row">
            {#if usesPreparedSpells && spells.some(s => s.level > 0)}
              {#if Number(level) > 0}
                {@const prevLevels = Object.keys(filteredGroupedSpells).filter(l => Number(l) < Number(level) && Number(l) > 0)}
                {#if prevLevels.length === 0}
                  <span class="prepared-header">P</span>
                {:else}
                  <div class="checkbox-spacer"></div>
                {/if}
              {:else}
                <div class="checkbox-spacer"></div>
              {/if}
            {/if}
            <h3 class="level-header">{formatLevelHeader(level)}</h3>
          </div>
          {#each levelSpells as spell (spell.id)}
            <div class="list-item-row">
              {#if usesPreparedSpells && spells.some(s => s.level > 0)}
                {#if spell.level > 0}
                  <button 
                    class="prepared-checkbox" 
                    class:checked={isSpellPrepared(spell.id)}
                    style={isSpellPrepared(spell.id) ? `background: ${color}; border-color: ${color};` : ''}
                    on:click|stopPropagation={() => togglePrepared(spell.id)}
                    title={isSpellPrepared(spell.id) ? 'Unprepare spell' : 'Prepare spell'}
                  >
                    {#if isSpellPrepared(spell.id)}
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                      </svg>
                    {/if}
                  </button>
                {:else}
                  <div class="checkbox-spacer-inline"></div>
                {/if}
              {/if}
              <button class="list-item-btn" on:click={() => selectedSpell = spell}>
                <SpellListItem {spell} {color} />
              </button>
            </div>
          {/each}
        </div>
      {/each}
      
      {#if filteredSpells.length === 0 && spells.length > 0}
        <div class="no-results">
          <p>No spells match your filters.</p>
          <button class="btn btn-secondary" on:click={resetFilters}>Clear Filters</button>
        </div>
      {/if}
    </div>
  {/if}
</div>

<!-- Spell Detail Overlay -->
{#if selectedSpell}
  <div class="overlay" on:click={closeSpellDetail}>
    <div class="overlay-content" on:click|stopPropagation>
      <button class="overlay-close" on:click={closeSpellDetail}>×</button>
      
      <h2 class="overlay-title">{selectedSpell.name}</h2>
      <p class="overlay-type">{formatSpellLevel(selectedSpell.level, selectedSpell.school)}</p>
      
      <div class="overlay-stats">
        <div class="ostat"><span class="ostat-l">Casting Time</span><span class="ostat-v">{selectedSpell.castingTime}</span></div>
        <div class="ostat"><span class="ostat-l">Range</span><span class="ostat-v">{selectedSpell.range}</span></div>
        <div class="ostat"><span class="ostat-l">Components</span><span class="ostat-v">{selectedSpell.components.join(', ')}</span></div>
        <div class="ostat"><span class="ostat-l">Duration</span><span class="ostat-v">{selectedSpell.duration}</span></div>
        <div class="ostat"><span class="ostat-l">Classes</span><span class="ostat-v">{selectedSpell.classes.join(', ')}</span></div>
      </div>
      
      {#if selectedSpell.material}
        <p class="overlay-material"><strong>Material:</strong> {selectedSpell.material}</p>
      {/if}
      
      <p class="overlay-desc">{selectedSpell.description}</p>
      
      {#if selectedSpell.atHigherLevels}
        <div class="overlay-higher">
          <strong>At Higher Levels.</strong> {selectedSpell.atHigherLevels}
        </div>
      {/if}
      
      {#if notes[selectedSpell.id]}
        <p class="overlay-notes"><span class="notes-star">★</span> <strong>Your notes:</strong> {notes[selectedSpell.id]}</p>
      {/if}
    </div>
  </div>
{/if}

<!-- Edit Spellbook Modal -->
{#if showEditModal}
  <div class="modal-bg" on:click={() => showEditModal = false}>
    <div class="modal" on:click|stopPropagation>
      <div class="modal-head"><h2>Edit Spellbook</h2><button class="close-x" on:click={() => showEditModal = false}>×</button></div>
      <div class="modal-body">
        <div class="field">
          <label>Class</label>
          <select bind:value={editClass}>
            {#each spellcastingClasses as cls}<option value={cls}>{cls}</option>{/each}
          </select>
        </div>
        <div class="field">
          <label>Level</label>
          <select bind:value={editLevel}>
            {#each Array(20).fill().map((_, i) => i + 1) as lvl}
              <option value={lvl}>{lvl}</option>
            {/each}
          </select>
        </div>
        <div class="field">
          <label>Spellcasting Ability Modifier</label>
          <select bind:value={editAbilityMod}>
            {#each [-1, 0, 1, 2, 3, 4, 5] as mod}
              <option value={mod}>{mod >= 0 ? '+' : ''}{mod}</option>
            {/each}
          </select>
        </div>
        {#if needsAutoSpellPopulation(editClass)}
          <p class="auto-add-note">
            ✨ As a {editClass}, all available spells for your class and level will be added to your spellbook.
          </p>
        {/if}
      </div>
      <div class="modal-foot"><button class="btn btn-secondary" on:click={() => showEditModal = false}>Cancel</button><button class="btn btn-primary" on:click={saveEdit}>Save</button></div>
    </div>
  </div>
{/if}

<!-- Remove Spells Confirmation Modal -->
{#if showRemoveSpellsModal}
  <div class="modal-bg" on:click={cancelRemoveSpells}>
    <div class="modal" on:click|stopPropagation>
      <div class="modal-head">
        <h2>Remove Higher-Level Spells?</h2>
        <button class="close-x" on:click={cancelRemoveSpells}>×</button>
      </div>
      <div class="modal-body">
        <p class="confirm-message">
          You have <strong>{spellsToRemove.length} spell{spellsToRemove.length !== 1 ? 's' : ''}</strong> that 
          a {pendingEditClass} {pendingEditLevel} cannot cast. Would you like to remove them from your spellbook?
        </p>
        <div class="spells-to-remove">
          {#each spellsToRemove.slice(0, 5) as spell}
            <span class="remove-spell-tag">{spell.name} (Level {spell.level})</span>
          {/each}
          {#if spellsToRemove.length > 5}
            <span class="remove-spell-more">+{spellsToRemove.length - 5} more</span>
          {/if}
        </div>
      </div>
      <div class="modal-foot modal-foot-3">
        <button class="btn btn-secondary" on:click={cancelRemoveSpells}>Cancel</button>
        <button class="btn btn-secondary" on:click={() => applyEditChanges(false, false)}>No</button>
        <button class="btn btn-primary" on:click={() => applyEditChanges(true, false)}>Yes</button>
      </div>
    </div>
  </div>
{/if}

<!-- Add Spells Confirmation Modal -->
{#if showAddSpellsModal}
  <div class="modal-bg" on:click={cancelAddSpells}>
    <div class="modal" on:click|stopPropagation>
      <div class="modal-head">
        <h2>Add New Spells?</h2>
        <button class="close-x" on:click={cancelAddSpells}>×</button>
      </div>
      <div class="modal-body">
        <p class="confirm-message">
          As a {pendingEditClass} {pendingEditLevel}, you now have access to <strong>{spellsToAdd.length} new spell{spellsToAdd.length !== 1 ? 's' : ''}</strong>. 
          Would you like to add them to your spellbook?
        </p>
        <div class="spells-to-remove">
          {#each spellsToAdd.slice(0, 5) as spell}
            <span class="remove-spell-tag">{spell.name} (Level {spell.level})</span>
          {/each}
          {#if spellsToAdd.length > 5}
            <span class="remove-spell-more">+{spellsToAdd.length - 5} more</span>
          {/if}
        </div>
      </div>
      <div class="modal-foot modal-foot-3">
        <button class="btn btn-secondary" on:click={cancelAddSpells}>Cancel</button>
        <button class="btn btn-secondary" on:click={() => applyEditChanges(false, false)}>No</button>
        <button class="btn btn-primary" on:click={() => applyEditChanges(false, true)}>Yes</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .spellbook-view { padding: 20px 0 40px; min-height: calc(100vh - 150px); overflow-x: hidden; }
  
  .view-toggle { display: flex; gap: 4px; margin-left: 16px; }
  .toggle-btn { padding: 6px; background: none; border: none; color: var(--color-text-muted); cursor: pointer; border-radius: 4px; }
  .toggle-btn:hover { background: var(--color-bg-card); }
  
  /* Book header */
  .book-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    padding: 0 4px;
    flex-wrap: wrap;
    gap: 12px;
  }
  
  .back-to-char-btn {
    background: none;
    border: none;
    color: var(--color-accent);
    font-size: 0.9rem;
    cursor: pointer;
    padding: 6px 0;
    margin-right: auto;
    width: 100%;
  }
  
  .back-to-char-btn:hover {
    text-decoration: underline;
  }
  
  .book-info {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  
  .book-name-display {
    font-family: var(--font-display);
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--color-text);
  }
  
  .book-class-level {
    font-size: 0.9rem;
    color: var(--color-text-muted);
    font-weight: 400;
  }
  
  .edit-book-btn {
    background: none;
    border: none;
    color: var(--color-text-muted);
    cursor: pointer;
    padding: 4px;
    display: flex;
  }
  
  .edit-book-btn:hover {
    color: var(--color-accent);
  }
  
  .header-right {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  
  .prepared-count {
    font-size: 0.85rem;
    color: var(--color-text-muted);
    font-weight: 500;
    background: var(--color-bg-card);
    padding: 6px 12px;
    border-radius: var(--radius-sm);
  }
  
  .prepared-count.over-limit {
    color: #c0392b;
    background: #fdecea;
  }
  
  .btn-small {
    padding: 6px 12px;
    font-size: 0.85rem;
  }
  
  /* Filter bar */
  .filter-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    margin-bottom: 24px;
    padding: 12px 16px;
    background: var(--color-bg-card);
    border-radius: var(--radius-md);
  }
  
  .mobile-filter-toggle {
    display: none;
  }
  
  .filter-content {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    width: 100%;
  }
  
  .filter-group {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  
  .filter-group label {
    font-size: 0.85rem;
    color: var(--color-text-muted);
    white-space: nowrap;
  }
  
  .filter-group select {
    padding: 6px 10px;
    font-size: 0.85rem;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: white;
    cursor: pointer;
  }
  
  .clear-filters-btn {
    background: none;
    border: none;
    color: var(--color-accent);
    font-size: 0.85rem;
    cursor: pointer;
    padding: 6px 10px;
  }
  
  .clear-filters-btn:hover {
    text-decoration: underline;
  }
  
  .prepared-header {
    width: 28px;
    margin-left: 16px;
    font-family: var(--font-display);
    font-size: 0.7rem;
    font-weight: 600;
    color: var(--color-text);
    text-align: center;
    flex-shrink: 0;
    align-self: center;
  }
  
  /* Prepared checkboxes in list view */
  .list-item-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
  }
  
  .prepared-checkbox {
    width: 28px;
    height: 28px;
    min-width: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--color-bg-card);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    cursor: pointer;
    color: var(--color-text-muted);
    transition: all 0.15s;
    margin-left: 16px;
    align-self: center;
  }
  
  .prepared-checkbox:hover {
    background: var(--color-border);
  }
  
  .prepared-checkbox.checked {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: white;
  }
  
  .level-header-row {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    margin-bottom: 10px;
    margin-top: 8px;
  }
  
  .checkbox-spacer {
    width: 28px;
    margin-left: 16px;
    flex-shrink: 0;
  }
  
  .checkbox-spacer-inline {
    width: 28px;
    height: 28px;
    margin-left: 16px;
    flex-shrink: 0;
  }
  
  .no-results {
    text-align: center;
    padding: 40px 20px;
    color: var(--color-text-muted);
  }
  
  .no-results p {
    margin-bottom: 16px;
  }
  
  /* Auto-add note in modals */
  .auto-add-note {
    background: var(--color-bg-card);
    padding: 12px;
    border-radius: 6px;
    font-size: 0.85rem;
    color: var(--color-text-muted);
    margin-top: 8px;
  }
  
  .empty-state { text-align: center; padding: 60px 20px; color: var(--color-text-muted); }
  
  /* Card deck */
  .card-area { 
    display: flex; 
    flex-direction: column; 
    align-items: center; 
    padding: 30px 20px 10px;
    touch-action: pan-y pinch-zoom;
    overflow: hidden;
    position: relative;
  }
  
  .deck { 
    position: relative; 
    width: 364px; 
    height: 530px; 
    cursor: pointer;
    transform-origin: top center;
  }
  
  /* Mobile responsive cards */
  @media (max-width: 420px) {
    .card-area {
      padding: 20px 10px 10px;
    }
    .deck {
      transform: scale(0.72);
      margin-bottom: -145px;
    }
  }
  
  @media (max-width: 360px) {
    .deck {
      transform: scale(0.62);
      margin-bottom: -195px;
    }
  }
  
  .card-slot {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    transform-origin: center center;
    z-index: 20;
  }
  
  .card-slot.front {
    z-index: 30;
  }
  
  /* Next card sitting behind, rotated */
  .card-slot.next-card {
    z-index: 5;
    transform: rotate(-6deg);
    filter: brightness(0.90);
  }
  
  /* Card rising from behind to become the new front */
  .card-slot.rising-card {
    z-index: 10;
    animation: cardRising 0.45s ease-in-out forwards;
  }
  
  /* Card falling back to rotated position (for prev) */
  .card-slot.falling-card {
    z-index: 5;
    animation: cardFalling 0.45s ease-in-out forwards;
  }
  
  .card-slot.exiting {
    animation: cardToBack 0.45s ease-in-out forwards;
  }
  
  .card-slot.entering {
    animation: cardFromBack 0.45s ease-in-out forwards;
  }
  
  /* Card rises from rotated to straight */
  @keyframes cardRising {
    0% {
      transform: rotate(-6deg);
      filter: brightness(0.90);
      z-index: 10;
    }
    100% {
      transform: rotate(0deg);
      filter: brightness(1);
      z-index: 30;
    }
  }
  
  /* Card falls from straight to rotated */
  @keyframes cardFalling {
    0% {
      transform: rotate(0deg);
      filter: brightness(1);
      z-index: 10;
    }
    100% {
      transform: rotate(-6deg);
      filter: brightness(0.90);
      z-index: 5;
    }
  }
  
  /* Card slides around to the back of the deck */
  @keyframes cardToBack {
    0% {
      transform: translateX(0) translateY(0) rotate(0deg);
      filter: brightness(1);
      z-index: 40;
      opacity: 1;
    }
    30% {
      transform: translateX(90px) translateY(-10px) rotate(6deg);
      filter: brightness(1);
      z-index: 40;
      opacity: 1;
    }
    70% {
      transform: translateX(60px) translateY(5px) rotate(-3deg);
      filter: brightness(0.92);
      z-index: 2;
      opacity: 1;
    }
    100% {
      transform: translateX(0) translateY(0) rotate(-6deg);
      filter: brightness(0.88);
      z-index: 2;
      opacity: 1;
    }
  }
  
  /* Card slides around from the back to the front - starts exactly at back card position */
  @keyframes cardFromBack {
    0% {
      transform: translateX(0) translateY(0) rotate(-6deg);
      filter: brightness(0.90);
      z-index: 3;
    }
    30% {
      transform: translateX(60px) translateY(5px) rotate(-3deg);
      filter: brightness(0.92);
      z-index: 3;
    }
    70% {
      transform: translateX(90px) translateY(-10px) rotate(6deg);
      filter: brightness(1);
      z-index: 40;
    }
    100% {
      transform: translateX(0) translateY(0) rotate(0deg);
      filter: brightness(1);
      z-index: 40;
    }
  }
  
  .nav { display: flex; align-items: center; gap: 20px; margin-top: 28px; }
  .nav-btn { 
    width: 44px; 
    height: 44px; 
    border-radius: 50%; 
    border: none; 
    background: var(--color-bg-card); 
    color: var(--color-text); 
    font-size: 1.5rem; 
    cursor: pointer; 
    transition: all 0.15s; 
    display: flex; 
    align-items: center; 
    justify-content: center;
    font-weight: 300;
  }
  .nav-btn:hover:not(:disabled) { background: var(--btn-color, var(--color-accent)); color: white; }
  .nav-btn:disabled { opacity: 0.3; cursor: not-allowed; }
  .nav-text { font-size: 0.95rem; color: var(--color-text-muted); min-width: 60px; text-align: center; }
  
  .prepare-btn {
    margin-top: 16px;
    padding: 8px 20px;
    font-family: var(--font-display);
    font-size: 0.9rem;
    font-weight: 500;
    border: 2px solid var(--btn-color, var(--color-accent));
    border-radius: var(--radius-md);
    background: transparent;
    color: var(--btn-color, var(--color-accent));
    cursor: pointer;
  }
  
  .prepare-btn:hover {
    background: var(--btn-color, var(--color-accent));
    color: white;
  }
  
  .prepare-btn.prepared {
    background: var(--btn-color, var(--color-accent));
    color: white;
  }
  
  .prepare-btn.prepared:hover {
    background: transparent;
    color: var(--btn-color, var(--color-accent));
  }
  
  /* List view */
  .list-view { padding-bottom: 40px; }
  .level-group { margin-bottom: 16px; }
  .level-group:first-child .level-header-row {
    margin-top: 0;
  }
  .level-header { 
    font-size: 1.1rem; 
    font-weight: 600; 
    margin: 0;
  }
  .list-item-btn { flex: 1; background: none; border: none; padding: 0; cursor: pointer; text-align: left; border-radius: 6px; transition: transform 0.15s, box-shadow 0.15s; }
  .list-item-btn:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
  
  /* Overlay */
  .overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px; }
  .overlay-content { background: var(--color-bg); border-radius: 12px; width: 100%; max-width: 500px; max-height: 85vh; overflow-y: auto; padding: 28px; position: relative; }
  .overlay-close { position: absolute; top: 16px; right: 16px; background: none; border: none; font-size: 1.6rem; color: var(--color-text-muted); cursor: pointer; line-height: 1; }
  .overlay-close:hover { color: var(--color-text); }
  
  .overlay-title { margin: 0 0 4px; font-size: 1.5rem; }
  .overlay-type { margin: 0 0 20px; font-size: 1rem; color: var(--color-accent); font-style: italic; }
  
  .overlay-stats { background: var(--color-bg-card); border-radius: 8px; padding: 14px 16px; margin-bottom: 20px; }
  .ostat { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid var(--color-border); }
  .ostat:last-child { border-bottom: none; }
  .ostat-l { font-weight: 600; }
  .ostat-v { color: var(--color-text-muted); text-align: right; }
  
  .overlay-material { margin: 0 0 16px; line-height: 1.6; }
  .overlay-desc { margin: 0 0 20px; line-height: 1.7; }
  .overlay-higher { margin: 0 0 20px; padding: 16px; background: var(--color-bg-card); border-radius: 8px; line-height: 1.6; }
  .overlay-notes { color: var(--color-accent); line-height: 1.6; margin: 0; }
  .notes-star { margin-right: 4px; }
  
  /* Modals */
  .modal-bg { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px; }
  .modal { background: var(--color-bg); border-radius: 10px; width: 100%; max-width: 400px; }
  .modal-sm { max-width: 320px; }
  .modal-head { display: flex; justify-content: space-between; align-items: center; padding: 18px 20px; border-bottom: 1px solid var(--color-border); }
  .modal-head h2 { font-size: 1.2rem; margin: 0; }
  .close-x { background: none; border: none; font-size: 1.4rem; color: var(--color-text-muted); cursor: pointer; }
  .modal-body { padding: 18px 20px; }
  .modal-foot { display: flex; justify-content: flex-end; gap: 10px; padding: 14px 20px; border-top: 1px solid var(--color-border); }
  .modal-foot-3 { justify-content: flex-end; }
  .field { margin-bottom: 16px; }
  .field label { display: block; font-weight: 500; margin-bottom: 6px; }
  .field select { width: 100%; padding: 10px; border: 1px solid var(--color-border); border-radius: 6px; font-size: 1rem; background: white; }
  .reset-link { background: none; border: none; color: var(--color-accent); font-size: 0.9rem; cursor: pointer; padding: 0; }
  .reset-link:hover { text-decoration: underline; }
  
  .confirm-message {
    font-size: 0.95rem;
    line-height: 1.5;
    margin-bottom: 16px;
  }
  
  .spells-to-remove {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  
  .remove-spell-tag {
    display: inline-block;
    background: var(--color-bg-card);
    padding: 4px 10px;
    border-radius: var(--radius-sm);
    font-size: 0.85rem;
    color: var(--color-text-muted);
  }
  
  .remove-spell-more {
    font-size: 0.85rem;
    color: var(--color-text-muted);
    font-style: italic;
  }
  
  @media (max-width: 600px) {
    .spellbook-view { padding: 12px 0 40px; }
    
    .spellbook-view.card-mode {
      overflow: hidden;
      height: calc(100vh - 56px);
      padding-bottom: 0;
    }
    
    .book-header {
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
    }
    
    .book-info {
      flex-wrap: wrap;
      padding-left: 12px;
    }
    
    .book-name-display {
      font-size: 1rem;
    }
    
    .header-right {
      width: 100%;
      justify-content: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    
    .view-toggle {
      margin-left: 0;
    }
    
    .prepared-count {
      font-size: 0.8rem;
      padding: 5px 10px;
    }
    
    .btn-primary {
      padding: 8px 14px;
      font-size: 0.85rem;
      width: auto;
    }
    
    /* Mobile filter dropdown */
    .filter-bar {
      flex-direction: column;
      align-items: stretch;
      padding: 0;
      gap: 0;
      overflow: hidden;
      margin-bottom: 16px;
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
    
    .filter-active-dot {
      width: 8px;
      height: 8px;
      background: var(--color-accent);
      border-radius: 50%;
      margin-left: 6px;
    }
    
    .filter-content {
      display: none;
      flex-direction: column;
      gap: 12px;
      padding: 0 16px 16px;
    }
    
    .filter-bar.mobile-open .filter-content {
      display: flex;
    }
    
    .filter-group {
      display: grid;
      grid-template-columns: 100px 1fr;
      align-items: center;
      gap: 8px;
      width: 100%;
    }
    
    .filter-group label {
      font-size: 0.85rem;
      text-align: left;
    }
    
    .filter-group select {
      width: 100%;
      padding: 10px 12px;
      font-size: 0.9rem;
    }
    
    .clear-filters-btn {
      margin-top: 4px;
      align-self: flex-end;
    }
    
    /* Card carousel mobile - lock scroll */
    .card-area {
      overflow: hidden;
      padding-top: 24px;
      touch-action: none;
    }
    
    .nav-controls {
      gap: 8px;
    }
    
    .nav-btn {
      padding: 8px 14px;
      font-size: 0.85rem;
    }
    
    .nav {
      display: none;
    }
    
    .card-counter {
      font-size: 0.85rem;
      min-width: 60px;
    }
    
    .prepare-btn {
      padding: 5px 14px;
      font-size: 0.8rem;
      margin-top: 14px;
    }
    
    /* List view mobile */
    .level-header {
      font-size: 1rem;
      padding: 8px 0;
    }
    
    .prepared-header {
      font-size: 0.65rem;
      width: 24px;
      margin-left: 8px;
    }
    
    .prepared-checkbox {
      width: 22px;
      height: 22px;
      margin-left: 8px;
    }
    
    /* Lock body scroll when in card view */
    .spellbook-view:has(.card-area) {
      overflow: hidden;
      height: calc(100vh - 60px);
    }
  }
  
  @media (max-width: 400px) {
    .header-right {
      flex-direction: row;
      flex-wrap: wrap;
      align-items: center;
    }
    
    .btn-primary {
      width: auto;
    }
    
    .prepared-count {
      text-align: center;
    }
    
    .view-toggle {
      justify-content: center;
    }
  }
</style>
