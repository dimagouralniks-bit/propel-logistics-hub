import { useEffect, useMemo, useRef, useState } from 'react';
import { LogIn, LogOut, Package, Boxes, MessageSquare, Inbox, FileText, Rocket, Check, CheckCheck, Send, Download, Plus, ChevronRight, ChevronLeft, AlertTriangle, ArrowDownToLine, Truck, Home, RotateCcw } from 'lucide-react';
import { CLIENTS, WAREHOUSES, CARRIERS } from './data';
import { CHANNELS, INTEGRATIONS, sampleCsv, channelSampleItems } from './data2';
import { now, fmtTime, fmtDate, totalQty, isLow, money2, download, uid } from './store';
import { postMessage, logInteg } from './hooks';
import { Head, Modal, Steps, Badge, ConnectionCard, ORDER_STEPS, ORDER_LABEL, ASN_STEPS, ASN_LABEL } from './ui';

const client = (id) => CLIENTS.find((c) => c.id === id);
export const WIZ = ['Business', 'Sales channels', 'Connect', 'Import SKUs', 'Delivery', 'Done'];
const isManual = (id) => !!CHANNELS.find((c) => c.id === id)?.manual;

/* ---------- shared helpers (also used by the staff Client hub) ---------- */
export function stepDone(state, cid) {
  const o = state.portal.clients[cid].onboarding;
  return [o.business.saved, o.channels.length > 0, o.channels.length > 0 && o.channels.every((c) => isManual(c) || o.conns[c]?.on), o.imported.done, o.delivery.saved, o.finished];
}
export const progressOf = (state, cid) => stepDone(state, cid).filter(Boolean).length;
export const unreadFor = (state, cid, side) => (state.portal.messages[cid] || []).filter((m) => !m.readAt && (side === 'staff' ? m.from === 'client' : m.from !== 'client')).length;
export const openRequestsOf = (state, cid) => (state.portal.requests[cid] || []).filter((r) => !['done', 'declined'].includes(r.status));
export const allUnreadStaff = (state) => CLIENTS.reduce((a, c) => a + unreadFor(state, c.id, 'staff'), 0);

export function stockRows(state, cid) {
  return state.items.filter((i) => i.client === cid).map((i) => {
    const onHand = totalQty(i);
    const reserved = state.orders.filter((o) => o.client === cid && o.status === 'new').flatMap((o) => o.lines).filter((l) => l.sku === i.sku).reduce((a, l) => a + l.qty, 0);
    const inbound = state.inbound.filter((a) => a.client === cid && a.status !== 'putaway').flatMap((a) => a.lines).filter((l) => l.sku === i.sku).reduce((a, l) => a + l.qty, 0);
    return { ...i, onHand, reserved, available: Math.max(0, onHand - reserved), inbound, low: isLow(i) };
  });
}
const stockCsv = (rows) => ['sku,name,on_hand,reserved,available,inbound,low_stock', ...rows.map((r) => [r.sku, `"${r.name}"`, r.onHand, r.reserved, r.available, r.inbound, r.low ? 'yes' : 'no'].join(','))].join('\n');

export function advanceRequest(update, notify, cid, req) {
  update((s) => {
    const r = s.portal.requests[cid].find((x) => x.id === req.id);
    const nxt = { requested: 'approved', approved: 'scheduled', scheduled: 'done' }[r.status];
    if (!nxt) return;
    r.status = nxt;
    if (nxt === 'approved' && r.type === 'inbound' && r.detail && !r.ref) {
      const id = `ASN-${s.nextAsn}`; s.nextAsn++;
      s.inbound.push({ id, client: cid, supplier: r.detail.supplier || 'Client supplier', wh: 'WH-A', eta: r.detail.eta, lines: [{ sku: r.detail.sku, qty: r.detail.qty, bin: '' }], status: 'expected', timeline: [{ status: 'expected', at: now() }] });
      r.ref = id;
      postMessage(s, cid, { thread: id, from: 'kane', text: `Your inbound booking is approved as ${id}. We’ll see it in Receiving.` });
    }
    if (nxt === 'scheduled' && !r.when) r.when = new Date(Date.now() + 2 * 864e5).toISOString();
  });
  notify(`Request ${{ requested: 'approved', approved: 'scheduled', scheduled: 'marked done' }[req.status]}`);
}
export const REQ_NEXT = { requested: 'Approve', approved: 'Schedule', scheduled: 'Mark done' };
export const REQ_LABEL = { requested: 'Requested', approved: 'Approved', scheduled: 'Scheduled', done: 'Done', declined: 'Declined' };
const reqClass = { requested: 'expected', approved: 'arrived', scheduled: 'checked', done: 'delivered' };
export const ReqBadge = ({ s }) => <span className={`badge b-${reqClass[s] || 'soon'}`}>{REQ_LABEL[s] || s}</span>;

