import { useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function App() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onSelect = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
    setError("");
  };

  const onPredict = async () => {
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch(`${API_URL}/predict`, { method: "POST", body });
      if (!res.ok) throw new Error((await res.json()).detail || "Request failed");
      setResult(await res.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>🥭 Mango Disease Detector</h1>
      <p className="sub">Upload a mango leaf/fruit image to classify it.</p>

      <input type="file" accept="image/*" onChange={onSelect} />

      {preview && <img src={preview} alt="preview" className="preview" />}

      <button onClick={onPredict} disabled={!file || loading}>
        {loading ? "Analyzing..." : "Predict"}
      </button>

      {error && <p className="error">{error}</p>}

      {result && (
        <div className="result">
          <h2>
            {result.prediction}{" "}
            <span>({(result.confidence * 100).toFixed(1)}%)</span>
          </h2>
          {Object.entries(result.probabilities)
            .sort((a, b) => b[1] - a[1])
            .map(([name, p]) => (
              <div key={name} className="row">
                <span className="label">{name}</span>
                <div className="bar">
                  <div className="fill" style={{ width: `${p * 100}%` }} />
                </div>
                <span className="pct">{(p * 100).toFixed(1)}%</span>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}