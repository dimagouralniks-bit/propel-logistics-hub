import { useState } from 'react';
import { Users, MessageSquare, Inbox, Rocket, Check, Eye, BellRing } from 'lucide-react';
import { CLIENTS } from './data';
import { CHANNELS } from './data2';
import { now, fmtTime } from './store';
import { postMessage } from './hooks';
import { Head } from './ui';
import { Messages, stepDone, progressOf, unreadFor, openRequestsOf, allUnreadStaff, advanceRequest, REQ_NEXT, ReqBadge, WIZ } from './Portal';

export default function ClientHub({ state, update, notify }) {
  const [sel, setSel] = useState(null);
  const [tab, setTab] = useState('messages');
  const [thread, setThread] = useState('general');
  const inProg = CLIENTS.filter((c) => !state.portal.clients[c.id].onboarding.finished).length;
  const reqs = CLIENTS.reduce((a, c) => a + openRequestsOf(state, c.id).length, 0);
  const open = (id, t = 'messages') => { setSel(id); setTab(t); setThread('general'); window.scrollTo?.(0, 0); };
  const viewAs = (id) => { update((s) => { s.portal.session = id; }); window.location.hash = '#/portal'; };
  const c = sel && CLIENTS.find((x) => x.id === sel);
  return <>
    <Head kicker="CLIENT PORTAL · STAFF VIEW" title="Client hub" sub="Every stock-owning client in one place: onboarding progress, unread messages and requests.">
      <a className="btn big" href="#/portal"><Eye size={18} /> Preview the client portal</a>
    </Head>
    <div className="kpis" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
      <div className="kpi"><div className="kpi-label"><Users size={14} /> Clients</div><div className="kpi-val">{CLIENTS.length}</div><div className="muted sm">holding stock or onboarding</div></div>
      <div className={`kpi ${inProg ? 'accent' : ''}`}><div className="kpi-label"><Rocket size={14} /> Onboarding</div><div className="kpi-val">{inProg}</div><div className="muted sm">still being set up</div></div>
      <div className={`kpi ${allUnreadStaff(state) ? 'warn' : ''}`}><div className="kpi-label"><MessageSquare size={14} /> Unread</div><div className="kpi-val">{allUnreadStaff(state)}</div><div className="muted sm">messages from clients</div></div>
      <div className="kpi"><div className="kpi-label"><Inbox size={14} /> Open requests</div><div className="kpi-val">{reqs}</div><div className="muted sm">inbound, stocktake, returns</div></div>
    </div>
    <div className="card table-card"><table className="inv"><thead><tr><th>Client</th><th>Sells through</th><th>Onboarding</th><th>Unread</th><th>Requests</th><th></th></tr></thead><tbody>
      {CLIENTS.map((x) => { const ob = state.portal.clients[x.id].onboarding; const p = progressOf(state, x.id); const un = unreadFor(state, x.id, 'staff'); const rq = openRequestsOf(state, x.id).length;
        return <tr key={x.id} className={sel === x.id ? 'sel' : ''}>
          <td data-l="Client"><b style={{ borderLeft: `4px solid ${x.colour}`, paddingLeft: 8 }}>{x.name.replace(' (demo)', '')}</b><div className="muted sm" style={{ paddingLeft: 12 }}>{state.items.filter((i) => i.client === x.id).length} SKUs · {state.orders.filter((o) => o.client === x.id && o.status !== 'delivered').length} open orders</div></td>
          <td data-l="Sells through" className="sm">{ob.channels.length ? ob.channels.map((id) => CHANNELS.find((ch) => ch.id === id).name).join(', ') : <span className="muted">Not chosen yet</span>}</td>
          <td data-l="Onboarding"><div className="prog"><i style={{ width: `${(p / 6) * 100}%` }} /></div><div className="sm">{ob.finished ? <span className="badge b-ok" style={{ marginLeft: 0 }}>Complete</span> : <><b>{p} of 6</b> · next: {WIZ[stepDone(state, x.id).findIndex((d) => !d)]}</>}</div></td>
          <td data-l="Unread">{un ? <span className="unread">{un}</span> : <span className="muted">—</span>}</td>
          <td data-l="Requests" className="num">{rq || '—'}</td>
          <td className="row-act"><button className="btn" onClick={() => open(x.id)}>Open</button><button className="btn" onClick={() => viewAs(x.id)}>View as client</button></td>
        </tr>; })}
    </tbody></table></div>
    {c && <div className="card hub-detail">
      <div className="hub-head"><h2 style={{ borderLeft: `4px solid ${c.colour}`, paddingLeft: 10 }}>{c.name.replace(' (demo)', '')}</h2><button className="btn" onClick={() => setSel(null)}>Close</button></div>
      <div className="chips tabs" role="tablist" style={{ marginTop: 12 }}>{[['messages', 'Messages', unreadFor(state, c.id, 'staff')], ['requests', 'Requests', openRequestsOf(state, c.id).length], ['onboarding', 'Onboarding', `${progressOf(state, c.id)}/6`]].map(([id, label, n]) => <button key={id} role="tab" aria-selected={tab === id} className={`chip ${tab === id ? 'on' : ''}`} onClick={() => setTab(id)}>{label}{n ? <span>{n}</span> : null}</button>)}</div>
      {tab === 'messages' && <Messages state={state} update={update} cid={c.id} side="staff" thread={thread} setThread={setThread} />}
      {tab === 'requests' && <div className="table-card"><table className="inv"><thead><tr><th>Request</th><th>Details</th><th>Sent</th><th>Status</th><th></th></tr></thead><tbody>
        {[...(state.portal.requests[c.id] || [])].reverse().map((r) => <tr key={r.id}><td data-l="Request"><b>{r.title}</b><div className="muted sm">{r.id}{r.ref ? ` → ${r.ref}` : ''}</div></td><td data-l="Details" className="sm">{r.note}{r.when && <div className="muted">Scheduled {fmtTime(r.when)}</div>}</td><td data-l="Sent" className="sm">{fmtTime(r.at)}</td><td data-l="Status"><ReqBadge s={r.status} /></td><td className="row-act">{REQ_NEXT[r.status] && <button className="btn primary" onClick={() => advanceRequest(update, notify, c.id, r)}>{REQ_NEXT[r.status]}</button>}</td></tr>)}
      </tbody></table>{!(state.portal.requests[c.id] || []).length && <p className="muted pad">No requests from this client.</p>}<p className="muted sm pad">Approving an inbound booking creates the delivery in Receiving.</p></div>}
      {tab === 'onboarding' && <HubOnboarding state={state} update={update} notify={notify} cid={c.id} viewAs={viewAs} />}
    </div>}
  </>;
}