/* ---------- Messages (client and staff side) ---------- */
export function Messages({ state, update, cid, side, thread, setThread }) {
  const msgs = state.portal.messages[cid] || [];
  const threads = useMemo(() => {
    const ids = ['general', ...state.orders.filter((o) => o.client === cid).map((o) => o.id), ...state.inbound.filter((a) => a.client === cid).map((a) => a.id)];
    msgs.forEach((m) => { if (!ids.includes(m.thread)) ids.push(m.thread); });
    return ids;
  }, [state.orders, state.inbound, msgs, cid]);
  const [text, setText] = useState('');
  const [to, setTo] = useState('both');
  const [as, setAs] = useState('kane');
  const endRef = useRef();
  const mine = (m) => (side === 'staff' ? m.from !== 'client' : m.from === 'client');
  const inThread = msgs.filter((m) => m.thread === thread).sort((a, b) => a.at.localeCompare(b.at));
  const unreadHere = inThread.filter((m) => !mine(m) && !m.readAt).length;
  useEffect(() => { if (unreadHere) update((s) => { (s.portal.messages[cid] || []).forEach((m) => { if (m.thread === thread && !m.readAt && (side === 'staff' ? m.from === 'client' : m.from !== 'client')) m.readAt = now(); }); }); }, [thread, unreadHere, cid, side, update]);
  useEffect(() => { endRef.current?.scrollIntoView?.({ block: 'nearest' }); }, [inThread.length, thread]);
  const send = () => { const t = text.trim(); if (!t) return; update((s) => postMessage(s, cid, { thread, from: side === 'staff' ? as : 'client', to: side === 'staff' ? 'client' : to, text: t })); setText(''); };
  const who = (m) => m.from === 'client' ? (state.portal.clients[cid].onboarding.business.contactName || 'Client') : m.from === 'kane' ? 'Kane' : 'Warehouse team';
  const title = (t) => t === 'general' ? 'General' : t;
  const sub = (t) => { if (t === 'general') return 'Anything not about one order'; const o = state.orders.find((x) => x.id === t); if (o) return `Order · ${ORDER_LABEL[o.status]}`; const a = state.inbound.find((x) => x.id === t); return a ? `Delivery · ${ASN_LABEL[a.status]}` : ''; };
  return <div className="msgs card">
    <div className="msg-threads" role="tablist" aria-label="Conversations">{threads.map((t) => { const last = [...msgs].filter((m) => m.thread === t).sort((a, b) => b.at.localeCompare(a.at))[0]; const un = msgs.filter((m) => m.thread === t && !m.readAt && !mine(m)).length;
      return <button key={t} role="tab" aria-selected={thread === t} className={`msg-th ${thread === t ? 'on' : ''}`} onClick={() => setThread(t)}><div className="msg-th-top"><b>{title(t)}</b>{un > 0 && <span className="unread" aria-label={`${un} unread`}>{un}</span>}</div><div className="muted sm">{sub(t)}</div><div className="sm msg-snip">{last ? last.text : 'No messages yet'}</div></button>; })}</div>
    <div className="msg-pane">
      <div className="msg-head"><b>{title(thread)}</b> <span className="muted sm">{sub(thread)}</span></div>
      <div className="msg-list" aria-live="polite">{inThread.length === 0 && <p className="muted sm" style={{ margin: 'auto' }}>No messages in this conversation yet. Say hello below.</p>}
        {inThread.map((m) => <div key={m.id} className={`bubble ${mine(m) ? 'me' : 'them'}`}><div className="bubble-who">{who(m)}{m.from === 'warehouse' && <span className="badge">Warehouse</span>}{m.from === 'kane' && <span className="badge">Propel</span>} <span className="muted">· {fmtTime(m.at)}</span></div><div>{m.text}</div>{mine(m) && <div className="read">{m.readAt ? <><CheckCheck size={12} /> Seen {fmtTime(m.readAt)}</> : <><Check size={12} /> Delivered</>}</div>}</div>)}<div ref={endRef} /></div>
      <div className="msg-compose">
        {side === 'client' ? <label className="sm muted">To <select value={to} onChange={(e) => setTo(e.target.value)} aria-label="Send to"><option value="both">Kane and the warehouse team</option><option value="kane">Kane</option><option value="warehouse">Warehouse team</option></select></label>
          : <label className="sm muted">Reply as <select value={as} onChange={(e) => setAs(e.target.value)} aria-label="Reply as"><option value="kane">Kane</option><option value="warehouse">Warehouse team</option></select></label>}
        <div className="row2"><textarea rows={2} aria-label="Message" placeholder={thread === 'general' ? 'Write a message…' : `Write a message about ${thread}…`} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send(); }} /><button className="btn primary" onClick={send} disabled={!text.trim()}><Send size={15} /> Send</button></div>
      </div>
    </div>
  </div>;
}

/* ---------- Portal entry ---------- */
export default function Portal(props) {
  const cid = props.state.portal.session;
  if (!cid) return <Login {...props} />;
  return <ClientPortal key={cid} {...props} cid={cid} />;
}

function Login({ state, update, notify }) {
  const [pick, setPick] = useState('C1');
  const c = client(pick);
  const enter = (id) => { update((s) => { s.portal.session = id; }); notify(`Signed in as ${client(id).name.replace(' (demo)', '')}`); };
  return <>
    <Head kicker="FOR YOUR CLIENTS" title="Client portal" sub="What a stock-owning client sees when they sign in: their stock, orders, messages, requests and invoices. Pick a client to preview it." />
    <div className="login-grid">
      <form className="card login" onSubmit={(e) => { e.preventDefault(); enter(pick); }}>
        <div className="brand-dark"><span className="mark">P</span><span>Propel<small>Client portal</small></span></div>
        <h3 style={{ marginTop: 18 }}>Sign in</h3>
        <label className="lbl">Client<select value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Client">{CLIENTS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label className="lbl">Email<input value={c.contact} readOnly /></label>
        <label className="lbl">Password<input type="password" value="demo-no-password" readOnly /></label>
        <button className="btn primary big full" type="submit"><LogIn size={16} /> Sign in as {c.name.replace(' (demo)', '')}</button>
        <p className="muted sm">Preview only: no password is needed and nothing is stored outside this browser.</p>
      </form>
      <div>
        <div className="sub" style={{ marginTop: 0 }}>Or jump straight in</div>
        <div className="cards">{CLIENTS.map((x) => { const o = state.portal.clients[x.id].onboarding; const un = unreadFor(state, x.id, 'client');
          return <button key={x.id} className="card client pick" style={{ borderTop: `4px solid ${x.colour}` }} onClick={() => enter(x.id)}><b>{x.name}</b><div className="muted sm">{o.finished ? 'Onboarding complete' : `Onboarding ${progressOf(state, x.id)} of 6`}{un ? ` · ${un} unread` : ''}</div></button>; })}</div>
        <p className="muted sm">Kane's team uses the <a href="#/client-hub"><u>Client hub</u></a> to see all clients, messages and requests in one place.</p>
      </div>
    </div>
  </>;
}

