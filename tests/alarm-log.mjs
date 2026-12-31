import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}});
try {
  const {createAlarmLog}=await server.ssrLoadModule('/src/lib/alarms.ts');
  const {trendPath}=await server.ssrLoadModule('/src/lib/trend.ts');
  const log=createAlarmLog(1);
  const update=(active,at)=>log.update([{key:'a',label:'A',priority:'alarm',active}],at);
  update(true,0);update(true,1);update(null,2);
  const first=log.snapshot().open[0];
  assert.equal(first.raised,0);
  assert.equal(first.cleared,undefined);
  update(false,3);update(true,4);
  assert.equal(log.snapshot().open.length,2);
  assert.equal(log.acknowledge(first.id,5),true);
  assert.equal(log.acknowledge(first.id,6),false);
  assert.equal(log.snapshot().open[0].acknowledged,undefined);
  log.acknowledge(2,7);update(null,8);
  assert.equal(log.snapshot().open.length,1);
  update(false,9);
  assert.equal(log.snapshot().open.length,0);
  assert.deepEqual(log.snapshot().history.map(e=>e.id),[2]);
  const path=trendPath([{time:0,value:5},{time:1,value:null},{time:2,value:1},{time:3,value:0},{time:9,value:2}],0,10,0,5,2);
  assert.equal(path.match(/M/g).length,3);
  assert.equal(path.match(/L/g).length,1);
  console.log('PASS recurring events, stale acknowledgement, missing data, history limit, chart gaps');
}finally{await server.close()}
