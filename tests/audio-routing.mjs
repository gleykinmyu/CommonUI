import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {launch} from './launch.mjs';

function wave(name, side){
  const rate=16000, frames=rate*45;
  const buffer=Buffer.alloc(44+frames*4);
  buffer.write('RIFF'); buffer.writeUInt32LE(buffer.length-8,4);
  buffer.write('WAVEfmt ',8); buffer.writeUInt32LE(16,16);
  buffer.writeUInt16LE(1,20); buffer.writeUInt16LE(2,22);
  buffer.writeUInt32LE(rate,24); buffer.writeUInt32LE(rate*4,28);
  buffer.writeUInt16LE(4,32); buffer.writeUInt16LE(16,34);
  buffer.write('data',36); buffer.writeUInt32LE(frames*4,40);
  for(let i=0;i<frames;i++){
    buffer.writeInt16LE(Math.round(4096*Math.sin(2*Math.PI*400*i/rate)),44+i*4+side*2);
  }
  return {name,mimeType:'audio/wav',buffer};
}

const browser=await launch();
try{
  const p=await browser.newPage({offline:true,viewport:{width:1280,height:840}});
  p.setDefaultTimeout(6500);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  // Measure the final monitor sum before a silent test sink.
  await p.addInitScript(()=>{
    if(!window.AudioNode)return;
    const connect=AudioNode.prototype.connect;
    let meter;
    AudioNode.prototype.connect=function(target,...args){
      if(target===this.context.destination){
        if(!meter){
          meter=this.context.createAnalyser();
          const sink=this.context.createGain();
          sink.gain.value=0;
          connect.call(meter,sink);
          connect.call(sink,target);
          window.monitorPeak=()=>{
            const data=new Float32Array(meter.fftSize);
            meter.getFloatTimeDomainData(data);
            return Math.max(...data.map(Math.abs));
          };
        }
        connect.call(this,meter);
        return target;
      }
      return connect.call(this,target,...args);
    };
  });
  await p.goto(pathToFileURL('dist/demo/index.html').href);
  const click=name=>p.getByRole('button',{name,exact:true}).click();
  const color=selector=>p.locator(selector).evaluate(el=>getComputedStyle(el).backgroundColor);
  const label=name=>p.getByLabel(name,{exact:true});
  async function level(name,audible){
    await p.waitForFunction(([name,audible])=>{
      const el=document.querySelector('[role="meter"][aria-label="'+name+'"]');
      return el && (audible?Number(el.ariaValueNow??el.getAttribute('aria-valuenow'))>-40:
        Number(el.getAttribute('aria-valuenow'))===-60);
    },[name,audible]);
  }
  const monitor=audible=>p.waitForFunction(on=>window.monitorPeak &&
    (on?window.monitorPeak()>.005:window.monitorPeak()<.0001),audible);
  await click('Media');
  const light=await color('.studio > section');
  await click('Dark mode');
  assert.notEqual(await color('.studio > section'),light);
  await click('Light mode');
  await label('Local audio').setInputFiles([wave('left.wav',0),wave('right.wav',1)]);
  await click('Open Studio');
  assert.equal(await color('.rack'),light);
  await click('Dark mode');
  assert.notEqual(await color('.rack'),light);
  if(!await p.evaluate(()=>!!window.AudioNode && !!window.AudioContext)){
    await p.getByText(/Web Audio unavailable/).waitFor();
    assert.equal(await p.getByRole('meter').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS themes and unavailable state. No Web Audio engine for PCM test.');
  }else{
  await click('Track pads');
  await p.getByText('Assign tracks',{exact:true}).click();
  await label('Pad 1').selectOption({index:1});
  await label('Pad 2').selectOption({index:2});
  await p.getByText('Assign tracks',{exact:true}).click();
  await p.getByRole('group',{name:'Quick launch'}).getByRole('button',{name:/left.wav/}).click();
  await level('Air',true);
  await level('Cue',true);
  await level('Rec',false);
  await level('Room',true);
  await monitor(true);
  console.log('Left only',await p.locator('.rack [role=meter]').evaluateAll(xs=>xs.map(x=>x.getAttribute('aria-valuenow'))));
  if(process.env.PREVIEW){
    await p.screenshot({path:'dist/studio-dark.png',fullPage:true});
    await click('Light mode');
    await p.screenshot({path:'dist/studio-light.png',fullPage:true});
  }
  await label('Interface style').selectOption('professional');
  await click('Mixer');
  await level('Air L',true);
  await level('Air R',false);
  await click('Air mute');
  await monitor(false);
  await click('Air mute');
  await monitor(true);
  await click('Cue solo');
  await monitor(false);
  const bar=p.getByRole('group',{name:'Monitor',exact:true});
  await bar.getByText('Solo cut',{exact:true}).waitFor();
  await label('Monitor bus').selectOption('cue');
  await monitor(true);
  await bar.getByText('Solo · Left',{exact:true}).waitFor();
  await label('Monitor bus').selectOption('air');
  await monitor(false);
  await click('Air solo');
  await monitor(true);
  await label('Air gain').press('Home');
  await monitor(false);
  await label('Air gain').press('End');
  await monitor(true);
  await label('Air pan').press('End');
  await level('Air L',false);
  await level('Air R',true);
  await click('Reset mix');
  await level('Air L',true);
  await level('Air R',false);
  await click('Mixer');
  await label('Monitor bus').selectOption('rec');
  await monitor(false);
  await click('Left → Rec');
  await level('Rec',true);
  await monitor(true);
  await label('Routing mode').selectOption('mix');
  await click('Right → Rec');
  await p.waitForFunction(()=>window.monitorPeak()>.025 && window.monitorPeak()<.05);
  await click('Left → Rec');
  await monitor(false);
  await label('Routing mode').selectOption('exclusive');
  await click('Left → Rec');
  await monitor(true);
  await click('Mute buses');
  await monitor(false);
  await level('Air',false);
  await click('Unmute buses');
  await monitor(true);
  await p.keyboard.press('2');
  await level('Cue',false);
  await level('Rec',false);
  await level('Air',true);
  await monitor(false);
  await click('Right → Rec');
  await level('Rec',true);
  await monitor(true);
  await click('Right → Rec');
  await monitor(false);
  await click('Open player');
  await click('Move up 2');
  await click('Open Studio');
  await p.getByText('Assign tracks',{exact:true}).click();
  assert.equal(await label('Pad 1').evaluate(e=>e.selectedOptions[0].textContent),'2 · left.wav');
  await p.setViewportSize({width:360,height:840});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await click('Open player');
  await label('Select left.wav').check();
  await click('Remove');
  await click('Open Studio');
  assert.equal(await p.locator('[aria-keyshortcuts="1"]').getAttribute('aria-disabled'),'true');
  assert.deepEqual(errors,[]);
  console.log('PASS stereo PCM, RMS, monitor, mute, pad IDs, themes and mobile');
  }
}finally{await browser.close()}
