import { ALL_FEATURES } from "../constants/features";

function summarizeFeatures(values) {
  let safeCount = 0;
  let warnCount = 0;
  let dangerCount = 0;
  const flaggedFeatures = [];

  for (const feature of ALL_FEATURES) {
    const val = values[feature.key];
    const matched = feature.options.find((opt) => opt.value === val);
    const tone = matched?.tone ?? (val === 1 ? "safe" : val === 0 ? "warn" : "danger");

    if (tone === "safe") {
      safeCount += 1;
    } else if (tone === "warn") {
      warnCount += 1;
      flaggedFeatures.push({
        key: feature.key,
        label: feature.label,
        valueText: matched?.text ?? String(val),
        tone: "warn",
      });
    } else {
      dangerCount += 1;
      flaggedFeatures.push({
        key: feature.key,
        label: feature.label,
        valueText: matched?.text ?? String(val),
        tone: "danger",
      });
    }
  }

  return { safeCount, warnCount, dangerCount, flaggedFeatures };
}

export default function PredictionCard({
  values,
  result,
  error,
  isLoading,
  isStale,
}) {
  const { safeCount, warnCount, dangerCount, flaggedFeatures } = summarizeFeatures(values);
  const total = ALL_FEATURES.length;

  const isLegitimate = result?.is_legitimate;
  const confidenceNumber =
    typeof result?.confidence === "number" ? result.confidence * 100 : null;
  const confidencePct =
    confidenceNumber !== null ? `${confidenceNumber.toFixed(1)}%` : "N/A";

  return (
    <aside
      id="prediction-result"
      aria-label="Prediction summary and result"
      className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/80 p-5 lg:sticky lg:top-6"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-100">Analysis &amp; Result</h2>
        <span className="font-mono text-xs text-slate-400">{total} indicators</span>
      </div>

      {/* Live Input Signal Summary */}
      <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-300">Current Feature Profile</span>
          <span className="text-slate-400">
            <span className="font-semibold text-emerald-300">{safeCount}</span> safe ·{" "}
            <span className="font-semibold text-amber-300">{warnCount}</span> warn ·{" "}
            <span className="font-semibold text-rose-300">{dangerCount}</span> risky
          </span>
        </div>
        <div
          aria-hidden="true"
          className="flex h-2 w-full overflow-hidden rounded-full bg-slate-800"
        >
          <div
            className="bg-emerald-500 transition-all"
            style={{ width: `${(safeCount / total) * 100}%` }}
          />
          <div
            className="bg-amber-400 transition-all"
            style={{ width: `${(warnCount / total) * 100}%` }}
          />
          <div
            className="bg-rose-500 transition-all"
            style={{ width: `${(dangerCount / total) * 100}%` }}
          />
        </div>
      </div>

      {/* Primary Action */}
      <button
        type="submit"
        disabled={isLoading}
        className="min-h-12 w-full rounded-xl bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-sky-500/20 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoading ? "Analyzing Features..." : "Analyze Website Features"}
      </button>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-950/50 p-4 text-rose-200"
        >
          <p className="text-sm font-semibold">Prediction Error</p>
          <p className="mt-1 text-xs text-rose-300">{error}</p>
        </div>
      )}

      {/* Ready / Empty State */}
      {!result && !error && (
        <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/50 p-5 text-center">
          <p className="text-sm font-medium text-slate-200">Ready to Classify</p>
          <p className="mt-1 text-xs text-slate-400">
            Adjust indicators or pick a dataset preset on the left, then click{" "}
            <strong className="text-slate-200">Analyze Website Features</strong>.
          </p>
        </div>
      )}

      {/* Result State */}
      {result && (
        <section
          role="status"
          aria-live="polite"
          className={`space-y-4 rounded-xl border p-4 ${
            isLegitimate
              ? "border-emerald-500/40 bg-emerald-950/40"
              : "border-rose-500/40 bg-rose-950/40"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-bold ${
                  isLegitimate
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-rose-500/20 text-rose-300"
                }`}
              >
                {isLegitimate ? "✓" : "!"}
              </span>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Verdict
                </p>
                <h3
                  className={`text-lg font-bold ${
                    isLegitimate ? "text-emerald-300" : "text-rose-300"
                  }`}
                >
                  {isLegitimate ? "Legitimate Website" : "Phishing Detected"}
                </h3>
              </div>
            </div>

            {isStale && (
              <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
                Inputs changed
              </span>
            )}
          </div>

          <p className="text-xs leading-relaxed text-slate-300">
            {isLegitimate
              ? "The feature pattern matches legitimate websites in the trained NetworkSecurity model."
              : "The feature pattern exhibits phishing characteristics. Treat links or credential prompts with caution."}
          </p>

          {/* Confidence Meter */}
          <div className="space-y-1.5 rounded-lg border border-slate-800/80 bg-slate-950/60 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Model Confidence</span>
              <span className="font-mono font-semibold text-slate-100">
                {confidencePct}
              </span>
            </div>
            {confidenceNumber !== null && (
              <div
                role="progressbar"
                aria-label="Model prediction confidence"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(confidenceNumber)}
                className="h-2 w-full overflow-hidden rounded-full bg-slate-800"
              >
                <div
                  className={`h-full transition-all ${
                    isLegitimate ? "bg-emerald-500" : "bg-rose-500"
                  }`}
                  style={{ width: `${confidenceNumber}%` }}
                />
              </div>
            )}
            <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
              <span>Class Output</span>
              <span className="font-mono text-slate-200">
                {result.prediction} ({isLegitimate ? "Legitimate" : "Phishing"})
              </span>
            </div>
          </div>

          {/* Active Risk / Warning Flags */}
          {flaggedFeatures.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-300">
                Flagged Indicators ({flaggedFeatures.length})
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {flaggedFeatures.slice(0, 8).map((item) => (
                  <li
                    key={item.key}
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                      item.tone === "danger"
                        ? "border-rose-500/30 bg-rose-500/15 text-rose-200"
                        : "border-amber-500/30 bg-amber-500/15 text-amber-200"
                    }`}
                  >
                    {item.label}: {item.valueText}
                  </li>
                ))}
                {flaggedFeatures.length > 8 && (
                  <li className="rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                    +{flaggedFeatures.length - 8} more
                  </li>
                )}
              </ul>
            </div>
          )}
        </section>
      )}
    </aside>
  );
}
