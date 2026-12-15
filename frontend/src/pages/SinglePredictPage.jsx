import { useEffect, useState } from "react";
import FeatureForm from "../components/FeatureForm";
import PredictionCard from "../components/PredictionCard";
import {
  DEFAULT_FEATURES,
  LEGITIMATE_SAMPLE,
  PHISHING_SAMPLE,
} from "../constants/features";
import { predictSingle } from "../lib/api";

export default function SinglePredictPage() {
  const [features, setFeatures] = useState(DEFAULT_FEATURES);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isStale, setIsStale] = useState(false);

  useEffect(() => {
    document.title = "Single URL Scan | NetworkSecurity";
  }, []);

  const handleFeatureChange = (key, value) => {
    setFeatures((prev) => ({ ...prev, [key]: value }));
    if (result) setIsStale(true);
  };

  const handleBulkUpdate = (updates) => {
    setFeatures((prev) => ({ ...prev, ...updates }));
    if (result) setIsStale(true);
  };

  const applyPreset = (preset) => {
    setFeatures(preset);
    setResult(null);
    setError(null);
    setIsStale(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const response = await predictSingle(features);
      setResult(response);
      setIsStale(false);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Failed to run prediction");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 id="single-predict-heading" className="text-2xl font-bold text-slate-100">
          Single Sample Phishing Analysis
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Configure website indicators by category, search specific features, and inspect
          real-time classification results from the trained NetworkSecurity model.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        aria-labelledby="single-predict-heading"
        className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start"
      >
        <FeatureForm
          values={features}
          onChange={handleFeatureChange}
          onBulkUpdate={handleBulkUpdate}
          onLoadLegitimate={() => applyPreset(LEGITIMATE_SAMPLE)}
          onLoadPhishing={() => applyPreset(PHISHING_SAMPLE)}
          onReset={() => applyPreset(DEFAULT_FEATURES)}
        />

        <PredictionCard
          values={features}
          result={result}
          error={error}
          isLoading={isLoading}
          isStale={isStale}
        />
      </form>
    </div>
  );
}
