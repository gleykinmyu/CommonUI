<script lang="ts">
  let {label, on=false, tone='success'}:{label:string;on?:boolean;tone?:'accent'|'success'|'warning'|'danger'}=$props();
</script>
<span><i aria-hidden="true" data-on={on} style:--lamp={'var(--cui-'+tone+',currentColor)'}></i>{label}<span class="sr">{on?' on':' off'}</span></span>
<style>
  span{display:inline-flex;gap:.55em;align-items:center;font-weight:600}
  i{width:.68em;height:.68em;border-radius:50%;border:1px solid currentColor}
  i[data-on=true]{background:var(--lamp);border-color:var(--lamp);box-shadow:0 0 .55em color-mix(in srgb,var(--lamp) 54%,transparent)}
  .sr{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
</style>
