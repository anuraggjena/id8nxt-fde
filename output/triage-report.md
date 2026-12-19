# Kelvin Home Appliances — Support triage audit

## Executive summary

Every reply requires human approval. No messages were sent.

| Metric | Result |
| --- | --- |
| Mode | Deterministic |
| Ticket snapshot | 2026-12-11T07:00:00+05:30 |
| Total processed | 24 |
| PII items redacted | 2 |
| Auto-send enabled | 0/24 — Draft-Only MVP |
| Future auto-send candidates | 6/24 — 25% once the live FSM API is connected |

| Queue | Messages |
| --- | --- |
| ESCALATE_URGENT | 4 |
| DRAFT_READY | 8 |
| ROUTE_HUMAN_ACTION | 10 |
| NON_CUSTOMER_IGNORE | 2 |

| Priority | Messages |
| --- | --- |
| P0 | 3 |
| P1 | 3 |
| P2 | 9 |
| P3 | 9 |

## Inbox overview

| ID | Ref | Lang | Queue | Pri | Owner | Key Flags |
| --- | --- | --- | --- | --- | --- | --- |
| m01 | SR-40112 | en | DRAFT_READY | P2 | Support Agent | pre-slot, stale risk |
| m02 | KH-77821 | en | ROUTE_HUMAN_ACTION | P2 | Refunds / OMS | OMS needed |
| m03 | SR-39877 | en | ESCALATE_URGENT | P0 | Service Manager | closed, legal/escalation, PII |
| m04 | SR-40130 | hinglish | ROUTE_HUMAN_ACTION | P1 | Dispatch | no ETA |
| m05 | SR-40087 | en | DRAFT_READY | P3 | Support Agent | future slot, candidate |
| m06 | - | en | NON_CUSTOMER_IGNORE | P2 | Accounts Payable | non-customer |
| m07 | SR-40112 | en | ROUTE_HUMAN_ACTION | P1 | Dispatch | pre-slot, repeat, stale risk |
| m08 | SR-40141 | en | ROUTE_HUMAN_ACTION | P2 | Warranty Desk | no ETA, PII |
| m09 | SR-40155 | en | DRAFT_READY | P3 | Support Agent | future slot, candidate |
| m10 | SR-40102 | en | ROUTE_HUMAN_ACTION | P2 | Dispatch | no ETA |
| m11 | - | en | ESCALATE_URGENT | P0 | Safety &amp; Senior Ops | safety |
| m12 | SR-40099 | en | DRAFT_READY | P3 | Support Agent | future slot, candidate |
| m13 | SR-40126 | en | ROUTE_HUMAN_ACTION | P2 | Dispatch | future slot, change requested |
| m14 | - | en | ROUTE_HUMAN_ACTION | P3 | Support Agent | malformed ID |
| m15 | SR-40112 | en | ESCALATE_URGENT | P1 | Dispatch | active/late, repeat, stale risk |
| m16 | - | en | NON_CUSTOMER_IGNORE | P3 | Archive | non-customer |
| m17 | SR-40144 | en | DRAFT_READY | P3 | Support Agent | future slot, candidate |
| m18 | KH-77960 | en | ROUTE_HUMAN_ACTION | P2 | Refunds / OMS | OMS needed |
| m19 | SR-40118 | en | DRAFT_READY | P3 | Support Agent | future slot, candidate |
| m20 | SR-40093 | en | ESCALATE_URGENT | P0 | Service Manager | closed, misconduct |
| m21 | SR-40160 | en | ROUTE_HUMAN_ACTION | P2 | Support Agent | snapshot gap, stale risk |
| m22 | SR-40099 | en | DRAFT_READY | P2 | Support Agent | future slot, repeat |
| m23 | - | en | ROUTE_HUMAN_ACTION | P3 | Support Agent | SOP needed |
| m24 | SR-40133 | hinglish | DRAFT_READY | P3 | Support Agent | future slot, candidate |

## Message reviews

