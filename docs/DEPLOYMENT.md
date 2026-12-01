# Deployment Guide

This guide covers running the web app locally and what to change for a real deployment.

## 1. Requirements

| Tool | Version |
|---|---|
| Python | 3.10 – 3.12 |
| Node.js | 18 or newer |
| TensorFlow / Keras | same major version as used for training (Keras 3, i.e. TensorFlow ≥ 2.16) |

## 2. Run locally

**Backend**

```bash
cd app/backend
python -m venv .venv
.venv\Scripts\activate            # Windows   (Linux / macOS / WSL: source .venv/bin/activate)
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

- Health check: <http://localhost:8000/health>
- Swagger UI: <http://localhost:8000/docs>

**Frontend**

```bash
cd app/frontend
npm install
npm run dev
```

Open <http://localhost:5173>. In development, Vite forwards `/api/*` to `http://localhost:8000` (see `vite.config.js`), so no CORS setup is needed.

The green **"Model ready"** pill in the top-right corner of the page means the frontend can reach the backend.

## 3. Configuration (environment variables of the backend)

| Variable | Default | Purpose |
|---|---|---|
| `MODEL_DIR` | `<repo>/models/final` | Folder that holds the model and the class names |
| `MODEL_FILE` | `mango_efficientnetb0_4class.keras` | Model file name |
| `CLASS_NAMES_FILE` | `class_names.json` | Class names (index → name) |
| `PREPROCESS` | `none` | Pixel preparation: `none` (raw 0-255), `rescale` (÷ 255), `efficientnet`, `densenet` |
| `MAX_UPLOAD_MB` | `10` | Maximum upload size |
| `CORS_ORIGINS` | `*` | Comma-separated list of allowed origins |

Example (Linux / macOS / WSL):

```bash
MODEL_DIR=/data/models CORS_ORIGINS=https://my-site.example uvicorn main:app --port 8000
```

## 4. Moving towards production

1. **Restrict CORS** — set `CORS_ORIGINS` to your real frontend URL instead of `*`.
2. **Build the frontend** — `npm run build` creates `app/frontend/dist/`. Serve that folder with any static host (Nginx, GitHub Pages, Netlify …) and set the API address at build time: `VITE_API_URL=https://api.example.com npm run build`.
3. **Run the API behind a reverse proxy** (Nginx / Caddy) with HTTPS and without `--reload`.
4. **Pin versions** — run `pip freeze | grep -i -E "tensorflow|keras"` in the training environment and pin the same versions in `app/backend/requirements.txt`.
5. **Containerise** — a Dockerfile for the backend is on the [roadmap](../README.md#roadmap).

## 5. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Pill shows **"Server offline"** | Backend not running or wrong port | Start `uvicorn` on port 8000 |
| Backend crashes on start with a *"file not found"* error | Model is missing | Check that `models/final/mango_efficientnetb0_4class.keras` exists |
| `RuntimeError: class_names.json lists X classes but the model outputs Y` | Class names file does not belong to this model | Use the matching `class_names.json` |
| Model fails to load / strange Keras errors | TensorFlow/Keras version differs from training | Install the version used for training |
| **Predictions look systematically wrong** (e.g. healthy flowers called diseased) | Wrong class order or wrong preprocessing | Make sure the class order matches training (see [`ARCHITECTURE.md`](ARCHITECTURE.md#2-model-architecture)); keep `PREPROCESS=none` for the EfficientNetB0 model; `app/backend/debug_preprocessing.py` compares preprocessing modes on one image |
| `413` error in the UI | Image larger than 10 MB | Resize the photo or raise `MAX_UPLOAD_MB` |
| Port 5173 / 8000 already in use | Another process | Stop it or choose another port (`uvicorn --port 8001`, `npm run dev -- --port 5174`) |

## 6. Using a different model

To serve another model (for example the DenseNet121 checkpoint in `models/experiments/`):

1. Put the model file and a `class_names.json` **in the same order as that model was trained** in one folder.
2. Start the backend with `MODEL_DIR`, `MODEL_FILE` and (if needed) `PREPROCESS=densenet`.
