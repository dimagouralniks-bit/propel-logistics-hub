import { useState } from 'react';
import { Copy, Download, Plus, Trash2 } from 'lucide-react';
import { SUGGESTIONS } from './data2';
import { download, copyText, fmtDate } from './store';
import { Head } from './ui';

const PRI = [['must', 'Must have'], ['soon', 'Soon'], ['nice', 'Nice to have']];
const PRI_LABEL = Object.fromEntries(PRI);

export const allSuggestions = (state) => [...SUGGESTIONS, ...state.suggestions.custom.map((c) => ({ ...c, tag: 'Your idea' }))];

export function summaryText(state) {
  const sg = state.suggestions, list = allSuggestions(state);
  const picked = list.filter((i) => sg.picks[i.id]?.want);
  const lines = [`Propel Logistics Hub: my picks${sg.name ? ` (${sg.name})` : ''}`, `Date: ${fmtDate(new Date().toISOString())}`, ''];
  PRI.forEach(([k, label]) => {
    const g = picked.filter((i) => (sg.picks[i.id].priority || 'soon') === k);
    if (!g.length) return;
    lines.push(`${label.toUpperCase()} (${g.length})`);
    g.forEach((i) => { lines.push(`- ${i.title}`); if (sg.picks[i.id].comment?.trim()) lines.push(`    Comment: ${sg.picks[i.id].comment.trim()}`); });
    lines.push('');
  });
  if (!picked.length) lines.push('(No ideas ticked yet)', '');
  const other = list.filter((i) => !sg.picks[i.id]?.want && sg.picks[i.id]?.comment?.trim());
  if (other.length) { lines.push('COMMENTS ON OTHER IDEAS'); other.forEach((i) => lines.push(`- ${i.title}: ${sg.picks[i.id].comment.trim()}`)); lines.push(''); }
  if (sg.note.trim()) lines.push('OVERALL', sg.note.trim(), '');
  lines.push('(Sent from the Propel Logistics Hub preview. Example data only.)');
  return lines.join('\n');
}
const csvText = (state) => {
  const sg = state.suggestions;
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return ['idea,wanted,priority,comment', ...allSuggestions(state).map((i) => { const p = sg.picks[i.id] || {}; return [i.title, p.want ? 'yes' : 'no', p.want ? PRI_LABEL[p.priority || 'soon'] : '', p.comment || ''].map(q).join(','); })].join('\n');
};

