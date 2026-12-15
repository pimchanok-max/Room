# PROJECT_BLUEPRINT.md
# BUSEM Room Booking System

Version: 1.0  
Status: Designed — pending Firestore Rules inspection  
Last updated: 2026-12-15

## 1. Project Goal

Build a simple, responsive room-booking web application for BUSEM faculty teaching, meetings, and activities. The system must let authorized lecturers and students sign in with Google, view all room bookings, reserve an available room for a date and time slot, and cancel bookings according to their permissions.

## 2. Users and Security

### User groups
- Lecturer: Google account using `@bu.ac.th`.
- Student: Google account using `@bu.net`.
- Admin: `pimchanok.ch@bu.ac.th`.

### Permissions
- All authorized signed-in users can view all booking details.
- Lecturers and students can create bookings and cancel their own bookings.
- The designated Admin can create bookings, view all booking details, and cancel any booking. Admin retains the normal booking capabilities available to lecturers and students.
- Only the two approved email domains may use the application.
- Google Sign-In is the only sign-in method.

### Security level
Level 2 — Team/Internal.

### Security requirements
- Firebase Authentication with Google provider.
- Validate the signed-in user's email domain and verified-email status.
- Firestore Security Rules must enforce authorization, ownership, and Admin cancellation. Client-side checks are for user experience only and are not security controls.
- Never put secrets or service-account credentials in frontend code.
- Do not expose data to signed-out or unauthorized users.
- The user explicitly requires the supplied `firestore.rules` file to remain unchanged. **That file has not yet been provided in the accessible conversation files, so its contents and compatibility have not been verified. Do not deploy or enable real booking writes until the exact file has been reviewed. Do not edit or replace it.** If its existing rules cannot support the requirements, stop and report the conflict for the user to decide.

## 3. Technology and Hosting

- Frontend: React.
- Build tool: Vite.
- Authentication: Firebase Authentication, Google provider.
- Database: Cloud Firestore.
- Firebase plan: Spark (free) only.
- Source control: GitHub.
- Hosting/deployment: Netlify connected to GitHub.
- No service requiring a credit card.
- No Cloud Functions, Cloud Run, Firebase Storage, or other paid/billing-required services.
- Firebase web configuration may be present in the frontend; private credentials and secrets may not.
- Firestore location: `asia-southeast1` (Singapore), confirmed by the user. This location is a one-time project decision.

## 4. Rooms

Use stable IDs and these display names:

| Room ID | Display name |
|---|---|
| `bce_a2_101` | BCE (A2-101) |
| `consult_1` | Consult 1 |
| `consult_2` | Consult 2 |
| `consult_3` | Consult 3 |
| `meeting_room_3f` | ห้องประชุมชั้น 3 |

These five rooms are fixed for Version 1; no room-management interface is required.

## 5. Booking Rules and Workflow

### Booking slots
- Morning: `08:00–12:00`.
- Afternoon: `13:00–17:00`.
- One booking occupies one entire room/date/slot combination.
- A room may have one booking per date and slot.
- Different rooms may be booked for the same date and slot.
- A user may book different rooms or different slots, subject to availability.
- No Sunday bookings.
- Saturday bookings are allowed.
- No maximum advance-booking window.
- Use the Gregorian calendar (AD) in the interface and store dates in `YYYY-MM-DD` format.
- Store and display the booking date consistently as a calendar date; do not shift it through timezone conversion.

### Required and optional inputs
Required:
- Room
- Booking date
- Time slot

Optional:
- Purpose
- Participant count

If participant count is provided, it must be a positive whole number. If purpose is blank, omit it or store an empty value consistently.

### Create booking
1. User signs in.
2. User chooses a room, date, and slot.
3. The UI displays whether the slot is available.
4. User may optionally enter purpose and participant count.
5. The application attempts to create the booking using a deterministic document ID for the room/date/slot and a Firestore transaction or equivalent create-only operation.
6. If the booking already exists, show a clear conflict message and refresh availability.
7. A successful booking displays the booker's Google profile display name (with a safe fallback if unavailable).

