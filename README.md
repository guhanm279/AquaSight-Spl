# 🌊 AquaSight — AI-Based Urban Flood Hazard Mapping & Real-Time Alerts

**Report → Verify → Map → Alert** for one ward / campus / community.
Residents upload a flood photo + location; AI verifies it; verified reports appear on a live map, merge into hotspots,
get a hazard score, and trigger website alerts (and optionally Telegram).

## Quick start

This repository runs a TypeScript/Express API and React/Vite frontend. Use Node.js 24 and Python 3 for MobileNetV2
inference; if Python or TensorFlow is unavailable, Hydro-Vision continues as a fallback.

```bash
npm ci
npm run dev
```

The development server is available at `http://localhost:3000`. To use MobileNetV2 locally, install the model
dependencies in a Python environment and set `AQUASIGHT_PYTHON` to that environment's Python executable.
Configure secrets using environment variables or a local `.env` file; never commit `.env`.

## Deploy to Render

The root `render.yaml` defines a native Node web service and its build, start, health-check, and model-worker settings.
In Render, create a **Blueprint** from this repository and select the `main` branch. For an existing manual service,
set its runtime to **Node**, build command to the `buildCommand` in `render.yaml`, start command to `npm start`,
and health-check path to `/api/config`.

The build installs JavaScript dependencies with `npm ci`, creates a Python virtual environment, installs
`requirements.txt` (TensorFlow CPU, NumPy, and Pillow), and builds the frontend. The included `.node-version`
selects Node 24.24.0. Set `ADMIN_USERNAME`, a strong `ADMIN_PASSWORD`, and any optional integration credentials in
Render's Environment settings; do not put secrets in `render.yaml` or Git.

For Docker deployments, the root Dockerfile builds and runs the same Node app and Python model worker. Build and run
it with:

```bash
docker build -t aquasight .
docker run --env-file .env -p 3000:3000 -e PORT=3000 aquasight
```

Render's local filesystem is ephemeral unless a persistent disk is configured. This prototype keeps reports and
uploaded photos in process memory, so they do not survive restarts or deploys; persistent storage/database support
is needed before using it for durable reporting. AquaSight is not an official emergency-warning service.

## The interface — "Deep Ocean Intelligence"

The UI follows the design system (`docs/design/aquasight_design_system.md`): dark marine surfaces
(`#071827 → #0B2538 → #102F43`), teal/cyan accents, Manrope / Inter / JetBrains Mono type, 1 px structural borders, a fixed
256 px sidebar with a top status bar, and risk colours (red / amber / green) used **only** for severity, hazard scores and alerts.
Tokens live in `src/styles/theme.css`; pages and reusable components live under `src/`. Pages are bookmarkable (`?page=map`, `alerts`, …).
The interface includes restrained rain/water motion and honors the device's reduced-motion preference.