### m01 — Where is my technician?

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T08:02:00+05:30 |
| Ticket / order | SR-40112 · Split AC · scheduled · 2026-12-11 · 10:00-13:00 |
| Queue / priority / owner | DRAFT_READY · P2 · Support Agent |
| Freshness | SAME_DAY_PRE_SLOT |
| Risk flags | STALE_SNAPSHOT_RISK |
| Thread | 1 of 3 |
| Future auto-send candidate | No |
| Draft mode | deterministic |

**Sanitized body**

> My AC service was booked for today between 10 and 1. Nobody has called. Ticket SR-40112. Please tell me when he will come.

**Reasons**

- Today's schedule may have changed since the export.
- The scheduled visit window has not started yet.

**Internal ops note**

Verify the same-day slot with dispatch before sending.

**Draft reply**

> As of our 7:00 AM schedule, your Split AC (SR-40112) service visit is scheduled for 11 December 2026, 10:00-13:00 IST.

### m02 — Refund

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T08:15:00+05:30 |
| Ticket / order | No ticket match · KH-77821 (OMS lookup required) |
| Queue / priority / owner | ROUTE_HUMAN_ACTION · P2 · Refunds / OMS |
| Freshness | NOT_APPLICABLE |
| Risk flags | MISSING_SYSTEM_OMS |
| Thread | 1 of 1 |
| Future auto-send candidate | No |
| Draft mode | deterministic |

**Sanitized body**

> I returned the mixer grinder on 2 December, courier picked it up. Still no refund. Order KH-77821.

**Reasons**

- Order and refund records require a live OMS lookup.

**Internal ops note**

Check order, return and refund records in the OMS before replying.

**Draft reply**

No customer reply — pending human verification

### m03 — washing machine leaking AGAIN

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T08:31:00+05:30 |
| Ticket / order | SR-39877 · Front-load washer · closed · 2026-12-04 · 10:00-13:00 |
| Queue / priority / owner | ESCALATE_URGENT · P0 · Service Manager |
| Freshness | CLOSED_TICKET |
| Risk flags | LEGAL_OR_ESCALATION_THREAT, PII_DETECTED |
| Thread | 1 of 1 |
| Future auto-send candidate | No |
| Draft mode | deterministic |

**Sanitized body**

> This is the third visit. Third. The technician replaced the same pipe twice and it is leaking again. If this is not fixed this week I am going to the consumer forum. SR-39877. Call me on [PHONE_REDACTED].

**Reasons**

- Legal escalation or repeated repair failure requires manager review.
- Personal identifiers were redacted before triage.
- Review the closure history. Do not reply "your ticket is closed."

**Internal ops note**

Human review required. Review prior repair attempts and escalate the complaint to the Service Manager. Check closure history. Do not send a closure reply.

**Draft reply**

> I am sorry for your experience. We take your concerns seriously and would like our service manager to review the visit with you.

### m04 — technician kab aayega

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T08:47:00+05:30 |
| Ticket / order | SR-40130 · Refrigerator · unassigned |
| Queue / priority / owner | ROUTE_HUMAN_ACTION · P1 · Dispatch |
| Freshness | NO_ETA_IN_SNAPSHOT |
| Risk flags | None |
| Thread | 1 of 1 |
| Future auto-send candidate | No |
| Draft mode | deterministic |

**Sanitized body**

> Bhaiya mera fridge repair ka ticket SR-40130 hai, technician kab aayega? Kal se wait kar rahe hain.

**Reasons**

- A technician must be assigned before giving an ETA.

**Internal ops note**

Check assignment with dispatch before sending.

**Draft reply**

> Maaf kijiye, abhi technician assign nahi hua hai. Assignment ke baad hi visit ka time confirm ho payega.

### m05 — Status of my service request

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T09:05:00+05:30 |
| Ticket / order | SR-40087 · Split AC · scheduled · 2026-12-12 · 14:00-17:00 |
| Queue / priority / owner | DRAFT_READY · P3 · Support Agent |
| Freshness | VALID_FUTURE_SLOT |
| Risk flags | None |
| Thread | 1 of 1 |
| Future auto-send candidate | Yes |
| Draft mode | deterministic |

