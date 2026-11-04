import { INTEGRATIONS } from './data2';
import { now } from './store';

const nextMsg = (s) => { const n = s.portal.nextMsg; s.portal.nextMsg = n + 1; return `m${n}`; };
export const postMessage = (s, cid, msg) => { (s.portal.messages[cid] ||= []).push({ id: nextMsg(s), at: now(), readAt: null, ...msg }); };
export const connectedOf = (s, group) => INTEGRATIONS.filter((i) => i.group === group && s.integrations[i.id]?.on);
export const logInteg = (s, integ, text) => { s.integrationLog.unshift({ at: now(), integ, text }); s.integrationLog = s.integrationLog.slice(0, 30); };

// Called inside update() when an order is marked shipped.
export function onShipped(s, o) {
  const units = o.lines.reduce((a, l) => a + l.qty, 0);
  const courier = INTEGRATIONS.find((i) => i.group === 'shipping' && i.carrier === o.carrier && s.integrations[i.id]?.on);
  if (courier) logInteg(s, courier.id, `Label booked for ${o.id}, tracking ${o.tracking} (example)`);
  if (s.prefs.notifyShip) postMessage(s, o.client, { thread: o.id, from: 'warehouse', text: `Order ${o.id} has shipped with ${o.carrier}${o.tracking ? `, tracking ${o.tracking}` : ''}.` });
  if (s.prefs.autoInvoice) {
    const no = `INV-${s.portal.nextDoc}`; s.portal.nextDoc += 1;
    const accts = connectedOf(s, 'accounting');
    s.portal.documents.push({ id: no, client: o.client, kind: 'invoice', no, desc: `Dispatch charges, ${o.id} (${units} unit${units === 1 ? '' : 's'})`, date: now(), amount: Math.round((9.5 + 1.8 * units) * 100) / 100, status: 'due', via: accts.map((a) => a.name).join(', ') });
    accts.forEach((a) => { logInteg(s, a.id, `Invoice ${no} for ${o.id} pushed to ${a.name} (example)`); s.integrations[a.id].lastSync = now(); });
  }
}
// Called inside update() when an inbound delivery is put away.
export function onPutaway(s, a) {
  if (s.prefs.notifyReceive) postMessage(s, a.client, { thread: a.id, from: 'warehouse', text: `${a.id} is put away. ${a.lines.map((l) => `${l.qty}× ${l.sku}`).join(', ')} now on the shelf and available to order.` });
}
