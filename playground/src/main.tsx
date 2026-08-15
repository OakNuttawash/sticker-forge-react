import { StrictMode, useMemo, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import {
  PeelReveal,
  PeelableSticker,
  type PeelableStickerProps,
} from "../../src/react";
import "./styles.css";

type Direction = "left" | "right" | "top" | "bottom";
type PeelDirection = Direction | "free";
type DemoMode = "sticker" | "reveal";
type Preset = "reward" | "coupon" | "exam";

const opposite: Record<Direction, Direction> = {
  left: "right",
  right: "left",
  top: "bottom",
  bottom: "top",
};

const presets: Record<
  Preset,
  {
    eyebrow: string;
    title: string;
    caption: string;
    emoji: string;
    foreground: string;
    background: string;
    accent: string;
  }
> = {
  reward: {
    eyebrow: "ACHIEVEMENT UNLOCKED",
    title: "Diamond Collector",
    caption: "You found all 7 hidden gems",
    emoji: "💎",
    foreground: "#172033",
    background: "#f7f4ff",
    accent: "#7c5cff",
  },
  coupon: {
    eyebrow: "PEEL TO REDEEM",
    title: "20% OFF",
    caption: "Your next creative adventure",
    emoji: "✦",
    foreground: "#3f1d11",
    background: "#fff1c9",
    accent: "#f05a36",
  },
  exam: {
    eyebrow: "EXAM ROOM",
    title: "เก็บครบ 7 ดวง",
    caption: "ฉีกเพื่อปลดล็อกห้องสอบ",
    emoji: "🔒",
    foreground: "#29313d",
    background: "#ffffff",
    accent: "#ff5a5f",
  },
};

function NumberControl({
  label,
  value,
  min,
  max,
  step,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="control control--range">
      <span>
        {label}
        <output>
          {value}
          {suffix}
        </output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function ColorControl({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="control control--color">
      <span>{label}</span>
      <span className="color-input">
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <code>{value.toUpperCase()}</code>
      </span>
    </label>
  );
}

function StickerArtwork({
  eyebrow,
  title,
  caption,
  emoji,
  foreground,
  background,
  accent,
  radius,
  grabFrom,
}: {
  eyebrow: string;
  title: string;
  caption: string;
  emoji: string;
  foreground: string;
  background: string;
  accent: string;
  radius: number;
  grabFrom: Direction;
}) {
  return (
    <article
      className="sticker-artwork"
      style={{
        color: foreground,
        background,
        borderRadius: radius,
        "--accent": accent,
      } as React.CSSProperties}
    >
      <div className="sticker-artwork__noise" />
      <span
        className={`sticker-artwork__grab sticker-artwork__grab--${grabFrom}`}
        style={{ background: accent }}
      />
      <div className="sticker-artwork__copy">
        <p>{eyebrow}</p>
        <h2>{title}</h2>
        <span>{caption}</span>
      </div>
      <div
        className="sticker-artwork__mark"
        style={{ background: `${accent}20`, color: accent }}
      >
        {emoji}
      </div>
      <span className="sticker-artwork__corner">SF / 01</span>
    </article>
  );
}

function DirectionIcon({ edge }: { edge: Direction }) {
  const arrows: Record<Direction, string> = {
    left: "←",
    right: "→",
    top: "↑",
    bottom: "↓",
  };
  return <span aria-hidden="true">{arrows[edge]}</span>;
}

function copyWithFallback(value: string) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(value);
  }

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.append(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
  return Promise.resolve();
}

function Playground() {
  const [mode, setMode] = useState<DemoMode>("sticker");
  const [preset, setPreset] = useState<Preset>("reward");
  const [eyebrow, setEyebrow] = useState(presets.reward.eyebrow);
  const [title, setTitle] = useState(presets.reward.title);
  const [caption, setCaption] = useState(presets.reward.caption);
  const [emoji, setEmoji] = useState(presets.reward.emoji);
  const [foreground, setForeground] = useState(presets.reward.foreground);
  const [background, setBackground] = useState(presets.reward.background);
  const [accent, setAccent] = useState(presets.reward.accent);
  const [backColor, setBackColor] = useState("#e5e0d8");
  const [width, setWidth] = useState(460);
  const [height, setHeight] = useState(250);
  const [radius, setRadius] = useState(30);
  const [grabFrom, setGrabFrom] = useState<Direction>("left");
  const [peelToward, setPeelToward] = useState<PeelDirection>("right");
  const [threshold, setThreshold] = useState(0.64);
  const [curlRadius, setCurlRadius] = useState(0.12);
  const [stiffness, setStiffness] = useState(0.72);
  const [gloss, setGloss] = useState(0.7);
  const [sound, setSound] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [peeled, setPeeled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [resetNonce, setResetNonce] = useState(0);
  const [clicks, setClicks] = useState(0);
  const [codeOpen, setCodeOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const snapshotKey = useMemo(
    () =>
      [
        preset,
        eyebrow,
        title,
        caption,
        emoji,
        foreground,
        background,
        accent,
        width,
        height,
        radius,
        grabFrom,
        resetNonce,
      ].join("|"),
    [
      preset,
      eyebrow,
      title,
      caption,
      emoji,
      foreground,
      background,
      accent,
      width,
      height,
      radius,
      grabFrom,
      resetNonce,
    ],
  );

  const reset = () => {
    setRevealed(false);
    setPeeled(false);
    setProgress(0);
    setReady(false);
    setError("");
    setResetNonce((value) => value + 1);
  };

  const usePreset = (nextPreset: Preset) => {
    const next = presets[nextPreset];
    setPreset(nextPreset);
    setEyebrow(next.eyebrow);
    setTitle(next.title);
    setCaption(next.caption);
    setEmoji(next.emoji);
    setForeground(next.foreground);
    setBackground(next.background);
    setAccent(next.accent);
    reset();
  };

  const setGrabEdge = (next: Direction) => {
    setGrabFrom(next);
    setPeelToward(opposite[next]);
    reset();
  };

  const sharedStickerProps: Omit<PeelableStickerProps, "children"> = {
    snapshotKey,
    ariaLabel: "Peel the demo sticker",
    interaction: { grabFrom, peelToward, threshold },
    back: { color: backColor, gloss, roughness: 1 - gloss * 0.7 },
    sound: { enabled: sound, volume: 0.65 },
    options: {
      motion: "full",
      peel: {
        radius: curlRadius,
        stiffness,
        grabWidth: 34,
        release: "snap",
      },
      shadow: {
        color: "#111827",
        opacity: 0.28,
        blur: 24,
        distance: 14,
        angle: 42,
      },
    },
    onReady: () => {
      setReady(true);
      setError("");
    },
    onPeelChange: ({ progress: nextProgress }) =>
      setProgress(nextProgress),
    onError: ({ message }) => setError(message),
  };

  const artwork = (
    <StickerArtwork
      eyebrow={eyebrow}
      title={title}
      caption={caption}
      emoji={emoji}
      foreground={foreground}
      background={background}
      accent={accent}
      radius={radius}
      grabFrom={grabFrom}
    />
  );

  const generatedCode = useMemo(() => {
    const grabClass: Record<Direction, string> = {
      left: "inset-y-0 left-0 w-2",
      right: "inset-y-0 right-0 w-2",
      top: "inset-x-0 top-0 h-2",
      bottom: "inset-x-0 bottom-0 h-2",
    };
    const interactionValue = `{
        grabFrom: "${grabFrom}",
        peelToward: "${peelToward}",
        threshold: ${threshold.toFixed(2)},
      }`;
    const backValue = `{
        color: "${backColor}",
        gloss: ${gloss.toFixed(2)},
        roughness: ${(1 - gloss * 0.7).toFixed(2)},
      }`;
    const optionsValue = `{
        peel: {
          radius: ${curlRadius.toFixed(2)},
          stiffness: ${stiffness.toFixed(2)},
          release: "snap",
        },
      }`;
    const coverCode = `function StickerCover() {
  return (
    <article
      className="relative grid h-full w-full grid-cols-[1fr_auto] items-center overflow-hidden border border-black/10 p-10 shadow-sm"
      style={{
        color: "${foreground}",
        background: "${background}",
        borderRadius: ${radius},
      }}
    >
      <span
        className="absolute ${grabClass[grabFrom]}"
        style={{ background: "${accent}" }}
      />
      <div className="relative z-10 min-w-0">
        <p
          className="mb-2 text-xs font-extrabold tracking-[0.13em]"
          style={{ color: "${accent}" }}
        >
          {${JSON.stringify(eyebrow)}}
        </p>
        <h2 className="text-5xl font-extrabold leading-none tracking-[-0.055em]">
          {${JSON.stringify(title)}}
        </h2>
        <p className="mt-3 text-sm opacity-60">
          {${JSON.stringify(caption)}}
        </p>
      </div>
      <div
        className="relative z-10 ml-5 grid size-24 place-items-center rounded-full text-5xl"
        style={{ color: "${accent}", background: "${accent}20" }}
      >
        {${JSON.stringify(emoji)}}
      </div>
    </article>
  );
}`;

    if (mode === "reveal") {
      return `import { useState } from "react";
import { PeelReveal } from "@skooldio/sticker-forge/react";

${coverCode}

export function MyPeelReveal() {
  const [revealed, setRevealed] = useState(false);

  return (
    <PeelReveal
      className="h-[${height}px] w-[${width}px] max-w-full"
      revealed={revealed}
      onRevealedChange={setRevealed}
      cover={<StickerCover />}
      stickerProps={{
        interaction: ${interactionValue},
        back: ${backValue},
        options: ${optionsValue},${
          sound
            ? `
        sound: { enabled: true, volume: 0.65 },`
            : ""
        }
      }}
    >
      <div
        className="grid h-full place-items-center border border-dashed border-black/30 bg-white"
        style={{ borderRadius: ${radius} }}
      >
        <button className="rounded-lg bg-black px-5 py-3 font-semibold text-white">
          This is real interactive React
        </button>
      </div>
    </PeelReveal>
  );
}`;
    }

    return `import { useState } from "react";
import { PeelableSticker } from "@skooldio/sticker-forge/react";

${coverCode}

export function MySticker() {
  const [peeled, setPeeled] = useState(false);

  if (peeled) {
    return <button onClick={() => setPeeled(false)}>Reset sticker</button>;
  }

  return (
    <PeelableSticker
      className="h-[${height}px] w-[${width}px] max-w-full"
      peeled={peeled}
      onPeeledChange={setPeeled}
      interaction={${interactionValue}}
      back={${backValue}}
      options={${optionsValue}}${
        sound
          ? `
      sound={{ enabled: true, volume: 0.65 }}`
          : ""
      }
    >
      <StickerCover />
    </PeelableSticker>
  );
}`;
  }, [
    accent,
    backColor,
    background,
    caption,
    curlRadius,
    emoji,
    eyebrow,
    foreground,
    gloss,
    grabFrom,
    height,
    mode,
    peelToward,
    radius,
    sound,
    stiffness,
    threshold,
    title,
    width,
  ]);

  const copyCode = async () => {
    await copyWithFallback(generatedCode);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <main className="playground-shell">
      <header className="topbar">
        <div>
          <span className="wordmark">STICKER FORGE</span>
          <p>React playground</p>
        </div>
        <div className="mode-switch" aria-label="Demo mode">
          <button
            className={mode === "sticker" ? "is-active" : ""}
            onClick={() => {
              setMode("sticker");
              reset();
            }}
          >
            Sticker
          </button>
          <button
            className={mode === "reveal" ? "is-active" : ""}
            onClick={() => {
              setMode("reveal");
              reset();
            }}
          >
            Reveal content
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className="controls-panel">
          <section>
            <div className="section-heading">
              <span>01</span>
              <h3>Content</h3>
            </div>
            <div className="preset-row">
              {(Object.keys(presets) as Preset[]).map((item) => (
                <button
                  key={item}
                  className={preset === item ? "is-active" : ""}
                  onClick={() => usePreset(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <label className="control">
              <span>Eyebrow</span>
              <input
                value={eyebrow}
                onChange={(event) => setEyebrow(event.target.value)}
              />
            </label>
            <label className="control">
              <span>Title</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </label>
            <label className="control">
              <span>Caption</span>
              <input
                value={caption}
                onChange={(event) => setCaption(event.target.value)}
              />
            </label>
            <label className="control control--emoji">
              <span>Mark</span>
              <input
                value={emoji}
                maxLength={4}
                onChange={(event) => setEmoji(event.target.value)}
              />
            </label>
          </section>

          <section>
            <div className="section-heading">
              <span>02</span>
              <h3>Appearance</h3>
            </div>
            <div className="color-grid">
              <ColorControl
                label="Front"
                value={background}
                onChange={setBackground}
              />
              <ColorControl
                label="Ink"
                value={foreground}
                onChange={setForeground}
              />
              <ColorControl
                label="Accent"
                value={accent}
                onChange={setAccent}
              />
              <ColorControl
                label="Back"
                value={backColor}
                onChange={setBackColor}
              />
            </div>
            <NumberControl
              label="Width"
              value={width}
              min={260}
              max={620}
              step={10}
              suffix="px"
              onChange={setWidth}
            />
            <NumberControl
              label="Height"
              value={height}
              min={160}
              max={380}
              step={10}
              suffix="px"
              onChange={setHeight}
            />
            <NumberControl
              label="Corner radius"
              value={radius}
              min={0}
              max={80}
              step={2}
              suffix="px"
              onChange={setRadius}
            />
          </section>

          <section>
            <div className="section-heading">
              <span>03</span>
              <h3>Peel physics</h3>
            </div>
            <span className="control-label">Grab edge</span>
            <div className="direction-grid">
              {(["left", "right", "top", "bottom"] as Direction[]).map(
                (edge) => (
                  <button
                    key={edge}
                    className={grabFrom === edge ? "is-active" : ""}
                    onClick={() => setGrabEdge(edge)}
                  >
                    <DirectionIcon edge={edge} />
                    {edge}
                  </button>
                ),
              )}
            </div>
            <label className="control">
              <span>Peel toward</span>
              <select
                value={peelToward}
                onChange={(event) => {
                  setPeelToward(event.target.value as PeelDirection);
                  reset();
                }}
              >
                <option value="left">Left</option>
                <option value="right">Right</option>
                <option value="top">Top</option>
                <option value="bottom">Bottom</option>
                <option value="free">Free</option>
              </select>
            </label>
            <NumberControl
              label="Complete at"
              value={Math.round(threshold * 100)}
              min={30}
              max={95}
              step={1}
              suffix="%"
              onChange={(value) => setThreshold(value / 100)}
            />
            <NumberControl
              label="Curl radius"
              value={curlRadius}
              min={0.05}
              max={0.3}
              step={0.01}
              onChange={setCurlRadius}
            />
            <NumberControl
              label="Stiffness"
              value={stiffness}
              min={0.2}
              max={1}
              step={0.01}
              onChange={setStiffness}
            />
            <NumberControl
              label="Back gloss"
              value={gloss}
              min={0}
              max={1}
              step={0.05}
              onChange={setGloss}
            />
            <label className="toggle-row">
              <span>
                Peel sound
                <small>Off by default in the library</small>
              </span>
              <input
                type="checkbox"
                checked={sound}
                onChange={(event) => setSound(event.target.checked)}
              />
            </label>
          </section>
        </aside>

        <section className="preview-panel">
          <div className="preview-toolbar">
            <div>
              <span className={`status-dot ${ready ? "is-ready" : ""}`} />
              {error ? "Snapshot error" : ready ? "Ready to peel" : "Rendering…"}
            </div>
            <div className="progress-readout">
              <span style={{ width: `${Math.max(3, progress * 100)}%` }} />
              <output>{Math.round(progress * 100)}%</output>
            </div>
            <div className="toolbar-actions">
              <button
                className="code-button"
                onClick={() => setCodeOpen(true)}
              >
                {"</>"} Use this code
              </button>
              <button className="reset-button" onClick={reset}>
                ↻ Reset sticker
              </button>
            </div>
          </div>

          <div className="preview-stage">
            <div className="stage-instruction">
              <span>DRAG</span>
              <DirectionIcon edge={grabFrom} />
              Start from the highlighted {grabFrom} edge
            </div>

            <div
              className="sticker-size-frame"
              style={{
                width: `min(${width}px, calc(100vw - 72px))`,
                height,
              }}
            >
              {mode === "sticker" ? (
                peeled ? (
                  <button className="empty-sticker" onClick={reset}>
                    <span>Sticker peeled</span>
                    Click to put it back
                  </button>
                ) : (
                  <PeelableSticker
                    {...sharedStickerProps}
                    className="sticker-instance"
                    peeled={peeled}
                    onPeeledChange={setPeeled}
                  >
                    {artwork}
                  </PeelableSticker>
                )
              ) : (
                <PeelReveal
                  className="reveal-instance"
                  revealed={revealed}
                  onRevealedChange={setRevealed}
                  cover={artwork}
                  stickerProps={sharedStickerProps}
                >
                  <div
                    className="revealed-content"
                    style={{ borderRadius: radius }}
                  >
                    <span>REAL REACT CONTENT</span>
                    <h2>Now I am interactive.</h2>
                    <button onClick={() => setClicks((value) => value + 1)}>
                      Clicked {clicks} {clicks === 1 ? "time" : "times"}
                    </button>
                  </div>
                </PeelReveal>
              )}
            </div>

            <p className="stage-note">
              {mode === "sticker"
                ? "This whole React component is rasterized onto the peelable WebGL material."
                : "The cover peels away; the button underneath remains real, interactive DOM."}
            </p>

            {codeOpen && (
              <div className="code-panel" role="dialog" aria-label="React code">
                <header>
                  <div>
                    <span>READY TO USE</span>
                    <h3>React + Tailwind</h3>
                  </div>
                  <button
                    className="code-close"
                    aria-label="Close code"
                    onClick={() => setCodeOpen(false)}
                  >
                    ×
                  </button>
                </header>
                <p>
                  Generated from the current playground settings. Install
                  <code> @skooldio/sticker-forge </code>
                  and paste this component into your Vite app.
                </p>
                <pre>
                  <code>{generatedCode}</code>
                </pre>
                <footer>
                  <span>
                    import from
                    <code> @skooldio/sticker-forge/react</code>
                  </span>
                  <button onClick={copyCode}>
                    {copied ? "✓ Copied" : "Copy component"}
                  </button>
                </footer>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

const playgroundGlobal = globalThis as typeof globalThis & {
  __stickerForgePlaygroundRoot?: Root;
};
const playgroundRoot =
  playgroundGlobal.__stickerForgePlaygroundRoot ??
  createRoot(document.getElementById("root")!);
playgroundGlobal.__stickerForgePlaygroundRoot = playgroundRoot;

playgroundRoot.render(
  <StrictMode>
    <Playground />
  </StrictMode>,
);
