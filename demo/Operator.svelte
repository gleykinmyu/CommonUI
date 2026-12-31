<script lang="ts">
  import { AlarmList, createAlarmLog, ProcessReading, TrendChart, type TrendPoint, type TrendLimit } from '@gleykinmyu/common-ui';
  import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
  import Activity from '@lucide/svelte/icons/activity';
  import CircleAlert from '@lucide/svelte/icons/circle-alert';
  let {active}:{active:boolean}=$props();
  const metrics=[
    {label:'Процессор',unit:'%',max:100,digits:0,warning:75,alarm:95},
    {label:'Память',unit:'%',max:100,digits:0,warning:80,alarm:95},
    {label:'Приём',unit:'Мбит/с',max:100,digits:1,warning:75,alarm:95},
    {label:'Передача',unit:'Мбит/с',max:100,digits:1,warning:75,alarm:95}
  ];
  const scenarios=['Штатный режим','Высокая нагрузка','Перегрузка плеера','Исходящий трафик','Нет связи','Входящий трафик','Отключён HDMI'];
  const labels={warning:'Предупреждение',alarm:'Авария',ack:'Подтвердить',acknowledged:'Принято',cleared:'Завершено',active:'Активно',empty:'Нет событий'};
  const formatTime=(t:number)=>new Date(t).toTimeString().slice(0,8);
  const log=createAlarmLog(50);
  let eventSection:HTMLElement;
  function showEvents(){
    history=false;
    eventSection.focus({preventScroll:true});
    eventSection.scrollIntoView({block:'start'});
  }
  let scenario=$state(1), selected=$state(0), seconds=$state(300), history=$state(false);
  const start=Date.now();
  let stamp=$state(start), lastGood=$state(start);
  const offline=$derived(scenario===4);
  const metric=$derived(metrics[selected]);
  const limits=$derived<TrendLimit[]>([{value:metric.warning,priority:'warning'},{value:metric.alarm,priority:'alarm'}]);
  function frame(t:number,mode:number):(number|null)[]{
    if(mode===4)return [null,null,null,null];
    const a=t/1000;
    return [
      (mode===2?97:mode===1?84:36)+(mode===2?1.6:6)*Math.sin(a/6)+Math.cos(a/1.8),
      mode===2?97+Math.sin(a/6):51+5*Math.sin(a/58)+2*Math.cos(a/18),
      (mode===5?83:22)+3*Math.sin(a/6)+1.7*Math.sin(a/1.9),
      (mode===3?97:4)+1.1*Math.sin(a/3)+.7*Math.cos(a/1.7)
    ].map((n,i)=>Number(n.toFixed(metrics[i].digits)));
  }
  function tone(i:number,v:number|null) {
    const m=metrics[i];
    if(v===null)return 'unknown';
    if(v>=m.alarm)return 'alarm';
    if(v>=m.warning)return 'warning';
    return 'normal';
  }
  const initial=Array.from({length:301},(_,i)=>{
    const time=start-(300-i)*1000;
    const values=frame(time,i<264?0:1);
    updateLog(time,values,false);
    return {time,values};
  });
  let events=$state.raw(log.snapshot());
  let data=$state.raw(initial);
  const series=$derived(metrics.map((_,i)=>data.map(p=>({time:p.time,value:p.values[i]} satisfies TrendPoint))));
  const values=$derived(data[data.length-1].values);
  const alarms=$derived(events.open.filter(e=>e.cleared===undefined&&e.priority==='alarm').length);
  const warnings=$derived(events.open.filter(e=>e.cleared===undefined&&e.priority==='warning').length);
  const waiting=$derived(events.open.filter(e=>e.acknowledged===undefined).length);
  function sample(mode:number,at=Date.now()){
    scenario=mode;
    const time=Math.max(at,data[data.length-1].time+1);
    stamp=time;
    const values=frame(time,mode);
    data=[...data.filter(p=>p.time>=time-300000).slice(-599),{time,values}];
    if(mode!==4)lastGood=time;
    updateLog(time,values,mode===4?null:mode===6);
    events=log.snapshot();
  }
  function updateLog(time:number,values:(number|null)[],hdmiLost:boolean|null){
    const conditions=metrics.flatMap((m,i)=>(['alarm','warning'] as const).map(priority=>{
      const condition=priority==='alarm'?' ≥ '+m.alarm:' ≥ '+m.warning+' и < '+m.alarm;
      return {key:i+'-'+priority,label:m.label+condition+' '+m.unit,priority,
        active:values[i]===null?null:tone(i,values[i])===priority};
    }));
    log.update([...conditions,{key:'hdmi',label:'Отключён HDMI',priority:'alarm',active:hdmiLost},{key:'link',priority:'alarm',label:'Потеря связи',active:values.every(v=>v===null)}],time);
  }
  function acknowledge(id:number){
    log.acknowledge(id,Math.max(Date.now(),stamp));
    events=log.snapshot();
  }
  $effect(()=>{
    if(!active)return;
    const timer=setInterval(()=>sample(scenario),1000);
    return ()=>clearInterval(timer);
  });
  function changeScenario(mode:number){
    sample(mode);
    if(mode!==4)selected=mode===3?3:mode===5?2:0;
    history=false;
  }
