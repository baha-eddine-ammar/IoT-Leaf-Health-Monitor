import React, { useState, useEffect, useMemo } from "react";
import { db } from "../firebase";
import { ref, onValue, set } from "firebase/database";
import "../index.css";

function SensorDashboard() {
  const [temperature, setTemperature] = useState(null);
  const [humidity, setHumidity] = useState(null);
  const [timestamp, setTimestamp] = useState(null);
  const [temperatureHistory, setTemperatureHistory] = useState([0]);
  const [humidityHistory, setHumidityHistory] = useState([0]);
  const [aiSuggestion, setAiSuggestion] = useState("Loading AI suggestion...");

  // -------------------- 🔹 FETCH SENSOR DATA FROM FIREBASE --------------------
  useEffect(() => {
    const sensorRef = ref(db, "sensorData");
    onValue(sensorRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setTemperature(data.temperature);
        setHumidity(data.humidity);
        setTimestamp(new Date());

        // Keep history
        setTemperatureHistory((prev) => {
          const next = [...prev, Number(data.temperature ?? 0)];
          return next.slice(-30);
        });
        setHumidityHistory((prev) => {
          const next = [...prev, Number(data.humidity ?? 0)];
          return next.slice(-30);
        });

        // 🔹 Fetch AI suggestion whenever new data arrives
        fetchAiSuggestion(data.temperature, data.humidity);
      }
    });
  }, []);

  // -------------------- 🔹 FORMAT TIME --------------------
  const formattedTime = useMemo(() => {
    return timestamp
      ? timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : "";
  }, [timestamp]);

  // -------------------- 🔹 DRAW SPARKLINE --------------------
  function buildSparkPath(
    values,
    { width = 280, height = 90, max = 100, min = 0 } = {}
  ) {
    if (!values || values.length === 0) return "";
    const n = values.length;
    const stepX = width / Math.max(1, n - 1);
    const clamp = (v) =>
      Math.min(max, Math.max(min, Number.isFinite(v) ? v : 0));
    const scaleY = (v) => {
      const t = (clamp(v) - min) / (max - min || 1);
      return height - t * height;
    };
    if (n === 1) {
      const y = scaleY(values[0]);
      return `M0,${y} L${width},${y}`;
    }
    let d = `M0,${scaleY(values[0])}`;
    for (let i = 1; i < n; i++) {
      d += ` L${(i * stepX).toFixed(1)},${scaleY(values[i]).toFixed(1)}`;
    }
    return d;
  }

  // -------------------- 🔹 TOGGLE LED --------------------
  function toggleLed(roomKey, state) {
    set(ref(db, `controls/${roomKey}/led`), state ? 1 : 0);
    set(ref(db, `controls/${roomKey}/ts`), Date.now());
  }

  // -------------------- 🔹 AI SUGGESTION FUNCTION --------------------
  async function fetchAiSuggestion(temp, hum) {
    try {
      const response = await fetch("https://api.groq.com/v1/engines/llama3-8b-8192/completions", {
        method: "POST",
        headers: {
          Authorization: "Bearer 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",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: `The room temperature is ${temp}°C and humidity is ${hum}%. Give a short, human-like recommendation for comfort and air quality.`,
          max_output_tokens: 100,
          temperature: 0.7,
        }),
      });

      const result = await response.json();

      if (result.completions && result.completions.length > 0) {
        setAiSuggestion(result.completions[0].content);
      } else {
        setAiSuggestion("⚠️ AI did not return a valid response.");
      }
    } catch (error) {
      console.error("AI error:", error);
      setAiSuggestion("⚠️ Failed to load AI recommendation.");
    }
  }

  // -------------------- 🔹 JSX UI --------------------
  return (
    <div className="dashboard">
      <div className="dash-header">
        <div className="dash-title">
          <span className="dot" /> salle interne
        </div>
        <div className="dash-time">{formattedTime}</div>
      </div>

      {/* -------------------- PANELS -------------------- */}
      <div className="grid">
        <div className="panel">
          <div className="panel-title">ISIMA</div>
          <div className="panel-subtitle">Air Quality Index</div>
          <div className="metric-large">
            {humidity !== null
              ? Math.max(0, Math.min(100, Math.round(100 - humidity)))
              : "--"}
          </div>
          <div className="status" style={{ marginTop: 12 }}>
            <span className="status-dot" /> Good
          </div>
        </div>

        <div className="panel">
          <div className="panel-title">Workspace</div>
          <div className="mini-metrics" style={{ marginTop: 8 }}>
            <div className="mini">
              <label>Air Quality Index</label>
              <div className="value">
                {humidity !== null
                  ? Math.max(0, Math.min(100, Math.round(100 - humidity)))
                  : "--"}
              </div>
            </div>
            <div className="mini">
              <label>Temperature</label>
              <div className="value">
                {temperature !== null ? (
                  <>
                    <span>{temperature}</span>
                    <span className="metric-unit">°C</span>
                  </>
                ) : (
                  "--"
                )}
              </div>
            </div>
            <div className="mini">
              <label>Humidity</label>
              <div className="value">
                {humidity !== null ? (
                  <>
                    <span>{humidity}</span>
                    <span className="metric-unit">%</span>
                  </>
                ) : (
                  "--"
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-title">Lobby</div>
          <div className="panel-subtitle">Temperature</div>
          <div className="gauge">
            <div className="gauge-ring">
              <div className="gauge-value">
                {temperature !== null ? (
                  <>
                    <span>{temperature}</span>
                    <span className="metric-unit">°C</span>
                  </>
                ) : (
                  "--"
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* -------------------- CHARTS -------------------- */}
      <div
        className="grid"
        style={{ marginTop: 20, gridTemplateColumns: "repeat(2, 1fr)" }}
      >
        <div className="panel">
          <div className="panel-title">Temperature</div>
          <div className="panel-subtitle">
            Last {Math.max(temperatureHistory.length, 1)} samples
          </div>
          <div className="chart">
            <svg
              className="sparkline temp"
              viewBox="0 0 280 90"
              preserveAspectRatio="none"
            >
              <path
                className="draw"
                pathLength={1}
                key={`t-${temperatureHistory.length}-${temperature}`}
                d={buildSparkPath(temperatureHistory, { max: 100, min: 0 })}
              />
            </svg>
            <div className="value-badge">
              {temperature !== null ? `${temperature} °C` : "--"}
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-title">Humidity</div>
          <div className="panel-subtitle">
            Last {Math.max(humidityHistory.length, 1)} samples
          </div>
          <div className="chart">
            <svg
              className="sparkline humidity"
              viewBox="0 0 280 90"
              preserveAspectRatio="none"
            >
              <path
                className="draw"
                pathLength={1}
                key={`h-${humidityHistory.length}-${humidity}`}
                d={buildSparkPath(humidityHistory, { max: 100, min: 0 })}
              />
            </svg>
            <div className="value-badge">
              {humidity !== null ? `${humidity} %` : "--"}
            </div>
          </div>
        </div>
      </div>

      {/* -------------------- AI RECOMMENDATION PANEL -------------------- */}
      <div className="panel" style={{ marginTop: 20 }}>
        <div className="panel-title">AI Recommendation</div>
        <div className="panel-content">{aiSuggestion}</div>
      </div>

      {/* -------------------- CONTROLS -------------------- */}
      <div className="controls-bottom">
        <button className="btn-toggle" onClick={() => toggleLed("lunch", true)}>
          Turn On LED
        </button>
        <button className="btn-toggle outline" onClick={() => toggleLed("lunch", false)}>
          Turn Off LED
        </button>
      </div>
    </div>
  );
}

export default SensorDashboard;
