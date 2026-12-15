# Sunny Sport Club Manager

A lightweight team management dashboard for organizing club info, staff, members, and team operations in a single local web app.

## Overview

This project is a browser-based club management interface built with plain HTML, CSS, and JavaScript. It lets users:

- view a club overview dashboard
- manage team members and roles
- edit club profile details
- switch between English and Khmer UI
- personalize the workspace background
- organize team spotlight and directory information
- store data locally in the browser
- browse public teams, book the stadium, and preview club products without signing in
- get navigation help from the bilingual Sunny Concierge

## Features

- Responsive sidebar navigation and dashboard layout
- Team overview cards and statistics
- Member roster with search and role filtering
- Add, edit, and remove member records
- Club profile management with location and contact details
- Team management and administration controls
- Self-service member sign-up with a real email address or international phone number
- Sign in with email, phone number, or username
- Self-service password recovery by email/SMS code or a saved backup code
- **Shared accounts across devices** (phone, tablet, PC) through Supabase Auth
- Public team, booking, shop, and contact pages; sign-in is required for account settings and staff tools
- Animated, colourful welcome screen after sign-in with the member's name and role
- Owner, Admin, Developer, and Coach accounts issued only by the club owner
- Role-based team creation: Owner, Admin, Developer, or Coach
- Team Leader and Team Manager access assigned by the team Coach
- Fast bulk member import (paste up to 50 people at once)
- Animated football-themed landing screen with optional stadium sound
- Language toggle for English / Khmer
- Workspace background customization
- Stadium booking with weekday/weekend rates and Telegram confirmation
- Product catalogue preview for bookstore items, drinks, snacks and club merchandise
- Icon-led club contacts, Telegram QR codes, and a navigation assistant with direct staff contacts when it cannot answer
- **Automatic text contrast** that keeps text readable on any background colour or photo
- **Editable content files** for teams, staff, accounts, logos and photos
- Local browser storage keeps teams, members, and appearance settings per device

## Project structure

```text
.
├── index.html
├── app.js
├── styles.css
├── data/
│   ├── teams.js       ← team names, logos, contacts
│   ├── staff.js       ← coaches, players and staff
│   ├── accounts.js    ← seed usernames, passwords and roles
│   └── README.md      ← editing guide
├── assets/
│   ├── logos/         ← put team logos here
│   └── photos/        ← put staff/player photos here
├── api/
│   ├── _lib/auth.js   ← shared server helpers (never exposed as a route)
│   ├── health.js      ← Supabase keepalive and status check
│   └── auth/          ← register, login, session, recovery, account management
├── supabase/
│   └── migrations/    ← keepalive table used by the daily health check
├── vercel.json        ← API region (Seoul) and daily health cron
├── .env.example       ← list of required secrets (no values)
├── AGENTS.md          ← instructions for VS Code AI agents
├── .gitignore
└── README.md
```

## Shared accounts

Accounts are stored in Supabase Auth, so the same email, phone number, username,
and password work on every device. The browser still keeps teams, members, and
appearance settings locally.

- **Public sign-up** accepts real email addresses and international phone numbers.
- **Staff accounts** created by an Owner or Admin in the app are saved to Supabase
  and can sign in on any device.
- **Role changes** made by an Owner or Admin are also saved to Supabase.
- **Sessions** last 30 days; signing out clears the session on that device.
- **Offline / local fallback**: if the API is unreachable (for example, opening
  `index.html` without the API), the app falls back to local accounts.
- **Migration**: if an account exists only in this browser, signing in with it
  once while the API is reachable copies it to the shared database. After that it
  works on other devices.

Phone numbers are mapped to a private synthetic email internally
(`<digits>@phone.sunnyclub.app`), and staff accounts use
`<username>@staff.sunnyclub.app`. These addresses are not real mailboxes.

## Run locally

### Option 1: Serve with the API (shared accounts)

The API routes run on Vercel Functions. Install the CLI once and start the local
server from the project folder:

```bash
npm install -g vercel   # once
vercel env pull .env.local
vercel dev
```

Then open the address printed by `vercel dev` (usually
`http://localhost:3000`). Shared accounts work here because the same API routes
run locally.

