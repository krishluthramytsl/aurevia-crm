"use client";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";

const STEP_MS = 6000;
const EASE = [0.22, 1, 0.36, 1] as const;

/* One small looping illustration per outcome. Decorative only. */
function Visual({ step }: { step: number }) {
  switch (step) {
    case 0:
      return (
        <div className="owv-doc">
          <b />
          {[92, 74, 86, 60, 80, 48].map((w, i) => <i key={i} style={{ width: `${w}%` }} />)}
          <span className="owv-scan" />
        </div>
      );
    case 1:
      return (
        <div className="owv-wave">
          {Array.from({ length: 19 }, (_, i) => (
            <i key={i} style={{ height: `${30 + ((i * 37) % 65)}%`, animationDelay: `${(i % 7) * -0.21}s` }} />
          ))}
        </div>
      );
    case 2:
      return (
        <div className="owv-radar">
          <i /><i /><i />
          <span className="owv-core" />
          {[[18, 26], [78, 20], [86, 66], [28, 80], [60, 88]].map(([l, t], i) => (
            <b key={i} style={{ left: `${l}%`, top: `${t}%`, animationDelay: `${i * 0.5}s` }} />
          ))}
        </div>
      );
    case 3:
      return (
        <div className="owv-path">
          <span className="owv-line" />
          {["CPT", "OPT", "H-1B"].map((l, i) => (
            <b key={l} style={{ animationDelay: `${i * 0.6}s` }}>{l}</b>
          ))}
        </div>
      );
    default:
      return (
        <div className="owv-bars">
          {[34, 48, 60, 78, 100].map((h, i) => (
            <i key={h} style={{ height: `${h}%`, animationDelay: `${i * 0.14}s` }} />
          ))}
        </div>
      );
  }
}

/* Step-by-step wizard. Advances on its own while on screen; pauses on hover or
   focus, and stops for good once the visitor picks a step. */
export function OutcomeWizard({ items }: { items: { title: string; body: string }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const inView = useInView(ref, { amount: 0.3 });
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [manual, setManual] = useState(false);
  const running = inView && !paused && !manual && !reduced;

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setActive((a) => (a + 1) % items.length), STEP_MS);
    return () => clearTimeout(t);
  }, [running, active, items.length]);

  const go = (i: number) => {
    setManual(true);
    setActive((i + items.length) % items.length);
  };
  const onKey = (e: KeyboardEvent) => {
    const next =
      e.key === "ArrowDown" || e.key === "ArrowRight" ? active + 1
      : e.key === "ArrowUp" || e.key === "ArrowLeft" ? active - 1
      : null;
    if (next === null) return;
    e.preventDefault();
    go(next);
    tabs.current[(next + items.length) % items.length]?.focus();
  };

  return (
    <div
      ref={ref}
      className="ow"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="ow-steps" role="tablist" aria-label="What you walk away with" aria-orientation="vertical" onKeyDown={onKey}>
        {items.map((o, i) => (
          <button
            key={o.title}
            ref={(el) => { tabs.current[i] = el; }}
            type="button"
            role="tab"
            id={`ow-tab-${i}`}
            aria-selected={i === active}
            aria-controls="ow-panel"
            tabIndex={i === active ? 0 : -1}
            className={`ow-step ${i === active ? "on" : ""} ${i < active ? "done" : ""}`}
            onClick={() => go(i)}
          >
            <span className="ow-dot">{i + 1}</span>
            <span>{o.title}</span>
            {i === active && running && <span className="ow-timer" style={{ animationDuration: `${STEP_MS}ms` }} aria-hidden />}
          </button>
        ))}
      </div>
      <div className="ow-panel" role="tabpanel" id="ow-panel" aria-labelledby={`ow-tab-${active}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active}
            className="ow-slide"
            initial={reduced ? false : { opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduced ? undefined : { opacity: 0, x: -40 }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            <div className="ow-visual" aria-hidden><Visual step={active} /></div>
            <h3>{items[active].title}</h3>
            <p>{items[active].body}</p>
          </motion.div>
        </AnimatePresence>
        <div className="ow-nav">
          <span>Step {active + 1} of {items.length}</span>
          <button type="button" onClick={() => go(active - 1)}>Back</button>
          <button type="button" className="next" onClick={() => go(active + 1)}>
            {active === items.length - 1 ? "Start over" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
