import { useState } from 'react';
import { FlaskConical, Play, ShieldCheck, FileText } from 'lucide-react';
import { triageSingleMessage } from '../../engine/index.ts';
import type { ClientInboxDataset, TriageResult } from '../../engine/types';
import { Evidence, SafeText, Verdict } from './MessageInspector';
import { time } from '../model';

const presets = [
  ['Safety Hazard', 'Sparks from my oven', 'There was a spark and smoke from the oven. Is it safe to use?'],
  ['PII Leak Test', 'Warranty documents', 'Warranty claim SR-40141. Aadhaar: {test-aadhaar}. Call {test-phone}.'],
  ['Hinglish Ticket Lookup', 'Service request', 'Bhaiya mera technician kab aayega? sr 40087'],
  ['Truncated ID Trap', 'Checking my visit', 'Can you check the status of SR-4014?'],
];

type Snapshot = ClientInboxDataset['open_tickets_export'];

export default function LiveSandbox({ snapshot }: { snapshot: Snapshot }) {
  const [subject, setSubject] = useState(presets[0][1]);
  const [body, setBody] = useState(presets[0][2]);
  const [received, setReceived] = useState(snapshot.exported_at.slice(0, 10) + 'T09:00');
  const [output, setOutput] = useState<TriageResult>();
  function run(title: string, text: string) {
    const result = triageSingleMessage({
      id: 'sandbox', subject: title, received: received + '+05:30',
      body: text.replaceAll('{test-aadhaar}', '4000'.repeat(3)).replaceAll('{test-phone}', '98765'.repeat(2)),
    }, snapshot);
    setOutput(result);
  }
  return <div className="workspace sandbox">
    <section className="panel p-5">
      <h2><FlaskConical/> Live Guardrail Sandbox</h2>
      <p className="my-3">Try a preset or write an email. Runs locally against the ticket snapshot without changing the queue.</p>
      <div className="flex gap-2 flex-wrap mb-5">
        {presets.map(([name, title, text]) => <button className="btn" key={name} disabled={!received} onClick={() => {
          setSubject(title); setBody(text); run(title, text);
        }}>{name}</button>)}
      </div>
      <form className="grid gap-4" onChange={() => setOutput(undefined)} onSubmit={e => {e.preventDefault(); run(subject, body);}}>
        <label>Subject<input value={subject} onChange={e => setSubject(e.target.value)}/></label>
        <label>Email body<textarea rows={6} required value={body} onChange={e => setBody(e.target.value)}/></label>
        <label>Received (IST)<input required type="datetime-local" value={received} onChange={e => setReceived(e.target.value)}/></label>
        <button className="btn primary justify-center"><Play/> Run Triage</button>
      </form>
    </section>
    <section className="panel inspector" aria-live="polite">
      {!output ? <div className="p-8"><h2><ShieldCheck/> Sanitized Output</h2>
        <p className="mt-3">Run triage to inspect redactions, routing evidence and the draft.</p></div>
        : <>
          <div className="heading"><h2 className="mb-3">{output.subject || 'Untitled email'}</h2><Verdict item={output}/></div>
          <div className="block-card">
            <h3><ShieldCheck/> Sanitized Output</h3>
            <p>{time(output.received)} · {output.language} · PII detections: {output.pii.detections.join(', ') || 'None'}</p>
            <p className="body-text mt-3"><SafeText text={output.sanitizedBody}/></p>
          </div>
          <Evidence item={output}/>
          <div className="block-card"><h3><FileText/> Generated Draft</h3><p>{output.draftReply ?? 'No reply generated. Review the internal note.'}</p></div>
        </>}
    </section>
  </div>;
}
