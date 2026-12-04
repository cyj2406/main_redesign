import { useEffect, useMemo, useRef, useState } from "react";
import { LocateFixed, Minus, Plus, Search } from "lucide-react";

import { Badge } from "@/app/components/common/Badge";
import { Button } from "@/app/components/common/Button";
import { IconButton } from "@/app/components/common/IconButton";
import { color, f, radius, shadow } from "@/app/styleTokens";

import { TYPE_COLOR, WIKI_TYPES, docTitle, type WikiDocType } from "./wikiData";
import type { WikiStore } from "./wikiStore";

/**
 * 온톨로지(2026-12-04): 문서 사이 링크를 그래프와 목록으로 본다. 개발 서버와 같은 기능:
 * 그래프와 목록 전환, 문서 이름이나 종류로 찾기, 목차와 출처 문서 포함 여부, 종류별 거르기,
 * 빈 곳을 끌어 옮기기, 확대와 축소, 가운데 맞춤, 노드를 고르면 연결한 문서와 연결받은 문서 강조.
 * 배치는 간단한 힘 배치(밀어내기 + 링크 당기기)를 한 번 계산해 고정한다.
 */

const META_DOCS = ["index", "log", "출처목록"];

interface P { x: number; y: number }

function layout(ids: string[], edges: [string, string][], W: number, H: number): Map<string, P> {
  const n = ids.length;
  const pos = new Map<string, P>();
  ids.forEach((id, i) => {
    const a = (i / Math.max(n, 1)) * Math.PI * 2;
    pos.set(id, { x: W / 2 + Math.cos(a) * 220, y: H / 2 + Math.sin(a) * 180 });
  });
  const k = Math.sqrt((W * H) / Math.max(n, 1)) * 0.55;
  let t = 60;
  for (let it = 0; it < 320; it++) {
    const disp = new Map<string, P>(ids.map((id) => [id, { x: 0, y: 0 }]));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = pos.get(ids[i])!, b = pos.get(ids[j])!;
      let dx = a.x - b.x, dy = a.y - b.y;
      const d = Math.max(Math.hypot(dx, dy), 0.01);
      const rep = (k * k) / d;
      dx /= d; dy /= d;
      const da = disp.get(ids[i])!, db = disp.get(ids[j])!;
      da.x += dx * rep; da.y += dy * rep; db.x -= dx * rep; db.y -= dy * rep;
    }
    for (const [s, e] of edges) {
      const a = pos.get(s), b = pos.get(e);
      if (!a || !b) continue;
      let dx = a.x - b.x, dy = a.y - b.y;
      const d = Math.max(Math.hypot(dx, dy), 0.01);
      const att = (d * d) / k;
      dx /= d; dy /= d;
      const da = disp.get(s)!, db = disp.get(e)!;
      da.x -= dx * att; da.y -= dy * att; db.x += dx * att; db.y += dy * att;
    }
    for (const id of ids) {
      const p = pos.get(id)!, v = disp.get(id)!;
      v.x += (W / 2 - p.x) * 0.05; v.y += (H / 2 - p.y) * 0.05;
      const d = Math.max(Math.hypot(v.x, v.y), 0.01);
      p.x += (v.x / d) * Math.min(d, t); p.y += (v.y / d) * Math.min(d, t);
      p.x = Math.min(W - 60, Math.max(60, p.x)); p.y = Math.min(H - 30, Math.max(30, p.y));
    }
    t *= 0.985;
  }
  // 다 모인 배치를 그림 칸에 꽉 차게 늘린다(가운데 몰려 작게 보이지 않게)
  const xs = ids.map((id) => pos.get(id)!.x), ys = ids.map((id) => pos.get(id)!.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const sx = (W - 160) / Math.max(x1 - x0, 1), sy = (H - 110) / Math.max(y1 - y0, 1);
  for (const id of ids) {
    const p = pos.get(id)!;
    p.x = 80 + (p.x - x0) * sx;
    p.y = 60 + (p.y - y0) * sy;
  }
  return pos;
}