Do not rely on a read-then-write check alone to prevent simultaneous duplicate bookings. The unique document ID and atomic create behavior must prevent two users from successfully claiming the same slot.

### Cancel booking
- Owner may cancel their own booking.
- Admin `pimchanok.ch@bu.ac.th` may cancel any booking.
- Ask for confirmation before cancellation.
- After successful cancellation, the slot becomes available.
- Do not provide cancellation controls to other users.
- Firestore Rules must enforce these permissions; hiding a button is not sufficient.

### Booking visibility
Every authorized signed-in user can view all booking details:
- Room
- Date
- Time slot
- Booker display name
- Purpose, when supplied
- Participant count, when supplied

## 6. Data Model (proposed; confirm against the supplied Rules before implementation)

### Collection: `bookings`

One document per room/date/slot. Proposed document ID:

`{roomId}_{YYYY-MM-DD}_{slotId}`

Example:

`consult_1_2027-01-18_morning`

Proposed fields:
- `roomId`: string
- `roomName`: string
- `bookingDate`: string (`YYYY-MM-DD`)
- `slotId`: string (`morning` or `afternoon`)
- `slotLabel`: string
- `purpose`: string (optional)
- `participantCount`: number (optional)
- `ownerUid`: string
- `ownerEmail`: string
- `ownerName`: string
- `createdAt`: Firestore server timestamp

No separate user collection is required for Version 1 unless the existing security rules require one. No booking history/audit log is included in Version 1.

### Queries
- Query bookings for a selected date or date range.
- Query bookings for a selected room/date if needed.
- Avoid reading the entire collection when a date-range query is sufficient.
- Add only indexes required by actual queries and Firestore's index error guidance.

**Important:** The proposed collection, document ID, fields, and operations are not final until the unchanged `firestore.rules` file is inspected. Do not silently alter the schema to work around incompatible rules.

## 7. Main Screens and UX

### Design direction
A modern university booking system, intentionally different from the supplied “Daylight” wellness dashboard reference.

Visual direction:
- Clean, professional, calm, and readable.
- White or very light neutral background.
- Deep navy as the primary color, with restrained blue/teal accents.
- Clear availability states (available / booked).
- Minimal decoration; avoid unnecessary cards, nested panels, and dense text.
- Responsive and mobile-first.
- Thai-friendly font stack such as `Sarabun`, `Noto Sans Thai`, and sans-serif fallback.
- UI date format uses AD.
- Interface language: Thai by default, with room names preserved as specified.

### Main screens
1. Sign-in screen with a Google sign-in button.
2. Booking dashboard:
   - Date selector.
   - Five rooms and their morning/afternoon availability.
   - Booker name and booking details for occupied slots.
   - Clear action to book an available slot.
3. Booking form:
   - Room/date/slot preselected where possible.
   - Optional purpose and participant count.
   - Confirmation and error states.
4. Booking details/cancellation:
   - Details visible to all authorized users.
   - Cancel action only for owner or Admin, with confirmation.

No analytics dashboard, email notifications, file uploads, calendar integrations, or approval workflow in Version 1.

## 8. Error, Loading, and Empty States

- Signed out: show sign-in screen.
- Unauthorized email domain: explain that only `@bu.ac.th` and `@bu.net` accounts are permitted.
- Loading: show a simple loading indicator.
- No bookings for selected date: show all rooms/slots as available.
- Slot already taken: show a conflict message and refresh availability.
- Network or Firestore error: show a readable error and retry option.
- Invalid Sunday selection: prevent submission and explain Sunday is unavailable.
- Cancellation: show confirmation, then success or error feedback.

## 9. Deployment Plan

1. Create Firebase project on Spark.
2. Select Firestore location `asia-southeast1` before creating the database.
3. Enable Google Authentication.
4. Register the web app and configure Firebase web settings.
5. Review the user's exact `firestore.rules` file without modifying it.
6. Create the GitHub repository and push the React/Vite project.
7. Connect the repository to Netlify.
8. Configure build command `npm run build` and publish directory `dist`.
9. Add required public Firebase web configuration as Netlify environment variables if preferred.
10. Test sign-in, authorization, booking conflicts, visibility, and cancellation on the deployed site.

