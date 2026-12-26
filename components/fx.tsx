"use client";
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useMotionValue,
  useMotionValueEvent,
  useVelocity,
  useInView,
  useReducedMotion,
} from "framer-motion";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
} from "react";
import { usePathname } from "next/navigation";

const EASE = [0.22, 1, 0.36, 1] as const;

function prefersReduced() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
function isTouch() {
  return typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
}

/* ============================================================
   WebGL aurora shader — ambient GPU background (fixed, behind all)
   ============================================================ */
const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
// hash + value noise + fbm
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  float a=hash(i), b=hash(i+vec2(1.,0.)), c=hash(i+vec2(0.,1.)), d=hash(i+vec2(1.,1.));
  vec2 u=f*f*(3.-2.*f);
  return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);
}
float fbm(vec2 p){
  float v=0., a=0.5;
  for(int i=0;i<6;i++){ v+=a*noise(p); p*=2.02; a*=0.5; }
  return v;
}
void main(){
  vec2 uv = gl_FragCoord.xy / u_res.xy;
  vec2 p = uv*3.0;
  float t = u_time*0.05;
  float f = fbm(p + vec2(t, -t*0.6) + fbm(p*0.5 - t*0.3)*1.4);
  float g = fbm(p*1.7 - vec2(t*0.4, t));
  // emerald palette
  vec3 deep  = vec3(0.016,0.039,0.031);
  vec3 em    = vec3(0.027,0.42,0.30);
  vec3 mint  = vec3(0.31,0.89,0.65);
  vec3 lime  = vec3(0.78,0.95,0.29);
  vec3 col = mix(deep, em, smoothstep(0.25,0.75,f));
  col = mix(col, mint, smoothstep(0.55,0.95,f)*0.6*g);
  col += lime * pow(smoothstep(0.80,1.0,f*g),3.0) * 0.5;
  // vignette
  float vig = smoothstep(1.25,0.2,length(uv-0.5));
  col *= mix(0.55,1.0,vig);
  gl_FragColor = vec4(col,1.0);
}`;
const VERT = `attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;

export function AuroraCanvas({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (prefersReduced()) return;
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
    if (!gl) return;
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, "u_res");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      canvas.width = Math.floor(innerWidth * dpr);
      canvas.height = Math.floor(innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener("resize", resize);
    const start = performance.now();
    let raf = 0;
    let running = true;
    const loop = () => {
      if (!running) return;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, (performance.now() - start) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(loop);
    };
    const onVis = () => {
      running = document.visibilityState === "visible";
      if (running) loop();
      else cancelAnimationFrame(raf);
    };
    document.addEventListener("visibilitychange", onVis);
    loop();
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  return <canvas ref={ref} className={className} aria-hidden />;
}

/* ============================================================
   Custom cursor — dot + lagging ring, grows on interactive hover
   ============================================================ */
export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const rx = useSpring(x, { stiffness: 320, damping: 28, mass: 0.4 });
  const ry = useSpring(y, { stiffness: 320, damping: 28, mass: 0.4 });
  const [hot, setHot] = useState(false);

  useEffect(() => {
    if (isTouch() || prefersReduced()) return;
    setEnabled(true);
    document.documentElement.classList.add("has-cursor");
    const move = (e: MouseEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      const t = e.target as HTMLElement;
      setHot(!!t.closest("a,button,[data-cursor],input,textarea,select,summary"));
    };
    window.addEventListener("mousemove", move);
    return () => {
      window.removeEventListener("mousemove", move);
      document.documentElement.classList.remove("has-cursor");
    };
  }, [x, y]);

  if (!enabled) return null;
  return (
    <>
      <motion.div className="cursor-dot" style={{ x, y }} aria-hidden />
      <motion.div
        className={`cursor-ring ${hot ? "hot" : ""}`}
        style={{ x: rx, y: ry }}
        aria-hidden
      />
    </>
  );
}

/* ============================================================
   Page transition — wipe reveal on every route mount
   ============================================================ */
export function PageReveal() {
  const pathname = usePathname();
  const [show, setShow] = useState(true);
  useEffect(() => {
    setShow(true);
    const t = setTimeout(() => setShow(false), 720);
    return () => clearTimeout(t);
  }, [pathname]);
  if (prefersReduced()) return null;
  return (
    <motion.div
      key={pathname}
      className="page-wipe"
      aria-hidden
      initial={{ scaleY: 1 }}
      animate={{ scaleY: show ? 1 : 0 }}
      transition={{ duration: 0.72, ease: EASE }}
      style={{ transformOrigin: "top" }}
    />
  );
}

