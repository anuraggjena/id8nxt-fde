import { useState } from 'react';
import { Layers, LockKeyhole, Database, Inbox, FlaskConical, Siren, FileCheck2, ListTodo,
  Archive, ShieldCheck, Download, RotateCcw } from 'lucide-react';
import dataset from '../../data/client-inbox.json';
import type { ClientInboxDataset } from '../engine/types';
import { triageInboxSync } from '../engine/index.ts';
import { download, loadReviews, storageKey, time, type Review } from './model';
import QueueList from './components/QueueList';
import LiveSandbox from './components/LiveSandbox';

const inbox = dataset as ClientInboxDataset;
const summary = triageInboxSync(inbox);
const { results, countsByQueue: counts } = summary;
const metrics = [
  ['Urgent Escalations', counts.ESCALATE_URGENT, Siren, 'red'],
  ['Draft Ready', counts.DRAFT_READY, FileCheck2, 'green'],
  ['Needs Action', counts.ROUTE_HUMAN_ACTION, ListTodo, 'amber'],
  ['Finance / Spam', counts.NON_CUSTOMER_IGNORE, Archive, 'gray'],
  ['PII Scrubbed', summary.piiRedactionCount, ShieldCheck, 'purple'],
] as const;

export default function App() {
  const [sandbox, setSandbox] = useState(false);
  const [state, setState] = useState(() => {
    try { return { log: loadReviews(), error: false }; }
    catch { return { log: [] as Review[], error: true }; }
  });
  const latest = new Map(state.log.map(item => [item.messageId, item]));
  const candidates = [...latest.values()].filter(item => item.futureAutoSendCandidate);
  const approved = candidates.filter(item => item.status === 'Approved').length;
  const rate = candidates.length ? Math.round(approved / candidates.length * 100) + '%' : '—';
  const snapshot = inbox.open_tickets_export;

  function update(log: Review[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(log));
      setState({ log, error: false });
    } catch { setState({ log, error: true }); }
  }

  return <>
    <header>
      <div className="shell">
        <div className="brand flex items-center gap-4 flex-wrap">
          <h1><span className="logo"><Layers size={23}/></span>Kelvin Ops Triage</h1>
          <span className="mode"><LockKeyhole/> Draft-Only Mode · Auto-Send OFF (0/{results.length})</span>
          <span className="snapshot"><Database/> Snapshot: {time(snapshot.exported_at)}</span>
        </div>
        <nav>
          <button aria-pressed={!sandbox} onClick={() => setSandbox(false)}><Inbox/> Ops Review Queue ({results.length})</button>
          <button aria-pressed={sandbox} onClick={() => setSandbox(true)}><FlaskConical/> Live Guardrail Sandbox</button>
        </nav>
      </div>
    </header>
    <main className="shell">
      <div className="metrics">
        {metrics.map(([label, value, Icon, color]) =>
          <div key={label} className={'metric ' + color}>
            <span className="tile"><Icon size={20}/></span><div><strong>{value}</strong><div>{label}</div></div>
          </div>)}
      </div>
      <section className="trust flex items-center flex-wrap gap-3">
        <b>Review &amp; Trust Progress</b>
        <span>Reviewed: <strong>{latest.size}/{results.length}</strong></span>
        <progress value={latest.size} max={results.length}/>
        <span title="Approved unchanged divided by reviewed future candidates">Future Auto-Send Approval Rate: <strong>{rate}</strong> ({approved}/{candidates.length})</span>
        <button className="btn ml-auto" onClick={() => download(state.log)}><Download/> Export Audit Log JSON</button>
        <button className="btn" disabled={!state.log.length} onClick={() => {
          if (confirm('Clear all saved reviews and corrections for this browser?')) update([]);
        }}><RotateCcw/> Reset Reviews</button>
      </section>
      {state.error && <p role="alert">Browser storage unavailable or unreadable. Export your session before leaving.</p>}
      <div hidden={sandbox}>
        <QueueList results={results} latest={latest} onReview={review => update([...state.log, review])}/>
      </div>
      <div hidden={!sandbox}><LiveSandbox snapshot={snapshot}/></div>
    </main>
  </>;
}
