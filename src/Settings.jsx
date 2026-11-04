import { useState } from 'react';
import { Download, Landmark, Truck, SlidersHorizontal, Puzzle } from 'lucide-react';
import { INTEGRATIONS } from './data2';
import { CLIENTS } from './data';
import { now, fmtTime, totalQty, download } from './store';
import { Head, ConnectionCard, Switch } from './ui';

const TABS = [['integrations', 'Integrations', Puzzle], ['preferences', 'Preferences', SlidersHorizontal], ['modules', 'Modules', Landmark]];
const tabFromHash = () => { const m = window.location.hash.match(/tab=(\w+)/); return m && TABS.some((t) => t[0] === m[1]) ? m[1] : 'integrations'; };

export default function Settings(props) {
  const [tab, setTab] = useState(tabFromHash);
  const go = (t) => { setTab(t); history.replaceState(null, '', `#/settings?tab=${t}`); };
  return <>
    <Head kicker="CONFIGURATION" title="Settings" sub="Connect your accounting and courier systems, set how the hub behaves, and switch modules on or off." />
    <div className="chips tabs" role="tablist">{TABS.map(([id, label, Icon]) => <button key={id} role="tab" aria-selected={tab === id} className={`chip ${tab === id ? 'on' : ''}`} onClick={() => go(id)}><Icon size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />{label}</button>)}</div>
    {tab === 'integrations' && <Integrations {...props} />}
    {tab === 'preferences' && <Preferences {...props} />}
    {tab === 'modules' && <Modules {...props} />}
  </>;
}

function Integrations({ state, update, notify }) {
  const conns = state.integrations;
  const connectedCount = INTEGRATIONS.filter((i) => conns[i.id]?.on).length;
  const log = (s, integ, text) => { s.integrationLog.unshift({ at: now(), integ, text }); s.integrationLog = s.integrationLog.slice(0, 30); };
  const connect = (def, account, syncs) => { update((s) => { s.integrations[def.id] = { on: true, account, syncs, connectedAt: now(), lastSync: now() }; log(s, def.id, `Connected to ${account}. First sync completed (example)`); }); notify(`${def.name} connected`); };
  const disconnect = (def) => { update((s) => { delete s.integrations[def.id]; log(s, def.id, `${def.name} disconnected`); }); notify(`${def.name} disconnected`); };
  const sync = (def) => {
    update((s) => {
      const shipped = s.orders.filter((o) => ['shipped', 'delivered'].includes(o.status)).length;
      const open = s.orders.filter((o) => ['new', 'picked', 'packed'].includes(o.status)).length;
      s.integrations[def.id].lastSync = now();
      log(s, def.id, def.group === 'accounting' ? `Synced: ${shipped} dispatched orders and ${s.portal.documents.filter((d) => d.kind === 'invoice').length} invoices checked (example)` : `Synced: ${open} open orders checked, tracking up to date (example)`);
    });
    notify(`${def.name} synced`);
  };
  const group = (g, title, Icon, hint) => <>
    <div className="sub"><Icon size={13} style={{ verticalAlign: '-2px' }} /> {title}</div>
    <p className="muted sm" style={{ marginTop: -4 }}>{hint}</p>
    <div className="cards integs">{INTEGRATIONS.filter((i) => i.group === g).map((def) => <ConnectionCard key={def.id} def={def} conn={conns[def.id]} onConnect={(a, s) => connect(def, a, s)} onDisconnect={() => disconnect(def)} onSync={() => sync(def)} />)}</div>
  </>;
  return <>
    <div className="card note" style={{ marginTop: 0 }}><b>{connectedCount} of {INTEGRATIONS.length} connected.</b> Switch one on, name the account and choose what syncs. In this preview the connection is an example kept in your browser: nothing is sent to Xero, ShipStation or anyone else. Real connections come in the pilot.</div>
    {group('accounting', 'Accounting', Landmark, 'Charges raised in the hub become invoices in your books, and payment status comes back.')}
    {group('shipping', 'Shipping & couriers', Truck, 'Connected couriers appear when you ship an order, and add a label and tracking reference.')}
    <div className="sub">Recent sync activity</div>
    <div className="card">{state.integrationLog.length === 0 ? <p className="muted">Nothing yet. Connect something above.</p> : <ul className="feed">{state.integrationLog.slice(0, 8).map((l, k) => <li key={k}><div><b>{INTEGRATIONS.find((i) => i.id === l.integ)?.name || l.integ}</b> · {l.text}<div className="muted sm">{fmtTime(l.at)}</div></div></li>)}</ul>}</div>
  </>;
}

