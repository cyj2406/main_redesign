import { useMemo, useState } from "react";
import { ArrowRight, Plus, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

import { Badge } from "@/app/components/common/Badge";
import { Button } from "@/app/components/common/Button";
import { PageContainer, PageHeader } from "@/app/components/common/PageContainer";
import { ToolIcon } from "@/app/components/common/ToolIcon";
import { PaperThumb, layoutRatio } from "@/app/components/doceditor/PaperThumb";
import { templatesFor, type DocTemplate, type EditorTarget } from "@/app/components/doceditor/docTemplates";
import { PLACES, PURPOSES, RECOMMEND_SAMPLES, reasonFor, recommend, type Place, type Purpose } from "@/app/data/recommend";
import { FEATURE_GROUPS } from "@/app/components/home/featureCatalog";
import { color, f, radius, shadow, typography } from "@/app/styleTokens";

/**
 * 무엇을 만들지 추천받기(2026-12-04, 시안). 홈 검색창 안 버튼으로 들어온다. 스위치: src/app/featureFlags.ts RECOMMEND_HELPER.
 * 뭘 만들지 아는 사람은 홈 기능 격자에서 바로 고르면 되니, 이 화면은 "막연한 사람"만 위한 길이다.
 *   ① 하고 싶은 일 한 줄(필수) + 목적 · 쓸 곳 칩(선택)
 *   ② 결과물 2~3개 추천(이유 한 줄 + 템플릿 3개)
 *   ③ 템플릿이나 빈 화면을 고르면 그 편집기로. 편집기 딸깍 AI 입력창에 ①의 문장이 채워져 있다.
 * 만들 작업 고르기, 꼭 담을 내용, 형식 질문은 없다. 내용은 편집기의 딸깍 AI에서 이어서 받는다.
 */

/** 가로로 넓은 서식은 틀 너비에, 나머지는 틀 높이에 맞춘다 */
const WIDE = new Set(["slide", "web", "square"]);

/** 결과물 이름 → 홈 기능 격자의 입체 일러스트(이름이 같아 그대로 찾는다) */
const ART: Record<string, string> = Object.fromEntries(FEATURE_GROUPS.flatMap((g) => g.items.map((it) => [it.label, it.art])));

const STRONG = { fontWeight: 600, color: color.text.primary } as const;

/** 문장 낱말과 겹치는 템플릿을 앞으로 */
function pickTemplates(target: EditorTarget, text: string): DocTemplate[] {
  const words = text.split(/\s+/).filter((w) => w.length > 1).map((w) => w.slice(0, 2));
  const score = (t: DocTemplate) => words.filter((w) => `${t.title} ${t.use} ${t.category}`.includes(w)).length;
  return [...templatesFor(target.kind, target.preset)].sort((a, b) => score(b) - score(a)).slice(0, 3);
}

export function RecommendScreen({ initialText = "", onBack, onStart }: {
  initialText?: string;
  onBack: () => void;
  /** 고른 결과물 + 템플릿(없으면 빈 화면) + 편집기 딸깍 AI에 채울 문장 */
  onStart: (target: EditorTarget, template: DocTemplate | undefined, prompt: string) => void;
}) {
  const [text, setText] = useState(initialText);
  const [purpose, setPurpose] = useState<Purpose | undefined>();
  const [place, setPlace] = useState<Place | undefined>();
  const [asked, setAsked] = useState(initialText.trim());
  const result = useMemo(() => (asked ? recommend(asked, purpose, place) : null), [asked, purpose, place]);
  const ask = (t = text) => { if (t.trim()) { setText(t); setAsked(t.trim()); } };
  const pLabel = (p?: Purpose) => PURPOSES.find(([k]) => k === p)?.[1];
  const plLabel = (p?: Place) => PLACES.find(([k]) => k === p)?.[1];

  return (
    <PageContainer>
      <div className="w-full mx-auto flex flex-col gap-10" style={{ maxWidth: 880 }}>
        {/* 뒤로 가기는 앱 머리 줄의 ‹ 가 맡는다 */}
        {/* 머리 ↔ 입력 카드는 24(한 덩어리), 나머지 덩어리 사이는 40 */}
        <div className="-mb-4">
          <PageHeader title="무엇을 만들지 같이 정해요" description="하고 싶은 일을 한 줄로 적으면 맞는 결과물과 템플릿을 골라 드려요." />
        </div>

        {/* ① 한 줄 + 칩 */}
        <section className="p-5 md:p-6 flex flex-col gap-5" style={{ background: color.surface.default, border: `1px solid ${color.border.default}`, borderRadius: radius.cardEmphasis, boxShadow: shadow.card }}>
          <form onSubmit={(e) => { e.preventDefault(); ask(); }} className="flex items-center gap-2 pl-4 pr-2 h-14 focus-within:ring-2 focus-within:ring-[#4f7bff]"
            style={{ background: color.surface.subtle, border: `1px solid ${color.border.default}`, borderRadius: radius.control }}>
            <Sparkles size={18} strokeWidth={1.8} color={color.brand} aria-hidden />
            <input value={text} onChange={(e) => setText(e.target.value)} autoFocus aria-label="하고 싶은 일"
              placeholder="예: 가을 할인 행사를 인스타그램에 알리고 싶어요"
              className="field-inline flex-1 min-w-0 bg-transparent outline-none" style={{ outline: "none", boxShadow: "none", ...f, fontSize: 15.5, color: color.text.primary }} />
            <Button type="submit" variant="primary" size="sm" disabled={!text.trim()}>추천받기</Button>
          </form>
          <div className="flex flex-col gap-2.5 pt-5" style={{ borderTop: `1px solid ${color.surface.hover}` }}>
            <p className="mb-1" style={typography.caption}>목적과 쓸 곳은 고르지 않아도 돼요. 고르면 추천이 더 정확해져요</p>
            <ChipRow<Purpose> label="목적" items={PURPOSES} value={purpose} onChange={setPurpose} />
            <ChipRow<Place> label="쓸 곳" items={PLACES} value={place} onChange={setPlace} />
          </div>
        </section>

        {/* 예시 문장(아직 묻기 전) */}
        {!result && (
          <section className="flex flex-col gap-4">
            <SectionHead title="이렇게 적어 보세요" desc="예시를 누르면 바로 추천받아요" />
            <div className="flex flex-col gap-2">
              {RECOMMEND_SAMPLES.map((s) => (
                <button key={s} type="button" onClick={() => ask(s)} className="w-full flex items-center justify-between gap-3 px-4 h-12 text-left rounded-[14px] outline-none transition-colors hover:border-[#c7d4ff] focus-visible:ring-2 focus-visible:ring-[#4f7bff]"
                  style={{ ...typography.body, fontSize: 14, color: color.text.primary, background: color.surface.default, border: `1px solid ${color.border.default}` }}>
                  {s}<ArrowRight size={16} color={color.text.muted} aria-hidden />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ② 추천 */}
        {result && (
          <section className="flex flex-col gap-3" aria-live="polite">
            <SectionHead className="mb-1" title="이렇게 만들어 보세요" desc={
              result.purpose && result.place
                ? <>목적 <b style={STRONG}>{pLabel(result.purpose)}</b>, 쓸 곳 <b style={STRONG}>{plLabel(result.place)}</b> 기준으로 골랐어요</>
                : result.purpose || result.place
                ? <><b style={STRONG}>{pLabel(result.purpose) ?? plLabel(result.place)}</b> 기준으로 골랐어요. 위에서 {result.purpose ? "쓸 곳" : "목적"}도 고르면 더 잘 맞춰 드려요</>
                : "문장만으로는 목적과 쓸 곳을 알기 어려워서 홍보용으로 골랐어요. 위에서 골라 주면 다시 추천해요"} />
            {result.items.map((c, i) => {
              const tpls = pickTemplates(c.target, asked);
              return (
                <article key={c.id} className="p-5 md:p-6" style={{ background: color.surface.default, border: `1px solid ${i === 0 ? "#c7d4ff" : color.border.default}`, borderRadius: radius.card, boxShadow: shadow.card }}>
                  {/* 머리: 아이콘 · 이름 · 배지, 그 아래 이유 한 줄 */}
                  <div className="flex items-center gap-3">
                    {ART[c.name]
                      ? <img src={ART[c.name]} alt="" className="size-12 shrink-0 object-contain -my-1" draggable={false} />
                      : <span className="size-10 shrink-0 flex items-center justify-center" style={{ borderRadius: radius.control, background: color.surface.accent, color: color.brand }}><ToolIcon id={c.icon} size={22} /></span>}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 style={{ ...f, fontSize: 15.5, fontWeight: 700, letterSpacing: "-0.3px", lineHeight: "22px", color: color.text.primary }}>{c.name}</h3>
                        {i === 0 && <Badge tone="brand">가장 잘 맞아요</Badge>}
                      </div>
                      <p className="mt-0.5" style={{ ...typography.body, fontWeight: 400, lineHeight: "20px", color: color.text.secondary, wordBreak: "keep-all" }}>{reasonFor(c.id, result.place)}</p>
                    </div>
                  </div>
                  {/* 템플릿 3개 + 빈 화면: 모든 카드가 같은 4칸 격자, 같은 크기 틀 */}
                  <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-x-3 gap-y-4">
                    {tpls.map((t) => (
                      <Tile key={t.id} label={t.title} sub={t.category} onClick={() => onStart(c.target, t, asked)} aria={`${t.title} 템플릿으로 시작`}>
                        <span className="block overflow-hidden rounded-[6px]" style={{ ...(WIDE.has(t.layout) ? { width: "86%" } : { height: "84%" }), aspectRatio: layoutRatio(t.layout), boxShadow: "0 1px 3px rgba(15,23,42,.12)" }}>
                          <PaperThumb template={t} scale={1.1} />
                        </span>
                      </Tile>
                    ))}
                    <Tile label="빈 화면으로 시작" sub="템플릿 없이" onClick={() => onStart(c.target, undefined, asked)} aria={`${c.name} 빈 화면으로 시작`} dashed>
                      <span className="size-10 rounded-full flex items-center justify-center" style={{ background: color.surface.default, boxShadow: `inset 0 0 0 1px ${color.border.default}`, color: color.text.secondary }}><Plus size={18} strokeWidth={2} aria-hidden /></span>
                    </Tile>
                  </div>
                </article>
              );
            })}
            {/* 원하는 게 없을 때: 글자 링크 대신 카드 한 줄 + 버튼 */}
            <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 md:px-6 py-5" style={{ background: color.surface.default, border: `1px solid ${color.border.default}`, borderRadius: radius.card }}>
              <div>
                <p style={{ ...f, fontSize: 15.5, fontWeight: 700, letterSpacing: "-0.3px", color: color.text.primary }}>원하는 결과물이 없나요?</p>
                <p className="mt-0.5" style={{ ...typography.body, fontWeight: 400, color: color.text.secondary }}>문장을 조금 더 자세히 적거나, 홈에서 기능을 직접 골라도 돼요.</p>
              </div>
              <Button variant="secondary" size="md" onClick={onBack} className="shrink-0">홈에서 직접 고르기</Button>
            </div>
          </section>
        )}
      </div>
    </PageContainer>
  );
}

/** 추천 카드 안 한 칸: 같은 4:3 회색 틀 가운데에 미리보기, 아래에 이름 */
function Tile({ label, sub, onClick, aria, dashed, children }: { label: string; sub: string; onClick: () => void; aria: string; dashed?: boolean; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={aria} className="group min-w-0 text-left outline-none">
      <span className="flex items-center justify-center w-full overflow-hidden transition-shadow group-hover:shadow-[0_0_0_2px_#4f7bff] group-focus-visible:shadow-[0_0_0_2px_#4f7bff]"
        style={{ aspectRatio: "4 / 3", borderRadius: 12, background: color.surface.subtle, border: dashed ? `1.5px dashed ${color.border.default}` : `1px solid ${color.surface.hover}` }}>
        {children}
      </span>
      <span className="block mt-2.5 truncate" style={{ ...f, fontSize: 13.5, fontWeight: 600, letterSpacing: "-0.2px", lineHeight: "19px", color: color.text.primary }} title={label}>{label}</span>
      <span className="block truncate mt-0.5" style={typography.caption}>{sub}</span>
    </button>
  );
}

function ChipRow<T extends string>({ label, items, value, onChange }: { label: string; items: [T, string][]; value?: T; onChange: (v: T | undefined) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={label}>
      <span className="w-12 shrink-0" style={{ ...f, fontSize: 13, fontWeight: 600, color: color.text.secondary }}>{label}</span>
      {items.map(([k, l]) => {
        const on = value === k;
        return (
          <button key={k} type="button" aria-pressed={on} onClick={() => onChange(on ? undefined : k)}
            className={`h-8 px-3.5 rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#4f7bff] ${on ? "" : "hover:bg-[#f8fafc]"}`}
            style={{ ...f, fontSize: 13, fontWeight: on ? 700 : 500, color: on ? color.brand : "#475569", background: on ? color.surface.accent : color.surface.default, border: `1px solid ${on ? "#c7d4ff" : color.border.default}` }}>
            {l}
          </button>
        );
      })}
    </div>
  );
}

/** 화면 안 섹션 머리: 제목 17/700(typography.sectionTitle) + 설명 13.5 한 줄. 페이지 제목(24) 아래, 카드 이름(15.5) 위 단계 */
function SectionHead({ title, desc, className = "" }: { title: string; desc: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h2 style={typography.sectionTitle}>{title}</h2>
      <p className="mt-1" style={{ ...f, fontSize: 13.5, fontWeight: 400, color: color.text.secondary, wordBreak: "keep-all" }}>{desc}</p>
    </div>
  );
}

export default RecommendScreen;
