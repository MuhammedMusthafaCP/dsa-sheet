"use client";

import { useEffect, useMemo, useState } from "react";

type Diff = "E" | "M" | "H";
type Problem = { t: string; s: string; d: Diff; v?: string; r?: 1 };
type Section = { title: string | null; problems: Problem[] };
export type Topic = { title: string; sections: Section[] };

const STORAGE_KEY = "dsa-roadmap-done";
const LABEL: Record<Diff, string> = { E: "Easy", M: "Medium", H: "Hard" };

function YouTubeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        fill="currentColor"
        d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.2 3.6-6.2 3.6Z"
      />
    </svg>
  );
}

function ProgressBar({ value, total }: { value: number; total: number }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={value}>
      <div className="bar-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

function Accordion({
  id,
  open,
  onToggle,
  title,
  index,
  done,
  total,
  nested,
  children,
}: {
  id: string;
  open: boolean;
  onToggle: () => void;
  title: string;
  index?: number;
  done: number;
  total: number;
  nested?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={`acc ${nested ? "nested" : "top"} ${open ? "open" : ""}`}>
      <button className="acc-head" aria-expanded={open} aria-controls={`${id}-body`} onClick={onToggle}>
        <span className="acc-title">
          {index !== undefined && <span className="idx">{String(index).padStart(2, "0")}</span>}
          {title}
        </span>
        <ProgressBar value={done} total={total} />
        <span className="acc-count">
          {done} / {total}
        </span>
        <svg className="chev" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
          <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div id={`${id}-body`} className="acc-body" inert={!open}>
        <div className="acc-inner">{children}</div>
      </div>
    </section>
  );
}

function Rows({
  problems,
  done,
  flash,
  onToggle,
}: {
  problems: Problem[];
  done: Set<string>;
  flash: string | null;
  onToggle: (slug: string) => void;
}) {
  return (
    <div className="table" role="table">
      <div className="row head" role="row">
        <span />
        <span>Problem</span>
        <span>Difficulty</span>
        <span className="c">Video</span>
      </div>
      {problems.map((p) => {
        const isDone = done.has(p.s);
        return (
          <div
            key={p.s}
            id={`p-${p.s}`}
            role="row"
            className={`row ${isDone ? "is-done" : ""} ${flash === p.s ? "flash" : ""}`}
          >
            <input
              type="checkbox"
              className="check"
              aria-label={`Mark ${p.t} as done`}
              checked={isDone}
              onChange={() => onToggle(p.s)}
            />
            <a
              className="name"
              href={`https://leetcode.com/problems/${p.s}/`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {p.t}
            </a>
            <span className={`badge ${p.d}`}>{LABEL[p.d]}</span>
            {p.v ? (
              <a
                className={`yt ${p.r ? "related" : ""}`}
                href={p.v}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${p.r ? "Related video" : "Video solution"}: ${p.t}`}
                title={p.r ? "Related video (same technique)" : "Video solution"}
              >
                <YouTubeIcon />
              </a>
            ) : (
              <span className="yt-none" aria-label="No video">
                –
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function Roadmap({ topics }: { topics: Topic[] }) {
  const [done, setDone] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  const [openTopics, setOpenTopics] = useState<Set<number>>(new Set());
  const [openSecs, setOpenSecs] = useState<Set<string>>(new Set());
  const [target, setTarget] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setDone(new Set(JSON.parse(raw) as string[]));
    } catch {}
    setReady(true);
  }, []);

  const doneSet = ready ? done : new Set<string>();

  function toggleProblem(slug: string) {
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
      } catch {}
      return next;
    });
  }

  function toggleTopic(ti: number) {
    const opening = !openTopics.has(ti);
    setOpenTopics((prev) => {
      const next = new Set(prev);
      if (next.has(ti)) next.delete(ti);
      else next.add(ti);
      return next;
    });
    // When opening a topic that has titled sub-sections, open its first one.
    const secs = topics[ti].sections;
    if (opening && secs.length > 1 && !secs.some((_, si) => openSecs.has(`${ti}-${si}`))) {
      setOpenSecs((prev) => new Set(prev).add(`${ti}-0`));
    }
  }

  function toggleSection(k: string) {
    setOpenSecs((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  }

  const stats = useMemo(() => {
    const by: Record<Diff, { done: number; total: number }> = {
      E: { done: 0, total: 0 },
      M: { done: 0, total: 0 },
      H: { done: 0, total: 0 },
    };
    let next: { slug: string; title: string; ti: number; si: number } | null = null;
    topics.forEach((t, ti) =>
      t.sections.forEach((s, si) =>
        s.problems.forEach((p) => {
          by[p.d].total++;
          if (doneSet.has(p.s)) by[p.d].done++;
          else if (!next) next = { slug: p.s, title: p.t, ti, si };
        })
      )
    );
    const total = by.E.total + by.M.total + by.H.total;
    return { by, total, completed: by.E.done + by.M.done + by.H.done, next };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topics, done, ready]);

  function goToNext() {
    const n = stats.next as { slug: string; ti: number; si: number } | null;
    if (!n) return;
    setOpenTopics((prev) => new Set(prev).add(n.ti));
    if (topics[n.ti].sections.length > 1) setOpenSecs((prev) => new Set(prev).add(`${n.ti}-${n.si}`));
    setTarget(n.slug);
  }

  useEffect(() => {
    if (!target) return;
    const timer = setTimeout(() => {
      document.getElementById(`p-${target}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      setFlash(target);
      setTarget(null);
      setTimeout(() => setFlash(null), 1600);
    }, 260);
    return () => clearTimeout(timer);
  }, [target]);

  function goToTopic(ti: number) {
    const wasOpen = openTopics.has(ti);
    if (!wasOpen) toggleTopic(ti);
    // Wait for the open animation so the scroll position is computed on the final layout.
    setTimeout(() => document.getElementById(`t-${ti}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), wasOpen ? 0 : 300);
  }

  const next = stats.next as { title: string } | null;

  return (
    <div className="layout">
      <aside className="side">
        <div className="intro">
          <h1>DSA Roadmap</h1>
          <p>A step-by-step LeetCode path from fundamentals to hard interview problems. Work top to bottom.</p>
        </div>
        <div className="summary" aria-label="Overall progress">
          <div className="big">
            <span>{stats.completed}</span>
            <small> / {stats.total}</small>
          </div>
          <ProgressBar value={stats.completed} total={stats.total} />
          <div className="levels">
            {(["E", "M", "H"] as Diff[]).map((d) => (
              <div key={d} className={`lvl ${d}`}>
                <span>{LABEL[d]}</span>
                <b>
                  {stats.by[d].done} / {stats.by[d].total}
                </b>
              </div>
            ))}
          </div>
        </div>
        {ready && (
          <button className="next" onClick={goToNext} disabled={!next}>
            {next ? (
              <>
                <span className="next-label">
                  Up next: <strong>{next.title}</strong>
                </span>
                <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
                  <path d="M10 4v11M5 11l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </>
            ) : (
              "All problems completed 🎉"
            )}
          </button>
        )}
        <nav className="toc" aria-label="Topics">
          {topics.map((t, ti) => {
            const all = t.sections.flatMap((x) => x.problems);
            const c = all.filter((p) => doneSet.has(p.s)).length;
            return (
              <button key={t.title} className={c === all.length ? "complete" : ""} onClick={() => goToTopic(ti)}>
                <span className="idx">{String(ti + 1).padStart(2, "0")}</span>
                <span className="toc-name">{t.title}</span>
                <span className="toc-count">
                  {c}/{all.length}
                </span>
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="topics">
        {topics.map((topic, ti) => {
          const all = topic.sections.flatMap((s) => s.problems);
          const count = all.filter((p) => doneSet.has(p.s)).length;
          const single = topic.sections.length === 1;
          return (
            <Accordion
              key={topic.title}
              id={`t-${ti}`}
              open={openTopics.has(ti)}
              onToggle={() => toggleTopic(ti)}
              title={topic.title}
              index={ti + 1}
              done={count}
              total={all.length}
            >
              {single ? (
                <Rows problems={all} done={doneSet} flash={flash} onToggle={toggleProblem} />
              ) : (
                <div className="subs">
                  {topic.sections.map((sec, si) => {
                    const k = `${ti}-${si}`;
                    const c = sec.problems.filter((p) => doneSet.has(p.s)).length;
                    return (
                      <Accordion
                        key={k}
                        id={`s-${k}`}
                        nested
                        open={openSecs.has(k)}
                        onToggle={() => toggleSection(k)}
                        title={sec.title ?? topic.title}
                        done={c}
                        total={sec.problems.length}
                      >
                        <Rows problems={sec.problems} done={doneSet} flash={flash} onToggle={toggleProblem} />
                      </Accordion>
                    );
                  })}
                </div>
              )}
            </Accordion>
          );
        })}
      </div>
    </div>
  );
}
