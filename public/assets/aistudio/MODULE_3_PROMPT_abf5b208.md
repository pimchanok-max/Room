# MODULE_3_PROMPT.md
# BUSEM Room Booking — Module 3: Firestore Integration and Rules Compatibility Audit

Version: 1.0  
Prerequisite: Module 1 completed; Module 2 Google Authentication implemented and tested.  
Important: The user requires the existing `firestore.rules` file to remain unchanged.

## Critical safety gate — read before implementation

The current application has displayed an error while loading room bookings. The signed-in account shown in the screenshot is `pimchanok.ch@bu.ac.th` and the UI labels it Admin, but the booking data cannot be loaded. This may be caused by Firestore Security Rules, Firebase project configuration, a collection/path mismatch, or a query/index issue. Do not assume the cause.

The exact user-required `firestore.rules` file has not been supplied to this conversation for inspection. Therefore:

1. First inspect the existing project/repository for `firestore.rules`.
2. Read the complete file and report what its current rules permit.
3. Do not edit, replace, regenerate, deploy, or otherwise modify `firestore.rules`.
4. If the file is absent, stop before implementing Firestore reads or writes and ask the user to provide the exact file.
5. If the existing rules do not permit the required access, stop before implementing operations that would fail or weakening security. Explain the exact mismatch and ask the user how to proceed.
6. Never work around denied rules by making the database public, using unrestricted rules, adding privileged credentials to the browser, or moving privileged work into an unapproved backend.
7. Do not claim the issue is fixed unless the app is tested successfully with the actual existing rules.

This module must preserve the user's explicit “do not change firestore.rules” constraint.

---

## Prompt for Google AI Studio

**Use in Google AI Studio → Build → open the existing BUSEM Room Booking project.**