### Option 2: Serve static files only (local accounts)

From the project folder, run:

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

Without the API, sign-in falls back to accounts stored in this browser only.
Opening `index.html` directly works for public browsing, local bookings, and
local accounts. Self-service password recovery uses the hosted auth API; when
opened directly as a `file://` page, users can contact the owner or admin from
the recovery dialog instead.

## Deploy to Vercel

1. Push this repository to GitHub (`OukDmsc/sunnysportclub`).
2. In Vercel, import the repository.
3. Use the `main` branch and the repository root.
4. Choose the **Other** framework preset. Leave the build command empty and
   use `.` as the output directory.
5. Add these Environment Variables in **Project → Settings → Environment
   Variables** for Production and Preview:

   | Name | Purpose |
   | --- | --- |
   | `SUPABASE_URL` | Supabase project URL |
   | `SUPABASE_ANON_KEY` | Supabase public API key (used to verify passwords) |
   | `SUPABASE_SERVICE_ROLE_KEY` | Server-only admin key (never expose in the browser) |
   | `AUTH_SECRET` | Long random string used to sign 30-day session tokens |
   | `INFOBIP_API_KEY` | Server-only Infobip API key for recovery SMS and email |
   | `INFOBIP_BASE_URL` | Infobip API base URL from your account, e.g. `https://xxxxx.api.infobip.com` |
   | `INFOBIP_SENDER` | Approved Infobip SMS sender name or phone number |
   | `INFOBIP_EMAIL_SENDER` | Approved Infobip email sender address |

6. Deploy. Vercel serves `index.html`, `styles.css`, `app.js`, `data/` and
   `assets/` as static files and turns `api/auth/*` into serverless functions.

`SUPABASE_SERVICE_ROLE_KEY` must stay server-side. Do not put it in `app.js`,
`data/`, or any file committed to Git. `.env.local` is already gitignored.
`api/_lib/` is not deployed as a public route.

### Password recovery

Members reset a forgotten password from **Forgot password?** on the sign-in
screen:

1. Enter the username, email address, or phone number on the account.
2. Tap **Send verification code**. A six-digit code is sent through Infobip to
   the registered email address or phone number.
3. Enter the code and choose a new password.

Details:

- Codes expire after **10 minutes** and can only be used once.
- A member can also enter a private backup recovery code saved in **My Account**.
  This works even when email or SMS delivery is unavailable.
- After a successful reset, every outstanding recovery code is cleared and all
  existing sessions for that account are invalidated. The member must sign in
  again with the new password.
- The API always returns a generic response, so it does not disclose whether an
  account or contact exists.
- If Infobip is not configured, the request returns `503` and the dialog shows
  the club's Telegram and phone links instead.

Configure the shared `INFOBIP_API_KEY` and `INFOBIP_BASE_URL`, plus the matching
`INFOBIP_EMAIL_SENDER` or `INFOBIP_SENDER`, in Vercel for Production and Preview.

### Keeping Supabase awake

Free Supabase projects pause after about a week without database activity. When
a project is paused, sign-in and password recovery fail until it is restored.

- `vercel.json` schedules `/api/health` once a day at 03:00 UTC.
- The health check reads `public.keepalive`, which counts as database activity.
- Apply `supabase/migrations/20261127000000_keepalive.sql` once to create the
  table. It is safe to run more than once.
- Check the current state at `/api/health`. It returns
  `{ "ok": true, "supabase": "up", "recovery": "configured" }` when everything
  is ready.

If a project does pause, restore it from the Supabase dashboard, or with the
Management API:

```bash
curl -X POST "https://api.supabase.com/v1/projects/<project-ref>/restore" \
  -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN"
```

## Troubleshooting sign-in and recovery

Start with the health check:

```bash
curl https://sunnysportclub.vercel.app/api/health
```

