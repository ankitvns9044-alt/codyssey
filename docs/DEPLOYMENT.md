# Deployment Guide

## Option 1: Full-Stack Docker Compose (Recommended)

1. Copy `.env.example` to `.env` at the repository root and set strong values (especially `JWT_SECRET_KEY`, `GROQ_API_KEY`, and `SARVAM_API_KEY`):
   ```sh
   cp .env.example .env
   ```
2. Build and start all services (`web`, `labs-api`, `learning-api`, `sandbox`, `mongodb`):
   ```sh
   docker compose up -d --build
   ```
3. Open `http://localhost:8080` (Nginx serves the built Vite SPA and proxies `/api/v1/` to `labs-api:4000` and `/api/learning/` to `learning-api:8006`).

## Option 2: Render (Backend Blueprint) + Vercel (Frontend)

1. Push this repo to GitHub and in **Render** choose **New → Blueprint** pointing to your repository (uses [render.yaml](../render.yaml)).
2. Render will create three Docker web services:
   - `codyssey-sandbox`
   - `codyssey-labs-api`
   - `codyssey-learning-api`
3. After the first deploy, set the environment variables in Render:
   - On `codyssey-labs-api`:
     - `SANDBOX_URL=https://<codyssey-sandbox-url>`
     - `CORS_ORIGIN=https://<your-vercel-domain>`
     - `GROQ_API_KEY`, `SARVAM_API_KEY`, and optionally `MONGODB_URI` (with `USE_IN_MEMORY_DB=false` if using MongoDB Atlas; defaults to `true` for quick start)
   - On `codyssey-learning-api`:
     - `CODYSSEY_CORS_ORIGINS=https://<your-vercel-domain>`
4. Deploy `apps/web` to **Vercel** (root directory `apps/web`, uses `apps/web/vercel.json`) with build environment variables:
   - `VITE_API_BASE_URL=https://<codyssey-labs-api-url>/api/v1`
   - `VITE_LEARNING_API_BASE_URL=https://<codyssey-learning-api-url>/api/learning`
