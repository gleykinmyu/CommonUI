<script lang="ts" generics="Row">
  import type { Snippet } from 'svelte';
  type Column = { id: string; label: string; read: (row: Row) => string | number };
  type Props = {
    label: string;
    rows: readonly Row[];
    columns: readonly Column[];
    keyOf: (row: Row) => string;
    cell?: Snippet<[Row, string]>;
    pageSize?: number;
    searchLabel?: string;
    empty?: string;
  };
  let {
    label,
    rows,
    columns,
    keyOf,
    cell,
    pageSize = 25,
    searchLabel = 'Search',
    empty = 'No results',
  }: Props = $props();
  let sort = $state(''),
    direction = $state(1),
    query = $state(''),
    page = $state(0);
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const filtered = $derived.by(() => {
    const q = query.trim().toLocaleLowerCase();
    const result = rows.filter(
      (row) => !q || columns.some((c) => String(c.read(row)).toLocaleLowerCase().includes(q)),
    );
    const col = columns.find((c) => c.id === sort);
    if (col)
      result.sort((a, b) => {
        const x = col.read(a),
          y = col.read(b);
        return (
          direction *
          (typeof x === 'number' && typeof y === 'number'
            ? x - y
            : collator.compare(String(x), String(y)))
        );
      });
    return result;
  });
  const limit = $derived(Number.isFinite(pageSize) ? Math.max(1, Math.floor(pageSize)) : 25);
  const pages = $derived(Math.max(1, Math.ceil(filtered.length / limit)));
  const current = $derived(Math.min(page, pages - 1));
</script>

<input data-cui
  type="search"
  placeholder={searchLabel}
  aria-label={searchLabel}
  bind:value={query}
  oninput={() => (page = 0)}
/>
<div>
  <table aria-label={label}>
    <thead
      ><tr
        >{#each columns as col (col.id)}
          <th
            scope="col"
            aria-sort={sort !== col.id ? 'none' : direction === 1 ? 'ascending' : 'descending'}
          >
            <button data-cui
              type="button"
              onclick={() => {
                direction = sort === col.id ? -direction : 1;
                sort = col.id;
                page = 0;
              }}
            >
              {col.label}<span aria-hidden="true"
                >{sort === col.id ? (direction === 1 ? ' ↑' : ' ↓') : ' ↕'}</span
              >
            </button>
          </th>
        {/each}</tr
      ></thead
    >
    <tbody>
      {#each filtered.slice(current * limit, (current + 1) * limit) as row (keyOf(row))}
        <tr
          >{#each columns as col (col.id)}
            <td
              >{#if cell}{@render cell(row, col.id)}{:else}{col.read(row)}{/if}</td
            >
          {/each}</tr
        >
      {:else}<tr><td colspan={columns.length}>{empty}</td></tr>{/each}
    </tbody>
  </table>
</div>
<span class="range" role="status">
  {filtered.length ? current * limit + 1 : 0}–{Math.min((current + 1) * limit, filtered.length)} / {filtered.length}
</span>
{#if pages > 1}
  <button data-cui
    type="button"
    aria-label="Previous page"
    disabled={!current}
    onclick={() => (page = current - 1)}>←</button
  >
  <button data-cui
    type="button"
    aria-label="Next page"
    disabled={current === pages - 1}
    onclick={() => (page = current + 1)}>→</button
  >
{/if}

<style>
  .range { margin-inline-end: .75em; font-variant-numeric: tabular-nums; }
  div {
    overflow: auto;
    margin-block: 0.6rem;
  }
  input,
  button {
    font: inherit;
    color: inherit;
    padding: 0.55em 0.75em;
    border-radius: var(--cui-radius, 0.5rem);
    background: var(--cui-surface, white);
    border: 1px solid var(--cui-border, #ccd5df);
    max-width: 100%;
    box-sizing: border-box;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
  }
  th,
  td {
    text-align: start;
    border-bottom: 1px solid var(--cui-border, #ccd5df);
  }
  td {
    padding: var(--cui-space, 0.7rem);
    overflow-wrap: anywhere;
  }
  button {
    cursor: pointer;
  }
  button:disabled {
    opacity: 0.5;
  }
  th button {
    background: var(--cui-muted, #edf1f6);
    border: 0;
    border-radius: 0;
    text-align: start;
    width: 100%;
    white-space: nowrap;
    font-weight: 600;
  }
  tr:hover {
    background: var(--cui-muted, #edf1f6);
  }
</style>
