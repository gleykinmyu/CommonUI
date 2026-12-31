export type TrendPoint = { time: number; value: number | null };
export type TrendLimit = { value: number; priority: 'warning' | 'alarm' };

export function trendPath(points: readonly TrendPoint[], from: number, to: number, min: number, max: number, maxGap=Infinity) {
  if (!(max>min && to>from)) return '';
  let previous = -Infinity;
  let path = '';
  for (const {time,value} of points) {
    if (value === null || !Number.isFinite(value) || !Number.isFinite(time)) {
      previous = -Infinity;
      continue;
    }
    const x = (time-from)/(to-from)*600;
    const y = (max-Math.max(min,Math.min(max,value)))/(max-min)*160;
    const start = previous === -Infinity || time-previous>maxGap;
    path += (start?'M':'L')+x.toFixed(2)+' '+y.toFixed(2)+(start?'l0 0':'');
    previous=time;
  }
  return path;
}