const TABS = [['overview', 'Overview', Home], ['stock', 'My stock', Boxes], ['orders', 'Orders & deliveries', Truck], ['messages', 'Messages', MessageSquare], ['requests', 'Requests', Inbox], ['documents', 'Documents', FileText], ['onboarding', 'Setup', Rocket]];

function ClientPortal(props) {
  const { state, update, notify, cid } = props;
  const c = client(cid);
  const [tab, setTab] = useState(() => (state.portal.clients[cid].onboarding.finished ? 'overview' : 'overview'));
  const [thread, setThread] = useState('general');
  const un = unreadFor(state, cid, 'client');
  const o = state.portal.clients[cid].onboarding;
  const openMsg = (t) => { setThread(t); setTab('messages'); };
  return <>
    <div className="portal-bar" style={{ borderTopColor: c.colour }}>
      <div><div className="kicker" style={{ color: c.colour }}>CLIENT PORTAL · PREVIEW</div><h1 style={{ margin: '2px 0' }}>{c.name.replace(' (demo)', '')}</h1><div className="muted sm">Signed in as {o.business.contactName || 'your team'} · stock held by Propel Logistics</div></div>
      <div className="head-actions">
        <label className="sm muted">Switch client <select value={cid} aria-label="Switch client" onChange={(e) => update((s) => { s.portal.session = e.target.value; })}>{CLIENTS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <button className="btn" onClick={() => update((s) => { s.portal.session = null; })}><LogOut size={14} /> Sign out</button>
      </div>
    </div>
    <div className="chips tabs portal-tabs" role="tablist">{TABS.map(([id, label, Icon]) => <button key={id} role="tab" aria-selected={tab === id} className={`chip ${tab === id ? 'on' : ''}`} onClick={() => setTab(id)}><Icon size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />{label}{id === 'messages' && un > 0 && <span className="unread">{un}</span>}{id === 'onboarding' && <span>{o.finished ? 'Done' : `${progressOf(state, cid)}/6`}</span>}</button>)}</div>
    {tab === 'overview' && <Overview {...props} setTab={setTab} openMsg={openMsg} />}
    {tab === 'stock' && <Stock {...props} />}
    {tab === 'orders' && <OrdersDeliveries {...props} openMsg={openMsg} />}
    {tab === 'messages' && <Messages state={state} update={update} cid={cid} side="client" thread={thread} setThread={setThread} />}
    {tab === 'requests' && <Requests {...props} />}
    {tab === 'documents' && <Documents {...props} />}
    {tab === 'onboarding' && <Onboarding {...props} />}
  </>;
}

function Overview({ state, cid, setTab, openMsg }) {
  const rows = stockRows(state, cid);
  const orders = state.orders.filter((o) => o.client === cid);
  const asns = state.inbound.filter((a) => a.client === cid);
  const openO = orders.filter((o) => o.status !== 'delivered');
  const openA = asns.filter((a) => a.status !== 'putaway');
  const o = state.portal.clients[cid].onboarding;
  const un = unreadFor(state, cid, 'client');
  const units = rows.reduce((a, r) => a + r.onHand, 0);
  return <>
    {!o.finished && <div className="card note" style={{ marginTop: 0 }}><b>Finish setting up, {progressOf(state, cid)} of 6 steps done.</b> Connect your sales channel and import your SKUs so we can start receiving your stock. <button className="btn primary" style={{ marginLeft: 8 }} onClick={() => setTab('onboarding')}><Rocket size={14} /> Continue setup</button></div>}
    <div className="kpis">
      <div className="kpi"><div className="kpi-label"><Package size={14} /> SKUs</div><div className="kpi-val">{rows.length}</div><div className="muted sm">{units.toLocaleString('en-AU')} units on hand</div></div>
      <div className="kpi"><div className="kpi-label">Available to sell</div><div className="kpi-val">{rows.reduce((a, r) => a + r.available, 0).toLocaleString('en-AU')}</div><div className="muted sm">{rows.reduce((a, r) => a + r.reserved, 0)} reserved for orders</div></div>
      <div className="kpi"><div className="kpi-label"><ArrowDownToLine size={14} /> Inbound</div><div className="kpi-val">{rows.reduce((a, r) => a + r.inbound, 0).toLocaleString('en-AU')}</div><div className="muted sm">{openA.length} open deliver{openA.length === 1 ? 'y' : 'ies'}</div></div>
      <div className={`kpi ${rows.some((r) => r.low) ? 'warn' : ''}`}><div className="kpi-label"><AlertTriangle size={14} /> Low stock</div><div className="kpi-val">{rows.filter((r) => r.low).length}</div><div className="muted sm">SKUs at or below reorder</div></div>
      <button className={`kpi ${un ? 'accent' : ''} kpi-btn`} onClick={() => setTab('messages')}><div className="kpi-label"><MessageSquare size={14} /> Unread</div><div className="kpi-val">{un}</div><div className="muted sm">messages from the team</div></button>
    </div>
    <div className="grid2">
      <div className="card"><h3>Orders in progress</h3>{openO.length === 0 ? <p className="muted">No open orders.</p> : <ul className="feed">{openO.map((x) => <li key={x.id}><div style={{ flex: 1 }}><b>{x.id}</b> <Badge s={x.status} /><div className="muted sm">{x.customer}</div></div><button className="btn" onClick={() => openMsg(x.id)}>Message</button></li>)}</ul>}</div>
      <div className="card"><h3>Deliveries coming in</h3>{openA.length === 0 ? <p className="muted">Nothing due. Book one in Requests.</p> : <ul className="feed">{openA.map((a) => <li key={a.id}><div style={{ flex: 1 }}><b>{a.id}</b> <Badge s={a.status} /><div className="muted sm">{a.lines.map((l) => `${l.qty}× ${l.sku}`).join(', ')} · ETA {fmtTime(a.eta)}</div></div><button className="btn" onClick={() => openMsg(a.id)}>Message</button></li>)}</ul>}<button className="btn" onClick={() => setTab('requests')}><Plus size={14} /> Book an inbound delivery</button></div>
    </div>
  </>;
}

function Stock({ state, cid, notify }) {
  const rows = stockRows(state, cid);
  const [q, setQ] = useState('');
  const shown = rows.filter((r) => !q || (r.sku + r.name).toLowerCase().includes(q.toLowerCase()));
  return <>
    <div className="filters card"><input className="pref-in" style={{ flex: 1, minWidth: 200 }} placeholder="Search your SKUs…" aria-label="Search your SKUs" value={q} onChange={(e) => setQ(e.target.value)} /><span className="muted sm">Live from the warehouse · updated {fmtTime(now())}</span><button className="btn" onClick={() => { download(`${cid}-stock-report-example.csv`, stockCsv(rows), 'text/csv'); notify('Stock report downloaded'); }}><Download size={14} /> Stock report (CSV)</button></div>
    <div className="card table-card"><table className="inv"><thead><tr><th>SKU / item</th><th>Where</th><th>On hand</th><th>Reserved</th><th>Available</th><th>Inbound</th><th>Status</th></tr></thead><tbody>
      {shown.map((r) => <tr key={r.sku}><td data-l="Item"><b>{r.sku}</b><div className="muted sm">{r.name}</div></td><td data-l="Where" className="sm">{[...new Set(r.stock.map((s) => s.wh))].join(', ')}</td><td data-l="On hand" className="num"><b>{r.onHand.toLocaleString('en-AU')}</b></td><td data-l="Reserved" className="num">{r.reserved}</td><td data-l="Available" className="num">{r.available.toLocaleString('en-AU')}</td><td data-l="Inbound" className="num">{r.inbound || '—'}</td><td data-l="Status">{r.low ? <span className="badge b-low">Low stock</span> : r.newSku && r.onHand === 0 ? <span className="badge b-soon">Awaiting first delivery</span> : <span className="badge b-ok">OK</span>}</td></tr>)}
    </tbody></table>{shown.length === 0 && <p className="muted pad">{rows.length === 0 ? 'No SKUs yet. Import them in Setup.' : 'No SKUs match.'}</p>}</div>
    <p className="muted sm">Reserved = on orders not yet picked. Stock leaves the shelf when an order is picked.</p>
  </>;
}

function OrdersDeliveries({ state, cid, openMsg }) {
  const [open, setOpen] = useState(null);
  const orders = [...state.orders].filter((o) => o.client === cid).reverse();
  const asns = state.inbound.filter((a) => a.client === cid);
  return <>
    <div className="sub" style={{ marginTop: 0 }}>Outbound orders</div>
    <div className="cards">{orders.map((o) => <div className="card op" key={o.id}>
      <div className="op-top"><div><b className="op-id">{o.id}</b> <Badge s={o.status} /><div className="muted sm">{o.customer}</div></div><div className="sm right">{o.carrier}<div className="muted mono">{o.tracking || 'Tracking when shipped'}</div></div></div>
      <Steps steps={ORDER_STEPS} labels={ORDER_LABEL} current={o.status} />
      <ul className="lines">{o.lines.map((l, k) => <li key={k}><b>{l.qty}×</b> {l.sku}</li>)}</ul>
      {open === o.id && <ol className="timeline">{o.timeline.map((t, k) => <li key={k}><b>{ORDER_LABEL[t.status]}</b> <span className="muted sm">{fmtTime(t.at)}</span></li>)}</ol>}
      <div className="row-btns"><button className="btn" onClick={() => setOpen(open === o.id ? null : o.id)}>{open === o.id ? 'Hide' : 'Show'} timeline</button><button className="btn" onClick={() => openMsg(o.id)}><MessageSquare size={14} /> Message about this</button></div>
    </div>)}{orders.length === 0 && <div className="card"><p className="muted">No orders yet.</p></div>}</div>
    <div className="sub">Inbound deliveries (ASN)</div>
    <div className="cards">{asns.map((a) => <div className="card op" key={a.id}>
      <div className="op-top"><div><b className="op-id">{a.id}</b> <Badge s={a.status} /><div className="muted sm">{a.supplier}</div></div><div className="sm right">ETA {fmtTime(a.eta)}<div className="muted">{WAREHOUSES.find((w) => w.id === a.wh)?.short}</div></div></div>
      <Steps steps={ASN_STEPS} labels={ASN_LABEL} current={a.status} />
      <ul className="lines">{a.lines.map((l, k) => <li key={k}><b>{l.qty}×</b> {l.sku}</li>)}</ul>
      {open === a.id && <ol className="timeline">{a.timeline.map((t, k) => <li key={k}><b>{ASN_LABEL[t.status]}</b> <span className="muted sm">{fmtTime(t.at)}</span></li>)}</ol>}
      <div className="row-btns"><button className="btn" onClick={() => setOpen(open === a.id ? null : a.id)}>{open === a.id ? 'Hide' : 'Show'} timeline</button><button className="btn" onClick={() => openMsg(a.id)}><MessageSquare size={14} /> Message about this</button></div>
    </div>)}{asns.length === 0 && <div className="card"><p className="muted">No deliveries booked yet.</p></div>}</div>
  </>;
}

const REQ_TYPES = [['inbound', 'Book an inbound delivery'], ['stocktake', 'Stocktake'], ['return', 'Returns'], ['other', 'Something else']];
function Requests({ state, update, notify, cid }) {
  const [form, setForm] = useState(null);
  const list = [...(state.portal.requests[cid] || [])].reverse();
  return <>
    <div className="card"><h3>New request</h3><div className="row-btns">{REQ_TYPES.map(([k, label]) => <button key={k} className="btn" onClick={() => setForm(k)}><Plus size={14} /> {label}</button>)}</div></div>
    <div className="card table-card"><table className="inv"><thead><tr><th>Request</th><th>Details</th><th>Sent</th><th>Status</th></tr></thead><tbody>
      {list.map((r) => <tr key={r.id}><td data-l="Request"><b>{r.title}</b><div className="muted sm">{r.id}{r.ref ? ` → ${r.ref}` : ''}</div></td><td data-l="Details" className="sm">{r.note}{r.when && <div className="muted">Scheduled {fmtTime(r.when)}</div>}</td><td data-l="Sent" className="sm">{fmtTime(r.at)}</td><td data-l="Status"><ReqBadge s={r.status} /></td></tr>)}
    </tbody></table>{list.length === 0 && <p className="muted pad">No requests yet.</p>}</div>
    {form && <RequestForm type={form} state={state} cid={cid} onClose={() => setForm(null)} onSave={(r) => { update((s) => { const id = `R${uid(s, 'nextReq')}`; (s.portal.requests[cid] ||= []).push({ id, status: 'requested', at: now(), ...r }); postMessage(s, cid, { thread: 'general', from: 'client', to: 'both', text: `New request ${id}: ${r.title}. ${r.note}` }); }); setForm(null); notify('Request sent to Kane and the warehouse team'); }} />}
  </>;
}
function RequestForm({ type, state, cid, onClose, onSave }) {
  const items = state.items.filter((i) => i.client === cid);
  const orders = state.orders.filter((o) => o.client === cid);
  const [f, setF] = useState({ supplier: '', eta: new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10), sku: items[0]?.sku || '', qty: 50, scope: 'Full count', date: '', order: orders[0]?.id || '', reason: 'Customer return', note: '' });
  const set = (k, v) => setF({ ...f, [k]: v });
  const title = REQ_TYPES.find((t) => t[0] === type)[1];
  const submit = () => {
    if (type === 'inbound') return onSave({ type, title: 'Book an inbound delivery', note: `${f.qty}× ${f.sku} from ${f.supplier || 'supplier'}, ETA ${fmtDate(f.eta)}${f.note ? `. ${f.note}` : ''}`, detail: { supplier: f.supplier || 'Client supplier', eta: new Date(f.eta + 'T09:00:00').toISOString(), sku: f.sku, qty: f.qty } });
    if (type === 'stocktake') return onSave({ type, title: 'Stocktake', note: `${f.scope}${f.date ? `, preferred ${fmtDate(f.date)}` : ''}${f.note ? `. ${f.note}` : ''}` });
    if (type === 'return') return onSave({ type, title: 'Returns', note: `${f.qty} item${f.qty === 1 ? '' : 's'} from ${f.order}: ${f.reason}${f.note ? `. ${f.note}` : ''}` });
    onSave({ type, title: 'Other request', note: f.note });
  };
  const ok = type === 'inbound' ? f.sku && f.qty > 0 : type === 'other' ? f.note.trim() : true;
  return <Modal title={title} onClose={onClose}><div className="form">
    {type === 'inbound' && <><div className="row2"><label>Supplier<input value={f.supplier} onChange={(e) => set('supplier', e.target.value)} placeholder="e.g. Trail Gear Ltd" /></label><label>Arrival date<input type="date" value={f.eta} onChange={(e) => set('eta', e.target.value)} /></label></div>
      <div className="row2"><label>SKU<select value={f.sku} onChange={(e) => set('sku', e.target.value)}>{items.map((i) => <option key={i.sku}>{i.sku}</option>)}</select></label><label>Quantity<input type="number" min="1" value={f.qty} onChange={(e) => set('qty', Math.max(1, +e.target.value))} /></label></div>
      {items.length === 0 && <p className="warn-txt sm">Import your SKUs in Setup first.</p>}</>}
    {type === 'stocktake' && <div className="row2"><label>Scope<select value={f.scope} onChange={(e) => set('scope', e.target.value)}>{['Full count', 'Selected SKUs', 'One zone or bay'].map((x) => <option key={x}>{x}</option>)}</select></label><label>Preferred date<input type="date" value={f.date} onChange={(e) => set('date', e.target.value)} /></label></div>}
    {type === 'return' && <><div className="row2"><label>Order<select value={f.order} onChange={(e) => set('order', e.target.value)}>{orders.map((o) => <option key={o.id}>{o.id}</option>)}</select></label><label>Items<input type="number" min="1" value={f.qty} onChange={(e) => set('qty', Math.max(1, +e.target.value))} /></label></div>
      <label>Reason<select value={f.reason} onChange={(e) => set('reason', e.target.value)}>{['Customer return', 'Wrong item sent', 'Damaged in transit', 'Recall or quality issue'].map((x) => <option key={x}>{x}</option>)}</select></label></>}
    <label>{type === 'other' ? 'What do you need?' : 'Notes (optional)'}<textarea rows={3} value={f.note} onChange={(e) => set('note', e.target.value)} /></label>
    <button className="btn primary big full" disabled={!ok} onClick={submit}>Send request</button>
  </div></Modal>;
}