```text
Modify the existing BUSEM Room Booking project. Do not create a new project.

MODULE 3 — FIRESTORE RULES AUDIT AND DATABASE INTEGRATION

PROJECT CONTEXT
- Existing frontend: React + Vite.
- Authentication: Firebase Authentication with Google Sign-In, implemented in Module 2.
- Database: Cloud Firestore.
- Firebase plan: Spark (free) only.
- Firestore region: asia-southeast1 (Singapore).
- Deployment target: Netlify connected to GitHub.
- Authorized user domains: @bu.ac.th and @bu.net.
- Admin email: pimchanok.ch@bu.ac.th.
- User explicitly forbids modifying the existing firestore.rules file.
- Admin can create bookings, view all booking details, and cancel any booking.
- Regular authorized users can create bookings, view all booking details, and cancel only their own bookings.

PHASE 0 — REQUIRED INSPECTION AND STOP CONDITIONS

Before changing application code:

A. Inspect the project for the exact existing `firestore.rules` file.
B. Read the entire file. Do not infer its content from filenames, prior descriptions, or generated rules.
C. Inspect the current Firebase initialization, Auth state, Firestore imports, collection names, document paths, and booking queries.
D. Identify the exact Firebase project ID used by the running app.
E. Identify the exact cause of the current “unable to load room booking data / insufficient permission” error if the code and available diagnostics establish it. Do not guess.

Create a concise compatibility report with:
- Whether `firestore.rules` exists.
- The collections/paths covered by its match statements.
- Which reads, creates, updates, and deletes it permits.
- Whether it permits authorized users to read all booking details.
- Whether it permits regular users to create bookings.
- Whether owners can cancel their own bookings.
- Whether `pimchanok.ch@bu.ac.th` can cancel any booking.
- Whether Admin can create bookings.
- Whether the rules validate allowed room IDs, dates, slots, and booking fields.
- Any mismatch between the existing app's Firestore paths/queries and the rules.

STOP if:
- `firestore.rules` is missing or its content cannot be inspected.
- The existing rules do not permit a required operation.
- The rules' authorization model cannot be verified.
- The app is using a different Firebase project than expected and the user has not confirmed it.

When a stop condition applies, do not implement Firestore operations. Report the precise missing information or incompatibility and wait for the user. Do not modify the rules file.

PHASE 1 — FIRESTORE INTEGRATION (ONLY IF PHASE 0 PASSES)

If and only if the existing rules have been inspected and are compatible:

1. Use the existing Firebase app/Auth initialization. Do not initialize Firebase more than once.
2. Add Firestore initialization in a centralized module.
3. Use the exact collection and document paths allowed by the existing rules. Do not invent a different path.
4. Use the existing approved data schema if one is already established. If the rules require a different schema, stop and report the conflict instead of silently changing it.
5. Do not add Cloud Functions, Cloud Run, server credentials, Firebase Admin SDK in the browser, or any paid service.
6. Do not create or modify Firestore Security Rules.
7. Do not expose booking data to signed-out or unauthorized users.

EXPECTED BOOKING BUSINESS RULES
The following requirements must be implemented only if the unchanged rules permit them:

Rooms:
- bce_a2_101 — BCE (A2-101)
- consult_1 — Consult 1
- consult_2 — Consult 2
- consult_3 — Consult 3
- meeting_room_3f — ห้องประชุมชั้น 3

Slots:
- morning — 08:00–12:00
- afternoon — 13:00–17:00

Date rules:
- Gregorian calendar (AD).
- Store booking date as YYYY-MM-DD calendar-date string.
- Do not allow Sunday bookings.
- Saturday is allowed.
- No maximum advance-booking limit.
- Do not allow past dates if the existing product requirements or UI already enforce this; if not defined, do not introduce a new restriction without reporting it.

Booking fields:
Required:
- room identifier
- booking date
- slot identifier
- authenticated owner UID
- owner email
- owner display name

Optional:
- purpose
- participant count (if supplied, positive integer)

READ REQUIREMENTS
- Every authorized signed-in user can read all booking details.
- Use the exact Firestore path and query shape permitted by the inspected rules.
- Handle loading, empty results, permission denied, network errors, and missing index errors separately.
- Do not display a misleading “email not authorized” message for every Firestore error.
- For permission errors, show a clear Thai message that Firestore denied access and provide a retry action.
- Never silently replace a failed live query with mock data.

CREATE REQUIREMENTS
- Authorized lecturers, students, and Admin may create bookings.
- Use an atomic create-only approach supported by Firestore and permitted by the unchanged rules.
- Prevent two users from booking the same room/date/slot simultaneously.
- Prefer a deterministic unique booking document ID based on room ID, date, and slot, if compatible with the existing rules and schema.
- A read-then-write availability check by itself is not sufficient to prevent race conditions.
- If the existing rules cannot validate or permit the atomic create pattern, stop and report the exact limitation. Do not weaken the rules.

CANCEL REQUIREMENTS
- A booking owner can cancel their own booking.
- Admin `pimchanok.ch@bu.ac.th` can cancel any booking.
- Cancellation must be enforced by Firestore Rules, not only by hiding a UI button.
- Ask for confirmation before cancellation.
- After successful cancellation, refresh the affected room/slot state.
- If the existing rules do not permit the correct cancellation operation, stop and report it.

ERROR DIAGNOSTICS
For the current loading problem:
- Capture and classify Firebase error code and message.
- Distinguish permission-denied, unauthenticated, unavailable/network, failed-precondition/index, invalid-argument, and configuration errors.
- Do not expose sensitive tokens or credentials in logs.
- Show concise Thai user-facing messages.
- Keep detailed diagnostic information available in the browser console for development, without logging secrets.
- Do not label a Firestore permission error as an email-domain error unless the Auth check actually failed.

PRESERVE EXISTING APP
- Preserve Module 1 UI and responsive behavior.
- Preserve Module 2 Google Sign-In and sign-out.
- Preserve exact Admin identity: pimchanok.ch@bu.ac.th.
- Admin must be able to book rooms, read all bookings, and cancel any booking, subject to the existing rules.
- Regular authorized users can book rooms, read all bookings, and cancel their own bookings.
- Do not redesign the interface or add unrelated features.

OUT OF SCOPE
- Do not edit `firestore.rules`.
- Do not deploy or publish new Firestore Rules.
- Do not make Firestore public.
- Do not add Cloud Functions or other backend services.
- Do not add paid services or require a credit card.
- Do not implement email notifications, analytics, calendar sync, file uploads, or approval workflows.
- Do not start Module 4 unless the user explicitly asks.

DEFINITION OF DONE
Only if Phase 0 passes and the unchanged rules support the required operations:
- Firestore client is initialized once.
- Authorized users can load booking data.
- All five rooms and both slots reflect live Firestore booking state.
- Admin can create a booking.
- A regular authorized user can create a booking.
- All authorized users can see all booking details.
- Owner can cancel their own booking.
- Admin can cancel another user's booking.
- Duplicate concurrent booking attempts cannot both succeed.
- Sunday booking is blocked.
- Optional purpose and participant count work.
- Firestore errors are classified accurately.
- `npm run build` succeeds.
- `firestore.rules` remains byte-for-byte unchanged.

After work, report:
1. The rules compatibility report.
2. Whether implementation was blocked or completed.
3. Exact files changed (excluding `firestore.rules`, which must not change).
4. Tests performed and results.
5. Any remaining errors.
6. Do not start Module 4.
```

---

## Firebase Console and browser checks

If the AI Studio inspection reports a configuration issue, verify these manually:

1. Firebase Console → confirm the project ID matches `VITE_FIREBASE_PROJECT_ID`.
2. Firebase Console → Firestore Database → confirm the database exists in `asia-southeast1`.
3. Firebase Console → Authentication → Users → confirm the Admin account is the same Google account used in the screenshot.
4. Browser DevTools → Console and Network → inspect the exact Firestore error code and failing request.
5. Confirm the deployed Netlify environment variables match the intended Firebase project.

Do not paste API credentials, access tokens, or private keys into chat. Firebase web config is client configuration, but private service-account credentials must never be used in the frontend.

---

## Acceptance test checklist

Only run these tests after the rules audit confirms the operations are allowed:

- [ ] Admin `pimchanok.ch@bu.ac.th` signs in and loads bookings.
- [ ] Admin can create a booking.
- [ ] A regular verified `@bu.ac.th` user can create a booking.
- [ ] A regular verified `@bu.net` user can create a booking.
- [ ] Every authorized user can see all booking details.
- [ ] A regular user cannot cancel another user's booking.
- [ ] Admin can cancel another user's booking.
- [ ] Owner can cancel their own booking.
- [ ] Two simultaneous attempts for the same room/date/slot cannot both succeed.
- [ ] Sunday cannot be booked.
- [ ] Saturday can be booked.
- [ ] Optional purpose and participant count work.
- [ ] Permission-denied is not misreported as an email-domain problem.
- [ ] `npm run build` succeeds.
- [ ] `firestore.rules` is unchanged.

If any permission test fails, stop and report it. Do not “fix” the failure by changing or weakening `firestore.rules`.
