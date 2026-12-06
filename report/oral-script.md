# FlightShare: oral script support file (10 minutes, plus 5 minutes of questions)

Team 6: Fleur, Anaïs, Antoine, Mathis. Course: SwE4R, Keimyung University, Fall 2026, Prof. Essaid Meryam. Team 6 presents on 7 December 2026.

The word-for-word speaking text, the timings and the slide cues are in `report/oral/gen.py` and in the PDFs `report/oral-script.pdf` (all four parts, with the timeline) and `report/oral-script-<Name>.pdf` (one per speaker). This file keeps the preparation checklist, the fallbacks and the Q&A cheat sheet, which the combined PDF reads from here. Speaking pace used: 130 words per minute.


### 3.1 Before the talk (preparation checklist)

1. Start the app with start.bat at the repo root (API on port 3000, front-end on port 5173). Check http://localhost:3000/api/health answers ok. The Stripe test key is in backend/.env (never show that file on screen).
2. Use two browser windows, because the session cookie is shared: a normal window for the visitor then client, and a private window for the pilot (log in with the Pilot button of the demo accounts, open Requests, tab Pending).
3. Open the database view with npm run db:studio in backend/ and keep the Booking table ready.
4. Keep a terminal with the last npm test output visible (47 passed in backend/, 7 passed in frontend/, rerun on 6 December 2026).
5. Check the demo flight exists: LFPG to LFMN, 11 December 2026, 4 seats, no booking. On the team's local database it is the flight with id 2961; the database file is local and ignored by Git, so on another machine search again and pick any free flight with at least 4 seats, then adapt the date in the text.
6. Prepare Carl's request BEFORE the talk: log in as client2@flightshare.test (type it by hand: the demo buttons only cover client, pilot and admin; the demo password is in backend/README.md), open the demo flight, pick seats 2, 3 and 4, click Send request. It stays pending.
7. Do a full rehearsal once. A request that was approved, paid or rejected cannot be replayed: for a second run, use another flight, or reset with npx prisma migrate reset in backend/ (this deletes the whole local database, then run npm run db:simulate -- wide again to refill the search flights).
8. Check the departure date of the demo flight is still in the future; payment and cancellation are refused for a flight that has left.

## 4. If something breaks

- **The app or the API does not answer.** Say: "The local server does not answer, let me show you the same thing another way." Do not debug live for more than ten seconds. Switch to the terminal with npm test output, and to the database view. Point at the two tests that carry the demo: approves a request, then refuses an extra one beyond capacity; and never approves more than 5 seats out of 20 simultaneous approvals.
- **Login does not work.** Use the Demo accounts buttons on the login page (Client, Pilot, Admin): they only fill the form, then click Log in. Carl has no button: type client2@flightshare.test by hand.
- **The Stripe page does not open or the payment is not confirmed.** Say it plainly: payment runs in Stripe test mode and needs the network. Skip to the failure case. Then say that payment is covered by ten automated tests with Stripe faked, so they prove our logic and not the Stripe service. Do not claim a real payment worked if it did not.
- **The demo flight is gone or full.** Go back to the search, pick another free flight with enough seats, and repeat the same steps. The flow does not depend on this particular flight. Adapt the numbers when you speak (seats and the failure case: ask for more seats than are left).
- **Time is running out (you are more than 20 seconds late when you reach the Pay button).** Skip the payment (step 3, from the Pay button) and go straight to the failure case. Say: "Payment works the same way, and it is covered by our tests."
- **Nothing works at all.** No backup video exists in the repository, so do not promise one. Use the report (Section 5, test tables N1, F1, F2) and the terminal test output as evidence.

## 6. Q&A cheat sheet

Say "I do not know" rather than invent. When the honest answer is "not built" or "not tested", say so: the report says it too. The suggested speaker answers; the others can add.

**Q: Why SQLite?** (best answer: Mathis)

A: It needs no installation and the whole database is one file, so the project runs locally with Prisma and nothing else. SQLite has a single writer, and we use that on purpose for the double-booking rule. The cost is that it fits one server process. With another database, the lock would become a row lock or a unique constraint on the seat.

**Q: How do you prevent double booking?** (best answer: Mathis)

A: Seats are counted from the approved and paid requests, not stored in a counter. The pilot's approval runs in one transaction. Its first statement is a write that changes nothing, only to take SQLite's write lock before the seats are counted, so two approvals cannot count the same free seats. The app uses one database connection for this to work. A seat request takes the same kind of lock on the flight. A chosen seat number is checked again at approval. The test sends 20 approvals at once on a 5-seat flight: 5 succeed, 15 are refused with 409.

**Q: scrypt or bcrypt?** (best answer: Mathis)