const DOC_BADGE = { paid: 'ok', due: 'expected', overdue: 'low', signed: 'ok' };
function Documents({ state, cid, notify }) {
  const docs = state.portal.documents.filter((d) => d.client === cid).sort((a, b) => b.date.localeCompare(a.date));
  const rows = stockRows(state, cid);
  const dl = (d) => { download(`${d.no}-example.txt`, `PROPEL LOGISTICS (example document, not a real ${d.kind === 'invoice' ? 'invoice' : 'contract'})\n${d.no}\nClient: ${client(cid).name}\nDate: ${fmtDate(d.date)}\n${d.desc}\n${d.amount != null ? `Amount: ${money2(d.amount)} (AUD)\n` : ''}Status: ${d.status}\n`); notify('Example document downloaded'); };
  const paidTotal = docs.filter((d) => d.kind === 'invoice' && d.status !== 'paid').reduce((a, d) => a + d.amount, 0);
  return <>
    <div className="kpis" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}><div className="kpi"><div className="kpi-label">Outstanding</div><div className="kpi-val">{money2(paidTotal)}</div><div className="muted sm">unpaid invoices</div></div><div className="kpi"><div className="kpi-label">Invoices</div><div className="kpi-val">{docs.filter((d) => d.kind === 'invoice').length}</div><div className="muted sm">last 60 days</div></div><div className="kpi"><div className="kpi-label">Stock report</div><button className="btn" onClick={() => { download(`${cid}-stock-report-example.csv`, stockCsv(rows), 'text/csv'); notify('Stock report downloaded'); }}><Download size={14} /> CSV</button></div></div>
    <div className="card table-card"><table className="inv"><thead><tr><th>Document</th><th>Date</th><th>Amount</th><th>Status</th><th></th></tr></thead><tbody>
      {docs.map((d) => <tr key={d.id}><td data-l="Document"><b>{d.no}</b><div className="muted sm">{d.desc}{d.via ? ` · synced to ${d.via}` : ''}</div></td><td data-l="Date" className="sm">{fmtDate(d.date)}</td><td data-l="Amount" className="num">{d.amount != null ? money2(d.amount) : '—'}</td><td data-l="Status"><span className={`badge b-${DOC_BADGE[d.status] || 'soon'}`}>{d.status[0].toUpperCase() + d.status.slice(1)}</span></td><td className="row-act"><button className="btn" onClick={() => dl(d)}><Download size={14} /> Download</button></td></tr>)}
    </tbody></table>{docs.length === 0 && <p className="muted pad">No documents yet.</p>}</div>
  </>;
}

