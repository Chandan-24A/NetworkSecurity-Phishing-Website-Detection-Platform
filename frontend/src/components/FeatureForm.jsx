import { useMemo, useState } from "react";
import { FEATURE_GROUPS } from "../constants/features";

const TONE_ACTIVE_CLASSES = {
  safe: "border-emerald-400/70 bg-emerald-600 text-white shadow-sm",
  warn: "border-amber-300/80 bg-amber-500 text-slate-950 shadow-sm",
  danger: "border-rose-400/70 bg-rose-600 text-white shadow-sm",
};

export default function FeatureForm({
  values,
  onChange,
  onBulkUpdate,
  onLoadLegitimate,
  onLoadPhishing,
  onReset,
}) {
  const [activeGroup, setActiveGroup] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleGroups = useMemo(() => {
    return FEATURE_GROUPS.filter(
      (group) => activeGroup === "all" || group.id === activeGroup
    )
      .map((group) => {
        if (!normalizedQuery) return group;
        const filtered = group.features.filter(
          (f) =>
            f.label.toLowerCase().includes(normalizedQuery) ||
            f.key.toLowerCase().includes(normalizedQuery) ||
            f.help.toLowerCase().includes(normalizedQuery)
        );
        return { ...group, features: filtered };
      })
      .filter((group) => group.features.length > 0);
  }, [activeGroup, normalizedQuery]);

  const setGroupValues = (group, mode) => {
    const updates = {};
    for (const feature of group.features) {
      if (feature.key === "Redirect") {
        updates[feature.key] = mode === "safe" ? 0 : 1;
      } else {
        updates[feature.key] = mode === "safe" ? 1 : -1;
      }
    }
    onBulkUpdate(updates);
  };

  return (
    <div className="space-y-5">
      {/* Presets & Search Bar */}
      <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-slate-100">Quick Dataset Presets</p>
            <p className="text-xs text-slate-400">
              Load a real sample from <code>phisingData.csv</code> or customize indicators below.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onLoadLegitimate}
              className="min-h-10 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
            >
              Load Legitimate Sample
            </button>
            <button
              type="button"
              onClick={onLoadPhishing}
              className="min-h-10 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25"
            >
              Load Phishing Sample
            </button>
            <button
              type="button"
              onClick={onReset}
              className="min-h-10 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              Reset All Safe
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-800 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <search className="relative flex-1">
            <label htmlFor="feature-search" className="visually-hidden">
              Search 30 phishing features
            </label>
            <input
              id="feature-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter features by name, key, or description (e.g. ssl, dns, redirect)..."
              autocorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="min-h-10 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"
            />
          </search>

          <div
            role="group"
            aria-label="Filter by feature category"
            className="flex flex-wrap gap-1.5"
          >
            <button
              type="button"
              aria-pressed={activeGroup === "all"}
              onClick={() => setActiveGroup("all")}
              className={`min-h-10 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                activeGroup === "all"
                  ? "bg-sky-500 text-slate-950"
                  : "border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
              }`}
            >
              All (30)
            </button>
            {FEATURE_GROUPS.map((group) => (
              <button
                key={group.id}
                type="button"
                aria-pressed={activeGroup === group.id}
                onClick={() => setActiveGroup(group.id)}
                className={`min-h-10 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  activeGroup === group.id
                    ? "bg-sky-500 text-slate-950"
                    : "border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
                }`}
              >
                {group.title} ({group.features.length})
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Feature Groups */}
      {visibleGroups.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center">
          <p className="text-sm text-slate-300">
            No features match <span className="font-mono text-sky-300">"{searchQuery}"</span>.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setActiveGroup("all");
            }}
            className="mt-3 min-h-10 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleGroups.map((group) => (
            <fieldset
              key={group.id}
              className="rounded-xl border border-slate-800 bg-slate-900/60 p-5"
            >
              <legend className="px-2 text-base font-semibold text-sky-300">
                {group.title}
              </legend>

              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-400">{group.description}</p>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGroupValues(group, "safe")}
                    className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
                  >
                    Set Group Safe
                  </button>
                  <button
                    type="button"
                    onClick={() => setGroupValues(group, "risky")}
                    className="rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
                  >
                    Set Group Risky
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {group.features.map((feature) => {
                  const currentValue = values[feature.key];
                  return (
                    <fieldset
                      key={feature.key}
                      className="flex flex-col justify-between gap-3 rounded-lg border border-slate-800/90 bg-slate-950/70 p-3.5 xl:flex-row xl:items-center"
                    >
                      <legend className="sr-only">{feature.label}</legend>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-slate-100">
                            {feature.label}
                          </span>
                          <code className="rounded bg-slate-800/80 px-1.5 py-0.5 font-mono text-[11px] text-slate-400">
                            {feature.key}
                          </code>
                        </div>
                        <p className="text-xs text-slate-400">{feature.help}</p>
                      </div>

                      <div
                        className="grid shrink-0 gap-1 rounded-lg border border-slate-700/80 bg-slate-900 p-1"
                        style={{
                          gridTemplateColumns: `repeat(${feature.options.length}, minmax(0, 1fr))`,
                        }}
                      >
                        {feature.options.map((option) => {
                          const inputId = `${feature.key}-${option.value}`;
                          const isSelected = currentValue === option.value;

                          return (
                            <div key={option.value} className="relative">
                              <input
                                id={inputId}
                                type="radio"
                                name={feature.key}
                                value={option.value}
                                checked={isSelected}
                                onChange={() => onChange(feature.key, option.value)}
                                className="peer visually-hidden"
                              />
                              <label
                                htmlFor={inputId}
                                className={`flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-md border px-2.5 py-1.5 text-center text-xs font-semibold whitespace-nowrap transition peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-sky-400 ${
                                  isSelected
                                    ? TONE_ACTIVE_CLASSES[option.tone]
                                    : "border-transparent text-slate-300 hover:bg-slate-800 hover:text-white"
                                }`}
                              >
                                <span>{option.text}</span>
                                <span className="font-mono opacity-80">
                                  ({option.short})
                                </span>
                              </label>
                            </div>
                          );
                        })}
                      </div>
                    </fieldset>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>
      )}
    </div>
  );
}