A: The code uses scrypt, from Node's built-in crypto module, with a random salt, so no external library is needed. The requirements document (NFR3) only says the passwords are hashed. Some of our documents said bcrypt until 6 December, which was wrong. The team still has to confirm the choice and align the documents.

**Q: What is simulated or limited?** (best answer: Mathis)

A: Stripe runs in test mode with test keys only: the code refuses any key that does not start with sk_test_. No real payment was ever made. The payout to the pilot is not built at all, so there is nothing to simulate yet. The app is not hosted: it runs on localhost, over plain HTTP, with sessions kept in memory.

**Q: Why does the client pay after the pilot approves?** (best answer: Anaïs)

A: A refused request is never charged, and we need no 15-minute hold timer or authorization and capture pair. The cost is that a client may wait for the pilot before paying. This is the option we proposed on 9 November. It is still to be confirmed by the whole team, so the wording of three requirements in the SRS still describes the old hold flow.

**Q: How is the payment confirmed?** (best answer: Mathis)

A: When the client comes back from the Stripe page, the API asks Stripe if the session is paid, and moves the request from approved to paid. A signed webhook does the same as a backup, for a client who pays and never comes back. Both use a conditional update, so repeating them changes nothing. We did not run the webhook against a real test payment with the Stripe command line tool.

**Q: What if the refund fails?** (best answer: Anaïs)

A: The request stays paid, the refund status becomes failed, and the API answers 502. This differs from the SRS, which says the booking becomes cancelled. It is in our list of points to align. A paid request cancelled by the client is refunded in full. Partial refund rules are still open.

**Q: How many payment attempts?** (best answer: Mathis)

A: At most 3 per request. Each Stripe Checkout session counts as an attempt. A fourth attempt gets 422 PAYMENT_ATTEMPTS_EXHAUSTED.

**Q: How is the price computed?** (best answer: Mathis)

A: From the distance between the two airports (great-circle), the cruise speed, the fuel burn per hour and the fuel price, divided by the seats plus one, so the pilot pays their own share. The pilot may move the price by 30 percent up or down, otherwise the API answers 422. The fuel price is a fixed value set by hand, and the split by seats plus one is a team proposal still to confirm.

**Q: How is the pilot licence checked?** (best answer: Anaïs)

A: By hand, by an admin, for the demo. The French public API is not used. A pilot cannot publish a flight until an admin verifies the licence (403 LICENCE_NOT_VERIFIED).

**Q: Why is the flight detail not public if search is?** (best answer: Antoine)

A: The search and the results are public, but GET /api/flights/:id still requires a login on the server. So a visitor sees the results, and is asked to log in when opening a flight, then returns to it. It is a known limit.

**Q: Where do the airports come from?** (best answer: Mathis)

A: From a CSV snapshot of OurAirports, loaded by the seed: 428 French airports with a 4-letter ICAO code. The airport API we planned first was dropped. The snapshot is refreshed by hand.

**Q: What did you not test?** (best answer: Anaïs)

A: No automated browser, responsive (320 px) or accessibility test, and no performance measure. The aircraft routes and the health route have no test. The webhook was tested with a faked Stripe, not the real service. We say this in the report.

**Q: Do the UML diagrams match the code?** (best answer: Anaïs)

A: The nine diagrams of 7 November were drawn before we changed direction and still show the 15-minute hold. We did not edit them because PlantUML is not installed on the report machine. We redrew the architecture, the booking states, the sequence and the data model in the report, from the current code, and listed in Appendix A which source files are outdated.

**Q: Why did you drop the 15-minute seat hold?** (best answer: Fleur)

A: After the teacher's brief on 9 November (focus on flight discovery and request approval), the booking became a request approved by the pilot. With payment after approval, no hold is needed, so the code and the column were removed.

**Q: What is in the seat plan, and is it in the SRS?** (best answer: Antoine)

A: The client picks seat numbers on a cinema-style plan, and taken seats are shown on the flight. It is an addition, not in the SRS. Seat numbers are checked again at approval, and a request made without numbers gets the first free seats at approval.

**Q: What is the front-end made of, does it work on a phone?** (best answer: Antoine)

A: React, Vite and TypeScript, as an installable PWA. The layout is built for 320 px up to desktop, but we have not yet checked it in a real browser at 320 px, so we do not claim it.

**Q: Who did what?** (best answer: Fleur)

A: From the project plan: Mathis the back-end, Antoine the design and the front-end, Anaïs the analysis, requirements and testing, Fleur the project management, configuration and documentation.

**Q: What would you do next?** (best answer: Fleur)

A: An automated end-to-end browser test of the main flow with the Stripe test card, with an accessibility check. Then the missing payment lifecycle: pilot cancellation with refunds, payout, refund alerts.
