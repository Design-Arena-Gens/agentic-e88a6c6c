"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import type { AgentReport, AgentStep } from "@/lib/agent";

type AgentState =
  | { status: "loading" }
  | { status: "ready"; report: AgentReport }
  | { status: "error"; message: string };

async function fetchReport(): Promise<AgentReport> {
  const response = await fetch("/api/run-agent", {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as {
      error?: string;
    };
    throw new Error(payload.error ?? "Agent returned an unknown error");
  }

  return (await response.json()) as AgentReport;
}

function formatTimestamp(iso: string) {
  const date = new Date(iso);
  return date.toLocaleString(undefined, {
    hour: "numeric",
    minute: "numeric",
    hour12: true,
    month: "short",
    day: "numeric",
  });
}

export function AgentView() {
  const [state, setState] = useState<AgentState>({ status: "loading" });

  const resolveAgent = async (): Promise<Exclude<AgentState, { status: "loading" }>> => {
    try {
      const report = await fetchReport();
      return { status: "ready", report };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      return { status: "error", message };
    }
  };

  const handleRefresh = async () => {
    setState({ status: "loading" });
    const outcome = await resolveAgent();
    setState(outcome);
  };

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      const outcome = await resolveAgent();
      if (!cancelled) {
        setState(outcome);
      }
    };

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, []);

  const isLoading = state.status === "loading";
  const selectedHashtag =
    state.status === "ready" ? state.report.selectedTrend.hashtag : null;

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-50">
      <header className="border-b border-white/10 bg-slate-950/80 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-teal-400/80">
              Meme Intelligence Lab
            </p>
            <h1 className="text-3xl font-semibold sm:text-4xl">
              Daily Instagram Viral Meme Agent
            </h1>
            {state.status === "ready" && (
              <p className="text-xs text-slate-400">
                Synced: {formatTimestamp(state.report.generatedAt)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/10 px-6 py-2 text-sm font-medium text-teal-200 transition hover:border-teal-400/60 hover:bg-teal-500/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isLoading ? (
              <>
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-teal-200 border-t-transparent" />
                Crunching trends…
              </>
            ) : (
              "Refresh trend snapshot"
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-6 pb-16 pt-10">
        {state.status === "error" && (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-6 py-4 text-sm text-rose-100">
            <p className="font-medium">Agent failed to complete its mission.</p>
            <p className="text-rose-200/80">Reason: {state.message}</p>
            <p className="mt-3 text-xs text-rose-200/60">
              Retry in a few seconds — scraping endpoints sometimes rate-limit.
            </p>
          </div>
        )}

        {(state.status === "ready" || isLoading) && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_3fr]">
            <div className="flex flex-col gap-6">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-lg shadow-teal-500/10">
                <h2 className="text-lg font-medium text-teal-200">
                  Mission checklist
                </h2>
                <ul className="mt-4 space-y-4">
                  {(state.status === "ready"
                    ? state.report.steps
                    : Array.from({ length: 4 }).map<AgentStep>((_, idx) => ({
                        label: `Processing step ${idx + 1}`,
                        detail: "Hang tight…",
                        success: false,
                      }))
                  ).map((step, index) => (
                    <li key={`${step.label}-${index}`} className="relative pl-7">
                      <span
                        className={`absolute left-0 top-1.5 h-3.5 w-3.5 rounded-full ${
                          step.success
                            ? "bg-teal-400 shadow-lg shadow-teal-500/40"
                            : "bg-slate-600"
                        }`}
                      />
                      <p className="text-sm font-semibold">{step.label}</p>
                      <p className="text-xs text-slate-300">{step.detail}</p>
                      {step.payload && (
                        <p className="mt-1 text-xs text-slate-400">
                          {Object.entries(step.payload)
                            .map(([key, value]) => {
                              if (Array.isArray(value)) {
                                return `${key}: ${value.join(", ")}`;
                              }
                              if (typeof value === "object" && value !== null) {
                                return `${key}: ${JSON.stringify(value)}`;
                              }
                              return `${key}: ${String(value)}`;
                            })
                            .join(" • ")}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-lg shadow-teal-500/10">
                <h2 className="text-lg font-medium text-teal-200">
                  Top Instagram heat ({state.status === "ready" ? state.report.trends.length : "…" })
                </h2>
                <p className="mt-1 text-xs text-slate-300">
                  Pulled live from community scrape — ranked by real-time usage.
                </p>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(state.status === "ready"
                    ? state.report.trends.slice(0, 12)
                    : Array.from({ length: 12 }).map((_, index) => ({
                        rank: index + 1,
                        hashtag: `#loading${index + 1}`,
                      }))
                  ).map((trend) => (
                    <div
                      key={`${trend.rank}-${trend.hashtag}`}
                      className={`rounded-xl border px-4 py-3 text-sm transition ${
                        selectedHashtag && trend.hashtag === selectedHashtag
                          ? "border-teal-400/60 bg-teal-500/20 text-teal-100 shadow-lg shadow-teal-500/20"
                          : "border-white/10 bg-white/5 text-slate-100"
                      }`}
                    >
                      <span className="text-xs uppercase tracking-widest text-slate-400">
                        #{trend.rank}
                      </span>
                      <p className="text-base font-semibold">{trend.hashtag}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-6">
              <div className="rounded-3xl border border-teal-400/40 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 p-6 shadow-2xl shadow-teal-500/20">
                <h2 className="text-lg font-medium text-teal-100">
                  Meme of the moment
                </h2>
                {state.status === "ready" ? (
                  <>
                    <p className="mt-2 text-sm text-slate-200">
                      Spotlighting{" "}
                      <span className="font-semibold text-teal-200">
                        {state.report.selectedTrend.hashtag}
                      </span>{" "}
                      from rank #{state.report.selectedTrend.rank}
                    </p>
                    <figure className="mt-5 space-y-3">
                      <div className="relative overflow-hidden rounded-2xl border border-white/20 bg-black/40">
                        <div className="relative h-0 w-full pb-[75%]">
                          <Image
                            src={state.report.meme.imageUrl}
                            alt={`Meme generated for ${state.report.selectedTrend.hashtag}`}
                            fill
                            className="rounded-2xl object-contain"
                            sizes="(max-width: 768px) 90vw, 560px"
                          />
                        </div>
                      </div>
                      <figcaption className="text-sm leading-relaxed text-slate-200">
                        {state.report.meme.description}
                      </figcaption>
                      <a
                        href={state.report.meme.imageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-xs font-medium text-teal-200 hover:text-teal-100"
                      >
                        Download asset ↗
                      </a>
                    </figure>
                  </>
                ) : (
                  <div className="mt-4 flex flex-col items-center justify-center gap-3 rounded-2xl border border-white/10 bg-black/40 p-8 text-sm text-slate-300">
                    <span className="h-10 w-10 animate-spin rounded-full border-2 border-teal-200 border-t-transparent" />
                    Synthesizing meme concept…
                  </div>
                )}
              </div>

              {state.status === "ready" && (
                <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-lg shadow-teal-500/10">
                  <h2 className="text-lg font-medium text-teal-200">
                    Share-ready copy
                  </h2>
                  <p className="mt-2 text-xs text-slate-300">
                    Drop this caption with the meme for instant algorithm love.
                  </p>
                  <div className="mt-4 rounded-xl border border-white/10 bg-black/40 p-4 text-sm leading-relaxed text-slate-200">
                    {`Can't escape ${state.report.selectedTrend.hashtag} on the feed 🙃`}
                    <br />
                    {`So we made a meme about it: "${state.report.meme.topText} / ${state.report.meme.bottomText}"`}
                    <br />
                    {`${state.report.selectedTrend.hashtag} #meme #viral`}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
