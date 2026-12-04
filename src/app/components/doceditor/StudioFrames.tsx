import type { ComponentType, ReactNode } from "react";
import {
  BookOpen, Circle, Columns2, Contrast, Crop, Droplet, Eraser, Eye, FileText, Hand, History, Image, Layers, Lasso, MousePointer2, PenTool, Pencil,
  Pipette, Plus, Sparkles, Spline, Square, SunMedium, Table, Type, ZoomIn, Move, SquareDashed, Brush, Stamp, Wand2, Blend,
} from "lucide-react";

import { color, editorType, f, radius } from "@/app/styleTokens";

/**
 * 디자인 스튜디오 세 편집기의 안쪽 모양(2026-12-04). 딸깍앱의 딸깍 보정 · 딸깍 벡터 · 딸깍 레이아웃 화면을 참고해
 * 어떤 기능인지 느낌만 보여 준다(동작 없음, aria-hidden). 색 · 글자 · 모서리는 디자인 시스템 토큰(styleTokens)을 쓴다.
 * 바깥 틀(상단 바 · 템플릿 · 딸깍 AI · 버전 기록 · 코멘트)은 다른 편집기와 같은 DocEditor 셸.
 *   - 포토(Photo)   : 메뉴 줄 · 옵션 줄 | 왼쪽 도구 | 가운데 캔버스 | 색상 · 속성/조정 · 레이어
 *   - 보정(Color)   : 큰 사진 미리보기 + 아래 사진 줄 | 히스토그램 · 촬영 정보 · 자동/흑백/HDR · 밝기 · 색 막대 | 오른쪽 도구 줄
 *   - 벡터(Illustration): 메뉴 줄 | 왼쪽 도구 | 가운데 대지 | 속성 · 레이어 · 라이브러리
 *   - 레이아웃(Layout) : 메뉴 줄 | 왼쪽 도구 | 가운데 펼친 면(두 쪽) | 속성 · 페이지 · 레이어
 */

type Ico = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

const LINE = `1px solid ${color.border.default}`;
const BG = color.surface.subtle;
const CANVAS_BG = "#e9ebef";
const TXT = { ...f, fontSize: editorType.caption, color: color.text.secondary } as const;
const TXT_STRONG = { ...f, fontSize: editorType.body, fontWeight: 600, color: color.text.primary } as const;

function MenuBar({ items }: { items: string[] }) {
  return (
    <div className="h-9 shrink-0 flex items-center gap-4 px-4 overflow-hidden" style={{ borderBottom: LINE, background: color.surface.default }}>
      {items.map((m) => <span key={m} style={{ ...f, fontSize: editorType.body, color: "#334155" }}>{m}</span>)}
    </div>
  );
}

function ToolColumn({ tools }: { tools: Ico[] }) {
  return (
    <div className="w-12 shrink-0 flex flex-col items-center gap-1 py-2 overflow-hidden" style={{ borderRight: LINE, background: color.surface.default }}>
      {tools.map((I, i) => (
        <span key={i} className="size-9 flex items-center justify-center" style={{ borderRadius: 10, background: i === 0 ? color.surface.accent : undefined }}>
          <I size={18} color={i === 0 ? color.brand : "#475569"} strokeWidth={1.7} />
        </span>
      ))}
    </div>
  );
}

function PanelTabs({ tabs }: { tabs: string[] }) {
  return (
    <div className="h-11 shrink-0 flex items-stretch" style={{ borderBottom: LINE }}>
      {tabs.map((t, i) => (
        <span key={t} className="flex-1 flex items-center justify-center" style={{ ...f, fontSize: editorType.body, fontWeight: i === 0 ? 600 : 500, color: i === 0 ? color.brand : color.text.secondary, boxShadow: i === 0 ? `inset 0 -2px 0 ${color.brand}` : undefined }}>{t}</span>
      ))}
    </div>
  );
}

function SideSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="px-4 py-4" style={{ borderBottom: LINE }}>
      <p style={{ ...TXT_STRONG, marginBottom: 12 }}>{title}</p>
      {children}
    </div>
  );
}

