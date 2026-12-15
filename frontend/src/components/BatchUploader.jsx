import { useState } from "react";

export default function BatchUploader({ onUpload, isLoading, error, result }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (file) => {
    if (!file) return;
    setSelectedFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      handleFileChange(file);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (selectedFile) {
      onUpload(selectedFile);
    }
  };

  const handleDownloadCsv = () => {
    if (!result?.rows?.length) return;
    const headers = Object.keys(result.rows[0]);
    const csvLines = [
      headers.join(","),
      ...result.rows.map((row) =>
        headers.map((h) => JSON.stringify(row[h] ?? "")).join(",")
      ),
    ];
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "phishing_predictions.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const previewColumns = result?.rows?.length
    ? [
        "predicted_result",
        ...Object.keys(result.rows[0])
          .filter((col) => col !== "predicted_result")
          .slice(0, 6),
      ]
    : [];

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        aria-labelledby="batch-predict-heading"
        className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-6"
      >
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition ${
            isDragging
              ? "border-sky-400 bg-sky-500/10"
              : "border-slate-700 bg-slate-950/60"
          }`}
        >
          <p className="text-sm font-medium text-slate-200">
            Drag and drop a CSV file here, or choose one from disk
          </p>
          <p id="csv-help" className="mt-1 text-xs text-slate-400">
            Expected format: 30 feature columns matching{" "}
            <code>Network_Data/phisingData.csv</code> (with or without{" "}
            <code>Result</code>).
          </p>

          <label
            htmlFor="batch-csv-input"
            className="mt-4 inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700"
          >
            Select CSV File
          </label>
          <input
            id="batch-csv-input"
            name="file"
            type="file"
            accept=".csv,text/csv"
            aria-describedby="csv-help"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
            className="visually-hidden"
          />

          {selectedFile && (
            <p className="mt-3 font-mono text-xs text-sky-300">
              Selected: {selectedFile.name} ({Math.ceil(selectedFile.size / 1024)} KB)
            </p>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!selectedFile || isLoading}
            className="min-h-12 rounded-xl bg-sky-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? "Scanning CSV..." : "Run Batch Prediction"}
          </button>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-950/50 p-4 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      {result && (
        <section aria-live="polite" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <p className="text-xs uppercase tracking-wider text-slate-400">
                Total Rows Scanned
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-100">
                {result.total_rows}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-4">
              <p className="text-xs uppercase tracking-wider text-emerald-300">
                Legitimate (1)
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-200">
                {result.positive_count}
              </p>
            </div>
            <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-4">
              <p className="text-xs uppercase tracking-wider text-rose-300">
                Phishing (0)
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-rose-200">
                {result.negative_count}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-100">
                Prediction Preview (up to 200 rows)
              </h2>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="min-h-11 rounded-lg border border-sky-500/40 bg-sky-500/15 px-4 py-2 text-sm font-medium text-sky-200 transition hover:bg-sky-500/25"
              >
                Download Results CSV
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <caption className="sr-only">
                  Batch phishing prediction results preview
                </caption>
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th scope="col" className="px-3 py-2 font-semibold">
                      #
                    </th>
                    {previewColumns.map((col) => (
                      <th key={col} scope="col" className="px-3 py-2 font-semibold">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {result.rows.map((row, index) => {
                    const isLegit = row.predicted_result === 1;
                    return (
                      <tr key={index} className="hover:bg-slate-800/40">
                        <td className="px-3 py-2 font-mono text-slate-400">
                          {index + 1}
                        </td>
                        {previewColumns.map((col) => {
                          if (col === "predicted_result") {
                            return (
                              <td key={col} className="px-3 py-2">
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold ${
                                    isLegit
                                      ? "bg-emerald-500/20 text-emerald-300"
                                      : "bg-rose-500/20 text-rose-300"
                                  }`}
                                >
                                  {isLegit ? "Legitimate (1)" : "Phishing (0)"}
                                </span>
                              </td>
                            );
                          }
                          return (
                            <td
                              key={col}
                              className="px-3 py-2 font-mono text-slate-300"
                            >
                              {row[col] ?? (
                                <span className="text-slate-500">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