/* ============================================================
   Kinetic text — char-by-char reveal, optional scroll scrub
   ============================================================ */
export function Kinetic({
  text,
  as = "h1",
  className,
}: {
  text: string;
  as?: "h1" | "h2" | "h3" | "p" | "span";
  className?: string;
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-8% 0px" });
  const reduced = useReducedMotion();
  const Tag = motion[as];
  const chars = Array.from(text);
  if (reduced) {
    const Plain = as;
    return <Plain className={className}>{text}</Plain>;
  }
  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {chars.map((c, i) => (
        <span key={i} aria-hidden style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top" }}>
          <motion.span
            style={{ display: "inline-block", willChange: "transform" }}
            initial={{ y: "120%", opacity: 0 }}
            animate={inView ? { y: 0, opacity: 1 } : undefined}
            transition={{ duration: 0.7, ease: EASE, delay: i * 0.028 }}
          >
            {c === " " ? "\u00A0" : c}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

/* ============================================================
   Horizontal scroll — vertical scroll drives sideways panels
   ============================================================ */
export function HorizontalScroll({
  children,
  head,
  heightVh = 320,
  className,
}: {
  children: ReactNode;
  head?: ReactNode;
  heightVh?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  useEffect(() => {
    const measure = () => {
      const track = trackRef.current;
      if (!track) return;
      setShift(Math.max(0, track.scrollWidth - window.innerWidth));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [children]);
  const x = useTransform(scrollYProgress, [0, 1], [0, -shift]);
  const xs = useSpring(x, { stiffness: 70, damping: 30, mass: 0.6 });
  if (reduced) {
    // Reduced motion: no scroll hijack — head above a normal horizontally
    // scrollable row the user controls.
    return (
      <section className={className} style={{ position: "relative" }}>
        {head ? <div className="hscroll-head">{head}</div> : null}
        <div style={{ display: "flex", gap: "1rem", overflowX: "auto", padding: "0 6vw 2rem", scrollSnapType: "x mandatory" }}>
          {children}
        </div>
      </section>
    );
  }
  return (
    <section ref={ref} className={className} style={{ height: `${heightVh}vh`, position: "relative" }}>
      <div
        style={{
          position: "sticky",
          top: 0,
          height: "100vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {head ? <div className="hscroll-head">{head}</div> : null}
        <div style={{ flex: 1, display: "flex", alignItems: "center", overflow: "hidden", minHeight: 0 }}>
          <motion.div ref={trackRef} style={{ x: xs, display: "flex", willChange: "transform" }}>
            {children}
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   Velocity marquee — speed reacts to scroll velocity
   ============================================================ */
export function VelocityMarquee({
  items,
  baseSpeed = 0.28,
  className,
}: {
  items: string[];
  baseSpeed?: number;
  className?: string;
}) {
  const { scrollY } = useScroll();
  const vel = useVelocity(scrollY);
  const smooth = useSpring(vel, { stiffness: 300, damping: 50 });
  const factor = useTransform(smooth, [-2000, 0, 2000], [-4, 1, 4], { clamp: false });
  const x = useMotionValue(0);
  const dirRef = useRef(1);
  const reduced = useReducedMotion();
  useMotionValueEvent(factor, "change", (v) => {
    if (v < 0) dirRef.current = -1;
    else if (v > 0) dirRef.current = 1;
  });
  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      const dt = t - last;
      last = t;
      const f = factor.get();
      let next = x.get() - (baseSpeed * dt * 0.06 * (f === 0 ? 1 : Math.abs(f))) * dirRef.current;
      // wrap within -50%..0 of the doubled track
      if (next <= -50) next += 50;
      if (next > 0) next -= 50;
      x.set(next);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [baseSpeed, factor, x, reduced]);
  const pct = useTransform(x, (v) => `${v}%`);
  return (
    <div className={`vmarquee ${className ?? ""}`} aria-hidden>
      <motion.div className="vmarquee-track" style={{ x: pct }}>
        {[0, 1].map((k) => (
          <span className="vmarquee-group" key={k}>
            {items.map((it) => (
              <span className="vmarquee-item" key={it + k}>
                {it}
                <i className="vmarquee-dot">✦</i>
              </span>
            ))}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/* ============================================================
   Spotlight — radial glow follows the pointer across a block
   ============================================================ */
export function Spotlight({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      className={`spot ${className ?? ""}`}
      style={style}
      onMouseMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
    >
      {children}
    </div>
  );
}

/* ============================================================
   StickySteps — scrollytelling: pinned big index on the left that
   advances as the step blocks scroll past on the right.
   ============================================================ */
function StepBlock({
  index,
  onActive,
  children,
}: {
  index: number;
  onActive: (i: number) => void;
  children: ReactNode;
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { margin: "-48% 0px -48% 0px" });
  const reduced = useReducedMotion();
  useEffect(() => {
    if (inView) onActive(index);
  }, [inView, index, onActive]);
  if (reduced) {
    return (
      <div ref={ref} className="ss-block">
        {children}
      </div>
    );
  }
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0.25, filter: "blur(2px)" }}
      whileInView={{ opacity: 1, filter: "blur(0px)" }}
      viewport={{ margin: "-35% 0px -35% 0px" }}
      transition={{ duration: 0.5, ease: EASE }}
      className="ss-block"
    >
      {children}
    </motion.div>
  );
}
export function StickySteps({
  steps,
}: {
  steps: { no?: string; title: string; body: string }[];
}) {
  const [active, setActive] = useState(0);
  return (
    <div className="ss">
      <div className="ss-aside">
        <div className="ss-num" aria-hidden>
          {steps[active].no ?? String(active + 1).padStart(2, "0")}
        </div>
        <motion.h3
          key={active}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE }}
        >
          {steps[active].title}
        </motion.h3>
        <div className="ss-bars" aria-hidden>
          {steps.map((_, i) => (
            <span key={i} className={i === active ? "on" : ""} />
          ))}
        </div>
      </div>
      <div className="ss-main">
        {steps.map((s, i) => (
          <StepBlock key={s.title} index={i} onActive={setActive}>
            <span className="ss-k">{s.no ?? String(i + 1).padStart(2, "0")}</span>
            <h4>{s.title}</h4>
            <p>{s.body}</p>
          </StepBlock>
        ))}
      </div>
    </div>
  );
}

/* ============================================================
   HoverPreviewList — index rows; hovering reveals a floating
   stylized preview that tracks the cursor.
   ============================================================ */
export function HoverPreviewList({
  items,
}: {
  items: { title: string; body: string }[];
}) {
  const [hover, setHover] = useState<number | null>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 250, damping: 28, mass: 0.5 });
  const y = useSpring(my, { stiffness: 250, damping: 28, mass: 0.5 });
  return (
    <div
      className="hpl"
      onMouseMove={(e) => {
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        mx.set(e.clientX - r.left);
        my.set(e.clientY - r.top);
      }}
      onMouseLeave={() => setHover(null)}
    >
      {items.map((it, i) => (
        <div
          key={it.title}
          className={`hpl-row ${hover === i ? "on" : ""}`}
          data-cursor
          onMouseEnter={() => setHover(i)}
        >
          <span className="hpl-n">{String(i + 1).padStart(2, "0")}</span>
          <h3 className="hpl-h">{it.title}</h3>
          <p className="hpl-b">{it.body}</p>
        </div>
      ))}
      <motion.div
        className="hpl-preview"
        aria-hidden
        style={{ x, y, opacity: hover === null ? 0 : 1, scale: hover === null ? 0.8 : 1 }}
      >
        <span className="hpl-prev-n">{hover === null ? "" : String(hover + 1).padStart(2, "0")}</span>
        <span className="starburst" style={{ inset: 0, width: "100%", height: "100%", "--sb-op": "0.7" } as CSSProperties} />
      </motion.div>
    </div>
  );
}

/* Parallax Y wrapper driven by document scroll position of the element. */
export function ParallaxY({
  children,
  distance = 120,
  className,
  style,
}: {
  children: ReactNode;
  distance?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [distance, -distance]);
  const reduced = useReducedMotion();
  if (reduced) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }
  return (
    <div ref={ref} className={className} style={style}>
      <motion.div style={{ y, willChange: "transform" }}>{children}</motion.div>
    </div>
  );
}