No deployment is considered verified until the user tests it and reports the result.

## 10. Milestones (one module at a time)

1. **Module 1 — Foundation and UI:** React/Vite app structure, responsive booking dashboard mock UI, room/slot states using local mock data only.
2. **Module 2 — Firebase Authentication:** Google sign-in, sign-out, domain checks, Admin identity display. Do not proceed until the Rules compatibility issue is addressed.
3. **Module 3 — Firestore and Security Integration:** inspect and confirm compatibility of the unchanged `firestore.rules`; connect Firestore and implement authorized reads/writes only if the existing rules permit them.
4. **Module 4 — Booking Workflow:** create bookings, atomic duplicate prevention, Sunday restriction, optional fields, and cancellation permissions.
5. **Module 5 — Netlify Deployment:** GitHub integration, environment configuration, deploy, and production smoke test.
6. **Module 6 — Final QA:** audit access control, booking conflicts, responsive behavior, error states, and accidental secret exposure. Audit only; no new features.

## 11. Decisions Log

| Decision | Confirmed value |
|---|---|
| App purpose | BUSEM room booking for teaching and faculty activities |
| Users | Lecturers and students |
| Lecturer domain | `@bu.ac.th` |
| Student domain | `@bu.net` |
| Sign-in | Google |
| Admin | `pimchanok.ch@bu.ac.th` — can book rooms, view all bookings, and cancel any booking |
| Security level | Level 2 — Team/Internal |
| Cancellation | Owner and Admin |
| Admin booking | Admin can create bookings like any other authorized user |
| Booking visibility | All authorized users see all booking details |
| Advance booking | Unlimited |
| Sunday | Not allowed |
| Saturday | Allowed (assumption from “Sunday only is prohibited”) |
| Calendar | Gregorian / AD |
| Firestore region | `asia-southeast1` (Singapore) |
| Frontend | React + Vite |
| Backend services | Firebase Auth + Cloud Firestore |
| Hosting | Netlify |
| Source control | GitHub |
| Billing | No credit card; Spark/free services only |
| Security rules | User-supplied `firestore.rules` must not be modified; file not yet available for inspection |

---

# Module 1 Prompt — Foundation and UI

**Use in Google AI Studio → Build → New App**

