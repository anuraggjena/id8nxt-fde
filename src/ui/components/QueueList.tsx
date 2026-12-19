import { useState } from 'react';
import { Search, ShieldCheck, Languages, MessagesSquare, ChevronRight, CircleCheck } from 'lucide-react';
import type { TriageResult } from '../../engine/types';
import { queues, type Review } from '../model';
import MessageInspector from './MessageInspector';

type Props = {
  results: TriageResult[];
  latest: Map<string, Review>;
  onReview: (review: Review) => void;
};

export default function QueueList({ results, latest, onReview }: Props) {
  const [selected, select] = useState(results[0].messageId);
  const [queue, filter] = useState('All');
  const [query, search] = useState('');
  const [pii, setPii] = useState(false);
  const [hinglish, setHinglish] = useState(false);
  const [future, setFuture] = useState(false);
  const visible = results.filter(r =>
    (queue === 'All' || r.queue === queue) && (!pii || r.pii.redactedCount > 0) &&
    (!hinglish || r.language === 'hinglish') && (!future || r.futureAutoSendCandidate) &&
    [r.messageId, r.subject, r.ticketId, r.orderId, r.actionOwner].join(' ')
      .toLowerCase().includes(query.trim().toLowerCase()));
  const current = visible.find(r => r.messageId === selected) ?? visible[0];

  function clear() {
    filter('All'); search(''); setPii(false); setHinglish(false); setFuture(false);
  }
  function open(id: string) {
    if (!visible.some(r => r.messageId === id)) clear();
    select(id);
    requestAnimationFrame(() => {
      document.getElementById('row-' + id)?.scrollIntoView({ block: 'nearest' });
      const inspector = document.getElementById('inspect');
      if (inspector && (matchMedia('(max-width: 900px)').matches || inspector.getBoundingClientRect().top < 0)) {
        inspector.scrollIntoView();
      }
    });
  }

  return <div className="workspace">
    <section className="panel queue" id="queue">
      <div className="filters">
        <div className="flex items-center justify-between">
          <h2>Review queue <span className="count">{visible.length}</span></h2>
          {visible.length !== results.length && <button className="link" onClick={clear}>Clear filters</button>}
        </div>
        <label className="search"><Search/><input type="search" aria-label="Search messages"
          placeholder="Search ID, subject, reference or owner" value={query} onChange={e => search(e.target.value)}/></label>
        <div className="flex flex-wrap gap-1">
          {Object.entries({ All: ['All'], ...queues }).map(([key, [label]]) =>
            <button className="filter" key={key} aria-pressed={queue === key} onClick={() => filter(key)}>{label}</button>)}
        </div>
        <div className="checks flex flex-wrap items-center gap-x-4 gap-y-1">
          <label><input type="checkbox" checked={pii} onChange={e => setPii(e.target.checked)}/>PII Only</label>
          <label><input type="checkbox" checked={hinglish} onChange={e => setHinglish(e.target.checked)}/>Hinglish</label>
          <label><input type="checkbox" checked={future} onChange={e => setFuture(e.target.checked)}/>Future Auto-Send Candidates</label>
        </div>
      </div>
      <div className="rows">
        {visible.map(r => {
          const review = latest.get(r.messageId);
          return <button key={r.messageId} id={'row-' + r.messageId} className="row" aria-current={current === r} onClick={() => open(r.messageId)}>
            <span className="flex items-center gap-2 flex-wrap">
              <code>{r.messageId}</code>
              <span className={'tag ' + queues[r.queue][1]}>{r.priority}</span>
              {r.pii.redactedCount > 0 && <ShieldCheck className="text-violet-300" aria-label="PII Redacted"/>}
              {r.language === 'hinglish' && <Languages aria-label="Hinglish" className="text-sky-300"/>}
              {r.threadSize > 1 && <span className="inline"><MessagesSquare/>{r.threadPosition}/{r.threadSize}</span>}
              <span className={'inline ml-auto ' + (review ? 'text-blue-300' : '')}>{review ? <CircleCheck/> : <i/>}{review?.status ?? 'Pending'}</span>
            </span>
            <strong>{r.subject}</strong>
            <span className="flex items-center gap-2"><code>{r.ticketId ?? r.orderId ?? 'No ref'}</code> · {r.actionOwner}<ChevronRight className="ml-auto"/></span>
          </button>;
        })}
        {!current && <p className="p-6">No matches. Try another search or clear the filters.</p>}
      </div>
    </section>
    <div id="inspect" className="min-w-0">
      {current ? <MessageInspector key={current.messageId} item={current} review={latest.get(current.messageId)}
        open={open} onReview={onReview}/> : <div className="panel p-8">No message selected</div>}
    </div>
  </div>;
}
