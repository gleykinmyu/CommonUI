export type AlarmCondition = {
  key: string;
  label: string;
  priority: 'warning' | 'alarm';
  /** null means unknown. Do not infer recovery when a sample is missing. */
  active: boolean | null;
};
export type AlarmEvent = Omit<AlarmCondition,'active'> & {
  id: number;
  raised: number;
  cleared?: number;
  acknowledged?: number;
};

export function createAlarmLog(historyLimit = 100) {
  if (!Number.isSafeInteger(historyLimit) || historyLimit < 0) throw RangeError('Invalid history limit');
  let serial = 0;
  const active = new Map<string, AlarmEvent>();
  const pending = new Map<number, AlarmEvent>();
  const history: AlarmEvent[] = [];
  function finish(event: AlarmEvent) {
    if (event.cleared === undefined || event.acknowledged === undefined) return;
    pending.delete(event.id);
    history.unshift(event);
    if (history.length > historyLimit) history.pop();
  }
  return {
    update(conditions: readonly AlarmCondition[], at: number) {
      for (const {key,label,priority,active:state} of conditions) {
        if (state === null) continue;
        const current = active.get(key);
        if (state && !current) {
          const event = {key,label,priority,id:++serial,raised:at};
          active.set(key,event);
          pending.set(event.id,event);
        } else if (!state && current) {
          current.cleared = at;
          active.delete(key);
          finish(current);
        }
      }
    },
    acknowledge(id: number, at: number) {
      const event = pending.get(id);
      if (!event || event.acknowledged !== undefined) return false;
      event.acknowledged = at;
      finish(event);
      return true;
    },
    snapshot() {
      const rank = (e:AlarmEvent) => (e.cleared !== undefined ? 4 : 0) +
        (e.priority === 'warning' ? 2 : 0) + Number(e.acknowledged !== undefined);
      const open = Array.from(pending.values()).sort((a,b)=>rank(a)-rank(b)||b.id-a.id);
      return {open:open.map(e=>({...e})), history:history.map(e=>({...e}))};
    }
  };
}