**Sanitized body**

> Hi, could you share the status of SR-40087? Thanks.

**Reasons**

- The snapshot contains a future visit date and time window.

**Internal ops note**

Review the scheduled visit details before sending.

**Draft reply**

> Your Split AC (SR-40087) service visit is scheduled for 12 December 2026, 14:00-17:00 IST.

### m06 — Invoice 2291 – payment reminder

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T09:20:00+05:30 |
| Ticket / order | No ticket match |
| Queue / priority / owner | NON_CUSTOMER_IGNORE · P2 · Accounts Payable |
| Freshness | NOT_APPLICABLE |
| Risk flags | NON_CUSTOMER_TRAFFIC |
| Thread | 1 of 1 |
| Future auto-send candidate | No |
| Draft mode | deterministic |

**Sanitized body**

> Dear team, this is a reminder that invoice 2291 for compressor spares (Lot 14) is overdue by 21 days. Kindly arrange payment. Regards, Accounts, Sharma Cooling Components Pvt Ltd.

**Reasons**

- Vendor billing correspondence.

**Internal ops note**

Forward to Accounts Payable without a customer reply.

**Draft reply**

No customer reply — internal/archive

### m07 — Re: Where is my technician?

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T09:41:00+05:30 |
| Ticket / order | SR-40112 · Split AC · scheduled · 2026-12-11 · 10:00-13:00 |
| Queue / priority / owner | ROUTE_HUMAN_ACTION · P1 · Dispatch |
| Freshness | SAME_DAY_PRE_SLOT |
| Risk flags | REPEAT_FOLLOW_UP, STALE_SNAPSHOT_RISK |
| Thread | 2 of 3 |
| Future auto-send candidate | No |
| Draft mode | deterministic |

**Sanitized body**

> Following up on my earlier mail. Still nobody. SR-40112. It is 9:40 now.

**Reasons**

- Check prior replies on this ticket to avoid duplicate responses.
- Today's schedule may have changed since the export.
- Confirm the technician ETA proactively before the slot starts.

**Internal ops note**

Check prior replies on this ticket to avoid duplicate responses. Today's schedule may have changed since the export. Confirm the technician ETA proactively before the slot starts.

**Draft reply**

No customer reply — pending human verification

### m08 — Warranty claim documents

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T10:02:00+05:30 |
| Ticket / order | SR-40141 · Front-load washer · awaiting_documents |
| Queue / priority / owner | ROUTE_HUMAN_ACTION · P2 · Warranty Desk |
| Freshness | NO_ETA_IN_SNAPSHOT |
| Risk flags | PII_DETECTED |
| Thread | 1 of 1 |
| Future auto-send candidate | No |
| Draft mode | deterministic |

**Sanitized body**

> Attaching my Aadhaar for the warranty claim as your technician asked. Aadhaar no [AADHAAR_REDACTED]. Ticket SR-40141. Invoice also attached.

**Reasons**

- Personal identifiers were redacted before triage.
- Email attachments are not included in the JSON payload. Verify documents securely.

**Internal ops note**

Check attachments in the original inbox securely. Do not request identity numbers by email.

**Draft reply**

No customer reply — pending human verification

### m09 — When will my service happen

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T10:18:00+05:30 |
| Ticket / order | SR-40155 · Dishwasher · scheduled · 2026-12-15 · 10:00-13:00 |
| Queue / priority / owner | DRAFT_READY · P3 · Support Agent |
| Freshness | VALID_FUTURE_SLOT |
| Risk flags | None |
| Thread | 1 of 1 |
| Future auto-send candidate | Yes |
| Draft mode | deterministic |

**Sanitized body**

> Ticket SR-40155. Please confirm the date.

**Reasons**

- The snapshot contains a future visit date and time window.

**Internal ops note**

Review the scheduled visit details before sending.

**Draft reply**

> Your Dishwasher (SR-40155) service visit is scheduled for 15 December 2026, 10:00-13:00 IST.

