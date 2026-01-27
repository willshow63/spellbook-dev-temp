<script>
  import { activeTab, activeSpellbookId, activeSpellbook, showSettings } from '$lib/stores/spellbook.js';
  import { activeCharacterId, activeCharacter } from '$lib/stores/characters.js';
  import HomePage from '$lib/components/HomePage.svelte';
  import SpellsPage from '$lib/components/SpellsPage.svelte';
  import SpellbookView from '$lib/components/SpellbookView.svelte';
  import SettingsPage from '$lib/components/SettingsPage.svelte';
  import CharactersPage from '$lib/components/CharactersPage.svelte';
  import CharacterSheet from '$lib/components/CharacterSheet.svelte';
</script>

<svelte:head>
  <title>Gobblewonk Castle</title>
  <meta name="description" content="Build and manage your D&D 5e spellbooks and characters" />
</svelte:head>

{#if $activeTab === 'characters'}
  {#if $activeCharacterId && $activeCharacter}
    <CharacterSheet />
  {:else}
    <CharactersPage />
  {/if}
{:else if $activeTab === 'spellbooks'}
  {#if $activeSpellbookId && $activeSpellbook}
    <SpellbookView />
  {:else}
    <HomePage />
  {/if}
{:else if $activeTab === 'spells'}
  <SpellsPage />
{:else}
  <CharactersPage />
{/if}

{#if $showSettings}
  <SettingsPage />
{/if}