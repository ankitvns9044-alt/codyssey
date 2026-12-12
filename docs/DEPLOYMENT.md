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

## Option 2: Split Cloud Hosting (Vercel + Containerized APIs)

1. Deploy `services/sandbox`, `services/labs-api`, and `services/api` using their respective `Dockerfile`s.
2. On `labs-api`, set:
   - `NODE_ENV=production`
   - `JWT_SECRET_KEY` (strong random secret)
   - `MONGODB_URI`, `SANDBOX_URL`, `GROQ_API_KEY`, `SARVAM_API_KEY`
   - `CORS_ORIGIN=https://<your-vercel-domain>`
3. On `learning-api`, set:
   - `CODYSSEY_ALLOWED_HOSTS=<your-learning-api-host>,localhost,127.0.0.1`
   - `CODYSSEY_CORS_ORIGINS=https://<your-vercel-domain>`
4. Deploy `apps/web` to Vercel (uses `apps/web/vercel.json` for SPA routing) with build environment variables:
   - `VITE_API_BASE_URL=https://<your-labs-api-host>/api/v1`
   - `VITE_LEARNING_API_BASE_URL=https://<your-learning-api-host>/api/learning`