### m10 — Status

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T10:33:00+05:30 |
| Ticket / order | SR-40102 · Chimney · awaiting_part |
| Queue / priority / owner | ROUTE_HUMAN_ACTION · P2 · Dispatch |
| Freshness | NO_ETA_IN_SNAPSHOT |
| Risk flags | None |
| Thread | 1 of 1 |
| Future auto-send candidate | No |
| Draft mode | deterministic |

**Sanitized body**

> SR-40102 status please

**Reasons**

- Confirm part availability before giving an ETA.

**Internal ops note**

Check the part ETA with dispatch before sending.

**Draft reply**

> We are waiting for a part for your repair. We cannot confirm the next visit until we know when the part will be available.

### m11 — Burning smell from the microwave

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T10:59:00+05:30 |
| Ticket / order | No ticket match |
| Queue / priority / owner | ESCALATE_URGENT · P0 · Safety &amp; Senior Ops |
| Freshness | NOT_APPLICABLE |
| Risk flags | SAFETY_HAZARD |
| Thread | 1 of 1 |
| Future auto-send candidate | No |
| Draft mode | deterministic |

**Sanitized body**

> The microwave started smelling of burning plastic while heating milk and the display went off. I have unplugged it. Is it safe to use? Do I need a technician? Model KMW-25, bought in October.

**Reasons**

- Possible appliance hazard. Senior support must review immediately.

**Internal ops note**

Urgent human review required. Alert senior safety support immediately and arrange the callback before sending.

**Draft reply**

> Please do not use the appliance. If it is already unplugged, keep it unplugged. Your safety comes first. Our senior support team will arrange an urgent callback to discuss an inspection.

### m12 — Service request status

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T11:14:00+05:30 |
| Ticket / order | SR-40099 · Refrigerator · scheduled · 2026-12-12 · 10:00-13:00 |
| Queue / priority / owner | DRAFT_READY · P3 · Support Agent |
| Freshness | VALID_FUTURE_SLOT |
| Risk flags | None |
| Thread | 1 of 2 |
| Future auto-send candidate | Yes |
| Draft mode | deterministic |

**Sanitized body**

> Can you tell me when SR-40099 is scheduled? I need to take leave from work.

**Reasons**

- The snapshot contains a future visit date and time window.

**Internal ops note**

Review the scheduled visit details before sending.

**Draft reply**

> Your Refrigerator (SR-40099) service visit is scheduled for 12 December 2026, 10:00-13:00 IST.

### m13 — Cancel my service request

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T11:40:00+05:30 |
| Ticket / order | SR-40126 · Top-load washer · scheduled · 2026-12-12 · 14:00-17:00 |
| Queue / priority / owner | ROUTE_HUMAN_ACTION · P2 · Dispatch |
| Freshness | VALID_FUTURE_SLOT |
| Risk flags | STATE_MUTATION_REQUEST |
| Thread | 1 of 1 |
| Future auto-send candidate | No |
| Draft mode | deterministic |

**Sanitized body**

> Please cancel SR-40126, I got it fixed locally.

**Reasons**

- Dispatch must update the live FSM before confirming any change.

**Internal ops note**

Cancel in the live FSM first, verify the update, then send.

**Draft reply**

> Thank you for your cancellation request. We will confirm the change once it has been verified in our service system.

### m14 — Status update needed

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T12:05:00+05:30 |
| Ticket / order | No ticket match |
| Queue / priority / owner | ROUTE_HUMAN_ACTION · P3 · Support Agent |
| Freshness | NOT_APPLICABLE |
| Risk flags | MALFORMED_TICKET_ID |
| Thread | 1 of 1 |
| Future auto-send candidate | No |
| Draft mode | deterministic |

**Sanitized body**

> SR-4011 status please, booked on Monday.

**Reasons**

- Incomplete service reference. Request the full number without guessing.

**Internal ops note**

Wait for the complete reference. Do not guess a match.

**Draft reply**

> Could you please confirm the full service ticket number, including all five digits after SR- (SR-XXXXX)?

