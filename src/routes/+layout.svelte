<script>
  import '../app.css';
  import Header from '$lib/components/Header.svelte';
</script>

<div class="app">
  <Header />
  <main class="main">
    <slot />
  </main>
  <footer class="footer">
    <div class="container footer-content">
      <p class="made-by">Made by <strong>wgoley</strong></p>
      <p class="srd-info">Includes <strong>D&D SRD</strong> data under <strong>CC-BY-4.0</strong></p>
    </div>
  </footer>
</div>

<style>
  .app {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }
  
  .main {
    flex: 1;
  }
  
  .footer {
    border-top: 1px solid var(--color-border);
    padding: 24px 0;
    margin-top: auto;
  }
  
  .footer-content {
    text-align: center;
  }
  
  .made-by {
    font-size: 0.9rem;
    color: var(--color-text-muted);
    margin: 0;
  }
  
  .srd-info {
    font-size: 0.85rem;
    color: var(--color-text-muted);
    margin: 4px 0 0;
  }
</style>
