# Ekansh USG — Ultrasonography Reporting Portal

A web portal for creating, signing and sharing ultrasound (USG) reports. It is a
**sibling app to Ekansh HMIS** and shares the same Firebase backend (Auth,
patients, Cloud Functions). Built to mirror the HMIS web stack.

## Stack
- Vite 5 + React 18 + TypeScript + Tailwind CSS 4
- TanStack React Query · react-router · Firebase 11 (web SDK)
- Server-authoritative writes via Cloud Functions (in `ekansh_hmis/functions`)
- Server-side PDF generation (Puppeteer + headless Chromium) in a Cloud Function

## Layout
```
web/                 # this Vite app
  src/lib/           # firebase, auth, callables, types, obstetric calc, templates
  src/app/AppShell   # shared sidebar/header shell
  src/pages/         # Dashboard, Patients, NewReport, Reports, Templates, Admin, Verify, Login
```
The backend functions live in the **HMIS** repo: `ekansh_hmis/functions/src/handlers/usg/`.

## Local development
```bash
cd web
npm install
npm run dev          # http://localhost:5174
```
`web/.env.local` points at the shared `ekansh-hmis-dev` Firebase project. Sign in
with an existing HMIS user (the account must have a `hospital_id`).

## Backend deploy (from ekansh_hmis/)
```bash
firebase deploy --only functions,firestore:rules,firestore:indexes,storage
```
New collections: `usg_reports`, `usg_drafts`, `usg_templates`.
New Storage paths: `usg_images/{hospitalId}/...`, `usg_pdfs/{hospitalId}/...`.

Set the verify-link base URL for the PDF QR code (Cloud Functions env):
```
USG_VERIFY_BASE_URL=https://<your-usg-domain>
```

## Web deploy
Vercel (or any static host): build `web/` and serve `dist/` with SPA rewrites
(see `web/vercel.json`).

## Scan types (v1)
Abdomen + Pelvis · Obstetric (with Hadlock GA/EFW/EDD) · Pelvis / TVS · KUB ·
Thyroid · Generic. Templates are editable per-hospital in the Templates page.

> ⚠️ Obstetric calculations (`web/src/lib/obstetric.ts`) use published Hadlock
> formulas as a reporting aid and must be reviewed by the radiologist before
> clinical use.
