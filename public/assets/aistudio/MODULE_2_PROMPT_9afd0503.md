# MODULE_2_PROMPT.md
# BUSEM Room Booking — Module 2: Firebase Google Authentication

Status: Ready for implementation  
Prerequisite: Module 1 completed and tested by the user  
Architecture: Follow the existing `PROJECT_BLUEPRINT.md` and preserve the current Module 1 project.

## Before you start

1. Save a restore point using the Google AI Studio checkpoint feature or sync the current project to GitHub.
2. Keep a copy of the working Module 1 version.
3. Create a Firebase project on the **Spark (free) plan** if one has not already been created.
4. In Firebase Console, enable **Authentication → Sign-in method → Google** and register the web app.
5. Do not create Firestore or change any Firestore Security Rules in this module.

The user requires the existing `firestore.rules` file to remain unchanged. It has not yet been provided for inspection. Module 2 must not create, edit, overwrite, or deploy Firestore Rules. The exact rules file must be reviewed before Module 3 implements Firestore reads/writes.

---

## Prompt for Google AI Studio

**Use in Google AI Studio → Build → open the existing BUSEM Room Booking project**

```text
Modify the existing project. Do not create a new project.

MODULE 2 — FIREBASE AUTHENTICATION WITH GOOGLE

OBJECTIVE
Add real Firebase Authentication using Google Sign-In to the existing BUSEM Room Booking React + Vite application. Preserve the complete working Module 1 UI and its existing booking prototype behavior wherever it does not conflict with the authentication requirements.

PROJECT CONTEXT
This is an internal BUSEM room-booking application for lecturers and students.

Authorized email domains:
- Lecturers: @bu.ac.th
- Students: @bu.net

Admin email:
- pimchanok.ch@bu.ac.th

Security level:
- Level 2 — Team/Internal.

Technology:
- Existing React + Vite project.
- Firebase Authentication with Google provider.
- Firebase Spark plan only.
- GitHub source control and Netlify hosting are planned.
- Do not add a server, Cloud Functions, Cloud Run, paid services, or services requiring a credit card.

SCOPE

1. Firebase setup in the existing frontend
- Add the official Firebase JavaScript SDK only if it is not already installed.
- Create a centralized Firebase client configuration module.
- Read Firebase web configuration from Vite environment variables.
- Use environment variable names:
  VITE_FIREBASE_API_KEY
  VITE_FIREBASE_AUTH_DOMAIN
  VITE_FIREBASE_PROJECT_ID
  VITE_FIREBASE_STORAGE_BUCKET
  VITE_FIREBASE_MESSAGING_SENDER_ID
  VITE_FIREBASE_APP_ID
- Initialize Firebase app and Firebase Auth once; avoid duplicate initialization during hot reload.
- Do not add service-account credentials, private keys, or secrets to frontend code.
- Firebase web configuration is public client configuration, not a private secret.
- Add a `.env.example` containing the variable names with blank/example values only.
- Ensure `.env` is ignored by Git if it is not already ignored.
- Do not print actual credentials in logs or UI.

2. Google Sign-In
- Implement Google provider sign-in using Firebase Authentication.
- Use a clear Thai “เข้าสู่ระบบด้วย Google” button on the existing sign-in screen.
- Handle popup-closed, popup-blocked, network, and general authentication errors with readable Thai messages.
- Do not create a custom email/password sign-in flow.
- Provide a sign-out action for authenticated users.

3. Authorization check in the frontend
- After successful Google authentication, inspect the authenticated user's email.
- Require a non-empty email and `emailVerified === true`.
- Accept only email addresses whose domain is exactly `bu.ac.th` or `bu.net`, case-insensitively.
- Do not accept lookalike domains such as `bu.ac.th.example.com`, `notbu.ac.th`, or arbitrary Gmail addresses.
- If the account is not eligible, show a clear Thai message that only verified @bu.ac.th and @bu.net accounts are allowed, then sign the user out.
- Do not treat a hidden button or a React route guard as database security. Firestore Security Rules must enforce access in the later Firestore module.
- Do not add an email allowlist collection or a new backend in this module.

4. Admin identity
- Treat exactly `pimchanok.ch@bu.ac.th` as Admin, case-insensitively.
- All other eligible users are regular users.
- Derive the displayed role from the authenticated email in the frontend.
- Display “Admin” for the specified account and “ผู้ใช้งาน” for other eligible accounts.
- Do not let users choose or edit their own role.
- Do not create an admin management screen or role editor.
- Clearly understand that this frontend role label is not a security boundary; later Firestore Rules must enforce Admin-only cancellation.

5. Authentication state and UI
- Use Firebase `onAuthStateChanged` to restore and track the signed-in session.
- Show a simple loading state while authentication state is being resolved.
- When signed out, show the existing sign-in experience.
- When signed in and eligible, show the existing Module 1 booking dashboard.
- Display the user's Google display name and email in the existing header/profile area, with a sensible fallback if displayName is absent.
- Add a sign-out action.
- If the user is signed in but has an unauthorized email, do not render the booking dashboard; show the access-denied message and sign out.
- Avoid a flash of protected application UI while auth state is still loading.

6. Preserve Module 1
- Keep all five room names, both time slots, date selection, Sunday restriction, responsive layout, visual design, and existing UI components.
- Do not redesign the application.
- Do not remove or rename existing routes, components, IDs, or data fields unless strictly necessary for authentication integration.
- Do not break the local mock booking flow unless authentication gating requires the user to sign in first.
- Clearly label any remaining booking data as prototype/mock data. Module 2 does not connect bookings to Firestore.
- Do not claim that bookings are persisted or protected by Firestore yet.

7. Security and out-of-scope requirements
- Do not create or modify `firestore.rules`.
- Do not create Firestore collections or write booking data to Firestore.
- Do not deploy Firestore Rules.
- Do not add Cloud Functions, Cloud Run, Firebase Storage, email notifications, or paid services.
- Do not put secrets or service-account credentials in browser code.
- Do not claim that client-side domain checks provide complete database security.
- The exact user-supplied `firestore.rules` file must be reviewed before Module 3. If it is incompatible with the required access model, stop and report the conflict; do not change it.

ERROR AND UI STATES
- Initial auth loading.
- Signed out.
- Google popup closed by user.
- Popup blocked.
- Network/authentication failure.
- Authenticated but email missing/unverified.
- Authenticated with an unauthorized email domain.
- Authorized regular user.
- Authorized Admin.
- Sign-out in progress/failure.

DEFINITION OF DONE
- The existing React + Vite app still runs.
- Google Sign-In uses Firebase Authentication.
- Only verified @bu.ac.th and @bu.net accounts are admitted to the app UI.
- `pimchanok.ch@bu.ac.th` is displayed as Admin.
- Other eligible users are displayed as regular users.
- Signed-in state is restored on refresh.
- Sign-out works.
- Unauthorized accounts cannot see the booking dashboard.
- Existing Module 1 room and booking UI remains intact.
- No Firestore reads/writes or Firestore Rules changes are made.
- No private credentials are committed to source control.
- `npm run build` completes successfully.

After implementation:
1. List the files changed.
2. Explain which Firebase Console settings the user must complete.
3. Explain how to configure the local `.env` file without asking the user to paste credentials into chat.
4. Do not start Module 3.
5. Do not claim the module is verified; the user must test it.
```