export function WikiOntology({ store, openDoc }: { store: WikiStore; openDoc: (id: string) => void }) {
  const [mode, setMode] = useState<"graph" | "list">("graph");
  const [q, setQ] = useState("");
  const [withMeta, setWithMeta] = useState(false);
  const [type, setType] = useState<WikiDocType | "all">("all");
  const [sel, setSel] = useState<string | null>(null);
  const [view, setView] = useState({ x: 0, y: 0, s: 1 });
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  // 그림 칸의 실제 크기를 좌표계로 쓴다(viewBox 비율이 칸과 달라 작게 그려지지 않게)
  const [size, setSize] = useState({ W: 720, H: 520 });
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const W = Math.round(e.contentRect.width), H = Math.round(e.contentRect.height);
      if (W > 0 && H > 0) setSize((s) => (Math.abs(s.W - W) > 8 || Math.abs(s.H - H) > 8 ? { W, H } : s));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode]);
  const { W, H } = size;

  const base = store.docs.filter((d) => withMeta || !META_DOCS.includes(d.id));
  const baseIds = base.map((d) => d.id);
  const edges: [string, string][] = [];
  for (const id of baseIds) for (const t of store.linksOf(id)) if (baseIds.includes(t)) edges.push([id, t]);
  // 배치는 문서와 연결이 바뀔 때만 다시 계산한다(끌어 옮길 때마다 다시 하지 않게)
  const sig = `${baseIds.join("|")}#${edges.map((e) => e.join(">")).join("|")}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const pos = useMemo(() => layout(baseIds, edges, W, H), [sig, W, H]);

  const t = q.trim().replace(/_/g, " ");
  const shown = new Set(base.filter((d) => (type === "all" || d.type === type) && (!t || docTitle(d.id).includes(t) || d.type.includes(t))).map((d) => d.id));
  const out = sel ? edges.filter(([s]) => s === sel).map(([, e]) => e) : [];
  const inc = sel ? edges.filter(([, e]) => e === sel).map(([s]) => s) : [];
  const near = new Set(sel ? [sel, ...out, ...inc] : []);
  const typeCounts = WIKI_TYPES.map((ty) => [ty, base.filter((d) => d.type === ty).length] as const).filter(([, n]) => n > 0);
  const selDoc = sel ? store.byId.get(sel) : undefined;

  const zoom = (k: number) => setView((v) => ({ ...v, s: Math.min(2.5, Math.max(0.5, v.s * k)) }));
  const pill = (on: boolean) => ({
    ...f, fontSize: 13, fontWeight: on ? 700 : 500, color: on ? "#fff" : "#334155",
    background: on ? color.text.primary : "#fff", border: `1px solid ${on ? color.text.primary : color.border.default}`,
  });

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 md:px-8 pt-6 pb-16">
      <h1 style={{ ...f, fontSize: 26, fontWeight: 700, letterSpacing: "-0.8px", color: color.text.primary }}>온톨로지</h1>
      <p className="mt-1.5" style={{ ...f, fontSize: 14, color: color.text.secondary }}>문서와 문서 사이의 연결을 한눈에 살펴보세요. 노드를 고르면 관련 문서로 갈 수 있어요.</p>

      <div className="mt-5 flex items-center gap-1 p-1 w-fit rounded-xl" style={{ background: color.surface.hover }} role="tablist" aria-label="보기 방식">
        {([["graph", "그래프"], ["list", "목록"]] as const).map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => setMode(k)}
            className="h-8 px-4 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]"
            style={{ ...f, fontSize: 13.5, fontWeight: mode === k ? 700 : 500, color: mode === k ? color.text.primary : color.text.secondary, background: mode === k ? "#fff" : "transparent", boxShadow: mode === k ? shadow.card : undefined }}>
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 h-10 px-3 w-full sm:w-[320px] focus-within:ring-2 focus-within:ring-[#4f7bff]" style={{ background: "#fff", border: `1px solid ${color.border.default}`, borderRadius: radius.control }}>
          <Search size={16} strokeWidth={1.8} color={color.text.secondary} aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="문서 이름이나 종류로 찾기" aria-label="문서 찾기"
            className="field-inline flex-1 min-w-0 bg-transparent outline-none" style={{ outline: "none", boxShadow: "none", ...f, fontSize: 14 }} />
        </div>
        <label className="flex items-center gap-2 cursor-pointer select-none" style={{ ...f, fontSize: 13.5, color: "#334155" }}>
          <input type="checkbox" checked={withMeta} onChange={(e) => { setWithMeta(e.target.checked); setSel(null); }} className="size-4 accent-[#4f7bff]" />
          목차와 출처 문서도 보기
        </label>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5" aria-label="종류로 거르기">
        <button type="button" onClick={() => setType("all")} aria-pressed={type === "all"} className="h-8 px-3 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]" style={pill(type === "all")}>전체 {base.length}</button>
        {typeCounts.map(([ty, n]) => (
          <button key={ty} type="button" onClick={() => setType(ty)} aria-pressed={type === ty}
            className="h-8 px-3 rounded-full flex items-center gap-1.5 outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]" style={pill(type === ty)}>
            <span className="size-2 rounded-full" style={{ background: TYPE_COLOR[ty] }} aria-hidden />{ty} <span style={{ opacity: 0.6 }}>{n}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4">
        {mode === "graph" ? (
          <div className="relative overflow-hidden" style={{ background: "#fff", border: `1px solid ${color.border.default}`, borderRadius: radius.card, boxShadow: shadow.card }}>
            <div className="absolute left-4 top-3 z-10" style={{ ...f, fontSize: 12.5, color: color.text.secondary }}>문서 {base.length}개, 연결 {edges.length}개</div>
            <div className="absolute right-3 top-3 z-10 flex items-center gap-0.5 p-0.5 rounded-xl bg-white" style={{ border: `1px solid ${color.border.default}` }}>
              <IconButton aria-label="축소" title="축소" onClick={() => zoom(1 / 1.2)} className="size-8 flex items-center justify-center"><Minus size={16} strokeWidth={2} /></IconButton>
              <IconButton aria-label="확대" title="확대" onClick={() => zoom(1.2)} className="size-8 flex items-center justify-center"><Plus size={16} strokeWidth={2} /></IconButton>
              <IconButton aria-label="가운데 맞춤" title="가운데 맞춤" onClick={() => setView({ x: 0, y: 0, s: 1 })} className="size-8 flex items-center justify-center"><LocateFixed size={16} strokeWidth={2} /></IconButton>
            </div>
            <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="w-full h-[480px] md:h-[560px] touch-none" style={{ cursor: drag.current ? "grabbing" : "grab" }}
              onPointerDown={(e) => { if ((e.target as Element).closest("[data-node]")) return; drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; (e.currentTarget as Element).setPointerCapture(e.pointerId); }}
              onPointerMove={(e) => {
                const d = drag.current; if (!d) return;
                const r = svgRef.current!.getBoundingClientRect();
                const sc = W / r.width;
                setView((v) => ({ ...v, x: d.vx + (e.clientX - d.x) * sc, y: d.vy + (e.clientY - d.y) * sc }));
              }}
              onPointerUp={(e) => { if (drag.current && Math.hypot(e.clientX - drag.current.x, e.clientY - drag.current.y) < 4) setSel(null); drag.current = null; }}
              onWheel={(e) => zoom(e.deltaY < 0 ? 1.08 : 1 / 1.08)}>
              <defs>
                <marker id="wiki-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#cbd5e1" /></marker>
                <marker id="wiki-arrow-on" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill={color.brand} /></marker>
              </defs>
              <g transform={`translate(${view.x + (W / 2) * (1 - view.s)} ${view.y + (H / 2) * (1 - view.s)}) scale(${view.s})`}>
                {edges.map(([s, e], i) => {
                  const a = pos.get(s)!, b = pos.get(e)!;
                  const d = Math.max(Math.hypot(b.x - a.x, b.y - a.y), 1);
                  const ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
                  const on = sel && (s === sel || e === sel);
                  const dim = (sel && !on) || !shown.has(s) || !shown.has(e);
                  return (
                    <line key={i} x1={a.x + ux * 9} y1={a.y + uy * 9} x2={b.x - ux * 11} y2={b.y - uy * 11}
                      stroke={on ? color.brand : "#cbd5e1"} strokeWidth={on ? 1.6 : 1} opacity={dim ? 0.18 : 0.9}
                      markerEnd={`url(#${on ? "wiki-arrow-on" : "wiki-arrow"})`} />
                  );
                })}
                {base.map((d) => {
                  const p = pos.get(d.id)!;
                  const dim = !shown.has(d.id) || (sel !== null && !near.has(d.id));
                  const isSel = sel === d.id;
                  const label = docTitle(d.id);
                  return (
                    <g key={d.id} data-node transform={`translate(${p.x} ${p.y})`} opacity={dim ? 0.22 : 1} style={{ cursor: "pointer" }}
                      onClick={() => setSel(isSel ? null : d.id)} onDoubleClick={() => openDoc(d.id)}
                      role="button" tabIndex={0} aria-label={`${label}, ${d.type}`} aria-pressed={isSel}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSel(isSel ? null : d.id); } }}>
                      {isSel && <circle r={13} fill="none" stroke={color.brand} strokeWidth={2} />}
                      <circle r={d.id === "포브로" ? 9 : 7} fill={TYPE_COLOR[d.type]} stroke="#fff" strokeWidth={2} />
                      <text y={22} textAnchor="middle" style={{ ...f, fontSize: 11.5, fontWeight: isSel ? 700 : 500, fill: isSel ? color.text.primary : "#475569", paintOrder: "stroke", stroke: "#fff", strokeWidth: 3 }}>
                        {label.length > 15 ? `${label.slice(0, 14)}…` : label}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
            <p className="px-4 pb-3" style={{ ...f, fontSize: 12, color: color.text.muted }}>빈 곳을 끌어 옮기고, 노드를 눌러 연결을 보세요. 두 번 누르면 문서가 열려요. 화살표는 링크 방향이에요.</p>
          </div>
        ) : (
          <div className="overflow-hidden" style={{ background: "#fff", border: `1px solid ${color.border.default}`, borderRadius: radius.card, boxShadow: shadow.card }}>
            <table className="w-full" style={{ ...f, fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: color.surface.subtle, color: color.text.secondary }}>
                  <th className="text-left font-semibold px-4 h-10">문서</th>
                  <th className="text-left font-semibold px-2 h-10">종류</th>
                  <th className="text-right font-semibold px-2 h-10">연결한</th>
                  <th className="text-right font-semibold px-4 h-10">연결받은</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {base.filter((d) => shown.has(d.id)).map((d) => (
                  <tr key={d.id} onClick={() => setSel(d.id)} className="cursor-pointer hover:bg-[#f8fafc]" style={{ background: sel === d.id ? color.surface.accent : undefined }}>
                    <td className="px-4 h-11"><span className="inline-flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: TYPE_COLOR[d.type] }} aria-hidden /><span style={{ fontWeight: 600, color: color.text.primary }}>{docTitle(d.id)}</span></span></td>
                    <td className="px-2"><Badge tone="neutral">{d.type}</Badge></td>
                    <td className="px-2 text-right" style={{ color: "#475569" }}>{edges.filter(([s]) => s === d.id).length}</td>
                    <td className="px-4 text-right" style={{ color: "#475569" }}>{edges.filter(([, e]) => e === d.id).length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <aside className="p-5 self-start" style={{ background: "#fff", border: `1px solid ${color.border.default}`, borderRadius: radius.card, boxShadow: shadow.card }}>
          {selDoc ? (
            <>
              <div className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: TYPE_COLOR[selDoc.type] }} aria-hidden /><Badge tone="neutral">{selDoc.type}</Badge></div>
              <h2 className="mt-2" style={{ ...f, fontSize: 18, fontWeight: 700, color: color.text.primary }}>{docTitle(selDoc.id)}</h2>
              <p className="mt-1" style={{ ...f, fontSize: 13.5, lineHeight: "20px", color: color.text.secondary }}>{selDoc.summary}</p>
              {([["연결한 문서", out], ["연결받은 문서", inc]] as const).map(([label, list]) => (
                <div key={label} className="mt-4">
                  <p style={{ ...f, fontSize: 12.5, fontWeight: 700, color: color.text.secondary }}>{label} {list.length}</p>
                  {list.length ? (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {list.map((x) => (
                        <button key={x} type="button" onClick={() => setSel(x)} className="h-7 px-2.5 rounded-full hover:bg-[#f1f5f9] outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]"
                          style={{ ...f, fontSize: 12.5, color: color.brand, border: `1px solid ${color.border.default}` }}>{docTitle(x)}</button>
                      ))}
                    </div>
                  ) : <p className="mt-1" style={{ ...f, fontSize: 13, color: color.text.muted }}>없어요</p>}
                </div>
              ))}
              <div className="mt-5"><Button variant="dark" size="md" fullWidth onClick={() => openDoc(selDoc.id)}>문서 열기</Button></div>
            </>
          ) : (
            <>
              <h2 style={{ ...f, fontSize: 16, fontWeight: 700, color: color.text.primary }}>연결을 따라 살펴보세요</h2>
              <p className="mt-2" style={{ ...f, fontSize: 13.5, lineHeight: "21px", color: color.text.secondary }}>노드를 고르면 관련 문서가 강조되고, 연결한 문서와 연결받은 문서를 볼 수 있어요.</p>
              <p className="mt-2" style={{ ...f, fontSize: 13.5, lineHeight: "21px", color: color.text.secondary }}>문서에 적힌 링크만 보여요. 연결이 없는 문서도 노드로 남아요.</p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
