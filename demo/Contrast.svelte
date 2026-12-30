<script lang="ts">
  import { checkThemeContrast, type Theme } from '@gleykinmyu/common-ui';
  let { theme }: { theme: Theme } = $props();
  let checks = $derived(checkThemeContrast(theme));
  let issues = $derived(checks.filter((c) => !c.pass).length);
</script>

<details>
  <summary
    >Contrast · {issues
      ? issues + ' of ' + checks.length + ' below target'
      : checks.length + ' checks passed'}</summary
  >
  <p>
    Text ≥ 4.5:1 · Focus ≥ 3:1. Hover and press use the theme overlays. These checks cover selected
    pairs only.
  </p>
  <div class="columns">
    {#each ['light', 'dark'] as side}
      <section>
        <h3>{side === 'light' ? 'Light' : 'Dark'}</h3>
        {#each checks.filter((c) => c.side === side) as check}
          <div class={['row', { failed: !check.pass }]}>
            <span aria-hidden="true" style:color={check.ink} style:background={check.background}
              >{check.label === 'Focus' ? '▢' : 'Aa'}</span
            >
            <span>{check.label}</span>
            <b>{(Math.floor(check.ratio * 100) / 100).toFixed(2)}:1</b>
            <strong>{check.pass ? 'Pass' : 'Low'}</strong>
          </div>
        {/each}
      </section>
    {/each}
  </div>
</details>

<style>
  details {
    font: 14px/1.45 system-ui;
    color: light-dark(#16233c, #ecf2ff);
    background: light-dark(#fff, #192338);
    border: 1px solid var(--cui-border);
    border-radius: var(--cui-radius);
    margin-bottom: 1rem;
    padding: 0.8rem;
  }
  summary {
    cursor: pointer;
    font-weight: 650;
    font-size: 16px;
  }
  p {
    margin: 0.55rem 0;
  }
  .columns {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr));
    gap: 1rem;
  }
  h3 {
    margin: 0.5rem 0;
  }
  .row {
    display: grid;
    grid-template-columns: 2rem 1fr auto 2.3rem;
    align-items: center;
    gap: 0.35rem;
    padding: 0.25rem;
    font-variant-numeric: tabular-nums;
  }
  .row span:first-child {
    text-align: center;
    border-radius: 0.3rem;
    padding: 0.22rem 0;
    border: 1px solid #8996ab;
  }
  strong {
    color: light-dark(#006044, #8dedc0);
  }
  .failed {
    color: #782332;
    background: #ffedea;
    border-radius: 0.3rem;
  }
  .failed strong {
    color: inherit;
  }
</style>
