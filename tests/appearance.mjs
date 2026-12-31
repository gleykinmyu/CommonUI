import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {launch} from './launch.mjs';
const browser=await launch();
try {
  const p=await browser.newPage({offline:true, viewport:{width:1280,height:850}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(6000);
  await p.goto(pathToFileURL('dist/demo/index.html').href+'#catalog');
  const click=name=>p.getByRole('button',{name,exact:true}).click();
  const field=name=>p.getByLabel(name,{exact:true});
  const provider=p.locator('[data-cui-theme]').first();
  const attr=name=>provider.getAttribute('data-'+name);
  const knob=field('Preview pan');
  const {x,y}=await knob.boundingBox();
  await p.mouse.move(x+24,y+24);
  await p.mouse.down();
  await p.mouse.move(x+64,y+24,{steps:6});
  await p.mouse.up();
  assert.equal(await field('Preview balance').inputValue(),'50');
  await click('Device');
  await click('Connect');
  await click('Send request');
  const response=p.locator('.columns span[role=status]');
  await response.filter({hasText:'confirmed'}).waitFor();
  await click('Disconnect');
  assert.equal(await response.textContent(),'');
  await click('Connect');
  await p.getByRole('button',{name:'Disconnect',exact:true}).waitFor();
  assert.equal(await response.textContent(),'');
  await p.getByText('Confirmed',{exact:true}).waitFor();
  await click('Theme');
  await field('Interface style').selectOption('industrial');
  const before=[await attr('mode'),await attr('density')];
  const color=()=>provider.evaluate(el=>getComputedStyle(el).getPropertyValue('--cui-accent'));
  const old=await color();
  await click('Colors only · Lagoon');
  assert.notEqual(await color(),old);
  assert.deepEqual([await attr('mode'),await attr('density')],before);
  const download=p.waitForEvent('download');
  await click('Export appearance');
  const file=await (await download).path();
  const data=JSON.parse(await readFile(file,'utf8'));
  assert.equal(data.style,'industrial');
  await field('Interface style').selectOption('professional');
  await field('Theme JSON').setInputFiles(file);
  await p.waitForFunction(()=>document.querySelector('[data-cui-theme]').dataset.style==='industrial');
  await p.waitForFunction(()=>localStorage.getItem('commonui.demo.v1.visual-style')?.includes('industrial'));
  await p.reload();
  await p.waitForFunction(()=>document.querySelector('[data-cui-theme]').dataset.style==='industrial');
  await p.setViewportSize({width:320,height:800});
  for(const style of ['standard','professional','industrial']){
    await field('Interface style').selectOption(style);
    for(const name of ['Studio','Catalog']){
      await click(name);
      if(name==='Studio')await click('Mixer');
      if(name==='Studio'&&style==='professional'){
        await field('Monitor bus').selectOption('cue');
        const bar=p.getByRole('group',{name:'Sim monitor'});
        await bar.getByText('Guest mic').waitFor();
        await click('Cue mute');
        await bar.getByText('Muted').waitFor();
        await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
        await p.waitForFunction(()=>Math.abs(document.querySelector('[aria-label="Sim monitor"]').getBoundingClientRect().top)<1);
        await field('Monitor bus').selectOption('air');
        await bar.getByText('Host mic').waitFor();
        await click('Lock controls');
        assert(await field('Monitor bus').isDisabled());
        await click('Unlock controls');
      }
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,style+' '+name);
      if(name==='Studio')await click('Mixer');
    }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS appearance, storage, pointer drag and 320px');
} finally {await browser.close()}
