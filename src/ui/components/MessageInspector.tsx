import { useState } from 'react';
import { Mail, ShieldCheck, LockKeyhole, Database, UserRound, ArrowRight, NotebookText,
  FilePenLine, Flag, Undo2, Send, ArrowUpRight, CircleCheck } from 'lucide-react';
import type { TriageResult } from '../../engine/types';
import { redactPii } from '../../engine/piiFirewall';
import { queues, time, type Decision, type Review } from '../model';

type Item = { item: TriageResult };

export function SafeText({ text }: { text: string }) {
  return <>{text.split(/(\[(?:AADHAAR|PHONE)_REDACTED\])/).map((part, i) =>
    i % 2 ? <mark key={i}>{part}</mark> : part)}</>;
}

export function Verdict({ item: r }: Item) {
  const [label, color] = queues[r.queue];
  return <div className="flex flex-wrap items-center gap-2">
    <span className={'tag ' + color}>{label}</span>
    <span className={'tag ' + color}>{r.priority}</span>
    <span className="inline"><UserRound/>{r.actionOwner}</span>
    <span className="tag gray"><LockKeyhole/> Auto-Send: Disabled (Draft-Only)</span>
    {r.futureAutoSendCandidate && <span className="tag green">Future Auto-Send Candidate</span>}
  </div>;
}