</script>

<div class="operator" lang="ru">
  <div class="summary">
    <div class="counts" role="status">
      <strong data-tone={alarms?'alarm':''}><CircleAlert size={17} aria-hidden="true"/>Аварии {alarms}</strong>
      <strong data-tone={warnings?'warning':''}><TriangleAlert size={17} aria-hidden="true"/>Предупреждения {warnings}</strong>
      <button type="button" class="jump" data-cui onclick={showEvents}>К подтверждению {waiting} ↓</button>
    </div>
    <label>Симуляция
      <select data-cui aria-label="Сценарий" value={scenario} onchange={e=>changeScenario(Number(e.currentTarget.value))}>
        {#each scenarios as name,i}<option value={i}>{name}</option>{/each}
      </select>
    </label>
  </div>

  <div class="readings">
    {#each metrics as m,i}
      <ProcessReading label={m.label} value={values[i]} unit={m.unit} digits={m.digits}
        min={0} max={m.max} points={series[i].slice(-90)} maxGap={2500}
        selected={selected===i} tone={tone(i,values[i])}
        status={{unknown:'Нет данных',alarm:'Авария',warning:'Предупреждение',normal:'В норме'}[tone(i,values[i])]}
        onclick={()=>selected=i}/>
    {/each}
  </div>

  <div class="workspace">
    <section>
      <header>
        <h2>{metric.label}, {metric.unit}</h2>
        <div class="switch">
          {#each [60,300] as duration}
            <button type="button" data-cui aria-pressed={seconds===duration} onclick={()=>seconds=duration}>{duration/60} мин</button>
          {/each}
        </div>
      </header>
      <TrendChart label={'График · '+metric.label} unit={metric.unit} digits={metric.digits}
        min={0} max={metric.max} points={series[selected]} {limits} from={stamp-seconds*1000} to={stamp}
        maxGap={2500} {formatTime} empty="Нет данных"/>
      <div class="legend">
        <span data-tone="warning">Предупреждение ≥ {metric.warning}</span>
        <span data-tone="alarm">Авария ≥ {metric.alarm}</span>
      </div>
    </section>
    <section class="output">
      <header><h2>Видеовыход</h2><span data-tone={offline?'alarm':''}><Activity size={16} aria-hidden="true"/>{offline?'Нет связи':'Данные · 1 с'}</span></header>
      <div class="signal" data-tone={offline?'unknown':scenario===6?'alarm':''}>
        <svg viewBox="0 0 48 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="2" y="2" width="44" height="29" rx="3"/><path d="M24 31v6m-11 0h22"/>
          {#if offline}<path d="M15 16h18"/>{:else if scenario===6}<path d="M18 10l12 12m0-12L18 22"/>
          {:else}<path d="M20 10l10 6-10 6Z" fill="currentColor"/>{/if}
        </svg>
        <div><b>{offline?'Неизвестно':scenario===6?'Выход отключён':'1920 × 1080 · 60 Гц'}</b>
          <div>{offline?'Статус HDMI недоступен':scenario===6?'HDMI · нет подключения':'HDMI · подключён'}</div>
        </div>
      </div>
      <div class="line">Проектор <b>{offline?'Нет данных':scenario===6?'Нет сигнала':'Сигнал есть'}</b></div>
      <div class="line">USB <b>{offline?'Нет данных':'Накопитель подключён'}</b></div>
      <div class="line">Сеть <b>{offline?'Нет данных':'Ethernet · 100 Мбит/с'}</b></div>
      <div class="line">Последний обмен <b>{formatTime(lastGood)}</b></div>
    </section>
  </div>

  <section class="events" aria-label="События" tabindex="-1" bind:this={eventSection}>
    <header><h2>События</h2>
      <div class="switch">
        <button type="button" data-cui aria-pressed={!history} onclick={()=>history=false}>Открытые · {events.open.length}</button>
        <button type="button" data-cui aria-pressed={history} onclick={()=>history=true}>Журнал · {events.history.length}</button>
      </div>
    </header>
    {#if history}
      <AlarmList events={events.history} {labels} {formatTime}/>
    {:else}
      <AlarmList events={events.open} labels={{...labels,active:offline?'Нет связи':'Активно'}} {formatTime} onacknowledge={acknowledge}/>
    {/if}
    <small>Подтверждение фиксирует просмотр. В журнал попадают завершённые и подтверждённые события. При переходе в аварию предупреждение завершается.</small>
  </section>
</div>

<style>
  .operator{display:grid;gap:.85rem;min-width:0;font-variant-numeric:tabular-nums;grid-template-columns:minmax(0,1fr)}
  .summary,header,.counts,.legend,.switch,label,.line,header span,strong{display:flex;align-items:center;flex-wrap:wrap;gap:.5rem}
  .summary,header,.line{justify-content:space-between}
  .summary{font-size:.86em}
  .counts{gap:.55rem 1.1rem}
  strong{gap:.35em}
  .summary select,button{font:inherit;color:inherit;border:1px solid var(--cui-border);border-radius:var(--cui-radius);background:var(--cui-surface);cursor:pointer;padding:.48em .65em;max-width:100%}
  .switch{font-size:.84em;gap:.25em}
  .readings,.workspace{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.65rem}
  .workspace{grid-template-columns:minmax(0,1.9fr) minmax(18rem,1fr)}
  section{background:var(--cui-surface);padding:.95em 1.1em;min-width:0;border:1px solid var(--cui-border);border-radius:var(--cui-radius)}
  header{margin-bottom:.45rem}
  h2{margin:0;font-size:1.06em}
  [data-tone=alarm]{color:var(--cui-danger,#b42334)}
  [data-tone=warning]{color:var(--cui-warning,#995600)}
  .legend,header span,.line,small{font-size:.8em}
  .legend{gap:.25rem 1.1rem;margin-top:.8rem}
  .legend span:before{content:'';display:inline-block;width:1.2rem;vertical-align:middle;margin-right:.4rem;border-top:2px dashed currentColor}
  .output{display:flex;flex-direction:column}
  .signal{display:flex;gap:1em;align-items:center;background:var(--cui-muted);font-size:.85em;
    flex:1;margin:.4em 0;padding:.9em;border-radius:var(--cui-radius)}
  .signal svg{width:3em;flex:none}
  .signal b{font-size:1.12em}
  .line,small{padding-top:.6rem;border-top:1px solid var(--cui-border);margin-top:.6rem}
  small{display:block;line-height:1.5}
  @media(max-width:1120px){.workspace{grid-template-columns:minmax(0,1fr)}.readings{grid-template-columns:repeat(2,minmax(0,1fr))}}
  .jump{background:none;border:0;padding:.2em;color:var(--cui-accent);text-decoration:underline;text-underline-offset:3px}
  .events:focus-visible{outline:2px solid var(--cui-focus);outline-offset:2px}
  @media(max-width:480px){.readings{gap:.4rem;font-size:.91em}section{padding:.75em}}
  @media(max-width:350px){.readings{font-size:.8em}}
</style>
