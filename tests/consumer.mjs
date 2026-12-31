import { execFileSync } from 'node:child_process';
import { mkdtemp, writeFile, rm, readFile, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Use a real tarball outside the workspace so resolution cannot fall back to source.
const root = await mkdtemp(join(await realpath(tmpdir()), 'commonui-consumer-'));
const npm = (cwd, ...args) =>
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], { cwd, encoding: 'utf8' });
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const deps = pkg.devDependencies;
const versions = [pkg.peerDependencies.svelte.replace(/^\^/, ''), deps.svelte];

try {
  const packed = npm(
    process.cwd(),
    'pack',
    '--pack-destination',
    root,
    '--ignore-scripts',
    '--silent',
  ).trim();
  for (const version of new Set(versions)) {
    const cwd = await mkdtemp(join(root, 'app-'));
    const put = (name, body) => writeFile(join(cwd, name), body);
    await put('package.json', JSON.stringify({ name: 'consumer', private: true, type: 'module' }));
    npm(
      cwd,
      'install',
      '--ignore-scripts',
      '--no-audit',
      '--no-fund',
      join(root, packed),
      'svelte@' + version,
      ...['vite', '@sveltejs/vite-plugin-svelte', 'typescript', 'svelte-check'].map(
        (name) => name + '@' + deps[name],
      ),
    );
    await put(
      'vite.config.js',
      "import {svelte} from '@sveltejs/vite-plugin-svelte';export default {plugins:[svelte()]};",
    );
    await put(
      'tsconfig.json',
      JSON.stringify({
        compilerOptions: {
          target: 'ES2022',
          module: 'ESNext',
          moduleResolution: 'bundler',
          strict: true,
          resolveJsonModule: true,
          noEmit: true,
          verbatimModuleSyntax: true,
        },
        include: ['*.svelte', '*.ts'],
      }),
    );
    await put(
      'index.html',
      '<!doctype html><div id="app"></div><script type="module" src="/main.ts"></script>',
    );
    await put(
      'main.ts',
      "import {mount} from 'svelte';import App from './App.svelte';mount(App,{target:document.querySelector('#app')!});",
    );
    await put(
      'App.svelte',
      `<script lang="ts">
     import {Button,ThemeProvider,RangeField,bindSetting,createBrowserAdapter,createTheme,createHistory} from '@gleykinmyu/common-ui';
     import {ConnectionPanel, RequestButton, Knob, Fader, AlarmList,ProcessReading,TrendChart,createAlarmLog,ChannelStrip,SignalIcon,LED,Toolbar,ButtonGroup,StatusBar,parseAppearance,serializeAppearance,
       Workspace,validateWorkspace,CommandPalette,PlaybackBar,FilePreview,UndoNotice,AudioPlayer,RoutingMatrix,QuickLaunch,PeakMeter,patchRoute,createPlayerMixer,
       type Command,type WorkspaceLayout} from '@gleykinmyu/common-ui';
     const mixer=createPlayerMixer(['bus'],{routes:[{input:'stereo',output:'bus'}],monitor:'bus',muted:false});
     const panels=bindSetting<WorkspaceLayout>(null,'layout',
       {start:true,end:true,startWidth:180,endWidth:200,swapped:false},{validate:validateWorkspace});
     const actions:Command[]=[{id:'set',title:'Set volume',run:set}];
     const volume=bindSetting(createBrowserAdapter(localStorage),'volume',50);
     const history=createHistory(0);
     const title=bindSetting(null,'title','First');
     const enabled=bindSetting(null,'enabled',false);
     const mode=bindSetting<'auto'|'manual'>(null,'mode','auto');
     function set(){
       title.value='Second';
       enabled.value=true;
       history.commit(72);
       volume.value=history.value;
       mode.value='manual';
     }
     function negativeChecks(){
       // @ts-expect-error preserve an explicit union
       mode.value='other';
       // @ts-expect-error primitive settings stay typed
       volume.value='loud';
     }
   </script>
   <ThemeProvider theme={createTheme()} visualStyle={parseAppearance(serializeAppearance(createTheme(),'industrial')).style}>
     <Toolbar label="Bar"><ButtonGroup label="Test"><SignalIcon name="route"/></ButtonGroup></Toolbar>
     <ChannelStrip label="Mixer"/>
     <ConnectionPanel label="Session" state="online" labels={{disconnect:'Close connection'}} onconnect={()=>{}} ondisconnect={()=>{}}/>
     <RequestButton label="Request" request={async()=>{}} contextKey={1} labels={{confirmed:'Done'}}/>
     <Knob label="Pan control" onpreview={n=>n.toFixed(1)} oncommit={n=>n.toFixed(1)}/>
     <Fader label="Gain control" onpreview={n=>n.toFixed(1)} oncommit={n=>n.toFixed(1)}/>
     <AlarmList events={createAlarmLog().snapshot().open}/>
     <ProcessReading label="Pressure" unit="bar" value={3} min={0} max={8} onclick={()=>{}}/>
     <TrendChart label="Pressure history" unit="bar" points={[]} from={0} to={60} min={0} max={8}/>
     <StatusBar label="Status"><LED label="Power" on/></StatusBar>
     <Button onclick={set}>Set</Button>
     <RangeField label="Volume" bind:value={volume.value}/>
     <output>{volume.value}</output>
     <CommandPalette commands={actions}/>
     <RoutingMatrix inputs={[{id:'i',label:'Source'}]} outputs={[{id:'o',label:'Bus'}]}
       routes={patchRoute([],{input:'i',output:'o'},'exclusive')} onchange={()=>{}}/>
     <QuickLaunch pads={[{id:'one',label:'Action'}]} onlaunch={()=>{}}/>
     <PeakMeter label="Bus" value={-15} peak={-10}/>
     <AudioPlayer output={mixer} initial={[{id:"a",name:"Sample",duration:10}]}/>
     <Workspace bind:layout={panels.value} startLabel="Tools" endLabel="Details">
       {#snippet start()}Tools{/snippet}
       {#snippet end()}Details{/snippet}
       <FilePreview entry={{name:'Test',kind:'file',id:'1'}}/>
       <UndoNotice message="Change" onundo={set} ondismiss={set}/>
       <PlaybackBar title="Sample" duration={10} position={0} playing={false} onplay={set} onopen={set}/>
     </Workspace>
   </ThemeProvider>`,
    );
    execFileSync(
      process.execPath,
      ['node_modules/svelte-check/bin/svelte-check', '--tsconfig', './tsconfig.json'],
      { cwd, stdio: 'inherit' },
    );
    execFileSync(process.execPath, ['tests/consumer-browser.mjs', cwd, version], {
      stdio: 'inherit',
    });
  }
} finally {
  await rm(root, { recursive: true, force: true, maxRetries: 4 });
}