/* ---------- Onboarding wizard ---------- */
const setOb = (update, cid, fn) => update((s) => fn(s.portal.clients[cid].onboarding, s));
export function parseCsv(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return { rows: [], errors: ['Nothing to import yet.'] };
  const split = (l) => { const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map((x) => x.trim()); };
  const head = split(lines[0]).map((h) => h.toLowerCase());
  const col = (n) => head.indexOf(n);
  if (col('sku') < 0 || col('name') < 0) return { rows: [], errors: ['The first line needs at least "sku" and "name" columns.'] };
  const rows = [], errors = [];
  lines.slice(1).forEach((l, k) => { const c = split(l); const sku = (c[col('sku')] || '').toUpperCase(); const name = c[col('name')] || ''; if (!sku || !name) { errors.push(`Line ${k + 2}: needs a SKU and a name.`); return; }
    rows.push({ sku, name, unitValue: +c[col('unit_value')] || 0, reorder: +c[col('reorder_point')] || 0, qty: Math.max(0, +c[col('opening_qty')] || 0) }); });
  return { rows, errors };
}
const prefixFor = (cid) => ({ C1: 'ACM', C2: 'BRL', C3: 'KOA', C4: 'NWP', C5: 'OPS', C6: 'BBC' }[cid]);

function Onboarding(props) {
  const { state, update, notify, cid } = props;
  const o = state.portal.clients[cid].onboarding;
  const done = stepDone(state, cid);
  const first = done.findIndex((d) => !d);
  const [step, setStep] = useState(first < 0 ? 5 : first);
  const next = () => setStep((x) => Math.min(5, x + 1));
  const back = () => setStep((x) => Math.max(0, x - 1));
  return <>
    <div className="card wiz-head"><div className="wiz-steps" role="list">{WIZ.map((w, i) => <button key={w} role="listitem" className={`wiz-step ${i === step ? 'cur' : ''} ${done[i] ? 'ok' : ''}`} onClick={() => setStep(i)} aria-current={i === step ? 'step' : undefined}><span className="dot">{done[i] ? <Check size={12} /> : i + 1}</span><span>{w}</span></button>)}</div>
      <div className="wiz-bar"><i style={{ width: `${(done.filter(Boolean).length / 6) * 100}%` }} /></div><div className="muted sm">{done.filter(Boolean).length} of 6 done · set up once, however you sell</div></div>
    <div className="card wiz-body">
      {step === 0 && <StepBusiness {...props} o={o} next={next} />}
      {step === 1 && <StepChannels {...props} o={o} next={next} back={back} />}
      {step === 2 && <StepConnect {...props} o={o} next={next} back={back} />}
      {step === 3 && <StepImport {...props} o={o} next={next} back={back} />}
      {step === 4 && <StepDelivery {...props} o={o} next={next} back={back} />}
      {step === 5 && <StepDone {...props} o={o} done={done} setStep={setStep} back={back} />}
    </div>
  </>;
}

