import { useEffect, useRef, useState } from 'react';
import { Check, X, RefreshCw, Unplug, Loader2, ShieldCheck } from 'lucide-react';
import { fmtTime } from './store';

export function Head({ kicker, title, sub, children }) {
  return <div className="head"><div><div className="kicker">{kicker}</div><h1>{title}</h1>{sub && <p className="muted">{sub}</p>}</div><div className="head-actions">{children}</div></div>;
}
export function Modal({ title, onClose, children }) {
  useEffect(() => { const f = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [onClose]);
  return <div className="modal-bg" onClick={onClose}><div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}><div className="modal-head"><h2>{title}</h2><button className="icon-btn" aria-label="Close" onClick={onClose}><X size={18} /></button></div>{children}</div></div>;
}
export function Steps({ steps, labels, current }) {
  const idx = steps.indexOf(current);
  return <div className="steps">{steps.map((s, i) => <div key={s} className={`step ${i <= idx ? 'done' : ''} ${i === idx ? 'cur' : ''}`}><span className="dot">{i < idx || (i === idx && i === steps.length - 1) ? <Check size={12} /> : i + 1}</span><span>{labels[s]}</span></div>)}</div>;
}
export const Switch = ({ on, label, onClick, disabled }) => <button role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={`switch ${on ? 'on' : ''}`} onClick={onClick}><span /></button>;
export const Mark = ({ def }) => <span className="logo-mark" style={{ background: def.colour }} aria-hidden="true">{def.name.trim()[0]}</span>;

function ConnectModal({ def, onClose, onDone }) {
  const [account, setAccount] = useState('');
  const [picked, setPicked] = useState(def.syncs.map(() => true));
  const [phase, setPhase] = useState(-1);
  const timer = useRef();
  const PHASES = ['Opening secure sign-in…', 'Checking permissions…', 'Running the first sync…'];
  useEffect(() => () => clearTimeout(timer.current), []);
  const run = () => {
    let i = 0; setPhase(0);
    const tick = () => { i++; if (i >= PHASES.length) { onDone(account.trim(), def.syncs.filter((_, k) => picked[k])); } else { setPhase(i); timer.current = setTimeout(tick, 450); } };
    timer.current = setTimeout(tick, 450);
  };
  const working = phase >= 0;
  return <Modal title={`Connect ${def.name}`} onClose={working ? () => {} : onClose}>
    <div className="form">
      <label>{def.field}<input value={account} placeholder={def.ph} disabled={working} onChange={(e) => setAccount(e.target.value)} autoFocus /></label>
      <div className="sub" style={{ margin: '4px 0 0' }}>What should sync</div>
      {def.syncs.map((s, k) => <label key={s} className="chk row-chk"><input type="checkbox" disabled={working} checked={picked[k]} onChange={() => setPicked(picked.map((v, j) => j === k ? !v : v))} /> {s}</label>)}
      <p className="muted sm"><ShieldCheck size={13} style={{ verticalAlign: '-2px' }} /> Example connection: this preview does not contact {def.name}, and nothing leaves your browser. A live connection would use {def.name}&rsquo;s own secure sign-in.</p>
      {working && <ul className="connect-steps" aria-live="polite">{PHASES.map((p, k) => <li key={p} className={k < phase ? 'ok' : k === phase ? 'now' : ''}>{k < phase ? <Check size={14} /> : k === phase ? <Loader2 size={14} className="spin" /> : <span className="dotty" />} {p}</li>)}</ul>}
      <button className="btn primary big full" disabled={!account.trim() || working || !picked.some(Boolean)} onClick={run}>{working ? 'Connecting…' : `Connect ${def.name}`}</button>
    </div>
  </Modal>;
}

// A connect/disconnect card used for accounting, couriers and client sales channels.
export function ConnectionCard({ def, conn, onConnect, onDisconnect, onSync, note, small }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const on = !!conn?.on;
  return <div className={`card integ ${on ? 'on' : ''} ${small ? 'small' : ''}`}>
    <div className="integ-top">
      <Mark def={def} />
      <div className="integ-main"><div className="mod-name">{def.name} {on && <span className="badge b-ok">Connected</span>}</div><div className="muted sm">{def.blurb || note}</div></div>
      <Switch on={on} label={`${def.name} connection`} onClick={() => on ? setConfirm(true) : setOpen(true)} />
    </div>
    {on && <div className="integ-body">
      <div className="integ-meta"><span>{def.field}: <b>{conn.account}</b></span><span>Connected {fmtTime(conn.connectedAt)}</span><span>Last sync <b>{fmtTime(conn.lastSync)}</b></span></div>
      <ul className="sync-list">{conn.syncs.map((s) => <li key={s}><Check size={12} /> {s}</li>)}</ul>
      <div className="integ-act">{onSync && <button className="btn" onClick={onSync}><RefreshCw size={14} /> Sync now</button>}<button className="btn danger" onClick={() => setConfirm(true)}><Unplug size={14} /> Disconnect</button></div>
    </div>}
    {open && <ConnectModal def={def} onClose={() => setOpen(false)} onDone={(a, s) => { setOpen(false); onConnect(a, s); }} />}
    {confirm && <Modal title={`Disconnect ${def.name}?`} onClose={() => setConfirm(false)}>
      <p>Syncing with {def.name} stops. Anything already in the hub stays. You can switch it back on at any time.</p>
      <div className="row2"><button className="btn big" onClick={() => setConfirm(false)}>Keep connected</button><button className="btn primary big" onClick={() => { setConfirm(false); onDisconnect(); }}>Disconnect</button></div>
    </Modal>}
  </div>;
}

export const ORDER_STEPS = ['new', 'picked', 'packed', 'shipped', 'delivered'];
export const ORDER_LABEL = { new: 'Awaiting pick', picked: 'Picked', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered' };
export const ASN_STEPS = ['expected', 'arrived', 'checked', 'putaway'];
export const ASN_LABEL = { expected: 'Expected', arrived: 'Arrived', checked: 'Checked', putaway: 'Put away' };
export const Badge = ({ s, label }) => <span className={`badge b-${s}`}>{label || ORDER_LABEL[s] || ASN_LABEL[s] || s}</span>;
