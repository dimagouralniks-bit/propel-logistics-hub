import { useEffect, useState, useCallback } from 'react';
import { seed } from './data';
const KEY = 'propel-hub-demo-v1';
const migrate = (s) => {
  const base = seed();
  const out = { ...base, ...s };
  out.modules = base.modules.map((m) => { const o = (s.modules || []).find((x) => x.id === m.id); return o && o.built === m.built ? { ...m, on: o.on } : m; });
  return out;
};
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.items) return migrate(s); } catch {} return seed(); };
export function useStore() {
  const [state, setState] = useState(load);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(state)); }, [state]);
  const update = useCallback((fn) => setState((s) => { const n = JSON.parse(JSON.stringify(s)); fn(n); return n; }), []);
  const reset = () => setState(seed());
  return [state, update, reset];
}
export const now = () => new Date().toISOString();
export const isToday = (iso) => new Date(iso).toDateString() === new Date().toDateString();
export const totalQty = (item) => item.stock.reduce((a, b) => a + b.qty, 0);
export const fmtMoney = (n) => n.toLocaleString('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 });
export const fmtTime = (iso) => new Date(iso).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export const isLow = (item) => totalQty(item) <= item.reorder && !(item.newSku && totalQty(item) === 0);
export const uid = (state, key) => { const n = state.portal[key]; state.portal[key] = n + 1; return n; };
export const download = (name, text, type = 'text/plain') => {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 500);
};
export const copyText = async (text) => {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  try { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } catch { return false; }
};
export const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
export const money2 = (n) => n.toLocaleString('en-AU', { style: 'currency', currency: 'AUD' });
