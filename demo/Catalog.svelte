<script lang="ts">
  import {ButtonGroup,Button,IlluminatedButton,Knob,Fader,LED,Toolbar,StatusBar,NumericDisplay,StereoMeter,SignalIcon,ChannelStrip} from '@gleykinmyu/common-ui';
  const icons=['audio','video','route','automation','network','relay'] as const;
  let enabled=$state(true), control=$state({db:-9,pan:0,mute:false,solo:false});
  const level=$derived(enabled&&!control.mute?control.db:-60);
  function sample(pan:number,offset:number){
    const value=Math.max(-60,level-offset-Math.max(0,pan)*.6);
    return {value,peak:value===-60?-60:Math.min(0,value+3)};
  }
  const left=$derived(sample(control.pan,0));
  const right=$derived(sample(-control.pan,6));
</script>
<Toolbar label="Signal controls">
  <IlluminatedButton label="Signal" bind:pressed={enabled}/>
  <ButtonGroup label="Button states">
    <Button onclick={()=>control={db:-9,pan:0,mute:false,solo:false}}>Reset gain</Button>
    <Button variant="secondary" disabled>Disabled</Button>
    <Button busy>Pending</Button>
  </ButtonGroup>
</Toolbar>
<div class="grid">
  <ChannelStrip label="Preview" detail="SIM" bind:control {left} {right}/>
  <div class="items">
    <h2>Signal icons</h2>
    <div class="row">{#each icons as name}<span><SignalIcon {name}/>{name}</span>{/each}</div>
    <h2>Linked controls</h2>
    <div class="row">
      <Fader label="Preview trim" bind:value={control.db}/>
      <Knob label="Preview balance" bind:value={control.pan}/>
      <NumericDisplay label="Pan" value={control.pan} digits={0}/>
      <NumericDisplay label="Gain" value={control.db} unit="dB"/>
    </div>
    <h2>Stereo · dBFS</h2>
    <StereoMeter label="Return" {left} {right} vertical={false}/>
  </div>
</div>
<StatusBar label="Signal status">
  <LED label="Signal" on={enabled}/><LED label="Mute" tone="danger" on={control.mute}/>
  <LED label="Solo" tone="warning" on={control.solo}/>Simulated levels
</StatusBar>
<style>
  .grid{display:grid;grid-template-columns:minmax(185px,1fr) minmax(0,3fr);gap:1rem;margin:1rem 0}
  .items{padding:1rem;border:1px solid var(--cui-border);background:var(--cui-panel);border-radius:var(--cui-radius);box-shadow:var(--cui-edge)}
  .row,span{display:flex;flex-wrap:wrap;align-items:center;gap:1rem}
  span{flex-direction:column;gap:.5em;font-size:.85em}
  h2{font-size:1em;margin:1.5rem 0 .8rem}
  h2:first-child{margin-top:0}
  @media(max-width:660px){.grid{grid-template-columns:minmax(0,1fr)}}
</style>
