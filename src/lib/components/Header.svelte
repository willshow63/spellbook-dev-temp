<script>
  import { activeTab, activeSpellbookId, showSettings } from '$lib/stores/spellbook.js';
  import { activeCharacterId } from '$lib/stores/characters.js';
</script>

<header class="header">
  <nav class="nav">
    <div class="nav-content">
      <div class="tabs">
        <button 
          class="tab" 
          class:active={$activeTab === 'characters' && !$showSettings}
          on:click={() => {
            activeTab.set('characters');
            activeCharacterId.clear();
            showSettings.set(false);
          }}
        >
          Characters
        </button>
        <button 
          class="tab" 
          class:active={$activeTab === 'spellbooks' && !$showSettings}
          on:click={() => {
            activeTab.set('spellbooks');
            activeSpellbookId.clear();
            showSettings.set(false);
          }}
        >
          Spellbooks
        </button>
      </div>
    </div>
    
    <div class="header-right">
      <button 
        class="settings-btn" 
        class:active={$showSettings}
        on:click={() => showSettings.update(v => !v)} 
        aria-label="Settings"
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="3"/>
          <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/>
        </svg>
      </button>
      <img src="/gobbo_castle.png" alt="Gobblewonk" class="header-logo" />
    </div>
  </nav>
</header>

<style>
  .header {
    border-bottom: 2px solid var(--color-accent);
  }
  
  .nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 20px;
  }
  
  .header-right {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  
  .header-logo {
    width: 40px;
    height: 40px;
    object-fit: contain;
    flex-shrink: 0;
    filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.4));
  }
  
  .nav-content {
    flex: 1;
    max-width: var(--max-width);
    margin: 0 auto;
    padding: 0 var(--spacing-lg);
  }
  
  .tabs {
    display: flex;
    gap: 24px;
  }
  
  .tab {
    font-family: var(--font-display);
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--color-accent);
    background: none;
    border: none;
    padding: 8px 4px;
    cursor: pointer;
    position: relative;
    transition: color var(--transition-fast);
  }
  
  .tab.active {
    border-bottom: 2px solid var(--color-accent);
    margin-bottom: -2px;
  }
  
  .tab:hover {
    color: var(--color-accent-hover);
  }
  
  .settings-btn {
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--color-accent);
    background: none;
    border: none;
    border-radius: var(--radius-md);
    cursor: pointer;
    transition: all var(--transition-fast);
    flex-shrink: 0;
  }
  
  .settings-btn:hover {
    background: var(--color-bg-card);
  }
  
  .settings-btn.active {
    color: var(--color-accent);
    background: var(--color-bg-card);
  }
  
  @media (max-width: 480px) {
    .nav {
      padding: 6px 12px;
    }
    
    .nav-content {
      padding: 0 8px;
    }
    
    .tab {
      font-size: 0.95rem;
      padding: 6px 2px;
    }
    
    .header-logo {
      width: 32px;
      height: 32px;
    }
    
    .settings-btn {
      width: 34px;
      height: 34px;
    }
    
    .settings-btn svg {
      width: 18px;
      height: 18px;
    }
    
    .header-right {
      gap: 8px;
    }
  }
</style>