function HubOnboarding({ state, update, notify, cid, viewAs }) {
  const ob = state.portal.clients[cid].onboarding;
  const done = stepDone(state, cid);
  const nextIdx = done.findIndex((d) => !d);
  const remind = () => { update((s) => { postMessage(s, cid, { thread: 'general', from: 'kane', to: 'client', text: `Quick nudge: the next step in your setup is “${WIZ[nextIdx]}”. It only takes a couple of minutes in the portal under Setup.` }); }); notify('Reminder posted in their messages'); };
  return <div className="hub-ob">
    <ul className="checklist">{WIZ.map((w, i) => <li key={w} className={done[i] ? 'ok' : ''}><span className="dot">{done[i] ? <Check size={12} /> : ''}</span><span>{w}</span></li>)}</ul>
    <div className="sub">Channels</div>
    {ob.channels.length === 0 ? <p className="muted sm">None chosen yet.</p> : <ul className="sync-list">{ob.channels.map((id) => { const ch = CHANNELS.find((x) => x.id === id); const cn = ob.conns[id]; return <li key={id}><Check size={12} /> <b>{ch.name}</b> {ch.manual ? ': manual, no connection needed' : cn?.on ? `: connected as ${cn.account}, last sync ${fmtTime(cn.lastSync)}` : ': not connected yet'}</li>; })}</ul>}
    <div className="row-btns" style={{ marginTop: 12 }}>{nextIdx >= 0 && <button className="btn primary" onClick={remind}><BellRing size={14} /> Send a reminder</button>}<button className="btn" onClick={() => viewAs(cid)}><Eye size={14} /> View as this client</button></div>
  </div>;
}
