import type { Route } from './RoutingMatrix.svelte';

export type Level = { value: number; peak: number };
export type BusReading = Level & { left?: Level; right?: Level };
export type BusControl = { db: number; pan: number; mute: boolean; solo: boolean };
export type PlayerOutput = {
  connect: (element: HTMLAudioElement) => Promise<void>;
  disconnect: (element: HTMLAudioElement) => void;
};

type Mix = { controls?: Readonly<Record<string,BusControl>>; routes: readonly Route[]; monitor: string; muted: boolean };
const inputs = ['stereo', 'left', 'right', 'mono'];
const db = (amplitude: number) => Math.max(-60, 20 * Math.log10(amplitude));

function createGraph(ctx: AudioContext, outputs: readonly string[]) {
  // Explicit stereo upmix makes both sides of a mono recording available.
  const source = new GainNode(ctx, { channelCount: 2, channelCountMode: 'explicit' });
  const split = ctx.createChannelSplitter(2);
  source.connect(split);
  const left = ctx.createGain(), right = ctx.createGain();
  split.connect(left, 0);
  split.connect(right, 1);
  const mono = new GainNode(ctx, { channelCount: 1, channelCountMode: 'explicit' });
  source.connect(mono);
  const buses = outputs.map(id => {
    const bus = new GainNode(ctx, { channelCount: 2, channelCountMode: 'explicit' });
    const sends = [source, left, right, mono].map(input => {
      const gain = new GainNode(ctx, { gain: 0 });
      input.connect(gain).connect(bus);
      return gain;
    });
    const monitor = new GainNode(ctx, { gain: 0 });
    const trim = ctx.createGain();
    const pan = ctx.createStereoPanner();
    bus.connect(trim).connect(pan);
    pan.connect(monitor).connect(ctx.destination);
    // Meter before monitor selection. Never downmix opposite-phase stereo for metering.
    const channels = ctx.createChannelSplitter(2);
    pan.connect(channels);
    const meters = [0,1].map(index => {
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      channels.connect(analyser, index);
      return { analyser, buffer: new Float32Array(analyser.fftSize) };
    });
    return { id, sends, monitor, meters, trim, pan };
  });

  function set(node: GainNode, value: number) {
    node.gain.setTargetAtTime(value, ctx.currentTime, 0.004);
  }
  function configure({routes, muted, monitor, controls = {}}: Mix) {
    const solo = buses.some(bus=>controls[bus.id]?.solo);
    for (const bus of buses) {
      const links = new Set(routes.filter(r=>r.output===bus.id && inputs.includes(r.input)).map(r=>r.input));
      // All four signals are correlated. Average sends to avoid a gain jump.
      bus.sends.forEach((send,i)=>set(send,!muted && links.has(inputs[i]) ? 1/links.size : 0));
      const control=controls[bus.id];
      const level=control?.db ?? 0;
      const pan=control?.pan ?? 0;
      const off=control?.mute || (solo && !control?.solo) || !Number.isFinite(level) || level<=-60;
      set(bus.trim,off ? 0 : 10**(Math.min(0,level)/20));
      bus.pan.pan.setTargetAtTime(Number.isFinite(pan)?Math.max(-1,Math.min(1,pan/100)):0,ctx.currentTime,.004);
      set(bus.monitor, bus.id === monitor ? 1 : 0);
    }
  }
  function read(): Record<string,BusReading> {
    return Object.fromEntries(buses.map(({ id, meters }) => {
      let sum=0, peak=0;
      const [left,right] = meters.map(({analyser,buffer})=>{
        let squares=0,maximum=0;
        analyser.getFloatTimeDomainData(buffer);
        for(let i=0;i<buffer.length;i++){
          const x=buffer[i];
          squares+=x*x;
          maximum=Math.max(maximum,Math.abs(x));
        }
        sum+=squares;
        peak=Math.max(peak,maximum);
        return {value:db(Math.sqrt(squares/buffer.length)),peak:db(maximum)};
      });
      return [id,{left,right,value:db(Math.sqrt(sum/(meters.length*meters[0].buffer.length))),peak:db(peak)}];
    }));
  }
  return { source, configure, read };
}

export function createPlayerMixer(outputs: readonly string[], initial: Mix) {
  let config=initial;
  let context: AudioContext | undefined;
  let graph: ReturnType<typeof createGraph> | undefined;
  let attached: MediaElementAudioSourceNode | undefined;
  return {
    configure(next: Mix) {
      config=next;
      graph?.configure(next);
    },
    async connect(element: HTMLAudioElement) {
      const ctx=context??=new AudioContext();
      if(!graph){
        graph=createGraph(ctx,outputs);
        graph.configure(config);
      }
      if(attached?.mediaElement!==element){
        attached?.disconnect();
        attached=ctx.createMediaElementSource(element);
        attached.connect(graph.source);
      }
      if(ctx.state!=='running')await ctx.resume();
    },
    disconnect(element: HTMLAudioElement) {
      if(attached?.mediaElement===element){
        attached.disconnect();
        attached=undefined;
      }
    },
    read(): Record<string,BusReading> {
      return graph && attached && context?.state==='running' ? graph.read() : {};
    },
    destroy() {
      attached?.disconnect();
      attached=undefined;
      graph=undefined;
      void context?.close();
      context=undefined;
    }
  };
}
