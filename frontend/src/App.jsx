import { useEffect, useState } from "react";
import { BrowserRouter, NavLink, Route, Routes } from "react-router-dom";
import { checkHealth } from "./lib/api";
import BatchPredictPage from "./pages/BatchPredictPage";
import SinglePredictPage from "./pages/SinglePredictPage";

export default function App() {
  const [apiOnline, setApiOnline] = useState(null);

  useEffect(() => {
    let active = true;
    checkHealth()
      .then((data) => {
        if (active) setApiOnline(Boolean(data?.model_loaded));
      })
      .catch(() => {
        if (active) setApiOnline(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const navLinkClass = ({ isActive }) =>
    `inline-flex min-h-11 items-center rounded-lg px-4 py-2 text-sm font-medium transition ${
      isActive
        ? "bg-sky-500 text-slate-950"
        : "text-slate-300 hover:bg-slate-800 hover:text-white"
    }`;

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-950 text-slate-100">
        <a
          href="#main-content"
          className="visually-hidden fixed top-3 left-3 z-50 rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950"
        >
          Skip to main content
        </a>

        <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/20 font-mono text-sm font-bold text-sky-300">
                NS
              </div>
              <div>
                <p className="text-base font-bold text-slate-100">NetworkSecurity</p>
                <p className="text-xs text-slate-400">ML Phishing Detection</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <nav aria-label="Primary" className="flex items-center gap-2">
                <NavLink to="/" end className={navLinkClass}>
                  Single Scan
                </NavLink>
                <NavLink to="/batch" className={navLinkClass}>
                  Batch CSV
                </NavLink>
              </nav>

              <span
                aria-live="polite"
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${
                  apiOnline === true
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : apiOnline === false
                      ? "border-rose-500/40 bg-rose-500/10 text-rose-300"
                      : "border-slate-700 bg-slate-800 text-slate-300"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    apiOnline === true
                      ? "bg-emerald-400"
                      : apiOnline === false
                        ? "bg-rose-400"
                        : "bg-slate-400"
                  }`}
                />
                {apiOnline === true
                  ? "API Ready"
                  : apiOnline === false
                    ? "API Offline"
                    : "Checking API..."}
              </span>
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <Routes>
            <Route path="/" element={<SinglePredictPage />} />
            <Route path="/batch" element={<BatchPredictPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