export function Evidence({ item: r }: Item) {
  const ticket = r.ticketSnapshot;
  const missing = r.orderId ? 'Order ' + r.orderId + ' requires the live OMS.'
    : r.ticketId ? r.ticketId + ' is absent from this export. Verify in the live FSM.'
    : r.riskFlags.includes('MALFORMED_TICKET_ID') ? 'Incomplete ticket ID. No partial lookup was attempted.'
    : 'No service ticket reference was provided.';
  return <section className="block-card">
    <h3><Database/> Grounding &amp; Audit Evidence</h3>
    {ticket ? <dl className="facts">
      {Object.entries({Ticket: ticket.ticket, Product: ticket.product, Status: ticket.status.replaceAll('_', ' '),
        'Visit date': ticket.visit_date, 'Slot (IST)': ticket.slot}).map(([key, value]) =>
        <div key={key}><dt>{key}</dt><dd>{value ?? '—'}</dd></div>)}
    </dl> : <p><b>No Snapshot Match</b> · {missing}</p>}
    <div className="flex flex-wrap gap-2 my-3">
      <code className="tag blue">{r.freshnessFlag}</code>
      {r.riskFlags.map(flag => <code className={'tag ' + (flag === 'PII_DETECTED' ? 'purple' : 'amber')} key={flag}>{flag}</code>)}
    </div>
    <h4>Why It Routed Here</h4>
    <ul className="list-disc pl-5">{r.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>
    <div className="note"><b className="inline"><NotebookText/>Internal Ops Note</b> {r.internalNote}</div>
  </section>;
}

type Props = Item & { review?: Review; open: (id: string) => void; onReview: (review: Review) => void };

export default function MessageInspector({ item: r, review, open, onReview }: Props) {
  const thread = [...r.relatedMessageIds];
  thread.splice(r.threadPosition - 1, 0, r.messageId);
  return <article className="panel inspector">
    <div className="heading">
      <div className="flex gap-3 items-center mb-3"><code>{r.messageId}</code><h2>{r.subject}</h2>
        <a href="#queue" className="link ml-auto min-[901px]:hidden">Queue</a></div>
      <Verdict item={r}/>
    </div>
    <section className="block-card">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <h3><Mail/> Customer Email <small>Sanitized</small></h3>
        <span className="tag gray">{r.language === 'en' ? 'English' : 'Hinglish'}</span>
        <code className="ml-auto">{time(r.received)}</code>
      </div>
      {r.pii.redactedCount > 0 && <div className="warning"><ShieldCheck/>PII stripped before processing · {r.pii.detections.join(', ')}</div>}
      <p className="body-text"><SafeText text={r.sanitizedBody}/></p>
      {thread.length > 1 && <div className="thread">
        Thread
        {thread.map((id, i) => <span className="inline" key={id}>
          {i > 0 && <ArrowRight/>}<button className="filter" aria-pressed={id === r.messageId} onClick={() => open(id)}>{id}</button>
        </span>)}
      </div>}
    </section>
    <Evidence item={r}/>
    <Controls key={review?.reviewedAt ?? 'pending'} item={r} review={review} onReview={onReview}/>
  </article>;
}

function Controls({ item: r, review, onReview }: Omit<Props, 'open'>) {
  const [draft, edit] = useState(review?.draft ?? r.draftReply ?? '');
  const [flag, setFlag] = useState(false);
  const [reason, setReason] = useState('Wrong Queue');
  const [note, setNote] = useState('');
  const changed = draft !== r.draftReply;
  const unsafe = redactPii(draft).redactedCount > 0;
  const internal = r.queue === 'NON_CUSTOMER_IGNORE';
  function save(decision: Decision) {
    const { messageId, queue, actionOwner, futureAutoSendCandidate } = r;
    onReview({ messageId, queue, actionOwner, futureAutoSendCandidate, ...decision,
      reviewedAt: new Date().toISOString(), sent: false });
  }

  return <section className="block-card">
    <h3><FilePenLine/> Human Review &amp; Trust Controls</h3>
    <p className="my-2">Simulation only. Actions are logged locally and never send email or change tickets.</p>
    {review && <div role="status" className="note"><CircleCheck/> {review.status} · {time(review.reviewedAt)}
      {review.reason && <p>{review.reason} — {review.note}</p>}</div>}
    {r.draftReply ? <>
      <div className="flex flex-wrap justify-between my-2">
        <b>Draft reply {changed && '· Edited'}</b>
        <button className="link" disabled={!changed} onClick={() => edit(r.draftReply!)}><Undo2/> Restore Original Draft</button>
      </div>
      <textarea aria-label="Draft reply" rows={5} value={draft} onChange={e => edit(e.target.value)}/>
      {unsafe && <p role="alert">Remove personal identifiers before approving.</p>}
    </> : <div className="note">{internal ? 'No customer reply generated — internal routing/archive only'
      : 'No draft. Verify the live record with ' + r.actionOwner + ' before replying.'}</div>}
    <div className="flex flex-wrap gap-2 mt-3">
      {r.draftReply ? <button className="btn primary" disabled={unsafe || !draft.trim()}
        onClick={() => save({ status: changed ? 'Edited & Approved' : 'Approved', draft })}>
        <Send/>{changed ? 'Save Edits & Send' : 'Approve & Send'}</button>
        : <button className="btn primary" onClick={() => save({ status: 'Approved' })}>
          {internal ? r.actionOwner === 'Archive' ? 'Confirm Archive' : 'Confirm Route to Finance' : 'Confirm Handoff to ' + r.actionOwner}
        </button>}
      {!internal && <button className="btn" onClick={() => save({ status: 'Escalated' })}><ArrowUpRight/>Escalate to Lead</button>}
      <button className="btn" aria-expanded={flag} onClick={() => setFlag(!flag)}><Flag/>Flag Routing Correction</button>
    </div>
    {flag && <form className="grid gap-3 mt-4" onSubmit={event => {
      event.preventDefault();
      save({ status: 'Correction Flagged', reason, note: redactPii(note.trim()).redactedText });
    }}>
      <label>Correction reason<select value={reason} onChange={e => setReason(e.target.value)}>
        {['Wrong Queue','Wrong Owner','Tone / Language','Missing Context'].map(x => <option key={x}>{x}</option>)}
      </select></label>
      <label>Correction note<textarea required rows={2} maxLength={300} value={note} onChange={e => setNote(e.target.value)}/></label>
      <button className="btn primary justify-self-start" disabled={!note.trim()}>Save Correction</button>
    </form>}
  </section>;
}