Design decisions worth knowing:
* Controls that would do nothing are not drawn (e.g. the mock-up's search box and sample-photo button).
* The mock-up's Mumbai sample data is replaced with live data; empty states show `—` or "Awaiting…" instead of invented numbers,
  and a **DEMO DATA** tag appears whenever demonstration reports are present.
* Alert thresholds follow *your design document* (High ≥ 7, Moderate 4–6.9), not the mock-up's 7.5 / 4.5.

## Making the AI work

The app combines the included MobileNetV2 model with Hydro-Vision when TensorFlow can be loaded.
Matching predictions are averaged; disagreement goes to manual review. If Python, TensorFlow, or the model
is unavailable, Hydro-Vision remains active as a fallback. Set `AQUASIGHT_BACKEND=none` to disable
automatic classification. Model inference dependencies are declared in `requirements.txt`, and the model
is `ai_model/model/aquasight_flood_model.keras`. This repository does not include training scripts or labeled
training data. Validate against real held-out flood and non-flood photos before relying on automatic verification.

## What happens when someone submits a report

1. Photo is validated, re-encoded (GPS/EXIF removed from the stored copy) and fingerprinted.
2. Safety flags: far outside the pilot area · photo older than 24 h (EXIF) · same photo as an earlier report.
3. AI → `Flood ≥ 70%` Verified · `50–69%` Needs Review · confident `Non-Flood` Rejected · any flag blocks auto-verify.
4. Rainfall: live from Open-Meteo, or the user's manual choice when offline.
5. Verified reports ≤ 100 m and ≤ 60 min apart chain into a **hotspot**.
6. **Hazard score** = 0.4 × severity + 0.3 × report count + 0.3 × rainfall (each 2/5/8) → 0–3.9 Low 🟢 · 4–6.9 Moderate 🟡 · 7–10 High 🔴.
7. **High alert** if score ≥ 7 *or* 3+ High-severity reports within an hour. Alerts expire 6 h after the newest report.
8. High alerts are sent to Telegram once per hotspot (if configured).

## Pages

* **Overview** – live risk banner, 5 KPIs, ranked hotspots, hourly chart, latest verified reports, system status & thresholds
* **Report Flood** – photo (EXIF GPS auto-fill) · map/GPS location · severity and rainfall · optional administrator-reviewed department correction request
* **Live Flood Map** – dark GIS base map, numbered hotspot clusters, photo popups, hotspot circles, heatmap, time filter, needs-review layer; “Locate on map” from any alert
* **Alerts & Warnings** – 2-column alert cards with score bar, trigger reason, recommended action, evidence photos
* **Admin Panel** (password) – A. review queue (approve / reject / merge duplicate / set rainfall / delete) · B. filterable table + CSV · C. model metrics, Telegram test, demo & hotspot controls · D. correction email review and authority email history

The sidebar links to the AquaSight Telegram channel for city updates. Citizens can optionally request that a correction
email be sent with their flood report. The request is stored for administrator review and is never sent on submission;
the report must be verified, and an authenticated administrator must approve and explicitly send it. The PDF includes
the report photo, coordinates/landmark, local submission time and description. The recipient defaults to
`kempking579@gmail.com` and can be changed with `CORRECTION_DEPARTMENT_EMAIL`.

Public visitors can browse and submit reports without an account. The admin panel shows only sign-in until the configured
administrator credentials are verified; administrative review, email and operations controls are not rendered to public sessions.

## Configuration (`.env`)

See `.env.example`. Set `CARTO_API_KEY` for the Dark Ocean GIS and Light map layers; the key is sent as `?key=...` on every CARTO tile URL. The Street map layer uses OpenStreetMap and does not need a CARTO key. Keep the CARTO and OpenStreetMap attribution visible. Thresholds live in `config.py`. Telegram: create a bot with @BotFather, add it to a group, put the token and chat id in `.env`.
Never commit `.env` (it is in `.gitignore`).

## Validation

```bash
npm ci
npm run lint
npm run build
```

## What changed from v1 (bugs fixed)

| # | v1 problem | Fix |
|---|---|---|
| 1 | Training multiplied 0–255 pixels by 255 again; prediction did not | Scaling happens once, inside the model |
| 2 | Flood trained as class 0 but output read as P(Flood): predictions inverted | Flood = 1 explicitly; legacy label files are handled |
| 3 | Rainfall read the last 3 *forecast* hours of the day | Picks the current hour from Open-Meteo's timestamps |
| 4 | "3+ High reports in an hour" rule missing | Implemented (also fires with no rainfall data) |
| 5 | No Moderate (yellow) warnings | Added, with its own banners and cards |
| 6 | Telegram never called, `alert_sent` never set | Wired in, once per hotspot, token never logged |
| 7 | Hotspot IDs renumbered on every refresh | Stable ID = smallest report id in the group |
| 8 | No offline rainfall option | Manual rainfall on report form and in Admin |
| + | Train/test split via batch take/skip could leak | File-level stratified 70/15/15 split |
| + | Map popups showed a file path | Photo thumbnails in popups, gray pins for Needs Review |
| + | "Mark duplicate" only changed a label | Merges into the target's hotspot without inflating its score |
| + | Alerts never expired | Expire 6 h after the newest report |
| + | Model reloaded on every prediction | Cached |
| + | Every query re-ran schema setup and committed (risk of “database is locked”) | Schema set up once, WAL mode |
| + | Inline fonts had no fallback (serif text when offline) | Every font stack has a generic fallback |
| + | Admin view rendered citizen text as Markdown (could embed remote images) | All citizen text is HTML-escaped |
| + | Admin tab labels with live counts reset the selected tab after each action | Static tab labels |

## Known limitations (be upfront about these in your report)

* Citizen reports can be wrong or malicious; the admin queue, photo checks and confidence rules reduce — not remove — that risk.
* The AI is only as good as your dataset; report test metrics from *your* held-out photos, not from the demo.
* Reports and uploaded photos are currently stored in process memory and are lost on restart; durable storage is needed for production.
* AquaSight is not an official warning system.
"# AquaSight-" 
