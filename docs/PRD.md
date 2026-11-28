# MandiVaani PRD (prototype v0.1)

## 1. Problem
Farmers and commission agents (adatiyas) at agricultural mandis repeatedly walk to a clerk's window to ask whether a lot is weighed, whether the slip is updated, and when payment will come. Disputes are raised verbally and often have no record. The queue for unloading and weighing is physical and is NOT solved by this product. Only repeated status-checking and dispute-logging are.
Note: this problem description comes from our own understanding and must be validated with real farmers or clerks before claims are made.

## 2. Users
- Farmer / trader: basic smartphone, limited reading comfort, speaks Tamil, Hindi or English with code-mixing.
- Clerk: uses a normal screen and keyboard, works in English, keeps lot data current and resolves disputes.

## 3. Goals (prototype)
1. One core loop works end to end: clerk updates a lot -> farmer asks by voice -> app confirms and answers from current data -> dispute becomes a ticket -> clerk resolves -> farmer hears the update.
2. No hard-coded answers: every reply is generated from stored lot data.
3. Starts with `docker compose up` and no API keys.

## 4. Non-goals
Real mandi integration, real accounts or OTP, backend or shared database, payments, farmer identity verification, native apps.

## 5. Core user flow
Farmer: tap mic -> speak -> parse (lot, commodity, bags, issue) -> read back and confirm -> lookup -> spoken and visual status -> optional dispute (weight / rate / payment) -> ticket ID spoken.
Clerk: open /clerk -> enter PIN -> add or edit lots -> view tickets -> reply and mark Resolved.

## 6. Functional requirements
FR1 Voice input in ta-IN, hi-IN, en-IN with a language switch.
FR2 Parser extracts lotNumber, commodity, bags, issueType from digits, English, Hindi and Tamil number words and from config-driven synonym lists.
FR3 Confirmation before saving anything. "No" re-asks only the wrong field.
FR4 Status sentence built from the lot's current fields. Never guess dates or amounts; empty fields say "Status not updated yet".
FR5 Dispute flow creates a ticket (ID, timestamp, lot, issue, status).
FR6 Clerk page: lot add/edit, ticket list, reply, Mark Resolved, Reset sample data, PIN gate.
FR7 Farmer hears resolved tickets and clerk replies on the next lookup for that lot.
FR8 Failure handling: no speech for 5 s or low confidence -> retry, then keypad and Call clerk. Lot not found -> say so, offer Call clerk. Unsupported browser or voice -> clear message, text replies and buttons still work.
FR9 Two tabs stay in sync through the localStorage storage event.

## 7. Non-functional
Mobile-first (max width about 480 px), large touch targets (56 px+), high contrast, Tamil font fallback, aria-live on replies. Works in Chrome. Speech recognition may need internet.

## 8. Data
Lot: lotNumber, commodity, bags, weighmentStatus, paymentStatus, expectedPaymentDate, clerkNote, lastUpdated.
Ticket: id, lotNumber, issueType, status, clerkReply, createdAt.

## 9. Success measures (prototype)
- Acceptance tests A1 to A6 below pass twice in a row.
- At least 5 unseen phrasings parse correctly.
- A friend can clone the repo and see the main screen with one command.
Pilot measures (future, not measured now): fewer repeat counter visits per farmer, share of status questions answered without a clerk, dispute resolution time.

## 10. Risks
- Stale data: if clerks don't update lots, answers are wrong or empty (main risk).
- Speech accuracy for Tamil and Hindi in noise: mitigated by confirmation, keypad and Call clerk.
- Browser dependence: speech needs Chrome and often internet.
- No real security: clerk PIN is client-side only.
- localStorage works only in one browser, so the demo uses two tabs.

## 11. Acceptance tests
A1 Clerk adds Lot 17 (groundnut, 25 bags, weighed, payment pending). Farmer asks and hears the correct status.
A2 Clerk sets Lot 17 to Paid. Farmer asks again and hears the new status.
A3 Farmer reports a weight dispute on Lot 8. Ticket appears on the clerk page. Clerk replies and resolves. Farmer hears it next time.
A4 Five unseen phrasings parse correctly (for example "my maize lot 5, weight is wrong").
A5 Unknown lot gives the not-found reply.
A6 Silence twice shows the keypad. Saying "no" at confirmation saves nothing.

## 12. Future (finale)
Shared database and backend, OTP login and roles, farmer verification, integration with weighment and payment systems, more languages, pilot at one mandi with measured results.
