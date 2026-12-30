# Bartender System - Project Rules

## 1. Error handling with `bartender-desktop/src/services/api.ts`
- The Axios response interceptor rejects plain objects `{ message, success: false, data, status }`, **not** `Error` instances.
- Never write `err instanceof Error ? err.message : ...` or read only `err.response?.data?.message` in `bartender-desktop`.
- Always use `extractApiErrorMessage(err, fallback)` from `src/utils/apiError.ts`.

## 2. Mongoose subschemas (backend)
- Never put `type: { default: {} }` inside a nested object schema (`schedule`, `attendance`, `performance`, `compliance`). `type` is reserved in Mongoose and collapses the entire subschema to `{ default, _id }`, silently stripping or failing nested dot-path updates.
- When updating nested subdocuments (`$set`/`$inc` on `schedule.*`, `attendance.*`, `performance.*`), guard legacy MongoDB documents that may store `null` for the parent object.
- Always parse and iterate `YYYY-MM-DD` dates in UTC (`Date.UTC` / `getUTC*`) on the backend to avoid timezone drift.
- After editing any controller/util, run `node --check <file>` and inspect for duplicate `const` declarations in the edited region.

## 3. UI & Theme invariants (`bartender-desktop`)
- Use `--dash-*` semantic tokens from `src/styles/dashboard-theme.css` so Day and Night themes work via `.dash-shell[data-theme="dark|light"]`. Never hardcode legacy `#0D1117`, `#161B22`, `#30363D`, or Tailwind `dark:` variants on themed pages.
- Every migrated page must be registered in `isThemedRoute` inside `src/layouts/DashboardLayout.tsx` and use `w-full space-y-4 pb-6` as its root wrapper.
- Do not use native browser dialogs (`confirm()`, `alert()`); use inline confirmations or themed modals.
- Do not ship hardcoded mock data or static non-editable cards claiming to control live features. Wire configurable sections to real MongoDB endpoints (`SystemConfig`, `SpecialEvent`, etc.) or remove them.
- Avoid em dashes (`—`) in user-facing Spanish copy, UI labels, and comments.

## 4. Production backend reminder
- Desktop builds talk to `https://barproyectov-2.onrender.com`. Any fix under `backend/` requires commit, push, and Render redeploy before testing in production.

## 5. Shell syntax on Windows
- This environment runs Windows PowerShell 5.1: do not use `&&` or `||` chaining, and use single-quoted here-strings (`@' ... '@ | node --input-type=module`) for inline Node scripts containing `$` (like `$inc`, `$set`).
