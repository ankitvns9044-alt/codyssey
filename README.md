# CODYSSEY

**Explore. Learn. Build. Master.**

Unified AI-powered 3D educational universe and interactive coding labs platform.

## Unified Structure

- `apps/web/` — Unified React + TypeScript + Vite frontend (3D Campus, Student Dashboard, Interactive Coding Labs with Monaco Editor, Arena, Reverse Classroom)
- `services/api/` — Python Learning & Campus API (port `8006`, proxied at `/api/learning`)
- `services/labs-api/` — FastAPI Labs, Debugging, Arena & Reverse Classroom API (port `4000`, proxied at `/api/v1`)
- `services/sandbox/` — Isolated Code Execution Sandbox microservice (port `8001`)

## Quick Start (Run Everything Together)

From the repository root (`e:\codyssey`):

```powershell
.\dev.ps1
```

The dashboard’s AI Classroom (`http://127.0.0.1:5173/ai-classroom`) uses the supplied FastAPI service on port 8000. Before first launch, install its dependencies into the Python environment used by the script.

```powershell
python -m pip install -r ".\AI classroom\backend\requirements.txt"
```

The classroom runs in demo mode without API keys. Its course progress is stored in the supplied classroom database under a browser-local learner ID.

Or start each service individually in separate terminals:

1. **Isolated Sandbox** (`http://127.0.0.1:8001`):
   ```sh
   cd services/sandbox
   python -m uvicorn main:app --host 127.0.0.1 --port 8001
   ```
2. **Labs API** (`http://127.0.0.1:4000`):
   ```sh
   cd services/labs-api
   python -m uvicorn app.main:app --host 127.0.0.1 --port 4000
   ```
3. **Learning API** (`http://127.0.0.1:8006`):
   ```sh
   cd services/api
   python -m uvicorn learning.main:app --host 127.0.0.1 --port 8006
   ```
4. **Unified Web Frontend** (`http://127.0.0.1:5173`):
   ```sh
   cd apps/web
   npm run dev
   ```