---

## How to test Module 2

Perform these tests after Google Sign-In has been configured in Firebase:

1. Open the app while signed out. Confirm that the Google sign-in screen appears.
2. Sign in with an eligible, verified `@bu.ac.th` account. Confirm that the booking dashboard appears and the correct name/email are displayed.
3. Sign in with an eligible, verified `@bu.net` account. Confirm that the booking dashboard appears.
4. Sign in with an unauthorized account (for example, a personal Gmail account). Confirm that access is denied, the dashboard is not shown, and the user is signed out.
5. Sign in with `pimchanok.ch@bu.ac.th`. Confirm that the role label says Admin. For another eligible account, confirm that it says ผู้ใช้งาน.
6. Refresh the page while signed in, then sign out. Confirm that the session is restored after refresh and that sign-out returns to the sign-in screen.

If a test fails, send the exact error message or a screenshot of the browser console. Do not proceed to Module 3 until Module 2 has been tested.

---

## Important boundary before Module 3

The user requires an existing `firestore.rules` file to remain unchanged, but that file has not yet been uploaded for inspection. Before Module 3, request the exact file and check whether it supports:
- Reads by authorized signed-in users across all bookings.
- Booking creation by authorized users.
- Owner cancellation.
- Admin cancellation by `pimchanok.ch@bu.ac.th`.
- Validation of allowed room IDs, dates, slots, and booking fields.
- Protection against duplicate room/date/slot bookings.

Do not edit the rules file. If it cannot enforce the required behavior as-is, report the precise incompatibility and wait for the user's decision.
