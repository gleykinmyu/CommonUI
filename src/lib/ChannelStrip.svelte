<script lang="ts">
  import Fader from './Fader.svelte';
  import Knob from './Knob.svelte';
  import StereoMeter from './StereoMeter.svelte';
  import IlluminatedButton from './IlluminatedButton.svelte';
  import NumericDisplay from './NumericDisplay.svelte';
  import type {BusControl,Level} from './playerMixer.js';
  let {label,control=$bindable({db:0,pan:0,mute:false,solo:false}),left,right,disabled=false,reset=0,selected=false,detail=''}:{
    label:string;control?:BusControl;left?:Level;right?:Level;disabled?:boolean;reset?:number;selected?:boolean;detail?:string
  }=$props();
</script>
<div class="strip" role="group" aria-label={label+' strip'} data-selected={selected}>
  <header>{label}<small>{detail}</small></header>
  <div class="pan">
  <Knob label={label+' pan'} bind:value={control.pan} {disabled}/>
  <small>PAN · {control.pan===0?'C':(control.pan<0?'L ':'R ')+Math.abs(control.pan)}</small>
  </div>
  <article>
    <Fader label={label+' gain'} bind:value={control.db} {disabled}/>
    <StereoMeter {label} {left} {right} {reset}/>
  </article>
  <span><NumericDisplay label="Gain" value={control.db<=-60?null:control.db} unit={control.db<=-60?'OFF':'dB'}/></span>
  <footer>
    <IlluminatedButton label={label+' mute'} text="M" tone="danger" bind:pressed={control.mute} {disabled}/>
    <IlluminatedButton label={label+' solo'} text="S" tone="solo" bind:pressed={control.solo} {disabled}/>
  </footer>
</div>
<style>
  .pan{display:contents}
  span{display:flex;justify-content:center}
  .strip{background:var(--cui-panel,var(--cui-surface));border:1px solid var(--cui-border);border-radius:var(--cui-radius);
    box-shadow:var(--cui-edge);display:flex;flex-direction:column;align-items:center;gap:.55em;padding:.8rem .35rem}
  :global([data-style=industrial]) header{padding-bottom:.4em;border-bottom:1px solid var(--cui-border);font-weight:600}
  :global([data-style=industrial]) small{letter-spacing:.02em}
  :global([data-style=professional]) .strip{padding:.48rem;gap:.38rem;border:0;box-shadow:none;border-radius:0}
  :global([data-style=professional]) .strip[data-selected=true] header{color:var(--cui-accent);border-bottom:2px solid currentColor}
  :global([data-style=professional]) .pan{display:flex;align-items:center;gap:.4em;justify-content:center}
  @container cui-strips (min-width: 63rem) {
    .strip article,.strip footer{gap:.35rem}
    .strip article{flex-wrap:nowrap}
    footer :global(button[data-cui]){padding:.35em .48em}
    :global([data-style=professional]) .strip{
      display:grid;grid-template-columns:1fr 1fr;justify-items:center;
      grid-template-rows:auto 1fr auto auto;gap:.25rem;font-size:.9em
    }
    header{grid-column:1/-1}
    article{grid-column:1;grid-row:2/5}
    :global([data-style=professional]) .pan{flex-direction:column}
    span,footer{grid-column:2}
  }
  :global([data-style=professional]) header{border-bottom:1px solid var(--cui-border);padding-bottom:.45em}
  header{display:flex;align-items:center;justify-content:space-between;width:90%;gap:.3em;font-weight:750;overflow-wrap:anywhere}
  small{font-size:.72em;letter-spacing:.06em;font-variant-numeric:tabular-nums}
  div[data-selected=true]{border-color:var(--cui-accent);box-shadow:inset 0 3px var(--cui-accent)}
  article,footer{display:flex;align-items:end;justify-content:center;gap:.65rem;flex-wrap:wrap}

  footer :global(button){padding:.4em .7em}
</style>