| Response | Meaning | Fix |
| --- | --- | --- |
| `supabase: "up"`, `recovery: "configured"` | Ready | None |
| `supabase: "down"` or `http_*` | Supabase is paused, deleted, or unreachable | Restore the project or check `SUPABASE_URL` |
| `supabase: "not_configured"` | Missing `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, or `AUTH_SECRET` | Add them in Vercel |
| `recovery: "not_configured"` | Missing Infobip settings | Add `INFOBIP_API_KEY`, `INFOBIP_BASE_URL`, and a sender, then redeploy |
| `recovery: "partial"` | Only one delivery channel is configured | Add the missing email or SMS sender; `recoveryEmail` and `recoverySms` show which channels work |
| Login returns `503 service_unavailable` | The API cannot reach Supabase | Fix Supabase; the browser falls back to local accounts in the meantime |

If the API is unreachable, the app still allows local browser accounts as a
temporary fallback. Shared accounts and password recovery always need Supabase
and the API.

## Edit content without coding

You do not need to touch `app.js`, `index.html` or `styles.css` to change club content.

| What you want to change | File to edit |
| --- | --- |
| Team names, categories, locations, contacts | `data/teams.js` |
| Coaches, captains, players and staff | `data/staff.js` |
| Usernames, passwords and login roles | `data/accounts.js` |
| Team logos | `assets/logos/` then reference the path in `data/teams.js` |
| Staff and player photos | `assets/photos/` then reference the path in `data/staff.js` |

Each data file contains a commented example. Copy it, remove the comment
markers, change the values, and save.

### How changes are applied

1. Save the data file.
2. Refresh `index.html` in your browser.
3. The app notices the file changed and updates its saved browser data.

When you change a data file, matching teams, people and accounts are updated.
Items you created inside the website itself are kept.

### Link people to teams

`data/staff.js` uses `teamId`, which must match an `id` in `data/teams.js`:

```js
// data/teams.js
{ id: "senior-football", name: "Sunny Senior FC" }

// data/staff.js
{ id: "staff-alex", teamId: "senior-football", name: "Alex Morgan", role: "Head Coach" }
```

### Add a logo or photo

1. Copy the image into `assets/logos/` or `assets/photos/`.
2. Use the file path in the data file:

```js
logo: "assets/logos/senior-fc.png",
photo: "assets/photos/alex-morgan.jpg",
```

Recommended: square images, logos at least 256 x 256 px, photos around
600 x 600 px. Keep each file under 1 MB.

### Passwords and security

Passwords for **shared accounts** are hashed by Supabase and never stored in this
repository. The browser only keeps the 30-day session token.

`data/accounts.js` and browser-created local accounts store passwords as readable
text because they are fallback data for offline/local use:

- Use local accounts only for a private/local club tool.
- Do not put real secrets in `data/accounts.js` if you publish the site.
- Accounts created through the website while the API is reachable go to Supabase
  and do not store a readable password locally.

The built-in owner account `ddomm7` still works and is not listed in
`data/accounts.js` because its password is stored as a secure hash.

## Automatic text contrast

When you change the workspace background colour or upload a background photo,
the app calculates the background brightness and picks a readable text colour
automatically:

- light background → dark text
- dark background → light text
- muted text and accent lines are adjusted to keep enough contrast
- photo backgrounds get a contrast overlay before the text colour is chosen

This happens live while you drag the colour picker, so the interface stays
legible without manual CSS changes.

## Using VS Code with an AI agent

This project is set up to be friendly to VS Code coding agents:

- Content lives in small, clearly commented files under `data/`.
- Images live under `assets/`.
- `AGENTS.md` explains the rules an agent should follow.

Example prompts you can give an agent:

- "Add a new team called Sunny U16 to `data/teams.js`."
- "Add three players to `data/staff.js` for team `senior-football`."
- "Create a staff account for the new coach in `data/accounts.js`."
- "Check that the automatic text contrast still works after my changes."

## Notes

- Accounts are shared across devices through Supabase Auth.
- Teams, members, and appearance settings are stored in the browser using local
  storage, so they stay on the current device.
- To move team/member data to another browser, edit the files in `data/` and
  refresh there.
- If an older account exists only in one browser, sign in with it once while the
  site is online so it is copied to the shared database.

## Tech stack

- HTML
- CSS
- JavaScript
- Supabase Auth (accounts)
- Vercel Functions (API)

## License

This project is provided as a local utility for team management and is not packaged with a formal external license file.
