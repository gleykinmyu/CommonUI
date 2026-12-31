<script lang="ts">
  const paths = {
    audio:'M2 10v4m4-8v12m4-16v20m4-17v14m4-12v10m4-7v4',
    video:'M2 5h14v14H2zM16 10l6-4v12l-6-4',
    route:'M2 4h5v5H2zM17 15h5v5h-5zM7 6.5h5v11h5M17 4h5v5h-5z',
    automation:'M2 17h5v-5h5V7h10M2 21h20',
    network:'M9 2h6v5H9zM2 17h6v5H2zM16 17h6v5h-6zM12 7v5M5 17v-5h14v5',
    relay:'M2 14h4l11-9M17 14h5M7 19h10v3H7zM12 19v-5'
  };
  let {name,size=22}:{name:keyof typeof paths;size?:number}=$props();
</script>
<svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d={paths[name]}/></svg>