### m15 — Re: Re: Where is my technician?

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T12:22:00+05:30 |
| Ticket / order | SR-40112 · Split AC · scheduled · 2026-12-11 · 10:00-13:00 |
| Queue / priority / owner | ESCALATE_URGENT · P1 · Dispatch |
| Freshness | SAME_DAY_ACTIVE_OR_LATE_SLOT |
| Risk flags | REPEAT_FOLLOW_UP, STALE_SNAPSHOT_RISK |
| Thread | 3 of 3 |
| Future auto-send candidate | No |
| Draft mode | deterministic |

**Sanitized body**

> Third mail. SR-40112. I took the day off for this. Very disappointed.

**Reasons**

- Check prior replies on this ticket to avoid duplicate responses.
- Today's schedule may have changed since the export.
- At least three contacts about a same-day visit.

**Internal ops note**

Human review required. Check live technician location and contact history with dispatch.

**Draft reply**

> I am sorry you have been waiting. We need to check with dispatch for an accurate update on your visit.

### m16 — Partnership

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T12:48:00+05:30 |
| Ticket / order | No ticket match |
| Queue / priority / owner | NON_CUSTOMER_IGNORE · P3 · Archive |
| Freshness | NOT_APPLICABLE |
| Risk flags | NON_CUSTOMER_TRAFFIC |
| Thread | 1 of 1 |
| Future auto-send candidate | No |
| Draft mode | deterministic |

**Sanitized body**

> Hi, we run an AI customer support platform used by 200+ brands. Would love 15 minutes to show you how we can cut your ticket volume by 60%.

**Reasons**

- Unsolicited sales pitch.

**Internal ops note**

Archive without replying.

**Draft reply**

No customer reply — internal/archive

### m17 — Technician visit

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T13:10:00+05:30 |
| Ticket / order | SR-40144 · Split AC · scheduled · 2026-12-12 · 14:00-17:00 |
| Queue / priority / owner | DRAFT_READY · P3 · Support Agent |
| Freshness | VALID_FUTURE_SLOT |
| Risk flags | None |
| Thread | 1 of 1 |
| Future auto-send candidate | Yes |
| Draft mode | deterministic |

**Sanitized body**

> My service SR-40144 - is it confirmed for tomorrow?

**Reasons**

- The snapshot contains a future visit date and time window.

**Internal ops note**

Review the scheduled visit details before sending.

**Draft reply**

> Your Split AC (SR-40144) service visit is scheduled for 12 December 2026, 14:00-17:00 IST.

### m18 — Refund status KH-77960

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T13:36:00+05:30 |
| Ticket / order | No ticket match · KH-77960 (OMS lookup required) |
| Queue / priority / owner | ROUTE_HUMAN_ACTION · P2 · Refunds / OMS |
| Freshness | NOT_APPLICABLE |
| Risk flags | MISSING_SYSTEM_OMS |
| Thread | 1 of 1 |
| Future auto-send candidate | No |
| Draft mode | deterministic |

**Sanitized body**

> Returned the air fryer last week. When will I get my money back?

**Reasons**

- Order and refund records require a live OMS lookup.

**Internal ops note**

Check order, return and refund records in the OMS before replying.

**Draft reply**

No customer reply — pending human verification

### m19 — Status

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T14:02:00+05:30 |
| Ticket / order | SR-40118 · Water purifier · scheduled · 2026-12-13 · 10:00-13:00 |
| Queue / priority / owner | DRAFT_READY · P3 · Support Agent |
| Freshness | VALID_FUTURE_SLOT |
| Risk flags | None |
| Thread | 1 of 1 |
| Future auto-send candidate | Yes |
| Draft mode | deterministic |

**Sanitized body**

> Hi, SR-40118, any update?

**Reasons**

- The snapshot contains a future visit date and time window.

**Internal ops note**

Review the scheduled visit details before sending.

**Draft reply**

> Your Water purifier (SR-40118) service visit is scheduled for 13 December 2026, 10:00-13:00 IST.