/** 빈 문서일 때 가운데 환영 카드(딸깍앱의 "○○에 오신 것을 환영합니다" + 새 파일 · 열기 + 크기 고르기를 줄인 것) */
function Welcome({ icon: I, name, desc, sizes }: { icon: Ico; name: string; desc: string; sizes: { label: string; meta: string; ratio: string }[] }) {
  return (
    <div className="w-full max-w-[440px] flex flex-col items-center text-center" style={{ background: color.surface.default, borderRadius: radius.cardEmphasis, boxShadow: `0 0 0 1px ${color.border.default}`, padding: "32px 28px" }}>
      <span className="size-12 flex items-center justify-center" style={{ borderRadius: radius.control, background: color.surface.accent }}><I size={22} color={color.brand} /></span>
      <p style={{ ...f, fontSize: 18, fontWeight: 700, color: color.text.primary, letterSpacing: "-0.4px", marginTop: 16 }}>{name}</p>
      <p style={{ ...f, fontSize: editorType.body, lineHeight: "20px", color: color.text.secondary, marginTop: 6, wordBreak: "keep-all" }}>{desc}</p>
      <div className="w-full grid grid-cols-3 gap-3" style={{ marginTop: 24 }}>
        {sizes.map((s) => (
          <span key={s.label} className="flex flex-col items-center gap-2 py-3" style={{ borderRadius: radius.control, boxShadow: `inset 0 0 0 1px ${color.border.default}` }}>
            <span className="w-8 bg-white" style={{ aspectRatio: s.ratio, boxShadow: `0 0 0 1px ${color.border.default}, 2px 2px 0 ${color.border.default}` }} />
            <span style={{ ...f, fontSize: editorType.body, fontWeight: 600, color: color.text.primary }}>{s.label}</span>
            <span style={TXT}>{s.meta}</span>
          </span>
        ))}
      </div>
      <p style={{ ...TXT, marginTop: 16 }}>왼쪽 템플릿에서 고르거나 딸깍 AI에게 말해 보세요.</p>
    </div>
  );
}

/* ───────────── 딸깍 포토(Photo) ───────────── */

