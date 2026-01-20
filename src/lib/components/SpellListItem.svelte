<script>
  export let spell;
  export let color = 'var(--color-accent)';
</script>

<div class="spell-list-item">
  <div class="item-border" style="background: {color}"></div>
  <div class="item-content">
    <div class="item-left">
      <span class="spell-name" style="color: {color}">
        {spell.name}{#if spell.ritual}<span class="ritual-marker">(R)</span>{/if}
      </span>
      {#if spell.concentration}
        <span class="tag">Concentration</span>
      {/if}
    </div>
    
    <div class="item-right">
      <span class="school">{spell.school}</span>
      <div class="components">
        {#each spell.components as comp}
          <span class="component-badge" style="background: {color}">{comp}</span>
        {/each}
      </div>
    </div>
  </div>
</div>

<style>
  .spell-list-item {
    display: flex;
    background: var(--color-bg-card);
    border-radius: var(--radius-sm);
    overflow: hidden;
  }
  
  .item-border {
    width: 4px;
    flex-shrink: 0;
  }
  
  .item-content {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    gap: 16px;
  }
  
  .item-left {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 1;
    min-width: 0;
  }
  
  .spell-name {
    font-family: 'Alegreya', Georgia, serif;
    font-size: 1.15rem;
    font-weight: 700;
  }
  
  .ritual-marker {
    font-family: 'Alegreya', Georgia, serif;
    font-size: 0.9rem;
    font-weight: 400;
    color: var(--color-text-muted);
    margin-left: 6px;
  }
  
  .tag {
    font-size: 0.8rem;
    color: var(--color-text-muted);
  }
  
  .item-right {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-shrink: 0;
  }
  
  .school {
    font-size: 0.85rem;
    color: var(--color-text-muted);
  }
  
  .components {
    display: flex;
    gap: 4px;
  }
  
  .component-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    color: white;
    font-size: 0.75rem;
    font-weight: 700;
    border-radius: var(--radius-sm);
  }
  
  @media (max-width: 600px) {
    .item-content {
      flex-wrap: wrap;
      padding: 10px 12px;
      gap: 8px;
    }
    
    .item-left {
      flex-wrap: wrap;
      gap: 6px;
    }
    
    .spell-name {
      font-size: 1rem;
    }
    
    .ritual-marker {
      font-size: 0.8rem;
    }
    
    .tag {
      font-size: 0.75rem;
    }
    
    .item-right {
      gap: 8px;
    }
    
    .school {
      font-size: 0.75rem;
    }
    
    .component-badge {
      width: 20px;
      height: 20px;
      font-size: 0.65rem;
    }
  }
  
  @media (max-width: 400px) {
    .item-content {
      flex-direction: column;
      align-items: flex-start;
    }
    
    .item-right {
      width: 100%;
      justify-content: space-between;
    }
  }
</style>
