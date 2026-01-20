<script>
  export let spell;
  export let onClose;
  export let isInSpellbook = false;
  export let onAdd;
  export let onRemove;
  export let note = '';
  export let hasSpellbook = false;
  
  let showNotesModal = false;
  let noteText = note;
  
  function saveNote() {
    // Would save note to spellbook
    showNotesModal = false;
  }
</script>

<div class="spell-detail">
  <button class="back-link" on:click={onClose}>
    ← Back to spells
  </button>
  
  <h1 class="spell-title">{spell.name}</h1>
  
  <div class="stats-card">
    <div class="ruleset-tabs">
      <button class="ruleset-tab active">2024 Rules</button>
      <button class="ruleset-tab">2014 Rules</button>
    </div>
    
    <div class="stats-body">
      <div class="stat-row">
        <span class="stat-label">Level & School</span>
        <span class="stat-value">
          {spell.level === 0 ? 'Cantrip' : `${spell.level}${spell.level === 1 ? 'st' : spell.level === 2 ? 'nd' : spell.level === 3 ? 'rd' : 'th'}-level`} {spell.school.toLowerCase()}
        </span>
      </div>
      <div class="stat-row">
        <span class="stat-label">Casting Time</span>
        <span class="stat-value">{spell.castingTime}</span>
      </div>
      <div class="stat-row">
        <span class="stat-label">Range</span>
        <span class="stat-value">{spell.range}</span>
      </div>
      <div class="stat-row">
        <span class="stat-label">Components</span>
        <span class="stat-value">{spell.components.join(', ')}</span>
      </div>
      <div class="stat-row">
        <span class="stat-label">Duration</span>
        <span class="stat-value">{spell.duration}</span>
      </div>
      <div class="stat-row">
        <span class="stat-label">Classes</span>
        <span class="stat-value">{spell.classes.join(', ')}</span>
      </div>
    </div>
  </div>
  
  <div class="description">
    <p>{spell.description}</p>
    
    {#if spell.atHigherLevels}
      <p class="higher-levels">
        <strong>Using a Higher-Level Spell Slot.</strong> {spell.atHigherLevels}
      </p>
    {/if}
  </div>
  
  {#if note}
    <div class="notes-section">
      <p><span class="notes-marker">*</span><strong>Your notes:</strong> {note}</p>
    </div>
  {/if}
  
  <div class="actions">
    {#if !hasSpellbook}
      <p class="no-spellbook-msg">Create a spellbook first to add spells</p>
    {:else if isInSpellbook}
      <button class="btn btn-primary" on:click={onRemove}>
        Remove from your Spellbook
      </button>
    {:else}
      <button class="btn btn-primary" on:click={onAdd}>
        Add to your Spellbook
      </button>
    {/if}
    {#if hasSpellbook}
      <button class="btn btn-secondary" on:click={() => showNotesModal = true}>
        {note ? 'Edit Notes' : 'Add Notes'}
      </button>
    {/if}
  </div>
  
  <div class="edition-section">
    <h3>{spell.name} 5.5e 2024 vs. 5e 2014 edition differences</h3>
    <p class="edition-note">Check the 2014 Rules tab above to compare versions.</p>
  </div>
</div>

{#if showNotesModal}
  <div class="modal-backdrop" on:click={() => showNotesModal = false}>
    <div class="modal" on:click|stopPropagation>
      <div class="modal-header">
        <h2>Add Notes for {spell.name}</h2>
        <button class="close-btn" on:click={() => showNotesModal = false}>×</button>
      </div>
      <div class="modal-body">
        <label for="notes">Notes</label>
        <textarea 
          id="notes" 
          bind:value={noteText}
          placeholder="Enter your notes about this spell"
          rows="6"
        ></textarea>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" on:click={() => showNotesModal = false}>Cancel</button>
        <button class="btn btn-primary" on:click={saveNote}>Save</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .spell-detail {
    max-width: 700px;
    margin: 0 auto;
  }
  
  .back-link {
    background: none;
    border: none;
    color: var(--color-accent);
    font-size: 0.95rem;
    cursor: pointer;
    padding: 0;
    margin-bottom: 24px;
  }
  
  .back-link:hover {
    text-decoration: underline;
  }
  
  .spell-title {
    font-size: 2.2rem;
    text-align: center;
    margin-bottom: 24px;
  }
  
  .stats-card {
    background: var(--color-bg-card);
    border-radius: var(--radius-md);
    overflow: hidden;
    margin-bottom: 24px;
  }
  
  .ruleset-tabs {
    display: flex;
    border-bottom: 1px solid var(--color-border);
  }
  
  .ruleset-tab {
    padding: 12px 20px;
    background: none;
    border: none;
    font-size: 0.95rem;
    color: var(--color-text-muted);
    cursor: pointer;
  }
  
  .ruleset-tab.active {
    color: var(--color-text);
    border-bottom: 2px solid var(--color-accent);
    margin-bottom: -1px;
  }
  
  .stats-body {
    padding: 16px 20px;
  }
  
  .stat-row {
    display: flex;
    padding: 6px 0;
  }
  
  .stat-label {
    width: 140px;
    font-weight: 600;
    color: var(--color-text);
    flex-shrink: 0;
  }
  
  .stat-value {
    color: var(--color-text-muted);
  }
  
  .description {
    margin-bottom: 24px;
    line-height: 1.7;
  }
  
  .description p {
    margin-bottom: 16px;
  }
  
  .higher-levels {
    margin-top: 16px;
  }
  
  .notes-section {
    margin-bottom: 24px;
    padding: 12px 16px;
    background: var(--color-bg-card);
    border-radius: var(--radius-md);
  }
  
  .notes-marker {
    color: var(--color-accent);
  }
  
  .actions {
    display: flex;
    justify-content: center;
    gap: 16px;
    margin-bottom: 32px;
    flex-wrap: wrap;
  }
  
  .no-spellbook-msg {
    color: var(--color-text-muted);
    font-style: italic;
  }
  
  .edition-section {
    background: var(--color-bg-card);
    border-radius: var(--radius-md);
    padding: 20px;
  }
  
  .edition-section h3 {
    font-size: 1.1rem;
    margin-bottom: 12px;
  }
  
  .edition-note {
    color: var(--color-text-muted);
    font-size: 0.95rem;
  }
  
  /* Modal */
  .modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    padding: 20px;
  }
  
  .modal {
    background: white;
    border-radius: var(--radius-lg);
    width: 100%;
    max-width: 500px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
  }
  
  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 20px;
    border-bottom: 1px solid var(--color-border);
  }
  
  .modal-header h2 {
    font-size: 1.2rem;
  }
  
  .close-btn {
    background: none;
    border: none;
    font-size: 1.5rem;
    color: var(--color-text-muted);
    cursor: pointer;
  }
  
  .modal-body {
    padding: 20px;
  }
  
  .modal-body label {
    display: block;
    font-weight: 500;
    margin-bottom: 8px;
  }
  
  .modal-body textarea {
    width: 100%;
    padding: 12px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    font-family: var(--font-body);
    font-size: 1rem;
    resize: vertical;
  }
  
  .modal-body textarea:focus {
    outline: none;
    border-color: var(--color-accent);
  }
  
  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    padding: 16px 20px;
    border-top: 1px solid var(--color-border);
  }
  
  /* Mobile compact styles */
  @media (max-width: 600px) {
    .back-link {
      font-size: 0.85rem;
      margin-bottom: 16px;
    }
    
    .spell-title {
      font-size: 1.5rem;
      margin-bottom: 16px;
    }
    
    .stats-card {
      margin-bottom: 16px;
    }
    
    .ruleset-tabs {
      display: none;
    }
    
    .stats-body {
      padding: 12px;
    }
    
    .stat-row {
      padding: 6px 0;
    }
    
    .stat-label {
      font-size: 0.8rem;
    }
    
    .stat-value {
      font-size: 0.85rem;
    }
    
    .description {
      font-size: 0.9rem;
      line-height: 1.5;
      margin-bottom: 16px;
    }
    
    .description p {
      margin-bottom: 10px;
    }
    
    .higher-levels {
      font-size: 0.85rem;
    }
    
    .actions {
      margin-top: 16px;
    }
    
    .actions .btn {
      padding: 8px 14px;
      font-size: 0.85rem;
    }
  }
</style>