function PrefRow({ title, desc, children }) {
  return <div className="card pref"><div><div className="mod-name">{title}</div><div className="muted sm">{desc}</div></div><div className="pref-ctl">{children}</div></div>;
}
function Preferences({ state, update, notify }) {
  const p = state.prefs;
  const set = (k, v, msg) => { update((s) => { s.prefs[k] = v; }); if (msg) notify(msg); };
  const tog = (k, title) => <Switch on={p[k]} label={title} onClick={() => set(k, !p[k], `${title} ${p[k] ? 'off' : 'on'}`)} />;
  const alerts = state.modules.find((m) => m.id === 'alerts');
  const acct = INTEGRATIONS.filter((i) => i.group === 'accounting' && state.integrations[i.id]?.on);
  const exportStock = () => {
    const rows = [['sku', 'name', 'client', 'on_hand', 'reorder_point', 'unit_value_aud'], ...state.items.map((i) => [i.sku, i.name, CLIENTS.find((c) => c.id === i.client)?.name || '', totalQty(i), i.reorder, i.unitValue])];
    download('propel-stock-example.csv', rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv'); notify('Stock list downloaded');
  };
  return <div className="prefs">
    <PrefRow title="Low-stock alerts" desc="Flag SKUs at or below their reorder point on the dashboard and inventory.">
      <Switch on={!!alerts?.on} label="Low-stock alerts" onClick={() => { update((s) => { const m = s.modules.find((x) => x.id === 'alerts'); m.on = !m.on; }); notify(`Low-stock alerts ${alerts.on ? 'off' : 'on'}`); }} />
    </PrefRow>
    <PrefRow title="Send alerts to" desc="Where low-stock and overdue-dispatch notices would be emailed (example only, no emails are sent from this preview).">
      <input className="pref-in" type="email" aria-label="Alerts email" value={p.lowStockTo} onChange={(e) => set('lowStockTo', e.target.value)} />
    </PrefRow>
    <PrefRow title="Daily summary email" desc="A 7am summary of stock, inbound and orders waiting to go out.">{tog('dailySummary', 'Daily summary')}</PrefRow>
    <PrefRow title="Auto-invoice on dispatch" desc={acct.length ? `When an order ships, a dispatch charge invoice is raised in the client portal and pushed to ${acct.map((a) => a.name).join(', ')}.` : 'When an order ships, raise a dispatch charge invoice. Connect an accounting system (Integrations tab) to push it to your books; invoices still appear in the client portal.'}>{tog('autoInvoice', 'Auto-invoice on dispatch')}</PrefRow>
    <PrefRow title="Tell the client when their order ships" desc="Posts an automatic message in that client's portal thread, with the tracking reference.">{tog('notifyShip', 'Order-shipped messages')}</PrefRow>
    <PrefRow title="Tell the client when a delivery is put away" desc="Posts a message in the client's portal thread once their stock is on the shelf.">{tog('notifyReceive', 'Put-away messages')}</PrefRow>
    <PrefRow title="Same-day dispatch cut-off" desc="Orders received after this time go out the next working day.">
      <select className="pref-in" aria-label="Cut-off" value={p.cutoff} onChange={(e) => set('cutoff', e.target.value)}>{['12:00', '13:00', '14:00', '15:00', '16:00'].map((t) => <option key={t}>{t}</option>)}</select>
    </PrefRow>
    <PrefRow title="How often connected systems sync" desc="Applies to every connected accounting, courier and sales-channel connection.">
      <select className="pref-in" aria-label="Sync frequency" value={p.syncEvery} onChange={(e) => set('syncEvery', e.target.value)}>{['Every 5 minutes', 'Every 15 minutes', 'Hourly', 'Once a day'].map((t) => <option key={t}>{t}</option>)}</select>
    </PrefRow>
    <PrefRow title="Download the stock list" desc="All SKUs, clients, quantities and values as a spreadsheet (CSV)."><button className="btn" onClick={exportStock}><Download size={14} /> Download CSV</button></PrefRow>
  </div>;
}

function Modules({ state, update, notify }) {
  const built = state.modules.filter((m) => m.built), soon = state.modules.filter((m) => !m.built);
  const toggle = (m) => { update((s) => { const x = s.modules.find((y) => y.id === m.id); x.on = !x.on; }); notify(m.built ? `${m.name} ${m.on ? 'hidden' : 'switched on'}` : `${m.name} ${m.on ? 'removed from' : 'added to'} wishlist`); };
  const Card = ({ m }) => <div className={`card mod ${m.on ? 'on' : ''}`}><div><div className="mod-name">{m.name} {!m.built && <span className="badge b-soon">Coming soon</span>}</div><div className="muted sm">{m.desc}</div></div><Switch on={m.on} label={m.name} onClick={() => toggle(m)} /></div>;
  return <>
    <div className="sub">Working in this preview</div>
    <div className="mods">{built.map((m) => <Card key={m.id} m={m} />)}</div>
    <div className="sub">Coming soon: tick what you'd want first</div>
    <div className="mods">{soon.map((m) => <Card key={m.id} m={m} />)}</div>
    <p className="muted sm" style={{ marginTop: 14 }}>Prefer to reply in detail? Use the <a href="#/suggestions"><u>Suggestions</u></a> tab to tick ideas, set priority and leave comments.</p>
    <div className="card note"><b>About this preview.</b> Propel Logistics Hub is an MVP concept adapted from the Warevolve warehouse app. Everything shown is fictional example data stored only in this browser. Use &ldquo;Reset demo data&rdquo; in the menu to start again. Your choices here help shape what gets built next.</div>
  </>;
}
