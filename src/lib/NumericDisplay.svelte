<script lang="ts">
  let {label,value,unit='',digits=1}:{label:string;value:number|null;unit?:string;digits?:number}=$props();
</script>
<span><small>{label}</small><b>{value===null||!Number.isFinite(value)?'—':value.toFixed(Math.max(0,Math.min(8,digits)))}</b> {unit}</span>
<style>
  span{display:inline-flex;align-items:baseline;gap:.5em;background:var(--cui-muted);padding:.4em .65em;border-radius:var(--cui-radius);font-size:.82em}
  b{font:600 1.3em ui-monospace,monospace;font-variant-numeric:tabular-nums}
  small{font-weight:650;letter-spacing:.06em;text-transform:uppercase}
</style>
