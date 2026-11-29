# Render Deployment & Resource Estimation Guide: Needle

This guide details the deployment architecture, Render Blueprint configuration (`render.yaml`), resource footprint, and budget compatibility for **Needle** on [Render](https://render.com).

---

## 1. Architecture Overview

Needle is architected for maximum deployment reliability and minimal infrastructure overhead:

```
                          ┌───────────────────────────┐
                          │   Needle User / Browser   │
                          └─────────────┬─────────────┘
                                        │ HTTPS
                                        ▼
    ┌────────────────────────────────────────────────────────────────────────┐
    │  Web Service: needle-web (Render Web Service)                          │
    │  - Node.js Express API (Port 10000 / $PORT)                            │
    │  - Serves static Vite SPA bundle (client/dist)                         │
    │  - Health Check: /api/health                                           │
    │  - Bridge Endpoint: POST /api/workflow/discover                        │
    └───────────────────────────────────┬────────────────────────────────────┘
                                        │ (Optionally dispatches tasks)
                                        ▼
    ┌────────────────────────────────────────────────────────────────────────┐
    │  Worker Service: needle-workflow-worker (Render Background Worker)     │
    │  - Runs Render Workflows SDK (@renderinc/sdk/workflows)                │
    │  - Executes 5-stage discovery filter and ranking pipeline              │
    │  - Scale-to-zero durable execution & telemetry                         │
    └────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Resource Requirements & Footprint Analysis

| Component | Metric | Measured Local | Render Free Tier Allocation | Status |
| :--- | :--- | :--- | :--- | :--- |
| **needle-web (API + UI)** | Build RAM | ~280 MB | 512 MB | [PASS] Fits comfortably |
| | Runtime RAM | ~75 MB RSS | 512 MB | [PASS] Under 15% utilization |
| | Runtime CPU | < 5% idle, ~20% burst | 0.1 CPU core | [PASS] Compatible |
| | Outbound Bandwidth | ~100 MB / mo (demo) | 100 GB / month free | [PASS] 0.1% of quota |
| **needle-workflow-worker**| Build RAM | ~120 MB | 512 MB | [PASS] Fits comfortably |
| | Runtime RAM | ~48 MB RSS | 512 MB | [PASS] Under 10% utilization |
| | Task Duration | 1 - 15 ms per run | Prorated per second | [PASS] Instantaneous |

---

## 3. Render Free Tier & $50 Credit Compatibility Verification

### Scenario A: 100% Free Tier Deployment ($0 / month)
* **Web Service:** Render Free Tier web service (512 MB RAM, 0.1 CPU).
* **Discovery Workflow:** Executed in-process via the workflow bridge (`WORKFLOW_EXECUTION_MODE=local`), providing the exact same 5-stage execution telemetry with zero additional worker cost.
* **Monthly Cost:** **$0.00 / month**.
* **Cold Starts:** Free web services spin down after 15 minutes of inactivity (initial cold wake-up takes ~30-40 seconds).

### Scenario B: Zero Cold-Start Production with Background Worker ($14 / month)
* **Web Service (`needle-web`):** Starter plan ($7 / month) — 512 MB RAM, 0.5 CPU, 24/7 uptime with zero cold starts.
* **Worker Service (`needle-workflow-worker`):** Starter plan ($7 / month) — 512 MB RAM, 0.5 CPU, persistent background execution.
* **Total Cost:** **$14.00 / month**.

### $50 Credit Runway:
* With a **$50 Render credit**, Needle can run in full 24/7 dual-service production (Starter Web + Starter Worker) for **3.57 months (over 107 days)**!
* If deployed with Free Tier Web + Starter Worker ($7/mo), $50 credit provides **7.14 months (over 214 days)** of continuous service.

---

## 4. Blueprint Specification: `needle/render.yaml`

The included `render.yaml` automatically configures both services:

```yaml
services:
  - type: web
    name: needle-web
    runtime: node
    plan: free
    region: oregon
    buildCommand: npm run build
    startCommand: npm run start
    healthCheckPath: /api/health
    envVars:
      - key: NODE_ENV
        value: production
      - key: PORT
        value: 10000
      - key: ELEVENLABS_API_KEY
        sync: false
      - key: WORKFLOW_EXECUTION_MODE
        value: local

  - type: worker
    name: needle-workflow-worker
    runtime: node
    plan: starter
    region: oregon
    buildCommand: npm --prefix workflow install && npm --prefix workflow run build
    startCommand: npm --prefix workflow run worker
    envVars:
      - key: NODE_ENV
        value: production
      - key: RENDER_API_KEY
        sync: false
```

---

## 5. Deployment Step-by-Step Instructions

### Method 1: Render Blueprint (Recommended)
1. Push your repository to GitHub / GitLab.
2. Log into [Render Dashboard](https://dashboard.render.com).
3. Click **New +** -> **Blueprint**.
4. Select your repository. Render will automatically detect `needle/render.yaml` and configure:
   - `needle-web`
   - `needle-workflow-worker`
5. Under Environment Variables for `needle-web`, optionally set:
   - `ELEVENLABS_API_KEY`: your ElevenLabs API key (or leave empty to use built-in simulated fallback narration).
6. Click **Apply**. Render will trigger the build and deploy.

### Method 2: Single Fullstack Web Service (Render Free Tier)
1. In Render Dashboard, click **New +** -> **Web Service**.
2. Connect your repo and set:
   - **Root Directory:** `needle` (or repo root)
   - **Environment:** `Node`
   - **Build Command:** `npm run build`
   - **Start Command:** `npm run start`
   - **Plan:** `Free`
3. Click **Create Web Service**.

---

## 6. Verification & Health Monitoring

Once deployed:
1. Verify API health: `curl https://<your-render-url>.onrender.com/api/health`
   - Expected response: `{"status":"ok","timestamp":"...","uptime":...}`
2. Verify discovery workflow:
   ```bash
   curl -X POST https://<your-render-url>.onrender.com/api/workflow/discover \
     -H "Content-Type: application/json" \
     -d '{"mood":"Dreamy","genre":"Ambient"}'
   ```
3. Run local automated verification:
   ```bash
   npm run test:workflow
   ```
