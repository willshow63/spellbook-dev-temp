<script>
  import { createEventDispatcher } from 'svelte';
  
  export let spell;
  export let color = '#b63d3d';
  export let showFullDescription = false;
  export let showBackCard = true;
  
  const dispatch = createEventDispatcher();
  
  const MAX_DESC_LENGTH = 240;
  
  $: isLongDescription = spell.description.length > MAX_DESC_LENGTH;
  $: truncatedDescription = isLongDescription && !showFullDescription
    ? spell.description.slice(0, MAX_DESC_LENGTH).trim() + '...'
    : spell.description;
  
  function formatLevel(level, school) {
    if (level === 0) return `${school} cantrip`;
    const suffix = level === 1 ? 'st' : level === 2 ? 'nd' : level === 3 ? 'rd' : 'th';
    return `${level}${suffix}-level ${school.toLowerCase()}`;
  }
  
  function handleTapDescription() {
    dispatch('showDetail', spell);
  }
</script>

<div class="card-wrapper">
  <!-- Back card - only shown if showBackCard is true -->
  {#if showBackCard}
    <div class="card-back" style="--card-color: {color}"></div>
  {/if}
  
  <!-- Front card - rotated counter-clockwise -->
  <div class="card-front" style="--card-color: {color}">
    <!-- White inner panel -->
    <div class="inner-panel">
      <!-- Title Block (spell name only) -->
      <div class="title-block">
        <h1 class="spell-name">{spell.name.toUpperCase()}</h1>
      </div>
      
      <!-- Stats Block (full width, with top/bottom bars) -->
      <div class="stats-block">
        <!-- Top bar with spell type -->
        <div class="stats-bar top-bar">
          <span class="spell-type-bar">{formatLevel(spell.level, spell.school)}</span>
        </div>
        
        <!-- Stats Table (no left/right borders) -->
        <div class="stats-table">
          <div class="stats-row">
            <div class="stat-cell">
              <span class="stat-label">CASTING TIME</span>
              <span class="stat-value">{spell.castingTime}</span>
            </div>
            <div class="stat-cell">
              <span class="stat-label">RANGE</span>
              <span class="stat-value">{spell.range}</span>
            </div>
          </div>
          <div class="stats-row">
            <div class="stat-cell">
              <span class="stat-label">COMPONENTS</span>
              <span class="stat-value">{spell.components.join(', ')}</span>
            </div>
            <div class="stat-cell">
              <span class="stat-label">DURATION</span>
              <span class="stat-value">{spell.duration}</span>
            </div>
          </div>
        </div>
        
        <!-- Bottom bar -->
        <div class="stats-bar bottom-bar"></div>
      </div>
      
      <!-- Description Block -->
      <div class="description-block">
        <p class="description-text">{truncatedDescription}</p>
        
        {#if isLongDescription && !showFullDescription}
          <p class="tap-link" on:click|stopPropagation={handleTapDescription}>
            Tap to see full description.
          </p>
        {/if}
      </div>
    </div>
    
    <!-- Footer -->
    <div class="card-footer">
      <span class="class-label">{spell.classes.join(', ').toUpperCase()}</span>
    </div>
  </div>
</div>

<style>
  .card-wrapper {
    position: relative;
    width: 364px;
    height: 530px;
    font-family: 'Crimson Pro', Georgia, 'Times New Roman', serif;
    transform-style: flat;
  }
  
  /* Back card - shifted up and left, pure rotation counter-clockwise */
  .card-back {
    position: absolute;
    top: 0px;
    left: 0px;
    width: 364px;
    height: 530px;
    background: var(--card-color);
    border-radius: 12px;
    filter: brightness(0.90);
    transform: rotate(-6deg);
    transform-origin: 50% 50%;
    transform-style: flat;
  }
  
  /* Front card - straight, no rotation */
  .card-front {
    position: absolute;
    top: 0;
    left: 0;
    width: 364px;
    height: 530px;
    background: var(--card-color);
    border-radius: 12px;
    display: flex;
    flex-direction: column;
    transform-style: flat;
  }
  
  /* White inner panel */
  .inner-panel {
    flex: 1;
    background: #ffffff;
    margin: 14px;
    margin-bottom: 0;
    border-radius: 4px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  
  /* Title Block */
  .title-block {
    padding: 6px 14px 1px;
    text-align: center;
  }
  
  .spell-name {
    margin: 0;
    font-family: 'Alegreya', Georgia, serif;
    font-size: 1.35rem;
    font-weight: 700;
    color: #1a1a1a;
    letter-spacing: -0.02em;
    line-height: 1.1;
    margin-top: -4px;
  }
  
  /* Stats Block - full width container */
  .stats-block {
    width: 100%;
  }
  
  /* Top and bottom bars */
  .stats-bar {
    background: var(--card-color);
    width: 100%;
  }
  
  .stats-bar.top-bar {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 16px;
  }
  
  .spell-type-bar {
    font-size: 0.85rem;
    color: #ffffff;
    line-height: 1;
    margin-top: -2px;
  }
  
  .stats-bar.bottom-bar {
    height: 16px;
  }
  
  /* Stats Table - no left/right borders, full width */
  .stats-table {
    width: 100%;
    background: #ffffff;
  }
  
  .stats-row {
    display: flex;
  }
  
  .stats-row:first-child {
    border-bottom: 3px solid var(--card-color);
  }
  
  .stat-cell {
    flex: 1;
    padding: 4px 4px;
    text-align: center;
    display: flex;
    flex-direction: column;
    gap: 0px;
  }
  
  .stat-cell:first-child {
    border-right: 3px solid var(--card-color);
  }
  
  .stat-label {
    font-family: 'Alegreya', Georgia, serif;
    font-size: 1.01rem;
    font-weight: 700;
    color: var(--card-color);
    letter-spacing: -0.02em;
    text-transform: uppercase;
  }
  
  .stat-value {
    font-size: 1.15rem;
    color: #1a1a1a;
    line-height: 1.15;
    margin-top: -3px;
  }
  
  /* Description Block */
  .description-block {
    flex: 1;
    padding: 7px 13px 8px;
    display: flex;
    flex-direction: column;
  }
  
  .description-text {
    margin: 0;
    font-size: 0.99rem;
    color: #1a1a1a;
    line-height: 1.35;
    text-align: left;
  }
  
  /* Tap link */
  .tap-link {
    margin: 8px 0 0;
    font-size: 0.78rem;
    font-style: italic;
    color: #999999;
    text-align: center;
    cursor: pointer;
  }
  
  .tap-link:hover {
    color: #666666;
    text-decoration: underline;
  }
  
  /* Footer */
  .card-footer {
    padding: 11px 14px 12px;
  }
  
  .class-label {
    font-size: 0.88rem;
    font-weight: 700;
    color: #ffffff;
    letter-spacing: 0.015em;
  }
</style>
