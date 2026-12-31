---
name: ui-change
description: >-
  Edit the React + Tailwind v4 frontend safely and rebuild frontend/dist so the
  FastAPI server serves the updated UI. Use when changing files in frontend/.
---

# UI Change Workflow

## Rules
- All UI source files live in `frontend/src/` (`App.jsx`, `Dashboard.jsx`, `Findings.jsx`, `Chat.jsx`, `WebScan.jsx`, `ui.jsx`, `api.js`, `brand.js`, `index.css`, `main.jsx`).
- Render all project, finding, evidence, scanner, and model content as plain JSX text — never use `dangerouslySetInnerHTML` or `innerHTML`.
- Keep all API calls going through `frontend/src/api.js` so `X-Requested-With: cybershield` is always attached.
- Preserve human confirmation prompts on finding and web-scan status changes (`confirmed_by_user: true`) and the authorization checkbox on website review.
- Ask the user before adding any npm dependency.

## Steps
1. Make the minimal change in `frontend/src/`.
2. For interactive development (optional): run `cd frontend && npm run dev` (Vite proxies `/api` to `http://127.0.0.1:8000`).
3. Rebuild the static bundle served by FastAPI:
   `cd frontend && npm run build`
   (Run `npm install` first only if `frontend/node_modules` is missing and dependencies have not changed.)
4. Run `.\test.bat` from the repo root if backend or API behavior was also touched.
5. Verify the updated `frontend/dist/` loads cleanly at `http://127.0.0.1:8000` (if running the app).
