# Central Coast Surf School – Scheduling System (Prototype)

A working, clickable prototype of the system in the Group 26 *Analysis and Design Document* (BUS 3394, Fall 2026).
Signature capability: **Lesson Tracking and Coverage** – every FareHarbor booking becomes a tracked lesson that is
either accepted by an instructor or flagged for the owner before the client arrives.

**Live demo:** https://ironnemesis.github.io/3394-Project-Prototype/

## How to demo it

1. On the sign-in screen, click a person under *Prototype demo accounts*, then **Sign in**.
   All demo accounts use the password `surf1234` (test values only).
   - **Justin Hodges** – the owner (dashboard, assigning, call-outs, accounts)
   - **Kai, Maya, Jordan, Sofia, Liam, Noah, Ella, Marcus** – instructors
2. Open a **second browser tab** and sign in as someone else. Both tabs share the same data and update live,
   so you can assign as the owner in one tab and accept/claim as an instructor in the other.
3. Use the **Demo** button (bottom-right, flask icon) to play the parts the prototype can't really do:
   - **Clock** – move time forward (+1h / +6h / +1 day, or jump past the next acceptance deadline) to trigger the
     24-hour release and the owner's alert. You can also pause the scheduled check.
   - **FareHarbor** – send a new booking (random, late, group of 8, or unreadable), change a booking, or cancel one.
     Toggle "API unavailable" to see the email fallback and the "FareHarbor not updated" warning.
   - **Email outbox** – every email the system sends. Invitation and password-reset emails have working links.
   - **Settings** – owner alert window, make a person's email bounce (Notification failed), reset all demo data.

Light and dark themes: use the sun/moon button in the top bar (or on the sign-in screen). The app follows your
system setting until you pick one.

### Suggested walkthrough of the four priority use cases

| Use case | Try this |
| --- | --- |
| **UC-1 Assign Lesson** | Owner → *Assign lessons* → pick Ava Martinez's private lesson. Confirm the repeat-client match, see the suggestions (lightest week first, preference warnings), assign. Try the 7-student group: it needs 2 instructors. Tick *Pick from all instructors* and choose someone who isn't free to see the conflict error. |
| **UC-2 Claim Available Lesson** | Instructor → *Available lessons* → claim the late booking. Claim the same lesson in another tab as a different instructor to see "already claimed". |
| **UC-3 Release Unaccepted Lesson** | Demo → Clock → *Jump past next acceptance deadline*. The lesson becomes Available, the instructor/owner/free instructors are emailed (see Outbox). |
| **UC-4 Address Instructor Call-Out** | Owner → *Call-outs* → pick an instructor and dates → assign a replacement or ask for volunteers for each lesson until the call-out is resolved. |

## What's covered

All 20 use cases from the document have a working screen:

| # | Use case | Where |
| --- | --- | --- |
| 1 | Assign Lesson | Owner → Assign lessons |
| 2 | Claim Available Lesson | Instructor → Available lessons |
| 3 | Release Unaccepted Lesson | Automatic (scheduled check); Demo → Clock |
| 4 | Address Instructor Call-Out | Owner → Call-outs |
| 5 | Import Booking from FareHarbor | Demo → FareHarbor → New booking |
| 6 | Process Booking Change or Cancellation | Demo → FareHarbor → Change / cancel |
| 7 | Accept Assigned Lesson | Instructor → Awaiting acceptance |
| 8 | View Calendar | Calendar (week / month, filters) |
| 9 | View Daily Schedule | Click a day, or Instructor → Today |
| 10 | View Lesson Details | Click any lesson |
| 11 | Edit Availability and Preferences | Instructor → Availability |
| 12 | Log Lesson Notes | Instructor → Lesson notes |
| 13 | View Lesson History | Lesson history (owner: client-name search) |
| 14 | Edit Lesson History | Past lesson → Edit lesson record |
| 15 | View Owner Dashboard | Owner → Dashboard |
| 16 | Cancel or Reschedule Lesson | Upcoming lesson → Reschedule / Cancel |
| 17 | Edit Instructor Accounts | Owner → Instructors → click a row |
| 18 | Log In | Sign-in screen (forgot password, lockout after 5 tries) |
| 19 | Log Out | Sign out button; automatic after 30 min idle |
| 20 | Create Instructor Account | Owner → Instructors → Add instructor |

## Prototype limits and assumptions

- **No server.** Data is kept in the browser's `localStorage`; each browser has its own copy. The proposed design
  uses Supabase (database + auth) and Cloudflare (hosting + scheduled checks); this prototype simulates both.
- **Passwords are stored in plain text in the browser** – fine for a demo with test accounts, not for real use.
- FareHarbor and email are simulated through the Demo panel.
- The scheduled check runs on every change and every 10 seconds while the page is open.
- Assumptions where the document doesn't specify: the owner's alert window defaults to 12 hours; if a lesson is assigned
  less than 24 hours before it starts, the instructor gets 2 hours to accept; sign-in locks for 15 minutes after 5 failed
  attempts; invitation links last 3 days and reset links 2 hours.

## Running locally

```bash
npm install
npm run dev
```

Business rules live in `src/domain/` (`rules.ts` for checks and suggestions, `ops.ts` for each use case,
`scheduler.ts` for the automatic release and alerts). Screens are in `src/pages/`.