```text
You are building Module 1 of the BUSEM Room Booking System.

OBJECTIVE
Create the React + Vite frontend foundation and a polished, responsive UI prototype for a university room-booking application. This module is UI and local mock data only. Do not connect Firebase yet.

TECH STACK
- React
- Vite
- JavaScript
- Plain CSS or CSS modules
- Do not add a backend, server, paid service, or dependency that requires a credit card.
- Keep the project compatible with later Firebase Authentication, Cloud Firestore, GitHub, and Netlify integration.

PRODUCT CONTEXT
The application is for BUSEM lecturers and students to book five rooms:
1. BCE (A2-101), id: bce_a2_101
2. Consult 1, id: consult_1
3. Consult 2, id: consult_2
4. Consult 3, id: consult_3
5. ห้องประชุมชั้น 3, id: meeting_room_3f

Each room has two booking slots:
- Morning: 08:00–12:00, id: morning
- Afternoon: 13:00–17:00, id: afternoon

The interface uses the Gregorian calendar (AD). Sunday is not bookable; Saturday is bookable. Advance booking has no maximum limit.

DESIGN DIRECTION
Create a modern, professional university booking interface. It must look clearly different from a wellness or lifestyle dashboard.
- Minimal, clean, calm, and easy to scan.
- Light neutral background, deep navy primary text, restrained blue/teal accents.
- Use clear visual states for Available and Booked.
- Avoid excessive cards, decorative illustrations, nested panels, and unnecessary text.
- Mobile-first responsive layout; it must also look good on desktop.
- Use a Thai-capable font stack: Sarabun, Noto Sans Thai, sans-serif.
- Main UI labels should be in Thai. Preserve the room names as supplied.
- Use accessible contrast, visible focus states, and semantic buttons/labels.

SCREENS AND UI
1. App header:
   - BUSEM Room Booking title.
   - A simple placeholder avatar/name area marked as demo user.
   - Do not imply real authentication exists.

2. Booking dashboard:
   - Date selector with AD date display.
   - A clear note that Sundays cannot be booked.
   - List or compact grid of exactly five rooms.
   - For each room, show Morning and Afternoon slots.
   - Each slot must show Available or Booked.
   - Booked slots show mock booker name and available mock details.
   - Available slots have a clear “จองห้อง” action.
   - Keep the layout usable on narrow mobile screens without horizontal scrolling.

3. Booking form:
   - Open when the user selects an available slot.
   - Room, date, and time slot should be prefilled and visible.
   - Required fields: room, date, time slot.
   - Optional fields: purpose and participant count.
   - Participant count, if entered, must be a positive whole number.
   - Include cancel/back and submit actions.
   - Since this is mock-only, submitting may add a local mock booking in React state. Clearly label the prototype behavior and do not persist data.

4. Booking details:
   - Display room, date, slot, mock booker name, purpose, and participant count when present.
   - Provide a mock cancel action only for the mock owner or mock Admin.
   - Ask for confirmation before mock cancellation.
   - Make clear this is a UI prototype, not real security.

MOCK DATA AND INTERACTION
- Use a small, clearly separated local mock dataset.
- Include a few sample bookings across the five rooms so both Available and Booked states are visible.
- Use React state for date selection, opening/closing the form, mock submission, and mock cancellation.
- Do not hardcode a claim that a booking is actually saved to a database.
- Prevent choosing Sunday in the UI.
- Do not allow a mock booking to replace an already booked room/date/slot.
- Show a friendly conflict message if the selected slot is no longer available in local state.
- Keep room IDs, slot IDs, and display labels in one reusable constants file or clearly centralized data structure.

ARCHITECTURE
- Use a simple, maintainable component structure.
- Separate room/slot constants, mock data, and UI components.
- Keep Firebase integration out of this module.
- Do not create fake Firebase configuration or placeholder authentication logic.
- Do not add unused dependencies.
- Ensure `npm run build` works.

PRESERVE AND SCOPE
- This is a new project foundation.
- Do not introduce a different framework.
- Do not add analytics, notifications, calendar integrations, file uploads, approval workflows, or admin management screens.
- Do not create or modify firestore.rules.
- Do not claim real authentication, database persistence, or production security.
- Keep the code ready for Firebase integration in later modules without prematurely implementing it.

DEFINITION OF DONE
- React + Vite project starts successfully.
- `npm run build` completes without errors.
- All five rooms and both time slots are displayed.
- Date selection uses AD.
- Sundays cannot be selected for booking.
- Available and Booked states are visually distinct.
- Booking form supports optional purpose and participant count.
- Mock booking and cancellation work in local React state.
- Responsive layout works on mobile and desktop.
- No Firebase connection or real user data is present.

After implementation, explain briefly which files were created and how to run the project. Do not start Module 2.
```

## How to test Module 1

1. Open the preview and confirm that all five rooms appear.
2. Select a date and check that morning and afternoon slots are displayed.
3. Try selecting a Sunday for booking; the UI should prevent it.
4. Open an available slot, enter a purpose and participant count, then submit. The mock booking should appear.
5. Try booking the same room/date/slot again; it should show a conflict.
6. Test the layout on a narrow mobile viewport and run `npm run build`.

If something fails, send me the exact error text or a screenshot of the browser console. Do not continue to Module 2 until Module 1 has been tested.

---

## Important pre-implementation note

The `firestore.rules` file required by the user has not been uploaded in the accessible files so far. Module 1 deliberately avoids Firebase and does not modify any security rules. Before Module 3 (real Firestore reads and writes), upload the exact rules file so its compatibility can be checked. It will not be edited without explicit permission.
