<script lang="ts" module>
  export type RoutePort = { id: string; label: string; disabled?: boolean };
  export type Route = { input: string; output: string };

  // Pure next-state calculation. A transport can accept or reject this proposal.
  export function patchRoute(routes: readonly Route[], point: Route, mode: 'exclusive' | 'mix') {
    const matches = (r: Route) => r.input === point.input && r.output === point.output;
    if (routes.some(matches)) return routes.filter(r => !matches(r));
    return [...routes.filter(r => mode === 'mix' || r.output !== point.output), point];
  }
</script>

<script lang="ts">
  let { inputs, outputs, routes, onchange, mode = 'exclusive', pending = [], disabled = false,
    label = 'Routing matrix', axis = 'Input', blocked }: {
    inputs: readonly RoutePort[];
    outputs: readonly RoutePort[];
    routes: readonly Route[];
    onchange: (next: Route[], point: Route) => void;
    mode?: 'exclusive' | 'mix';
    pending?: readonly Route[];
    disabled?: boolean;
    label?: string;
    axis?: string;
    blocked?: (point: Route) => boolean;
  } = $props();

  const key = (r: Route) => JSON.stringify([r.input, r.output]);
  const connected = $derived(new Set(routes.map(key)));
  const waiting = $derived(new Set(pending.map(key)));
  const busyOutputs = $derived(new Set(pending.map(r => r.output)));
  const cells = $derived(inputs.map(input => outputs.map(output => {
    const point = { input: input.id, output: output.id };
    const busy = waiting.has(key(point));
    const locked = !!(disabled || input.disabled || output.disabled || blocked?.(point) ||
      busy || (mode === 'exclusive' && busyOutputs.has(output.id)));
    return { output, point, busy, locked, on: connected.has(key(point)) };
  })));
  let table: HTMLTableElement;

  function navigate(event: KeyboardEvent, row: number, col: number) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    switch (event.key) {
      case 'ArrowLeft': col--; break;
      case 'ArrowRight': col++; break;
      case 'ArrowUp': row--; break;
      case 'ArrowDown': row++; break;
      case 'Home': col = 0; break;
      case 'End': col = outputs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    if (row >= 0 && col >= 0) table.tBodies[0]?.rows[row]?.cells[col + 1]?.querySelector('button')?.focus();
  }
</script>

<div class="viewport">
  <table aria-label={label} bind:this={table} style:--matrix-width={5.4+outputs.length*3.15+'rem'}>
    <thead><tr>
      <th scope="col">{axis}</th>
      {#each outputs as output (output.id)}<th scope="col">{output.label}</th>{/each}
    </tr></thead>
    <tbody>
      {#each inputs as input, i (input.id)}
        <tr>
          <th scope="row">{input.label}</th>
          {#each cells[i] as {output, point, busy, locked, on}, j (output.id)}
            <td>
              <button data-cui type="button" aria-label={input.label+' → '+output.label}
                aria-pressed={on} aria-busy={busy} aria-disabled={locked}
                onkeydown={event => navigate(event, i, j)}
                onclick={() => { if (!locked) onchange(patchRoute(routes, point, mode), point); }}>
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  {#if busy}<path d="M12 4a8 8 0 1 0 8 8M12 7v5l3 2"/>
                  {:else if on}<path d="m5 12 5 5 9-10"/>
                  {:else}<circle cx="12" cy="12" r="2"/>{/if}
                </svg>
              </button>
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .viewport { overflow:auto; max-height:var(--cui-matrix-height,30rem); scroll-padding:3rem 0 0 7rem; }
  table { width:100%; border-spacing:0; table-layout:fixed; min-width:var(--matrix-width,100%); }
  th { font-size:.83em; font-weight:600; padding:.6rem .25rem; overflow-wrap:anywhere;
    background:var(--cui-surface,white); }
  th:first-child { text-align:start; position:sticky; left:0; z-index:1; width:clamp(4.6rem,8vw,6.2rem); }
  thead th { position:sticky; top:0; z-index:2; }
  thead th:first-child { z-index:3; }
  td { padding:3px; }
  button { display:grid; place-items:center; width:100%; color:inherit; cursor:pointer;
    background:var(--cui-muted,#edf2f7); border:1px solid var(--cui-border,#cbd5e1);
    border-radius:var(--cui-radius,6px); min-height:44px; }
  :global([data-style=professional]:not([data-density=touch])) button{min-height:32px}
  :global([data-style=professional]) th{padding:.3rem .2rem}
  :global([data-style=industrial]) button[aria-pressed=false]{border-color:transparent}
  :global([data-style=industrial]) button[aria-pressed=true]{border-color:var(--cui-accent)}
  svg { width:21px; fill:none; stroke:currentColor; stroke-width:2.5; stroke-linecap:round; }
  button[aria-pressed=true] { background:var(--cui-selected,#dfeaff); color:var(--cui-selected-text,#18387b); border-color:currentColor; }
  button[aria-disabled=true] { cursor:default; }
  button[aria-disabled=true][aria-pressed=false] { opacity:.6; }
  button[aria-busy=true] { cursor:progress; outline:2px dashed var(--cui-warning,#b45309); outline-offset:-3px; }
  button:focus-visible { outline:3px solid var(--cui-focus,#2551bf); outline-offset:-3px; }
  tr:focus-within th, tr:hover th { text-decoration:underline; }
</style>
