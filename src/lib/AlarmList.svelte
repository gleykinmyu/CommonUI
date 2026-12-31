<script lang="ts">
  import type {AlarmEvent} from './alarms.js';
  import Button from './Button.svelte';
  let {events,onacknowledge,formatTime=(t:number)=>new Date(t).toLocaleTimeString(),labels={
    warning:'Warning',alarm:'Alarm',ack:'Acknowledge',acknowledged:'Acknowledged',cleared:'Cleared',active:'Active',empty:'No events'
  }}:{
    events:readonly AlarmEvent[];onacknowledge?:(id:number)=>void;formatTime?:(t:number)=>string;
    labels?:Record<'warning'|'alarm'|'ack'|'acknowledged'|'cleared'|'active'|'empty',string>
  }=$props();
</script>
{#if events.length}
  <ul>
    {#each events as event (event.id)}
      <li data-priority={event.cleared===undefined?event.priority:'clear'}>
        <span>{formatTime(event.raised)}</span>
        <b>{labels[event.priority]}</b>
        <strong>{event.label}</strong>
        <span>{event.cleared===undefined?labels.active:labels.cleared+' '+formatTime(event.cleared)}</span>
        {#if event.acknowledged!==undefined}
          <span>✓ {labels.acknowledged} {formatTime(event.acknowledged)}</span>
        {:else if onacknowledge}
          <Button variant="secondary" aria-label={labels.ack+' · '+event.label+' #'+event.id}
            onclick={()=>onacknowledge?.(event.id)}>{labels.ack}</Button>
        {/if}
      </li>
    {/each}
  </ul>
{:else}<p>{labels.empty}</p>{/if}
<style>
  ul{list-style:none;padding:0;margin:0;container-type:inline-size}
  li{display:grid;align-items:center;gap:.55rem;grid-template-columns:5.4em 10em minmax(0,1fr) 12em 14em;
    border-top:1px solid var(--cui-border);padding:.65em .2em;font-size:.85em;overflow-wrap:anywhere}
  [data-priority=alarm] b{color:var(--cui-danger,#b42334)}
  [data-priority=warning] b{color:var(--cui-warning,#935300)}
  span{font-variant-numeric:tabular-nums;font-size:.95em}
  strong{font-weight:600}
  li :global(button){justify-self:end;min-height:max(32px,var(--cui-target,0px));font-size:inherit;padding:.35em .75em;max-width:100%}
  p{font-size:.9em}
  @container(max-width:52rem){li{grid-template-columns:1fr 1.5fr}strong{grid-column:1/-1}}
  @container(max-width:23rem){li{grid-template-columns:1fr}li :global(button){justify-self:start}}
</style>
