import React, { useEffect, useMemo, useState } from 'react';
import { Check, Code2, Copy, Film, Pause, Play, RotateCcw } from 'lucide-react';
import type { Profile } from '../types';
import { EditorialSculptureOrb, EditorialSculpturePrism, MarqueeStrip } from './Editorial3D';

interface MotionStudioTabProps {
  profile: Profile;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

const TOTAL_FRAMES = 270;
const FPS = 30;

export const MotionStudioTab: React.FC<MotionStudioTabProps> = ({ profile, onNotify }) => {
  const [viewMode, setViewMode] = useState<'canvas' | 'code'>('canvas');
  const [playing, setPlaying] = useState(true);
  const [frame, setFrame] = useState(18);

  const [weight, setWeight] = useState(760);
  const [width, setWidth] = useState(112);
  const [slant, setSlant] = useState(-4);
  const [kineticWave, setKineticWave] = useState(true);

  const [headline, setHeadline] = useState('ShieldDNS');
  const [subtitle, setSubtitle] = useState('Block ads, trackers, and newly registered phishing domains.');
  const [ctaText, setCtaText] = useState(`dns.shielddns.io/${profile.id}`);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (!playing || viewMode !== 'canvas') return;
    let rafId = 0;
    let lastTime = performance.now();
    const stepMs = 1000 / FPS;

    const tick = (now: number) => {
      if (now - lastTime >= stepMs) {
        const steps = Math.max(1, Math.floor((now - lastTime) / stepMs));
        lastTime = now;
        setFrame((prev) => (prev + steps) % TOTAL_FRAMES);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, viewMode]);

  const activeScene: 1 | 2 | 3 = frame < 90 ? 1 : frame < 180 ? 2 : 3;
  const localFrame = frame % 90;

  const wavePhase = (localFrame / 90) * Math.PI * 2;
  const animatedWeight = kineticWave
    ? Math.round(Math.min(900, Math.max(200, weight + Math.sin(wavePhase) * 140)))
    : weight;
  const animatedWidth = kineticWave
    ? Number(Math.min(125, Math.max(75, width + Math.cos(wavePhase) * 12)).toFixed(1))
    : width;
  const animatedSlant = kineticWave
    ? Number(Math.min(0, Math.max(-10, slant + Math.sin(wavePhase * 0.5) * 2.5)).toFixed(1))
    : slant;

  const fontStyle: React.CSSProperties = {
    fontFamily: '"Mona Sans", sans-serif',
    fontWeight: animatedWeight,
    fontStyle: animatedSlant < -0.5 ? `oblique ${Math.abs(animatedSlant)}deg` : 'normal',
    fontVariationSettings: `"wght" ${animatedWeight}, "wdth" ${animatedWidth}, "slnt" ${animatedSlant}`,
  };

  const jumpToScene = (scene: 1 | 2 | 3) => {
    setFrame(scene === 1 ? 15 : scene === 2 ? 105 : 195);
  };

  const generatedReactCode = useMemo(() => {
    return `import React from 'react';
import { Player } from '@remotion/player';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';

export interface MonaShowcaseProps {
  headline: string;
  subtitle: string;
  ctaText: string;
  weight: number;
  width: number;
  slant: number;
  kineticWave: boolean;
}

export const MonaSansComposition: React.FC<MonaShowcaseProps> = ({
  headline,
  subtitle,
  ctaText,
  weight,
  width,
  slant,
  kineticWave,
}) => {
  const frame = useCurrentFrame();
  const localFrame = frame % 90;
  const scene = frame < 90 ? 1 : frame < 180 ? 2 : 3;
  const phase = (localFrame / 90) * Math.PI * 2;

  const liveWght = kineticWave
    ? Math.round(Math.min(900, Math.max(200, weight + Math.sin(phase) * 140)))
    : weight;
  const liveWdth = kineticWave
    ? Number(Math.min(125, Math.max(75, width + Math.cos(phase) * 12)).toFixed(1))
    : width;
  const liveSlnt = kineticWave
    ? Number(Math.min(0, Math.max(-10, slant + Math.sin(phase * 0.5) * 2.5)).toFixed(1))
    : slant;

  const opacity = interpolate(localFrame, [0, 12, 78, 89], [0, 1, 1, 0.25], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0d1117',
        color: '#f0f6fc',
        fontFamily: '"Mona Sans", sans-serif',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 48,
        opacity,
      }}
    >
      <div style={{ textAlign: 'center', maxWidth: 920 }}>
        <div
          style={{
            fontSize: scene === 3 ? 64 : 76,
            lineHeight: 1.05,
            background: 'linear-gradient(95deg, #58a6ff 0%, #a371f7 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            fontVariationSettings: \`"wght" \${liveWght}, "wdth" \${liveWdth}, "slnt" \${liveSlnt}\`,
          }}
        >
          {scene === 2 ? '3D Editorial Sculptures' : headline}
        </div>
        <p style={{ marginTop: 18, fontSize: 22, color: '#8b949e' }}>
          {scene === 3 ? ctaText : subtitle}
        </p>
      </div>
    </AbsoluteFill>
  );
};

export const ShieldDNSMotionPlayer: React.FC = () => {
  return (
    <Player
      component={MonaSansComposition}
      durationInFrames={${TOTAL_FRAMES}}
      compositionWidth={1280}
      compositionHeight={720}
      fps={${FPS}}
      controls
      loop
      style={{ width: '100%', borderRadius: 12, border: '1px solid #30363d' }}
      inputProps={{
        headline: ${JSON.stringify(headline)},
        subtitle: ${JSON.stringify(subtitle)},
        ctaText: ${JSON.stringify(ctaText)},
        weight: ${weight},
        width: ${width},
        slant: ${slant},
        kineticWave: ${kineticWave},
      }}
    />
  );
};`;
  }, [headline, subtitle, ctaText, weight, width, slant, kineticWave]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(generatedReactCode);
    setCopiedCode(true);
    onNotify('Komponen @remotion/player tersalin');
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="animate-apple-enter space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#d0d7de] pb-5 dark:border-[#21262d]">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-[#1f2328] dark:text-[#f0f6fc]">
            Remotion × Mona Sans Studio
          </h1>
          <p className="mt-1 text-[13px] text-[#57606a] dark:text-[#8b949e]">
            Atur sumbu variabel <strong>Weight</strong>, <strong>Width</strong>, dan <strong>Slant</strong> per frame, lalu salin komponen <code className="font-mono text-[#58a6ff]">@remotion/player</code> di tab Kode Web.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#d0d7de] bg-white p-0.5 dark:border-[#30363d] dark:bg-[#161b22]">
          <button
            type="button"
            onClick={() => setViewMode('canvas')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition ${
              viewMode === 'canvas'
                ? 'bg-[#eaeef2] text-[#1f2328] dark:bg-[#21262d] dark:text-[#f0f6fc]'
                : 'text-[#656d76] hover:text-[#1f2328] dark:text-[#8b949e] dark:hover:text-[#e6edf3]'
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            Canvas
          </button>
          <button
            type="button"
            onClick={() => setViewMode('code')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition ${
              viewMode === 'code'
                ? 'bg-[#eaeef2] text-[#1f2328] dark:bg-[#21262d] dark:text-[#f0f6fc]'
                : 'text-[#656d76] hover:text-[#1f2328] dark:text-[#8b949e] dark:hover:text-[#e6edf3]'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            Kode Web
          </button>
        </div>
      </div>

      {/* Main Studio Grid */}
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          {viewMode === 'canvas' ? (
            <>
              {/* Stage (#0d1117 + Subtle Editorial Grid, Zero Neon Blobs) */}
              <div className="gh-grid-bg relative flex aspect-[16/10] w-full flex-col justify-between overflow-hidden rounded-xl border border-[#30363d] bg-[#0d1117]">
                {/* Top Stage Bar */}
                <div className="flex items-center justify-between border-b border-[#21262d] bg-[#0d1117]/90 px-4 py-2 text-[11px]">
                  <span className="font-mono text-[#8b949e]">
                    Scene {activeScene} / 3 —{' '}
                    {activeScene === 1
                      ? 'Variable Typography'
                      : activeScene === 2
                      ? 'Embedded 3D Sculptures'
                      : 'Endpoint Finale'}
                  </span>
                  <span className="font-mono tabular-nums text-[#79c0ff]">
                    F{String(frame).padStart(3, '0')}/{TOTAL_FRAMES} · wght {animatedWeight} · wdth {animatedWidth} · slnt {animatedSlant}
                  </span>
                </div>

                {/* Scene Content */}
                <div className="flex flex-1 flex-col items-center justify-center px-6 py-5">
                  {activeScene === 1 && (
                    <div className="flex flex-col items-center text-center">
                      <h2
                        className="gh-gradient-text max-w-2xl text-4xl leading-[1.04] sm:text-5xl md:text-6xl"
                        style={fontStyle}
                      >
                        {headline}
                      </h2>
                      <p className="mt-4 max-w-md text-[14px] text-[#8b949e]">{subtitle}</p>
                    </div>
                  )}

                  {activeScene === 2 && (
                    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
                      <div className="rounded-xl border border-[#30363d] bg-[#161b22]/90 p-3.5">
                        <div className="mb-1 flex items-center justify-between font-mono text-[11px]">
                          <span className="text-[#79c0ff]">01 · Crystal DNS Prism</span>
                          <span className="text-[#6e7681]">RFC 8484</span>
                        </div>
                        <EditorialSculpturePrism frame={frame} className="mx-auto h-36 w-full sm:h-40" />
                        <p className="mt-1 text-[11px] text-[#8b949e]">
                          Grafis 3D tertanam langsung (inline SVG) — tidak bergantung link eksternal.
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#30363d] bg-[#161b22]/90 p-3.5">
                        <div className="mb-1 flex items-center justify-between font-mono text-[11px]">
                          <span className="text-[#d2a8ff]">02 · Orbital Shield Core</span>
                          <span className="text-[#6e7681]">NRD Guard</span>
                        </div>
                        <EditorialSculptureOrb frame={frame} className="mx-auto h-36 w-full sm:h-40" />
                        <p className="mt-1 text-[11px] text-[#8b949e]">
                          Proteksi DNS rebinding, phishing domain baru, &amp; blocklist real-time.
                        </p>
                      </div>
                    </div>
                  )}

                  {activeScene === 3 && (
                    <div className="flex flex-col items-center text-center">
                      <h2 className="text-3xl leading-[1.06] text-[#f0f6fc] sm:text-5xl" style={fontStyle}>
                        Encrypted DNS,
                        <span className="gh-gradient-text block">Under Your Control.</span>
                      </h2>
                      <div className="mt-5 inline-flex items-center gap-2 rounded-lg border border-[#30363d] bg-[#161b22] px-4 py-2 font-mono text-[13px] text-[#79c0ff]">
                        <span className="h-2 w-2 rounded-full bg-[#3fb950]" />
                        {ctaText}
                      </div>
                    </div>
                  )}
                </div>

                {/* Marquee lives strictly inside the Motion Stage */}
                <MarqueeStrip />
              </div>

              {/* Timeline Controls */}
              <div className="surface-panel space-y-3 rounded-xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPlaying(!playing)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1f2328] px-3.5 py-1.5 text-[12px] font-semibold text-white transition hover:bg-[#32383f] dark:bg-[#f0f6fc] dark:text-[#0d1117] dark:hover:bg-white"
                    >
                      {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {playing ? 'Pause' : 'Play'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFrame(0)}
                      className="rounded-lg border border-[#d0d7de] p-1.5 text-[#57606a] hover:bg-[#f6f8fa] dark:border-[#30363d] dark:text-[#8b949e] dark:hover:bg-[#21262d]"
                      title="Reset frame"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    {[
                      { s: 1 as const, label: 'Scene 1 · Type' },
                      { s: 2 as const, label: 'Scene 2 · 3D Sculptures' },
                      { s: 3 as const, label: 'Scene 3 · Finale' },
                    ].map((item) => (
                      <button
                        key={item.s}
                        type="button"
                        onClick={() => jumpToScene(item.s)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                          activeScene === item.s
                            ? 'border border-[#58a6ff]/50 bg-[#58a6ff]/12 text-[#0969da] dark:text-[#79c0ff]'
                            : 'text-[#656d76] hover:bg-[#f6f8fa] dark:text-[#8b949e] dark:hover:bg-[#21262d]'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="range"
                  min={0}
                  max={TOTAL_FRAMES - 1}
                  value={frame}
                  onChange={(e) => setFrame(Number(e.target.value))}
                  className="mona-slider w-full"
                />
              </div>
            </>
          ) : (
            <div className="surface-panel overflow-hidden rounded-xl">
              <div className="flex items-center justify-between border-b border-[#d0d7de] px-4 py-2.5 dark:border-[#21262d]">
                <span className="font-mono text-[12px] font-medium text-[#1f2328] dark:text-[#e6edf3]">
                  ShieldDNSMotionPlayer.tsx
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1f2328] px-3 py-1 text-[12px] font-semibold text-white dark:bg-[#f0f6fc] dark:text-[#0d1117]"
                >
                  {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedCode ? 'Copied' : 'Copy Code'}
                </button>
              </div>
              <pre className="max-h-[520px] overflow-auto bg-[#0d1117] p-5 font-mono text-[12px] leading-relaxed text-[#e6edf3]">
                {generatedReactCode}
              </pre>
            </div>
          )}
        </div>

        {/* Right Inspector */}
        <div className="surface-panel flex flex-col justify-between space-y-5 rounded-xl p-5 xl:col-span-4">
          <div className="space-y-5">
            <h2 className="border-b border-[#d0d7de] pb-2.5 text-[13px] font-semibold text-[#1f2328] dark:border-[#21262d] dark:text-[#f0f6fc]">
              Mona Sans Variable Axes
            </h2>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-[#57606a] dark:text-[#c9d1d9]">Weight (wght)</span>
                <span className="font-mono tabular-nums text-[#0969da] dark:text-[#79c0ff]">{weight}</span>
              </div>
              <input
                type="range"
                min={200}
                max={900}
                step={10}
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value))}
                className="mona-slider w-full"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-[#57606a] dark:text-[#c9d1d9]">Width (wdth)</span>
                <span className="font-mono tabular-nums text-[#8250df] dark:text-[#d2a8ff]">{width}%</span>
              </div>
              <input
                type="range"
                min={75}
                max={125}
                step={1}
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
                className="mona-slider w-full"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-[#57606a] dark:text-[#c9d1d9]">Slant / Italic (slnt)</span>
                <span className="font-mono tabular-nums text-[#1a7f37] dark:text-[#3fb950]">{slant}°</span>
              </div>
              <input
                type="range"
                min={-10}
                max={0}
                step={0.5}
                value={slant}
                onChange={(e) => setSlant(Number(e.target.value))}
                className="mona-slider w-full"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between border-y border-[#d0d7de] py-2.5 text-[12px] dark:border-[#21262d]">
              <span className="text-[#57606a] dark:text-[#c9d1d9]">Animate axes per frame</span>
              <input
                type="checkbox"
                checked={kineticWave}
                onChange={(e) => setKineticWave(e.target.checked)}
                className="h-4 w-4 accent-[#58a6ff]"
              />
            </label>

            <div className="space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#6e7681]">Props</p>
              <div>
                <label className="mb-1 block text-[11px] text-[#8b949e]">Headline</label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="w-full rounded-lg border border-[#d0d7de] bg-[#f6f8fa] px-3 py-1.5 text-[13px] text-[#1f2328] focus:border-[#58a6ff] focus:outline-none dark:border-[#30363d] dark:bg-[#0d1117] dark:text-[#f0f6fc]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[#8b949e]">Subtitle</label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full rounded-lg border border-[#d0d7de] bg-[#f6f8fa] px-3 py-1.5 text-[13px] text-[#1f2328] focus:border-[#58a6ff] focus:outline-none dark:border-[#30363d] dark:bg-[#0d1117] dark:text-[#f0f6fc]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[#8b949e]">Endpoint CTA</label>
                <input
                  type="text"
                  value={ctaText}
                  onChange={(e) => setCtaText(e.target.value)}
                  className="w-full rounded-lg border border-[#d0d7de] bg-[#f6f8fa] px-3 py-1.5 font-mono text-[12px] text-[#0969da] focus:border-[#58a6ff] focus:outline-none dark:border-[#30363d] dark:bg-[#0d1117] dark:text-[#79c0ff]"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'canvas' ? 'code' : 'canvas')}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#d0d7de] py-2 text-[12px] font-medium text-[#1f2328] transition hover:bg-[#f6f8fa] dark:border-[#30363d] dark:text-[#e6edf3] dark:hover:bg-[#21262d]"
          >
            <Code2 className="h-4 w-4 text-[#58a6ff]" />
            {viewMode === 'canvas' ? 'View @remotion/player Code' : 'Back to Canvas'}
          </button>
        </div>
      </div>
    </div>
  );
};
