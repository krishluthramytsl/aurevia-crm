"use client";
import Link from "next/link";
import { useRef } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";
import { AuroraCanvas, Kinetic } from "@/components/fx";
import { Magnetic } from "@/components/motion";
import { Arrow } from "@/components/icons";

export function HomeHero({
  eyebrow,
  title,
  sub,
  statement,
}: {
  eyebrow: string;
  title: string;
  sub: string;
  statement: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });

  const titleY = useTransform(p, [0, 0.4], [0, -140]);
  const titleOpacity = useTransform(p, [0, 0.22, 0.38], [1, 1, 0]);
  const cScale = useTransform(p, [0, 1], [0.85, 2.6]);
  const cRotate = useTransform(p, [0, 1], [0, 120]);
  const cOpacity = useTransform(p, [0, 0.55, 1], [0.95, 0.9, 0.12]);
  const stOpacity = useTransform(p, [0.44, 0.6, 0.85, 1], [0, 1, 1, 0]);
  const stScale = useTransform(p, [0.44, 0.7], [0.92, 1]);
  const cueOpacity = useTransform(p, [0, 0.08], [1, 0]);
  const reduced = useReducedMotion();

  if (reduced) {
    // Reduced motion: static single-screen hero, no scroll pin or scrubbing.
    return (
      <section className="scene" style={{ minHeight: "88vh", position: "relative", overflow: "hidden" }}>
        <span className="mesh" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <div className="scene-stage" style={{ position: "relative", minHeight: "88vh" }}>
          <div style={{ padding: "0 1.25rem" }}>
            <p className="hero-eyebrow" style={{ justifyContent: "center", color: "#8af0c8" }}>
              {eyebrow}
            </p>
            <Kinetic as="h1" text={title} />
            <p className="scene-sub">{sub}</p>
            <div className="hero-actions" style={{ justifyContent: "center", marginTop: "2.2rem" }}>
              <Magnetic>
                <Link className="button lg" href="/contact" data-cursor>
                  Start your service <Arrow />
                </Link>
              </Magnetic>
              <Link className="button ghost lg" href="/services" data-cursor>
                Explore services
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} className="scene" style={{ height: "320vh", position: "relative" }}>
      <div style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden" }}>
        <AuroraCanvas className="aurora-canvas" />

        <motion.div className="scene-crystal" style={{ scale: cScale, rotate: cRotate, opacity: cOpacity }}>
          <div className="glass-crystal" style={{ "--gc-size": "360px" } as React.CSSProperties}>
            <div className="gc-spin">
              <span className="bar" />
              <span className="bar" />
              <span className="bar" />
              <span className="bar" />
              <span className="bar" />
              <span className="bar" />
            </div>
          </div>
        </motion.div>

        <motion.div className="scene-stage" style={{ y: titleY, opacity: titleOpacity }}>
          <div style={{ padding: "0 1.25rem" }}>
            <p className="hero-eyebrow" style={{ justifyContent: "center", color: "#8af0c8" }}>
              {eyebrow}
            </p>
            <Kinetic as="h1" text={title} />
            <p className="scene-sub">{sub}</p>
            <div className="hero-actions" style={{ justifyContent: "center", marginTop: "2.2rem" }}>
              <Magnetic>
                <Link className="button lg" href="/contact" data-cursor>
                  Start your service <Arrow />
                </Link>
              </Magnetic>
              <Link className="button ghost lg" href="/services" data-cursor>
                Explore services
              </Link>
            </div>
          </div>
        </motion.div>

        <motion.div className="scene-stage" style={{ opacity: stOpacity, scale: stScale, pointerEvents: "none" }}>
          <h2
            style={{
              fontSize: "clamp(2rem, 6vw, 5.5rem)",
              fontWeight: 800,
              letterSpacing: "-0.04em",
              lineHeight: 1,
              color: "#fff",
              maxWidth: "20ch",
              padding: "0 1.25rem",
              mixBlendMode: "screen",
            }}
          >
            {statement}
          </h2>
        </motion.div>

        <motion.div className="scroll-cue" style={{ opacity: cueOpacity }} aria-hidden>
          <span>Scroll</span>
          <span className="bar" />
        </motion.div>
      </div>
    </section>
  );
}