function Nav({ back, next, nextLabel = 'Continue', disabled, onNext }) {
  return <div className="wiz-nav">{back ? <button className="btn" onClick={back}><ChevronLeft size={14} /> Back</button> : <span />}<button className="btn primary big" disabled={disabled} onClick={onNext || next}>{nextLabel} <ChevronRight size={16} /></button></div>;
}
function StepBusiness({ update, cid, o, next, notify }) {
  const [f, setF] = useState(o.business);
  const set = (k, v) => setF({ ...f, [k]: v });
  const ok = f.tradingName.trim() && f.contactName.trim() && /\S+@\S+/.test(f.email) && f.address.trim();
  return <div className="form"><h3>1. Your business</h3><p className="muted sm" style={{ marginTop: -6 }}>We use this for your account, invoices and delivery paperwork.</p>
    <div className="row2"><label>Trading name<input value={f.tradingName} onChange={(e) => set('tradingName', e.target.value)} placeholder="e.g. Bondi Bloom Candles Pty Ltd" /></label><label>ABN<input value={f.abn} onChange={(e) => set('abn', e.target.value)} placeholder="11 digits" /></label></div>
    <div className="row2"><label>Main contact<input value={f.contactName} onChange={(e) => set('contactName', e.target.value)} /></label><label>Phone<input value={f.phone} onChange={(e) => set('phone', e.target.value)} /></label></div>
    <label>Email<input type="email" value={f.email} onChange={(e) => set('email', e.target.value)} /></label>
    <label>Business address<input value={f.address} onChange={(e) => set('address', e.target.value)} /></label>
    <Nav disabled={!ok} nextLabel="Save & continue" onNext={() => { setOb(update, cid, (x) => { x.business = { ...f, saved: true }; }); notify('Business details saved'); next(); }} />
  </div>;
}
function StepChannels({ update, cid, o, next, back }) {
  const toggle = (id) => setOb(update, cid, (x) => { if (x.channels.includes(id)) { x.channels = x.channels.filter((c) => c !== id); delete x.conns[id]; } else x.channels.push(id); });
  return <div><h3>2. How do you sell?</h3><p className="muted sm" style={{ marginTop: -6 }}>Pick every channel you use. You can add more later. Each client can sell through different systems.</p>
    <div className="channel-grid">{CHANNELS.map((c) => { const on = o.channels.includes(c.id); return <button key={c.id} role="checkbox" aria-checked={on} className={`channel ${on ? 'on' : ''}`} onClick={() => toggle(c.id)}><span className="logo-mark" style={{ background: c.colour }}>{c.name[0]}</span><span><b>{c.name}</b><span className="muted sm" style={{ display: 'block' }}>{c.manual ? 'Spreadsheet or manual entry' : c.id === 'api' ? 'For your own system' : 'Connect your store'}</span></span>{on && <Check size={16} className="ch-tick" />}</button>; })}</div>
    <Nav back={back} disabled={!o.channels.length} onNext={next} />
  </div>;
}
function StepConnect({ update, notify, cid, o, next, back, state }) {
  const chans = o.channels.map((id) => CHANNELS.find((c) => c.id === id));
  const connect = (c, account, syncs) => { setOb(update, cid, (x) => { x.conns[c.id] = { on: true, account, syncs, connectedAt: now(), lastSync: now() }; }); notify(`${c.name} connected`); };
  const disconnect = (c) => { setOb(update, cid, (x) => { delete x.conns[c.id]; }); notify(`${c.name} disconnected`); };
  const sync = (c) => { setOb(update, cid, (x) => { x.conns[c.id].lastSync = now(); }); notify(`${c.name} synced`); };
  const left = chans.filter((c) => !c.manual && !o.conns[c.id]?.on).length;
  return <div><h3>3. Connect your channels</h3><p className="muted sm" style={{ marginTop: -6 }}>Switch each one on and name the account. Example connections only in this preview: nothing is sent to {chans.find((c) => !c.manual)?.name || 'the provider'}.</p>
    {chans.length === 0 && <p className="muted">Choose at least one sales channel first.</p>}
    <div className="cards integs">{chans.map((c) => c.manual
      ? <div className="card integ on small" key={c.id}><div className="integ-top"><span className="logo-mark" style={{ background: c.colour }}>C</span><div className="integ-main"><div className="mod-name">CSV / manual <span className="badge b-ok">No connection needed</span></div><div className="muted sm">{c.blurb}</div></div></div><div className="integ-act" style={{ marginTop: 10 }}><button className="btn" onClick={() => { download('order-upload-template-example.csv', 'order_ref,customer_name,address,suburb,state,postcode,sku,qty\nWS-1001,Example Customer,1 Example St,Sydney,NSW,2000,SKU-001,2\n', 'text/csv'); notify('Order template downloaded'); }}><Download size={14} /> Order template (CSV)</button></div></div>
      : <ConnectionCard key={c.id} small def={c} note={`Connect ${c.name}`} conn={o.conns[c.id]} onConnect={(a, s) => connect(c, a, s)} onDisconnect={() => disconnect(c)} onSync={() => sync(c)} />)}</div>
    <p className="muted sm">{left ? `${left} still to connect. You can skip and come back.` : 'All connected.'}</p>
    <Nav back={back} nextLabel={left ? 'Skip for now' : 'Continue'} onNext={next} />
  </div>;
}
function StepImport({ update, notify, cid, o, next, back, state }) {
  const prefix = prefixFor(cid);
  const [csv, setCsv] = useState(sampleCsv(prefix));
  const [src, setSrc] = useState('CSV');
  const { rows, errors } = parseCsv(csv);
  const existing = state.items.filter((i) => i.client === cid).length;
  const connected = o.channels.filter((id) => !isManual(id) && o.conns[id]?.on).map((id) => CHANNELS.find((c) => c.id === id));
  const pull = (c) => { const items = channelSampleItems(prefix, c.name); setCsv(`sku,name,unit_value,reorder_point,opening_qty\n${items.map((i) => `${i.sku},${i.name},${i.unitValue},${i.reorder},0`).join('\n')}\n`); setSrc(c.name); notify(`Loaded ${items.length} example products from ${c.name}`); };
  const doImport = () => {
    update((s) => { let n = 0; rows.forEach((r) => { if (s.items.some((i) => i.sku === r.sku)) return; s.items.unshift({ sku: r.sku, name: r.name, client: cid, unitValue: r.unitValue, reorder: r.reorder, uom: 'unit', newSku: true, stock: [{ wh: 'WH-A', bin: '', qty: r.qty }] }); n++; });
      const ob = s.portal.clients[cid].onboarding; ob.imported = { done: true, count: (ob.imported.count || 0) + n, source: src }; });
    notify(`${rows.length} SKU${rows.length === 1 ? '' : 's'} imported`);
  };
  return <div><h3>4. Bring in your SKUs</h3><p className="muted sm" style={{ marginTop: -6 }}>Paste or edit a spreadsheet (CSV) below, or pull a product list from a connected channel. SKUs that already exist are skipped.</p>
    <div className="row-btns" style={{ marginBottom: 10 }}><button className="btn" onClick={() => { download('sku-import-sample.csv', sampleCsv(prefix), 'text/csv'); }}><Download size={14} /> Download sample CSV</button><button className="btn" onClick={() => { setCsv(sampleCsv(prefix)); setSrc('CSV'); }}>Use the sample</button>{connected.map((c) => <button key={c.id} className="btn" onClick={() => pull(c)}>Pull products from {c.name}</button>)}</div>
    <textarea className="csv" rows={6} aria-label="SKU CSV" value={csv} onChange={(e) => { setCsv(e.target.value); setSrc('CSV'); }} spellCheck={false} />
    {errors.length > 0 && <ul className="errs">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
    {rows.length > 0 && <table className="prev"><thead><tr><th>SKU</th><th>Name</th><th>Value</th><th>Reorder at</th></tr></thead><tbody>{rows.map((r) => <tr key={r.sku}><td><b>{r.sku}</b></td><td>{r.name}</td><td>{r.unitValue}</td><td>{r.reorder}</td></tr>)}</tbody></table>}
    <div className="row-btns" style={{ marginTop: 10 }}><button className="btn primary big" disabled={!rows.length} onClick={doImport}>Import {rows.length} SKU{rows.length === 1 ? '' : 's'}</button>{o.imported.done && <span className="badge b-ok">{o.imported.count || existing} SKUs imported{o.imported.source ? ` from ${o.imported.source}` : ''}</span>}</div>
    <Nav back={back} nextLabel={o.imported.done ? 'Continue' : 'Skip for now'} onNext={next} />
  </div>;
}
function StepDelivery({ update, notify, cid, o, next, back, state }) {
  const couriers = INTEGRATIONS.filter((i) => i.group === 'shipping' && state.integrations[i.id]?.on).map((i) => i.carrier);
  const carriers = [...CARRIERS.filter((c) => c !== 'Customer pickup'), ...couriers];
  const [f, setF] = useState({ ...o.delivery, notify: o.delivery.notify || o.business.email });
  const set = (k, v) => setF({ ...f, [k]: v });
  const sel = (k, opts) => <select value={f[k]} onChange={(e) => set(k, e.target.value)}>{opts.map((x) => <option key={x}>{x}</option>)}</select>;
  return <div className="form"><h3>5. Delivery preferences</h3><p className="muted sm" style={{ marginTop: -6 }}>How we receive your stock and send your orders. Change any of this later.</p>
    <div className="row2"><label>When can we receive stock?{sel('inboundWindow', ['Weekdays 7am–3pm', 'By appointment (pallets)', 'Any weekday, with 24h notice'])}</label><label>Carton labelling{sel('labelling', ['Client labels their cartons', 'Propel labels cartons (fee)'])}</label></div>
    <div className="row2"><label>Returns{sel('returns', ['Inspect, then restock', 'Quarantine for client decision', 'Dispose after photo'])}</label><label>Same-day cut-off{sel('cutoff', ['12:00', '13:00', '14:00', '15:00', '16:00'])}</label></div>
    <div className="sub" style={{ margin: '4px 0' }}>Preferred carriers</div>
    <div className="row-chk-wrap">{carriers.map((c) => <label key={c} className="chk row-chk"><input type="checkbox" checked={f.carriers.includes(c)} onChange={() => set('carriers', f.carriers.includes(c) ? f.carriers.filter((x) => x !== c) : [...f.carriers, c])} /> {c}</label>)}</div>
    <label>Send order and delivery updates to<input type="email" value={f.notify} onChange={(e) => set('notify', e.target.value)} /></label>
    <Nav back={back} nextLabel="Save & continue" disabled={!/\S+@\S+/.test(f.notify)} onNext={() => { setOb(update, cid, (x) => { x.delivery = { ...f, saved: true }; }); notify('Delivery preferences saved'); next(); }} />
  </div>;
}
function StepDone({ state, update, notify, cid, o, done, setStep, back }) {
  const items = [['Business details', done[0], 0], ['Sales channels chosen', done[1], 1], ['Channels connected', done[2], 2], ['SKUs imported', done[3], 3], ['Delivery preferences saved', done[4], 4]];
  const ready = items.every((i) => i[1]);
  return <div><h3>6. All done?</h3>
    <ul className="checklist">{items.map(([l, ok, i]) => <li key={l} className={ok ? 'ok' : ''}><span className="dot">{ok ? <Check size={12} /> : ''}</span><span>{l}</span>{!ok && <button className="btn" onClick={() => setStep(i)}>Do this</button>}</li>)}</ul>
    {o.finished ? <div className="card note"><b>You&rsquo;re all set.</b> Send your first delivery with a request, and use Messages for anything else. <div className="row-btns" style={{ marginTop: 10 }}><button className="btn" onClick={() => { update((s) => { const ob = s.portal.clients[cid].onboarding; ob.finished = false; }); notify('Onboarding reopened (demo)'); }}><RotateCcw size={14} /> Reopen setup (demo)</button></div></div>
      : <button className="btn primary big full" disabled={!ready} onClick={() => { update((s) => { s.portal.clients[cid].onboarding.finished = true; postMessage(s, cid, { thread: 'general', from: 'kane', text: `Welcome aboard! Your setup is complete. Book your first inbound delivery under Requests and we’ll get your stock on the shelf.` }); }); notify('Onboarding complete'); }}>Finish onboarding</button>}
    {!ready && <p className="muted sm">Finish the steps above to complete onboarding.</p>}
    <div className="wiz-nav"><button className="btn" onClick={back}><ChevronLeft size={14} /> Back</button></div>
  </div>;
}
