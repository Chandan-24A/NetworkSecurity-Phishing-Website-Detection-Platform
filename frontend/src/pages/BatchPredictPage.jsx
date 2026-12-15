import { useEffect, useState } from "react";
import BatchUploader from "../components/BatchUploader";
import { predictBatch } from "../lib/api";

export default function BatchPredictPage() {
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    document.title = "Batch CSV Scan | NetworkSecurity";
  }, []);

  const handleUpload = async (file) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await predictBatch(file);
      setResult(response);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Failed to run batch prediction");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 id="batch-predict-heading" className="text-2xl font-bold text-slate-100">
          Batch CSV Phishing Scan
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Upload a CSV dataset containing the 30 schema features to classify all rows in
          bulk and download the labeled predictions.
        </p>
      </div>

      <BatchUploader
        onUpload={handleUpload}
        isLoading={isLoading}
        error={error}
        result={result}
      />
    </div>
  );
}
