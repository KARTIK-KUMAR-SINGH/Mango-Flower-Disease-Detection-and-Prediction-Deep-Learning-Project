# Mango Flower Disease Detector

```
mango-app/
├── backend/                 FastAPI + your Keras model
│   ├── main.py              API (endpoints: /health, /predict)
│   ├── config.py            reads settings from .env
│   ├── .env                 <-- MODEL_PATH, CORS_ORIGINS, MAX_UPLOAD_MB
│   ├── requirements.txt
│   └── models/              put the .keras model here
└── frontend/                React + Vite
    ├── .env                 <-- VITE_API_URL
    ├── src/config.js        reads .env
    └── src/...              components, api, styles
```

## 1) Run the backend  (Terminal 1)

Linux / WSL / macOS:
```bash
cd mango-app/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Windows PowerShell:
```powershell
cd mango-app\backend
python -m venv venv
venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
Wait for `Model ready.` then check http://localhost:8000/health

## 2) Run the frontend  (Terminal 2)
```bash
cd mango-app/frontend
npm install
npm run dev
```
Open http://localhost:5173

## Things you may need to change
| What changed | File | Variable |
|---|---|---|
| Model file moved / renamed / different model | `backend/.env` | `MODEL_PATH` |
| Backend port or machine changed | `frontend/.env` | `VITE_API_URL` |
| Frontend port or domain changed | `backend/.env` | `CORS_ORIGINS` |
| Upload size limit | both `.env` files | `MAX_UPLOAD_MB` / `VITE_MAX_UPLOAD_MB` |
| Class names / order | `backend/config.py` | `CLASS_NAMES` (must match training order) |
| Display colours and descriptions | `frontend/src/diseaseInfo.js` | |

Restart the backend after editing `backend/.env`, and restart `npm run dev` after editing `frontend/.env`.