export default function Suggestions({ state, update, notify }) {
  const sg = state.suggestions;
  const [filter, setFilter] = useState('all');
  const [draft, setDraft] = useState('');
  const list = allSuggestions(state);
  const pick = (id) => sg.picks[id] || { want: false, priority: '', comment: '' };
  const setPick = (id, patch) => update((s) => { s.suggestions.picks[id] = { ...{ want: false, priority: '', comment: '' }, ...s.suggestions.picks[id], ...patch }; });
  const picked = list.filter((i) => pick(i.id).want);
  const shown = list.filter((i) => filter === 'all' || (filter === 'picked' && pick(i.id).want) || (filter === 'open' && !pick(i.id).want) || (filter === 'comments' && pick(i.id).comment?.trim()));
  const addCustom = () => { const t = draft.trim(); if (!t) return; update((s) => { const id = `custom-${Date.now()}`; s.suggestions.custom.push({ id, title: t, desc: 'Added by you.' }); s.suggestions.picks[id] = { want: true, priority: 'soon', comment: '' }; }); setDraft(''); notify('Idea added and ticked'); };
  const copy = async () => notify((await copyText(summaryText(state))) ? 'Copied. Paste it into an email or message' : 'Could not copy. Use Download instead');
  return <>
    <Head kicker="YOUR SAY" title="Suggestions" sub="Tick what you want, say how urgent it is, and reply to any idea. Your picks are saved in this browser and you can copy or download them to send on." />
    <div className="filters card sg-top">
      <label className="sg-name">Your name<input value={sg.name} placeholder="e.g. Kane" onChange={(e) => update((s) => { s.suggestions.name = e.target.value; })} /></label>
      <div className="chips" style={{ margin: 0 }}>{[['all', 'All', list.length], ['picked', 'Picked', picked.length], ['open', 'Not picked', list.length - picked.length], ['comments', 'With comments', list.filter((i) => pick(i.id).comment?.trim()).length]].map(([id, label, n]) => <button key={id} className={`chip ${filter === id ? 'on' : ''}`} onClick={() => setFilter(id)}>{label} <span>{n}</span></button>)}</div>
    </div>
    <div className="sg-layout">
      <div className="sg-list">
        {shown.map((i) => { const p = pick(i.id); return <div className={`card sg ${p.want ? 'on' : ''}`} key={i.id}>
          <div className="sg-head">
            <label className="sg-tick"><input type="checkbox" aria-label={`I want ${i.title}`} checked={p.want} onChange={(e) => setPick(i.id, { want: e.target.checked, priority: e.target.checked ? (p.priority || 'soon') : p.priority })} /><span><b>{i.title}</b>{i.tag && <span className="badge b-soon">{i.tag}</span>}<div className="muted sm">{i.desc}</div></span></label>
            {i.id.startsWith('custom-') && <button className="icon-btn" aria-label={`Remove ${i.title}`} onClick={() => update((s) => { s.suggestions.custom = s.suggestions.custom.filter((c) => c.id !== i.id); delete s.suggestions.picks[i.id]; })}><Trash2 size={16} /></button>}
          </div>
          <div className="sg-pri" role="group" aria-label="Priority">{PRI.map(([k, label]) => <button key={k} className={`chip ${p.want && p.priority === k ? 'on' : ''}`} aria-pressed={p.want && p.priority === k} onClick={() => setPick(i.id, { want: true, priority: k })}>{label}</button>)}</div>
          <textarea rows={2} aria-label={`Your reply on ${i.title}`} placeholder="Your reply or comment (optional)" value={p.comment} onChange={(e) => setPick(i.id, { comment: e.target.value })} />
        </div>; })}
        {shown.length === 0 && <div className="card"><p className="muted">Nothing here yet.</p></div>}
        <div className="card sg-add"><b>Got your own idea?</b><div className="row2" style={{ marginTop: 8 }}><input className="pref-in" style={{ flex: 1 }} aria-label="Add your own idea" placeholder="e.g. Pallet photos on receiving" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addCustom()} /><button className="btn primary" onClick={addCustom} disabled={!draft.trim()}><Plus size={14} /> Add</button></div></div>
      </div>
      <aside className="card sg-sum" aria-label="Summary of your picks">
        <h3>My picks <span className="badge">{picked.length}</span></h3>
        {PRI.map(([k, label]) => { const g = picked.filter((i) => (pick(i.id).priority || 'soon') === k); return g.length ? <div key={k}><div className="sub" style={{ margin: '10px 0 4px' }}>{label} ({g.length})</div><ul className="sg-sum-list">{g.map((i) => <li key={i.id}>{i.title}</li>)}</ul></div> : null; })}
        {!picked.length && <p className="muted sm">Tick an idea to build your list.</p>}
        <label className="sg-note">Anything else?<textarea rows={3} placeholder="Overall comments" value={sg.note} onChange={(e) => update((s) => { s.suggestions.note = e.target.value; })} /></label>
        <div className="sg-btns">
          <button className="btn primary full" onClick={copy}><Copy size={14} /> Copy my picks</button>
          <button className="btn full" onClick={() => { download('propel-hub-my-picks.txt', summaryText(state)); notify('Downloaded .txt'); }}><Download size={14} /> Download (.txt)</button>
          <button className="btn full" onClick={() => { download('propel-hub-my-picks.csv', csvText(state), 'text/csv'); notify('Downloaded .csv'); }}><Download size={14} /> Download (.csv)</button>
          <button className="btn full" disabled={!picked.length && !sg.note && !list.some((i) => pick(i.id).comment)} onClick={() => { if (confirm('Clear all your picks and comments?')) update((s) => { s.suggestions.picks = {}; s.suggestions.note = ''; }); }}>Clear all</button>
        </div>
        <p className="muted sm">This is a static preview: nothing is sent anywhere. Copy or download your picks and send them on.</p>
      </aside>
    </div>
  </>;
}