export function PhotoEditorFrame({ photo, title, layers }: { photo?: string; title?: string; layers?: string[] }) {
  const open = !!(photo || title);
  const list = open ? [...(layers ?? ["사진"])].reverse() : [];
  return (
    <div aria-hidden className="flex-1 min-h-0 flex flex-col whitespace-nowrap" style={{ ...f, background: BG }}>
      <MenuBar items={["파일", "편집", "이미지", "레이어", "문자", "선택", "필터", "보기", "창", "도움말"]} />
      {/* 옵션 줄: 지금 도구(브러시)의 크기 · 모드 · 불투명도 */}
      <div className="h-10 shrink-0 flex items-center gap-4 px-4 overflow-hidden" style={{ borderBottom: LINE, background: color.surface.default }}>
        <Brush size={16} color="#334155" />
        <span className="flex items-center gap-2"><span className="size-3.5 rounded-full" style={{ background: color.text.primary }} /><span style={TXT}>20px</span></span>
        <span className="w-px h-4" style={{ background: color.border.default }} />
        <span style={TXT}>모드</span><span className="h-7 px-3 flex items-center" style={{ ...f, fontSize: editorType.caption, color: color.text.primary, borderRadius: 8, boxShadow: `inset 0 0 0 1px ${color.border.default}` }}>표준</span>
        <span style={TXT}>불투명도</span><span className="h-7 px-3 flex items-center" style={{ ...f, fontSize: editorType.caption, color: color.text.primary, borderRadius: 8, boxShadow: `inset 0 0 0 1px ${color.border.default}` }}>100%</span>
      </div>
      <div className="flex-1 min-h-0 flex">
        <ToolColumn tools={[Move, SquareDashed, Lasso, Wand2, Crop, Pipette, Brush, Stamp, Eraser, Blend, Droplet, Type, Hand, ZoomIn]} />
        <div className="flex-1 min-w-0 flex items-center justify-center p-8 overflow-hidden" style={{ background: CANVAS_BG }}>
          {open ? (
            <div className="relative w-full max-w-[460px] overflow-hidden" style={{ aspectRatio: "1 / 1", boxShadow: "0 8px 24px rgba(15,23,42,0.12)" }}>
              {photo ? <img src={photo} alt="" className="absolute inset-0 w-full h-full object-cover" draggable={false} />
                : <div className="absolute inset-0 flex items-center justify-center text-center" style={{ background: "linear-gradient(135deg, #dbeafe 0%, #fbcfe8 100%)", padding: "0 10%" }}><p style={{ ...f, fontSize: 22, fontWeight: 800, color: color.text.primary, whiteSpace: "normal", wordBreak: "keep-all" }}>{title}</p></div>}
              {/* 선택 영역 점선: 레이어를 고르고 있다는 느낌 */}
              <span className="absolute" style={{ left: "22%", top: "18%", width: "56%", height: "64%", outline: `1.5px dashed ${color.brand}`, outlineOffset: 0 }} />
            </div>
          ) : (
            <Welcome icon={Image} name="딸깍 포토" desc="사진을 합성하고 지우고 다듬어요. 이미지나 PSD를 끌어다 놓아도 열려요." sizes={[{ label: "정사각", meta: "1080 × 1080", ratio: "1 / 1" }, { label: "세로", meta: "1080 × 1350", ratio: "4 / 5" }, { label: "가로", meta: "1920 × 1080", ratio: "16 / 9" }]} />
          )}
        </div>
        <div className="w-[260px] shrink-0 flex flex-col overflow-hidden" style={{ borderLeft: LINE, background: color.surface.default }}>
          <PanelTabs tabs={["색상", "견본", "그레이디언트"]} />
          <div className="px-4 py-4 flex gap-3" style={{ borderBottom: LINE }}>
            <span className="relative size-9 shrink-0"><span className="absolute left-0 top-0 size-6 rounded" style={{ background: color.text.primary }} /><span className="absolute right-0 bottom-0 size-6 rounded bg-white" style={{ boxShadow: `inset 0 0 0 1px ${color.border.default}` }} /></span>
            <span className="flex-1 h-20 rounded-lg" style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${color.brand})` }} />
            <span className="w-3 h-20 rounded-full" style={{ background: "linear-gradient(#f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)" }} />
          </div>
          <SideSection title="조정">
            <div className="grid grid-cols-4 gap-2">
              {([SunMedium, Contrast, Droplet, Blend] as Ico[]).map((I, i) => <span key={i} className="h-9 flex items-center justify-center" style={{ borderRadius: 8, background: color.surface.subtle }}><I size={16} color="#475569" /></span>)}
            </div>
          </SideSection>
          <div className="px-4 py-4 flex-1 min-h-0">
            <p style={{ ...TXT_STRONG, marginBottom: 8 }}>레이어</p>
            {list.length ? list.map((l, i) => (
              <div key={l} className="h-10 flex items-center gap-2 px-2" style={{ borderRadius: 8, background: i === 0 ? color.surface.accent : undefined }}>
                <Eye size={14} color="#64748b" />
                <span className="size-7 shrink-0 overflow-hidden" style={{ borderRadius: 4, boxShadow: `0 0 0 1px ${color.border.default}`, background: i === list.length - 1 && photo ? undefined : color.surface.hover }}>
                  {i === list.length - 1 && photo && <img src={photo} alt="" className="w-full h-full object-cover" draggable={false} />}
                </span>
                <span style={{ ...f, fontSize: editorType.caption, color: color.text.primary }}>{l}</span>
              </div>
            )) : <p style={TXT}>문서 없음</p>}
          </div>
        </div>
      </div>
      <div className="h-8 shrink-0 flex items-center gap-4 px-4" style={{ borderTop: LINE, background: color.surface.default }}>
        <span style={TXT}>{open ? "100%" : "문서 없음"}</span>{open && <span style={TXT}>1080 × 1080 px · RGB</span>}
      </div>
    </div>
  );
}

/* ───────────── 딸깍 보정(Color) ───────────── */

function Slider({ label, value }: { label: string; value: number }) {
  // value: -100 ~ 100
  const pos = 50 + value / 2;
  return (
    <div style={{ marginTop: 10 }}>
      <div className="flex items-center justify-between">
        <span style={{ ...f, fontSize: editorType.caption, color: "#334155" }}>{label}</span>
        <span style={{ ...f, fontSize: editorType.meta, color: color.text.secondary, fontVariantNumeric: "tabular-nums" }}>{value > 0 ? `+${value}` : value}</span>
      </div>
      <div className="relative h-4 flex items-center">
        <span className="absolute inset-x-0 h-[3px] rounded-full" style={{ background: color.border.default }} />
        <span className="absolute h-[3px] rounded-full" style={{ background: color.brand, left: `${Math.min(50, pos)}%`, width: `${Math.abs(pos - 50)}%` }} />
        <span className="absolute size-3.5 rounded-full bg-white" style={{ left: `calc(${pos}% - 7px)`, boxShadow: `0 0 0 1.5px ${color.brand}` }} />
      </div>
    </div>
  );
}

const HIST: [string, number[]][] = [
  ["#ef4444", [2, 4, 9, 14, 10, 8, 12, 20, 26, 18, 12, 16, 24, 14, 6, 3]],
  ["#22c55e", [1, 3, 6, 12, 16, 12, 10, 16, 22, 24, 16, 12, 18, 12, 5, 2]],
  ["#3b82f6", [3, 6, 12, 18, 14, 10, 8, 12, 16, 20, 26, 20, 12, 8, 4, 2]],
];

/** 템플릿(보정 프리셋)마다 막대 값이 조금씩 달라 보이게 */
function presetValues(seed: string) {
  let h = 0; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 997;
  const v = (k: number, max: number) => seed ? ((h * k) % (max * 2 + 1)) - max : 0;
  return { exposure: v(3, 40), contrast: v(5, 45), highlights: v(7, 60), shadows: v(11, 60), temp: v(13, 50), tint: v(17, 20), vibrance: v(19, 40), sat: v(23, 30) };
}

export function ColorEditorFrame({ photo, title, presetId = "" }: { photo?: string; title?: string; presetId?: string }) {
  const p = presetValues(presetId);
  const filmstrip = photo ? [photo, undefined, undefined, undefined] : [undefined, undefined, undefined, undefined];
  return (
    <div aria-hidden className="flex-1 min-h-0 flex whitespace-nowrap" style={{ ...f, background: BG }}>
      {/* 가운데: 큰 미리보기 + 사진 줄 */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex-1 min-h-0 flex items-center justify-center p-8" style={{ background: CANVAS_BG }}>
          <div className="relative w-full max-w-[520px] overflow-hidden" style={{ aspectRatio: "4 / 3", borderRadius: 6, boxShadow: "0 8px 24px rgba(15,23,42,0.12)" }}>
            {photo ? (
              <img src={photo} alt="" className="absolute inset-0 w-full h-full object-cover" draggable={false}
                style={{ filter: `brightness(${1 + p.exposure / 200}) contrast(${1 + p.contrast / 200}) saturate(${1 + p.sat / 100})` }} />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3" style={{ background: "linear-gradient(180deg, #f8d7c4 0%, #c9b6d8 45%, #5b6b8c 100%)" }}>
                <span className="size-11 flex items-center justify-center rounded-full" style={{ background: "rgba(255,255,255,0.85)" }}><Image size={20} color={color.brand} /></span>
                <span style={{ ...f, fontSize: editorType.body, fontWeight: 600, color: "#fff" }}>사진을 끌어다 놓거나 템플릿을 골라 보세요</span>
              </div>
            )}
            {title && <span className="absolute left-3 bottom-3 rounded-full px-3 py-1" style={{ ...f, fontSize: editorType.caption, fontWeight: 600, color: "#fff", background: "rgba(15,23,42,0.6)" }}>{title}</span>}
          </div>
        </div>
        <div className="h-[92px] shrink-0 flex items-center gap-2 px-4" style={{ borderTop: LINE, background: color.surface.default }}>
          {filmstrip.map((src, i) => (
            <span key={i} className="relative h-[68px] w-[96px] overflow-hidden" style={{ borderRadius: 8, boxShadow: i === 0 ? `0 0 0 2px ${color.brand}` : `0 0 0 1px ${color.border.default}`, background: ["#e2e8f0", "#cbd5e1", "#dbeafe", "#fde68a"][i] }}>
              {src && <img src={src} alt="" className="absolute inset-0 w-full h-full object-cover" draggable={false} />}
            </span>
          ))}
          <span className="h-[68px] w-[68px] flex items-center justify-center" style={{ borderRadius: 8, border: `1.5px dashed ${color.border.default}` }}><Plus size={18} color={color.text.muted} /></span>
        </div>
      </div>

      {/* 보정 패널 */}
      <div className="w-[280px] shrink-0 flex flex-col overflow-hidden" style={{ borderLeft: LINE, background: color.surface.default }}>
        <div className="px-4 pt-4 pb-3" style={{ borderBottom: LINE }}>
          <svg viewBox="0 0 150 30" className="w-full h-[72px]" preserveAspectRatio="none" style={{ background: color.surface.subtle, borderRadius: 8 }}>
            {HIST.map(([c, v]) => <polyline key={c} fill="none" stroke={c} strokeWidth={1} strokeOpacity={0.8} points={v.map((y, i) => `${i * 10},${30 - y}`).join(" ")} />)}
          </svg>
          <p className="text-center" style={{ ...TXT, marginTop: 8 }}>ISO 100 · 18mm · f/2.8 · 1/250</p>
        </div>
        <SideSection title="편집">
          <div className="flex gap-2">
            {["자동", "흑백", "HDR"].map((c, i) => <span key={c} className="h-8 px-3 flex items-center" style={{ ...f, fontSize: editorType.caption, fontWeight: 600, borderRadius: radius.full, color: i === 0 && presetId ? color.brand : "#334155", background: i === 0 && presetId ? color.surface.accent : color.surface.default, boxShadow: `inset 0 0 0 1px ${i === 0 && presetId ? color.brand : color.border.default}` }}>{c}</span>)}
          </div>
        </SideSection>
        <div className="flex-1 min-h-0 overflow-hidden">
          <SideSection title="밝기">
            <Slider label="노출" value={p.exposure} /><Slider label="대비" value={p.contrast} />
            <Slider label="밝은 영역" value={p.highlights} /><Slider label="어두운 영역" value={p.shadows} />
          </SideSection>
          <SideSection title="색">
            <Slider label="색온도" value={p.temp} /><Slider label="색조" value={p.tint} />
            <Slider label="생동감" value={p.vibrance} /><Slider label="채도" value={p.sat} />
          </SideSection>
        </div>
      </div>

      {/* 오른쪽 도구 줄: 보정 · 자르기 · 지우기 · 마스크 · 적목 · 기록 */}
      <div className="w-12 shrink-0 flex flex-col items-center gap-1 py-2" style={{ borderLeft: LINE, background: color.surface.default }}>
        {([SunMedium, Crop, Eraser, Contrast, Eye, Droplet, History] as Ico[]).map((I, i) => (
          <span key={i} className="size-9 flex items-center justify-center" style={{ borderRadius: 10, background: i === 0 ? color.surface.accent : undefined }}><I size={18} color={i === 0 ? color.brand : "#475569"} strokeWidth={1.7} /></span>
        ))}
      </div>
    </div>
  );
}

/* ───────────── 딸깍 벡터(Illustration) ───────────── */

export function VectorEditorFrame({ title, sections }: { title?: string; sections?: string[] }) {
  return (
    <div aria-hidden className="flex-1 min-h-0 flex flex-col whitespace-nowrap" style={{ ...f, background: BG }}>
      <MenuBar items={["파일", "편집", "개체", "문자", "선택", "효과", "보기", "창", "도움말"]} />
      <div className="flex-1 min-h-0 flex">
        <ToolColumn tools={[MousePointer2, Lasso, PenTool, Spline, Pencil, Square, Circle, Type, Pipette, Eraser, Hand, ZoomIn]} />
        <div className="flex-1 min-w-0 flex items-center justify-center p-8 overflow-hidden" style={{ background: CANVAS_BG }}>
          {title ? (
            <div className="relative w-full max-w-[440px] bg-white flex flex-col items-center justify-center" style={{ aspectRatio: "1 / 1", boxShadow: `0 0 0 1px ${color.border.default}, 0 8px 24px rgba(15,23,42,0.08)` }}>
              <span className="absolute left-0 -top-6" style={TXT}>대지 1</span>
              {/* 간단한 벡터 도형 + 선택 상자: 펜으로 그린 그림이라는 느낌 */}
              <div className="relative flex items-center justify-center" style={{ width: "46%", aspectRatio: "1 / 1" }}>
                <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full">
                  <circle cx="50" cy="50" r="40" fill={color.surface.accent} stroke={color.brand} strokeWidth="2.5" />
                  <path d="M32 58 C 40 74, 60 74, 68 58" fill="none" stroke={color.brand} strokeWidth="4" strokeLinecap="round" />
                  <circle cx="38" cy="44" r="4" fill={color.brand} /><circle cx="62" cy="44" r="4" fill={color.brand} />
                </svg>
                <span className="absolute -inset-2" style={{ boxShadow: `inset 0 0 0 1px ${color.brand}` }} />
                {[[0, 0], [100, 0], [0, 100], [100, 100]].map(([x, y]) => <span key={`${x}${y}`} className="absolute size-2 bg-white" style={{ left: `calc(${x}% - 4px + ${x ? 8 : -8}px)`, top: `calc(${y}% - 4px + ${y ? 8 : -8}px)`, boxShadow: `0 0 0 1px ${color.brand}` }} />)}
              </div>
              <p style={{ ...f, fontSize: 18, fontWeight: 800, color: color.text.primary, letterSpacing: "-0.4px", marginTop: 20, whiteSpace: "normal", textAlign: "center", padding: "0 10%", wordBreak: "keep-all" }}>{title}</p>
            </div>
          ) : (
            <Welcome icon={PenTool} name="딸깍 벡터" desc="로고, 아이콘, 캐릭터를 벡터로 그려요. 크기를 키워도 깨지지 않아요." sizes={[{ label: "정사각", meta: "1080 × 1080", ratio: "1 / 1" }, { label: "A4", meta: "210 × 297mm", ratio: "1 / 1.414" }, { label: "아이콘", meta: "24 × 24", ratio: "1 / 1" }]} />
          )}
        </div>
        <div className="w-[260px] shrink-0 flex flex-col overflow-hidden" style={{ borderLeft: LINE, background: color.surface.default }}>
          <PanelTabs tabs={["속성", "레이어", "라이브러리"]} />
          {title ? (
            <>
              <SideSection title="변형">
                <div className="grid grid-cols-2 gap-2">
                  {[["X", "320"], ["Y", "240"], ["W", "440"], ["H", "440"]].map(([k, v]) => <span key={k} className="h-8 px-2 flex items-center gap-2" style={{ borderRadius: 8, background: color.surface.subtle }}><span style={TXT}>{k}</span><span style={{ ...f, fontSize: editorType.caption, color: color.text.primary }}>{v}</span></span>)}
                </div>
              </SideSection>
              <SideSection title="모양">
                {[["칠", color.surface.accent], ["획", color.brand]].map(([k, c]) => <div key={k} className="flex items-center gap-2" style={{ marginTop: 8 }}><span className="size-5" style={{ borderRadius: 4, background: c, boxShadow: `inset 0 0 0 1px ${color.border.default}` }} /><span style={{ ...f, fontSize: editorType.caption, color: "#334155" }}>{k}</span><span className="ml-auto" style={TXT}>{c}</span></div>)}
              </SideSection>
              <SideSection title="레이어">
                {(sections ?? ["심볼", "글자"]).slice(0, 4).map((s, i) => <div key={s} className="h-8 flex items-center gap-2 px-2" style={{ borderRadius: 8, background: i === 0 ? color.surface.accent : undefined }}><Layers size={14} color={i === 0 ? color.brand : "#64748b"} /><span style={{ ...f, fontSize: editorType.caption, color: color.text.primary }}>{s}</span></div>)}
              </SideSection>
            </>
          ) : <p className="px-4 py-4" style={TXT}>열린 문서가 없어요</p>}
        </div>
      </div>
      <div className="h-8 shrink-0 flex items-center gap-4 px-4" style={{ borderTop: LINE, background: color.surface.default }}>
        <span style={TXT}>100%</span><span style={TXT}>대지 1/1</span><span className="ml-auto" style={TXT}>Shift를 누른 채 클릭하면 여러 개를 골라요</span>
      </div>
    </div>
  );
}

/* ───────────── 딸깍 레이아웃(Layout) ───────────── */

function Page({ children, num }: { children: ReactNode; num: number }) {
  return (
    <div className="relative flex-1 bg-white flex flex-col" style={{ aspectRatio: "1 / 1.414", padding: "9% 8%", boxShadow: `0 0 0 1px ${color.border.default}` }}>
      {children}
      <span className="absolute bottom-2 left-0 right-0 text-center" style={{ ...f, fontSize: 9, color: color.text.muted }}>{num}</span>
    </div>
  );
}
const Lines = ({ n, w = "100%" }: { n: number; w?: string }) => (
  <div className="flex flex-col gap-[5px]" style={{ width: w }}>{Array.from({ length: n }, (_, i) => <span key={i} className="h-[3px] rounded-full" style={{ background: color.border.default, width: i === n - 1 ? "60%" : "100%" }} />)}</div>
);

export function LayoutEditorFrame({ title, sections }: { title?: string; sections?: string[] }) {
  const pages = sections?.length ? sections : ["표지", "본문"];
  return (
    <div aria-hidden className="flex-1 min-h-0 flex flex-col whitespace-nowrap" style={{ ...f, background: BG }}>
      <MenuBar items={["파일", "편집", "레이아웃", "문자", "개체", "표", "보기", "창", "도움말"]} />
      <div className="flex-1 min-h-0 flex">
        <ToolColumn tools={[MousePointer2, Type, PenTool, Square, Image, Table, Columns2, Pipette, Hand, ZoomIn]} />
        <div className="flex-1 min-w-0 flex items-center justify-center p-8 overflow-hidden" style={{ background: CANVAS_BG }}>
          {title ? (
            // 펼친 면(두 쪽): 왼쪽은 제목과 큰 사진, 오른쪽은 2단 본문
            <div className="w-full max-w-[620px] flex gap-[2px]" style={{ boxShadow: "0 8px 24px rgba(15,23,42,0.1)" }}>
              <Page num={2}>
                <span style={{ ...f, fontSize: 9, fontWeight: 700, color: color.brand }}>{pages[0]}</span>
                <p style={{ ...f, fontSize: 17, fontWeight: 800, lineHeight: 1.25, color: color.text.primary, marginTop: 6, whiteSpace: "normal", wordBreak: "keep-all" }}>{title}</p>
                <div className="flex-1 mt-3" style={{ borderRadius: 4, background: "linear-gradient(135deg, #dbeafe 0%, #e0e7ff 100%)" }} />
                <div className="mt-3"><Lines n={3} /></div>
              </Page>
              <Page num={3}>
                <span style={{ ...f, fontSize: 9, fontWeight: 700, color: color.text.secondary }}>{pages[1] ?? "본문"}</span>
                <div className="flex gap-3 mt-3"><Lines n={9} /><Lines n={9} /></div>
                <div className="mt-3" style={{ height: "28%", borderRadius: 4, background: color.surface.hover }} />
                <div className="flex gap-3 mt-3"><Lines n={6} /><Lines n={6} /></div>
              </Page>
            </div>
          ) : (
            <Welcome icon={BookOpen} name="딸깍 레이아웃" desc="책, 잡지, 카탈로그처럼 여러 쪽에 글과 사진을 배치해요." sizes={[{ label: "A4", meta: "210 × 297mm", ratio: "1 / 1.414" }, { label: "B5", meta: "182 × 257mm", ratio: "1 / 1.41" }, { label: "정사각", meta: "200 × 200mm", ratio: "1 / 1" }]} />
          )}
        </div>
        <div className="w-[260px] shrink-0 flex flex-col overflow-hidden" style={{ borderLeft: LINE, background: color.surface.default }}>
          <PanelTabs tabs={["속성", "페이지", "레이어"]} />
          {title ? (
            <>
              <SideSection title="페이지">
                <div className="grid grid-cols-2 gap-x-2 gap-y-3">
                  {pages.slice(0, 4).map((s, i) => (
                    <div key={s} className="flex flex-col items-center gap-1">
                      <span className="w-full bg-white" style={{ aspectRatio: "1.414 / 1", borderRadius: 4, boxShadow: `0 0 0 ${i === 1 ? 2 : 1}px ${i === 1 ? color.brand : color.border.default}` }} />
                      <span style={TXT}>{s}</span>
                    </div>
                  ))}
                </div>
              </SideSection>
              <SideSection title="문단 스타일">
                {["큰 제목", "본문", "사진 설명"].map((s, i) => <div key={s} className="h-8 flex items-center gap-2 px-2" style={{ borderRadius: 8, background: i === 1 ? color.surface.accent : undefined }}><FileText size={14} color={i === 1 ? color.brand : "#64748b"} /><span style={{ ...f, fontSize: editorType.caption, color: color.text.primary }}>{s}</span></div>)}
              </SideSection>
            </>
          ) : <p className="px-4 py-4" style={TXT}>열린 문서가 없어요</p>}
        </div>
      </div>
      <div className="h-8 shrink-0 flex items-center gap-4 px-4" style={{ borderTop: LINE, background: color.surface.default }}>
        <span style={TXT}>75%</span><span style={TXT}>{title ? `2-3쪽 / ${Math.max(4, pages.length * 2)}쪽` : "문서 없음"}</span>
        <span className="ml-auto flex items-center gap-1" style={TXT}><Sparkles size={12} color={color.brand} />딸깍 AI가 글 흐름을 다음 쪽으로 이어 줘요</span>
      </div>
    </div>
  );
}