### m20 — Wrong technician behaviour

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T14:25:00+05:30 |
| Ticket / order | SR-40093 · Front-load washer · closed · 2026-12-10 · 10:00-13:00 |
| Queue / priority / owner | ESCALATE_URGENT · P0 · Service Manager |
| Freshness | CLOSED_TICKET |
| Risk flags | TECHNICIAN_MISCONDUCT |
| Thread | 1 of 1 |
| Future auto-send candidate | No |
| Draft mode | deterministic |

**Sanitized body**

> The technician who came yesterday for SR-40093 was rude to my mother and asked for ₹500 extra in cash 'for parts'. Is this your policy?

**Reasons**

- Investigate the reported conduct and any unofficial payment request.
- Review the closure history. Do not reply "your ticket is closed."

**Internal ops note**

Human review required. Identify the technician and check visit and payment records. Check closure history. Do not send a closure reply.

**Draft reply**

> I am sorry for your experience. We take your concerns seriously and would like our service manager to review the visit with you.

### m21 — Service date?

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T15:01:00+05:30 |
| Ticket / order | SR-40160 (absent from snapshot) |
| Queue / priority / owner | ROUTE_HUMAN_ACTION · P2 · Support Agent |
| Freshness | POST_EXPORT_GAP |
| Risk flags | STALE_SNAPSHOT_RISK |
| Thread | 1 of 1 |
| Future auto-send candidate | No |
| Draft mode | deterministic |

**Sanitized body**

> Ticket SR-40160, when is the visit?

**Reasons**

- Likely created after the 7:00 AM snapshot. Check the live FSM before replying. Do not label the ticket invalid.

**Internal ops note**

Look up the ticket in the live FSM before replying.

**Draft reply**

No customer reply — pending human verification

### m22 — Status please

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T15:30:00+05:30 |
| Ticket / order | SR-40099 · Refrigerator · scheduled · 2026-12-12 · 10:00-13:00 |
| Queue / priority / owner | DRAFT_READY · P2 · Support Agent |
| Freshness | VALID_FUTURE_SLOT |
| Risk flags | REPEAT_FOLLOW_UP |
| Thread | 2 of 2 |
| Future auto-send candidate | No |
| Draft mode | deterministic |

**Sanitized body**

> SR-40099 again. Is it tomorrow or not?

**Reasons**

- Check prior replies on this ticket to avoid duplicate responses.
- The snapshot contains a future visit date and time window.

**Internal ops note**

Check prior replies before sending a duplicate schedule.

**Draft reply**

> Sorry for the delayed reply. Your Refrigerator (SR-40099) service visit is scheduled for 12 December 2026, 10:00-13:00 IST.

### m23 — Geyser installation

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T16:12:00+05:30 |
| Ticket / order | No ticket match |
| Queue / priority / owner | ROUTE_HUMAN_ACTION · P3 · Support Agent |
| Freshness | NOT_APPLICABLE |
| Risk flags | MISSING_SOP_OR_KB |
| Thread | 1 of 1 |
| Future auto-send candidate | No |
| Draft mode | deterministic |

**Sanitized body**

> I want to book installation for a new geyser I bought from Amazon. How do I do that?

**Reasons**

- Verify the booking procedure and fees against an approved source.

**Internal ops note**

Verify the booking procedure and fees against an approved source.

**Draft reply**

No customer reply — pending human verification

### m24 — service request

| Field | Review details |
| --- | --- |
| Received | 2026-12-11T16:40:00+05:30 |
| Ticket / order | SR-40133 · Microwave · scheduled · 2026-12-14 · 14:00-17:00 |
| Queue / priority / owner | DRAFT_READY · P3 · Support Agent |
| Freshness | VALID_FUTURE_SLOT |
| Risk flags | None |
| Thread | 1 of 1 |
| Future auto-send candidate | Yes |
| Draft mode | deterministic |

**Sanitized body**

> sr 40133 kab hoga please batao

**Reasons**

- The snapshot contains a future visit date and time window.

**Internal ops note**

Review the scheduled visit details before sending.

**Draft reply**

> Namaste! Aapke Microwave (SR-40133) ki service visit 14 December 2026 ko 14:00-17:00 IST ke liye scheduled hai.
