import React, { useState } from 'react';

interface ThumbnailProps {
  projectId: string;
  interactive?: boolean;
}

const ChromeBar: React.FC<{ url: string; bg?: string; dark?: boolean }> = ({
  url,
  bg = '#f3efe5',
  dark = false,
}) => (
  <div
    className={`flex items-center justify-between px-3 py-1.5 border-b ${
      dark ? 'border-white/10 text-white/60' : 'border-[#16161a]/10 text-[#6c675d]'
    }`}
    style={{ backgroundColor: bg }}
  >
    <div className="flex items-center gap-1.5">
      <span className="h-2 w-2 rounded-full bg-[#c9533c]/80" />
      <span className="h-2 w-2 rounded-full bg-[#d4aa49]/80" />
      <span className="h-2 w-2 rounded-full bg-[#4f846b]/80" />
    </div>
    <span className="font-mono text-[9px] tracking-tight truncate max-w-[70%]">{url}</span>
    <span className="w-6" />
  </div>
);

export const ProjectThumbnail: React.FC<ThumbnailProps> = ({ projectId, interactive = false }) => {
  const [blueTraffic, setBlueTraffic] = useState(80);
  const [scanPulse, setScanPulse] = useState(0);

  switch (projectId) {
    case 'threat-detection':
      return (
        <div className="flex h-full w-full flex-col bg-[#14233C] text-[#f6f2e9] overflow-hidden select-none">
          <ChromeBar url="threat-engine · 3-model ensemble" bg="#0e192c" dark />
          <div className="flex flex-1 flex-col justify-between p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[10px] font-medium tracking-wide text-[#f6f2e9]/75">
                Live Traffic Classifier
              </div>
              {interactive ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setScanPulse((p) => (p + 1) % 3);
                  }}
                  className="rounded-full border border-[#e3a84f]/50 px-2 py-0.5 font-mono text-[8px] text-[#e3a84f] hover:bg-[#e3a84f]/15 transition cursor-pointer"
                >
                  {['Batch A', 'Batch B', 'Batch C'][scanPulse]}
                </button>
              ) : (
                <span className="font-mono text-[9px] text-[#e3a84f]">
                  {['Batch A', 'Batch B', 'Batch C'][scanPulse]}
                </span>
              )}
            </div>

            <svg viewBox="0 0 280 76" className="w-full h-16 my-1">
              <path
                d="M0 58 L28 54 L52 46 L76 52 L102 28 L124 44 L148 16 L170 48 L194 42 L218 22 L242 50 L280 46"
                fill="none"
                stroke="#f6f2e9"
                strokeOpacity="0.28"
                strokeWidth="1.5"
              />
              <path
                d={
                  scanPulse === 0
                    ? 'M0 62 L28 58 L52 50 L76 56 L102 32 L124 48 L148 18 L170 50 L194 44 L218 24 L242 52 L280 48'
                    : scanPulse === 1
                    ? 'M0 56 L28 48 L52 54 L76 26 L102 46 L124 22 L148 44 L170 52 L194 28 L218 46 L242 42 L280 40'
                    : 'M0 60 L28 56 L52 38 L76 52 L102 48 L124 34 L148 52 L170 20 L194 48 L218 52 L242 36 L280 44'
                }
                fill="none"
                stroke="#d96b4d"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {[
                [148, 18],
                [218, 24],
              ].map(([x, y], idx) => (
                <circle key={idx} cx={x} cy={y} r="4" fill="#d96b4d" stroke="#14233C" strokeWidth="1.5" />
              ))}
            </svg>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10">
              {[
                ['Isolation F.', [94, 91, 96][scanPulse]],
                ['Random F.', [97, 95, 98][scanPulse]],
                ['XGBoost', [98, 96, 97][scanPulse]],
              ].map(([label, score]) => (
                <div key={label as string}>
                  <div className="flex items-center justify-between text-[8px] text-white/65 mb-1">
                    <span>{label}</span>
                    <span className="font-mono tabular-nums">{score}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/12 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#e3a84f] transition-all duration-300"
                      style={{ width: `${score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case 'web-summarizer':
      return (
        <div className="flex h-full w-full flex-col bg-[#faf6ee] overflow-hidden select-none">
          <ChromeBar url="summarize.anandram.me" bg="#efe9dc" />
          <div className="grid flex-1 grid-cols-5 gap-3 p-3.5 items-center">
            <div className="col-span-2 flex flex-col gap-2">
              <div className="h-2.5 w-3/4 rounded bg-[#14233C]/85" />
              <div className="h-1.5 w-full rounded bg-[#14233C]/18" />
              <div className="h-1.5 w-11/12 rounded bg-[#14233C]/18" />
              <div className="h-1.5 w-4/5 rounded bg-[#14233C]/18" />
              <div className="mt-1 h-1.5 w-full rounded bg-[#14233C]/12" />
              <div className="h-1.5 w-5/6 rounded bg-[#14233C]/12" />
              <div className="mt-1.5 h-5 w-20 rounded-full bg-[#14233C] flex items-center justify-center">
                <span className="text-[7px] font-medium text-[#f6f2e9]">Summarize</span>
              </div>
            </div>
            <div className="col-span-3 rounded-lg border border-[#14233C]/12 bg-white p-3 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="font-serif italic text-xs text-[#14233C]">Key takeaways</span>
                <span className="font-mono text-[8px] text-[#6c675d]">3 pts</span>
              </div>
              <div className="space-y-2">
                {['92%', '78%', '84%'].map((w, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#c9533c] shrink-0" />
                    <div className="h-2 rounded bg-[#14233C]/65" style={{ width: w }} />
                  </div>
                ))}
              </div>
              <div className="mt-2.5 pt-2 border-t border-[#14233C]/8 flex justify-end">
                <div className="h-1.5 w-12 rounded bg-[#1f6f54]/55" />
              </div>
            </div>
          </div>
        </div>
      );

    case 'incubahub':
      return (
        <div className="flex h-full w-full flex-col bg-[#f4f1ea] overflow-hidden select-none">
          <ChromeBar url="incubahub.incubahub.workers.dev" bg="#e8e2d5" />
          <div className="flex flex-1 flex-col gap-2.5 p-3.5">
            <div className="flex items-center justify-between">
              <div className="font-serif text-sm font-normal text-[#14233C]">Council Control Room</div>
              <span className="font-mono text-[8px] text-[#1f6f54]">3 queued</span>
            </div>
            <div className="grid grid-cols-3 gap-2 flex-1">
              {[
                { col: 'Draft', accent: '#6c675d', bars: ['85%', '65%'] },
                { col: 'Review', accent: '#d49a3a', bars: ['90%', '72%'] },
                { col: 'Scheduled', accent: '#1f6f54', bars: ['80%', '55%'] },
              ].map((lane) => (
                <div
                  key={lane.col}
                  className="rounded-md border border-[#14233C]/10 bg-white/90 p-2 flex flex-col gap-1.5"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: lane.accent }} />
                    <span className="text-[8px] font-semibold text-[#14233C]/80">{lane.col}</span>
                  </div>
                  <div className="rounded bg-[#f6f2e9] p-1.5 space-y-1">
                    <div className="h-1.5 rounded bg-[#14233C]/50" style={{ width: lane.bars[0] }} />
                    <div className="h-1 rounded bg-[#14233C]/20" style={{ width: lane.bars[1] }} />
                  </div>
                  <div className="rounded bg-[#f6f2e9] p-1.5 space-y-1 mt-auto">
                    <div className="h-1.5 rounded bg-[#14233C]/35" style={{ width: '75%' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );

    case 'soc-lab':
      return (
        <div className="flex h-full w-full flex-col bg-[#1b222c] text-[#f6f2e9] overflow-hidden select-none">
          <ChromeBar url="soc-lab · incident playbook" bg="#141921" dark />
          <div className="flex flex-1 items-center justify-center p-3">
            <svg viewBox="0 0 280 116" className="w-full h-full">
              <defs>
                <marker id="soc-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M0 1 L8 5 L0 9 Z" fill="#d4aa49" />
                </marker>
              </defs>
              {/* Flow connectors */}
              <path d="M62 40 L94 40" stroke="#d4aa49" strokeWidth="1.6" markerEnd="url(#soc-arr)" />
              <path d="M148 40 L180 40" stroke="#d4aa49" strokeWidth="1.6" markerEnd="url(#soc-arr)" />
              <path d="M210 56 L210 78 L148 78" stroke="#4f846b" strokeWidth="1.6" markerEnd="url(#soc-arr)" />
              <path d="M94 78 L62 78" stroke="#4f846b" strokeWidth="1.6" markerEnd="url(#soc-arr)" />

              {[
                { x: 10, y: 24, w: 52, t: 'SIEM', s: 'Alert', c: '#c9533c' },
                { x: 96, y: 24, w: 52, t: 'Enrich', s: 'Threat IP', c: '#d4aa49' },
                { x: 182, y: 24, w: 56, t: 'Contain', s: 'Block Rule', c: '#3d7a9e' },
                { x: 96, y: 64, w: 52, t: 'Ticket', s: 'Auto-Log', c: '#4f846b' },
                { x: 10, y: 64, w: 52, t: 'Notify', s: 'On-Call', c: '#7a8a9c' },
              ].map((n) => (
                <g key={n.t}>
                  <rect
                    x={n.x}
                    y={n.y}
                    width={n.w}
                    height="32"
                    rx="5"
                    fill="#26303d"
                    stroke={n.c}
                    strokeWidth="1.4"
                  />
                  <text x={n.x + n.w / 2} y={n.y + 14} textAnchor="middle" fill="#f6f2e9" fontSize="8.5" fontWeight="600">
                    {n.t}
                  </text>
                  <text x={n.x + n.w / 2} y={n.y + 25} textAnchor="middle" fill="#9fb0c2" fontSize="6.5">
                    {n.s}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>
      );

    case 'k3s-platform':
      return (
        <div className="flex h-full w-full flex-col bg-[#f2f0e8] overflow-hidden select-none">
          <ChromeBar url="k3s-cluster · 10 nodes" bg="#e6e2d6" />
          <div className="flex flex-1 items-center justify-center p-2">
            <svg viewBox="0 0 280 120" className="w-full h-full">
              {/* Control plane links to worker ring */}
              {[
                [108, 32],
                [172, 32],
              ].map(([cx, cy], ci) =>
                [36, 70, 104, 138, 172, 206, 240, 256].map((wx, wi) => (
                  <line
                    key={`${ci}-${wi}`}
                    x1={cx}
                    y1={cy}
                    x2={wi < 4 ? 38 + wi * 38 : 158 + (wi - 4) * 30}
                    y2={wi % 2 === 0 ? 84 : 98}
                    stroke="#14233C"
                    strokeOpacity="0.18"
                    strokeWidth="1"
                  />
                ))
              )}

              {/* Control plane nodes */}
              {[
                { x: 108, label: 'CP-01' },
                { x: 172, label: 'CP-02' },
              ].map((cp) => (
                <g key={cp.label}>
                  <rect x={cp.x - 24} y="16" width="48" height="28" rx="6" fill="#14233C" />
                  <text x={cp.x} y="33" textAnchor="middle" fill="#f6f2e9" fontSize="8" fontFamily="JetBrains Mono, monospace">
                    {cp.label}
                  </text>
                </g>
              ))}

              {/* 8 Worker nodes */}
              {[
                { x: 30, y: 84, id: 'w1' },
                { x: 64, y: 98, id: 'w2' },
                { x: 98, y: 84, id: 'w3' },
                { x: 132, y: 98, id: 'w4' },
                { x: 162, y: 84, id: 'w5' },
                { x: 194, y: 98, id: 'w6' },
                { x: 226, y: 84, id: 'w7' },
                { x: 256, y: 98, id: 'w8' },
              ].map((w) => (
                <g key={w.id}>
                  <circle cx={w.x} cy={w.y} r="11" fill="#ffffff" stroke="#1f6f54" strokeWidth="1.8" />
                  <circle cx={w.x} cy={w.y} r="3.2" fill="#1f6f54" />
                </g>
              ))}
            </svg>
          </div>
        </div>
      );

    case 'tor-unveil':
      return (
        <div className="flex h-full w-full flex-col bg-[#161a24] text-[#f6f2e9] overflow-hidden select-none">
          <ChromeBar url="tor-unveil · circuit trace" bg="#0f121a" dark />
          <div className="flex flex-1 items-center justify-center p-2">
            <svg viewBox="0 0 280 120" className="w-full h-full">
              {/* Background lattice */}
              <path
                d="M28 60 Q90 22 140 60 T252 60"
                fill="none"
                stroke="#f6f2e9"
                strokeOpacity="0.16"
                strokeDasharray="3 4"
                strokeWidth="1.2"
              />
              <path
                d="M28 60 Q84 102 140 46 T252 78"
                fill="none"
                stroke="#c9533c"
                strokeWidth="2"
                strokeDasharray="5 4"
              />
              <path
                d="M28 60 Q96 42 144 82 T252 44"
                fill="none"
                stroke="#6b84b8"
                strokeOpacity="0.7"
                strokeWidth="1.4"
              />
              {[
                { x: 28, y: 60, r: 9, label: 'Client', c: '#f6f2e9' },
                { x: 96, y: 40, r: 8, label: 'Guard', c: '#6b84b8' },
                { x: 144, y: 74, r: 8, label: 'Relay', c: '#6b84b8' },
                { x: 202, y: 44, r: 9, label: 'Exit', c: '#c9533c' },
                { x: 252, y: 62, r: 7, label: 'Target', c: '#d4aa49' },
              ].map((n) => (
                <g key={n.label}>
                  <circle cx={n.x} cy={n.y} r={n.r + 5} fill={n.c} fillOpacity="0.12" />
                  <circle cx={n.x} cy={n.y} r={n.r} fill="#161a24" stroke={n.c} strokeWidth="2" />
                  <text
                    x={n.x}
                    y={n.y + n.r + 14}
                    textAnchor="middle"
                    fill="#cfd6e3"
                    fontSize="7.5"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {n.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>
      );

    case 'aws-ir':
      return (
        <div className="flex h-full w-full flex-col bg-[#f5f0e5] overflow-hidden select-none">
          <ChromeBar url="aws-ir · automated response" bg="#e8e0cf" />
          <div className="flex flex-1 items-center justify-center p-2">
            <svg viewBox="0 0 280 116" className="w-full h-full">
              <defs>
                <marker id="aws-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M0 1 L8 5 L0 9 Z" fill="#14233C" />
                </marker>
              </defs>
              <line x1="66" y1="58" x2="90" y2="58" stroke="#14233C" strokeWidth="1.5" markerEnd="url(#aws-arr)" />
              <line x1="146" y1="58" x2="170" y2="58" stroke="#14233C" strokeWidth="1.5" markerEnd="url(#aws-arr)" />
              <line x1="202" y1="42" x2="226" y2="28" stroke="#14233C" strokeWidth="1.5" markerEnd="url(#aws-arr)" />
              <line x1="202" y1="74" x2="226" y2="88" stroke="#14233C" strokeWidth="1.5" markerEnd="url(#aws-arr)" />

              {[
                { x: 14, y: 40, w: 52, t: 'GuardDuty', c: '#c9533c' },
                { x: 92, y: 40, w: 54, t: 'EventBridge', c: '#b08a3b' },
                { x: 172, y: 40, w: 46, t: 'Lambda', c: '#14233C' },
                { x: 228, y: 12, w: 44, t: 'Isolate', c: '#1f6f54' },
                { x: 228, y: 72, w: 44, t: 'SNS Alert', c: '#2343c4' },
              ].map((b) => (
                <g key={b.t}>
                  <rect x={b.x} y={b.y} width={b.w} height="34" rx="5" fill="#ffffff" stroke={b.c} strokeWidth="1.6" />
                  <text x={b.x + b.w / 2} y={b.y + 20} textAnchor="middle" fill="#14233C" fontSize="7.4" fontWeight="600">
                    {b.t}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>
      );

    case 'blue-green':
      return (
        <div className="flex h-full w-full flex-col bg-[#eef2f6] overflow-hidden select-none">
          <ChromeBar url="deploy · blue-green router" bg="#e0e7ef" />
          <div className="flex flex-1 flex-col justify-between p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-[#14233C]">ALB Traffic Split</span>
              {interactive && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setBlueTraffic((prev) => (prev === 80 ? 20 : prev === 20 ? 0 : 80));
                  }}
                  className="rounded-full bg-[#14233C] px-2 py-0.5 text-[8px] font-medium text-white hover:bg-[#2343c4] transition cursor-pointer"
                >
                  Shift traffic
                </button>
              )}
            </div>

            <div className="space-y-2 my-1">
              <div>
                <div className="flex justify-between text-[9px] mb-1">
                  <span className="font-medium text-[#1e4a8a]">Blue · v1.4</span>
                  <span className="font-mono tabular-nums text-[#14233C]">{blueTraffic}%</span>
                </div>
                <div className="h-3 w-full rounded bg-white border border-[#14233C]/10 overflow-hidden">
                  <div
                    className="h-full bg-[#2343c4] transition-all duration-300"
                    style={{ width: `${blueTraffic}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[9px] mb-1">
                  <span className="font-medium text-[#1f6f54]">Green · v1.5</span>
                  <span className="font-mono tabular-nums text-[#14233C]">{100 - blueTraffic}%</span>
                </div>
                <div className="h-3 w-full rounded bg-white border border-[#14233C]/10 overflow-hidden">
                  <div
                    className="h-full bg-[#1f6f54] transition-all duration-300"
                    style={{ width: `${100 - blueTraffic}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[8px] text-[#6c675d] border-t border-[#14233C]/10 pt-2">
              <span>Auto-rollback enabled</span>
              <span className="font-mono">0ms drop</span>
            </div>
          </div>
        </div>
      );

    case 'enterprise-net':
    default:
      return (
        <div className="flex h-full w-full flex-col bg-[#f7f4ec] overflow-hidden select-none">
          <ChromeBar url="net-arch · zero-trust blueprint" bg="#ebe5d8" />
          <div className="flex flex-1 items-center justify-center p-2">
            <svg viewBox="0 0 280 118" className="w-full h-full">
              {/* Layer bands */}
              <rect x="12" y="10" width="256" height="22" rx="4" fill="#14233C" fillOpacity="0.06" stroke="#14233C" strokeOpacity="0.18" strokeDasharray="3 3" />
              <rect x="12" y="42" width="256" height="28" rx="4" fill="#1f6f54" fillOpacity="0.07" stroke="#1f6f54" strokeOpacity="0.24" strokeDasharray="3 3" />
              <rect x="12" y="80" width="256" height="28" rx="4" fill="#b08a3b" fillOpacity="0.09" stroke="#b08a3b" strokeOpacity="0.3" strokeDasharray="3 3" />

              {/* Connections */}
              <line x1="140" y1="30" x2="90" y2="48" stroke="#14233C" strokeWidth="1.2" />
              <line x1="140" y1="30" x2="190" y2="48" stroke="#14233C" strokeWidth="1.2" />
              <line x1="90" y1="64" x2="72" y2="86" stroke="#14233C" strokeWidth="1.2" />
              <line x1="90" y1="64" x2="140" y2="86" stroke="#14233C" strokeWidth="1.2" />
              <line x1="190" y1="64" x2="140" y2="86" stroke="#14233C" strokeWidth="1.2" />
              <line x1="190" y1="64" x2="210" y2="86" stroke="#14233C" strokeWidth="1.2" />

              <rect x="108" y="14" width="64" height="15" rx="3" fill="#14233C" />
              <text x="140" y="24" textAnchor="middle" fill="#f6f2e9" fontSize="6.5" fontWeight="600">EDGE / WAF</text>

              <rect x="64" y="48" width="52" height="16" rx="3" fill="#ffffff" stroke="#1f6f54" strokeWidth="1.3" />
              <text x="90" y="58.5" textAnchor="middle" fill="#14233C" fontSize="6.5" fontWeight="600">DMZ-A</text>

              <rect x="164" y="48" width="52" height="16" rx="3" fill="#ffffff" stroke="#1f6f54" strokeWidth="1.3" />
              <text x="190" y="58.5" textAnchor="middle" fill="#14233C" fontSize="6.5" fontWeight="600">DMZ-B</text>

              <rect x="44" y="86" width="54" height="16" rx="3" fill="#ffffff" stroke="#14233C" strokeWidth="1.2" />
              <text x="71" y="96.5" textAnchor="middle" fill="#14233C" fontSize="6.2">VLAN App</text>

              <rect x="114" y="86" width="52" height="16" rx="3" fill="#ffffff" stroke="#14233C" strokeWidth="1.2" />
              <text x="140" y="96.5" textAnchor="middle" fill="#14233C" fontSize="6.2">Core DB</text>

              <rect x="184" y="86" width="54" height="16" rx="3" fill="#ffffff" stroke="#c9533c" strokeWidth="1.2" />
              <text x="211" y="96.5" textAnchor="middle" fill="#14233C" fontSize="6.2">Vault</text>
            </svg>
          </div>
        </div>
      );
  }
};
