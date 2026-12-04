import { useMemo, useState, type ReactNode } from "react";
import { BookOpen, ChevronDown, ChevronRight, Inbox, RefreshCw, UserPlus, Users } from "lucide-react";

import { Badge } from "@/app/components/common/Badge";
import { Button } from "@/app/components/common/Button";
import { PageContainer, PageHeader } from "@/app/components/common/PageContainer";
import { Tabs, tabPanelProps } from "@/app/components/common/Tabs";
import { showToast } from "@/app/components/common/Toast";
import { SettingsCard, SettingsSectionHead } from "@/app/components/settings/SettingsKit";
import { color, f, radius } from "@/app/styleTokens";

/**
 * 회사 관리(2026-12-04). 구조는 개발 서버 /workspace/organization 그대로, 모양만 디자인 시스템으로.
 *   머리(회사 이름 · 설명 · [구성원과 초대 관리] [회사 위키 편집])
 *   → 운영 현황(숫자 카드 4개 + 바로 가기 3개)
 *   → 조회 기간 · 구성원 거르기
 *   → 탭: 사용 현황(막대 그래프 · 활동 종류 · 공유 자료) / 접속 기록 / 변경 이력
 *   → 구성원별 활동 표 → 외부 이메일 접근 요청
 * 부품: PageContainer · PageHeader · Button · Badge · Tabs · SettingsCard · SettingsSectionHead · 입력칸 바탕(FIELD_SURFACE).
 * 숫자와 이름은 개발 서버 화면의 예시 값. 실제 서비스는 회사 API가 채운다.
 */

type Role = "관리자" | "구성원";
interface Member { name: string; email: string; role: Role; me?: boolean; linked?: number; changes: number; lastSeen: string; /** 마지막 접속 날(DAY 칸 번호) */ seenDay: number; /** 변경한 날(DAY 칸 번호 → 건수) */ days: Record<number, number> }

const COMPANY = "포브로";
const MEMBERS: Member[] = [
  { name: "admin", email: "admin@fourbro.co.kr", role: "관리자", me: true, changes: 1, lastSeen: "2026. 12. 4. 오후 2:58", seenDay: 29, days: { 29: 1 } },
  { name: "yoonseok", email: "yoonseok@fourbro.co.kr", role: "관리자", linked: 2, changes: 3, lastSeen: "2026. 11. 27. 오후 4:11", seenDay: 22, days: { 22: 3 } },
  { name: "cyj2406", email: "cyj2406@fourbro.co.kr", role: "구성원", changes: 1, lastSeen: "2026. 12. 4. 오후 2:05", seenDay: 29, days: { 29: 1 } },
  { name: "keon", email: "keon@fourbro.co.kr", role: "구성원", changes: 1, lastSeen: "2026. 12. 3. 오후 4:29", seenDay: 28, days: { 28: 1 } },
];
const ACTIVITY_KINDS: [string, number][] = [
  ["자료 등록과 수정", 138], ["관리자 이메일 등록", 4], ["운영자가 구성원 변경", 4], ["회사 이메일로 가입", 3],
  ["관리자 권한 적용", 3], ["운영자가 구성원 제외", 2], ["운영자가 회사 생성", 1], ["운영자가 초대 생성", 1],
];
/** 기록이 쌓인 날(11월 5일 ~ 12월 4일, 30일). 칸 번호 0 = 11월 5일 */
const DAY_COUNT = 30;
const dayLabel = (i: number) => { const d = new Date(2026, 10, 5 + i); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
/** 날마다 회사 변경 활동 수. 개발 서버 그래프처럼 위키를 올린 날(11월 24일) 하루에 몰려 있다. 합 156 = 활동 종류 합 */
const DAILY: Record<number, number> = { 19: 142, 20: 6, 22: 3, 28: 3, 29: 2 };
const ACCESS_LOG = [
  { who: "admin", at: "2026. 12. 4. 오후 2:58", where: "회사 관리" },
  { who: "cyj2406", at: "2026. 12. 4. 오후 2:05", where: "회사 위키" },
  { who: "keon", at: "2026. 12. 3. 오후 4:29", where: "회사 위키" },
  { who: "yoonseok", at: "2026. 11. 27. 오후 4:11", where: "회사 관리" },
];
const CHANGE_LOG = [
  { who: "admin", at: "2026. 12. 4. 오후 2:50", what: "회사 위키 문서 12개 수정" },
  { who: "yoonseok", at: "2026. 11. 27. 오후 4:10", what: "keon 님에게 구성원 권한 적용" },
  { who: "운영자", at: "2026. 11. 24. 오전 10:02", what: "회사 위키 문서 126개 등록" },
  { who: "운영자", at: "2026. 11. 20. 오후 3:30", what: "초대 링크 만듦" },
];

const LABEL = { ...f, fontWeight: 500, fontSize: 13, color: color.text.secondary, letterSpacing: "-0.2px" } as const;
const VALUE = { ...f, fontWeight: 500, fontSize: 14, color: color.text.primary, letterSpacing: "-0.2px" } as const;
const NOTE = { ...f, fontWeight: 400, fontSize: 13, color: color.text.secondary, letterSpacing: "-0.2px", lineHeight: 1.6, wordBreak: "keep-all" } as const;
const LINE = `1px solid ${color.surface.hover}`;

export function CompanyAdminScreen({ onOpenWiki, onManageMembers }: { onOpenWiki?: () => void; onManageMembers?: () => void }) {
  const [period, setPeriod] = useState("30");
  const [who, setWho] = useState("all");
  const [tab, setTab] = useState("usage");
  const [checkedAt, setCheckedAt] = useState("2026. 12. 4. 오후 2:58");
  const admins = MEMBERS.filter((m) => m.role === "관리자").length;
  const shown = useMemo(() => (who === "all" ? MEMBERS : MEMBERS.filter((m) => m.name === who)), [who]);
  // 기간 · 구성원 거르기 → 그래프와 숫자
  const from = Math.max(0, DAY_COUNT - Number(period));
  const series = useMemo(() => Array.from({ length: DAY_COUNT - from }, (_, k) => {
    const i = from + k;
    return who === "all" ? DAILY[i] ?? 0 : MEMBERS.find((m) => m.name === who)?.days[i] ?? 0;
  }), [from, who]);
  const changes = series.reduce((a, b) => a + b, 0);
  const peak = series.reduce<{ i: number; n: number } | null>((best, n, k) => (n && (!best || n > best.n) ? { i: from + k, n } : best), null);
  const visitors = shown.filter((m) => m.seenDay >= from).length;
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <PageContainer>
      <div className="w-full mx-auto flex flex-col gap-8" style={{ maxWidth: 960 }}>
        <div className="flex flex-col gap-4">
          <PageHeader title={COMPANY} description="관리 권한이 있는 회사의 구성원, 위키, 접근 요청을 관리해요." />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="md" onClick={onManageMembers ?? (() => showToast("구성원과 초대 관리는 준비 중이에요."))}><UserPlus size={16} strokeWidth={1.8} />구성원과 초대 관리</Button>
            <Button variant="secondary" size="md" onClick={onOpenWiki}><BookOpen size={16} strokeWidth={1.8} />회사 위키 편집</Button>
          </div>
        </div>

        {/* 운영 현황 */}
        <section className="flex flex-col gap-4">
          <SettingsSectionHead
            title="운영 현황" desc="회사 자료와 구성원의 활동을 확인해요."
            action={<Button variant="secondary" size="sm" onClick={() => { setCheckedAt("방금"); showToast("최신 현황으로 바꿨어요."); }}><RefreshCw size={14} strokeWidth={1.8} />새로 고침</Button>}
          />
          <SettingsCard className="grid grid-cols-2 md:grid-cols-4 gap-px overflow-hidden" style={{ background: color.surface.hover }}>
            <Stat label="전체 구성원" value={`${MEMBERS.length}명`} note={`소유자와 관리자 ${admins}명`} />
            <Stat label="접근 승인 대기" value="0건" note="아래에서 요청을 처리해요" />
            <Stat label="위키 문서" value="30개" note="원본 첨부 파일은 빼고 세었어요" />
            <Stat label="공유 저장 공간" value="9.6MB" note="정해진 한도가 없어요" />
          </SettingsCard>
          <div className="flex flex-wrap gap-2">
            <QuickLink onClick={() => go("company-requests")}>승인 대기 <b style={{ fontWeight: 700 }}>0건</b> 확인</QuickLink>
            <QuickLink onClick={() => go("company-members")}>구성원 권한 관리</QuickLink>
            <QuickLink onClick={() => go("company-members")}>접속 기록 없는 구성원 <b style={{ fontWeight: 700 }}>0명</b></QuickLink>
          </div>
        </section>

        {/* 활동 기록: 탭과 거르기를 한 줄 도구 막대로. 거르기는 아래 탭 내용에 모두 적용된다 */}
        <section className="flex flex-col gap-4">
          <SettingsSectionHead title="활동 기록" desc="회사 정보, 공유 자료, 위키, 구성원 관리 이력을 모아요. 기록은 2026년 11월 5일부터 쌓였어요." />
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3" style={{ borderBottom: LINE }}>
            <Tabs items={[{ value: "usage", label: "사용 현황" }, { value: "access", label: "접속 기록" }, { value: "changes", label: "변경 이력" }]} value={tab} onChange={setTab} />
            <div className="flex flex-wrap items-center gap-2 pb-2">
              <Segmented label="조회 기간" value={period} onChange={setPeriod} options={[["7", "7일"], ["30", "30일"], ["90", "90일"]]} />
              <MemberSelect value={who} onChange={setWho} />
            </div>
          </div>

          <div {...tabPanelProps(tab)} className="outline-none">
            {tab === "usage" && (
              <div className="flex flex-col gap-6">
                <SettingsCard className="overflow-hidden">
                  <div className="grid grid-cols-2" style={{ borderBottom: LINE }}>
                    <Kpi label="기간 안에 접속한 사람" value={`${visitors}명`} note={`전체 구성원 ${MEMBERS.length}명 중`} />
                    <Kpi label="회사 변경 활동" value={`${changes}건`} note={peak ? `가장 많은 날 ${dayLabel(peak.i)} ${peak.n}건` : "이 기간에는 없어요"} divider />
                  </div>
                  <div style={{ padding: "20px 20px 16px" }}>
                    <Bars series={series} from={from} />
                    {period === "90" && <p style={{ ...LABEL, fontSize: 12, marginTop: 10 }}>기록이 11월 5일부터 쌓여서 그 전 날짜는 없어요.</p>}
                  </div>
                  <p className="px-5 py-3" style={{ ...NOTE, fontSize: 12, background: color.surface.subtle, borderTop: LINE }}>날짜는 UTC 기준이에요. 개인 AI 작업량과 토큰, 비용은 아직 회사별로 모으지 않아요.</p>
                </SettingsCard>
                <div className="grid gap-6 md:grid-cols-2">
                  <div>
                    <p style={{ ...VALUE, fontWeight: 700, marginBottom: 8 }}>활동 종류 <span style={{ ...LABEL, fontWeight: 400 }}>전체 기간</span></p>
                    <SettingsCard>
                      {ACTIVITY_KINDS.map(([k, n], i) => (
                        <div key={k} className="px-4 py-2.5" style={{ borderTop: i ? LINE : undefined }}>
                          <div className="flex items-center justify-between"><span style={VALUE}>{k}</span><span style={{ ...VALUE, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{n}건</span></div>
                          <div className="mt-1.5 h-1 rounded-full overflow-hidden" style={{ background: color.surface.hover }}>
                            <div className="h-full rounded-full" style={{ width: `${Math.max(2, (n / ACTIVITY_KINDS[0][1]) * 100)}%`, background: color.brand }} />
                          </div>
                        </div>
                      ))}
                    </SettingsCard>
                  </div>
                  <div>
                    <p style={{ ...VALUE, fontWeight: 700, marginBottom: 8 }}>공유 자료 현황</p>
                    <SettingsCard>
                      <button type="button" onClick={onOpenWiki} className="w-full flex items-center justify-between px-4 h-14 text-left rounded-[16px] outline-none hover:bg-[#f8fafc] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#4f7bff]">
                        <span className="flex items-center gap-3"><BookOpen size={18} color={color.text.secondary} /><span style={VALUE}>회사 위키</span></span>
                        <span className="flex items-center gap-1" style={{ ...VALUE, color: color.text.secondary }}>138개, 9.6MB<ChevronRight size={16} /></span>
                      </button>
                    </SettingsCard>
                  </div>
                </div>
              </div>
            )}
            {tab === "access" && <LogList rows={ACCESS_LOG.filter((r) => who === "all" || r.who === who).map((r) => ({ who: r.who, at: r.at, text: `${r.where}에 접속` }))} />}
            {tab === "changes" && <LogList rows={CHANGE_LOG.filter((r) => who === "all" || r.who === who).map((r) => ({ who: r.who, at: r.at, text: r.what }))} />}
          </div>
        </section>

        {/* 구성원별 활동 */}
        <section id="company-members" className="flex flex-col gap-4 scroll-mt-6">
          <SettingsSectionHead title="구성원별 활동" desc="같은 이메일로 로그인한 계정은 한 명으로 세요. 권한과 접속, 변경 기록은 계정마다 따로 남아요." />
          <SettingsCard className="overflow-hidden">
            <div className="hidden md:grid px-4 h-11 items-center" style={{ gridTemplateColumns: "2fr 1fr 1fr 1.4fr", background: color.surface.subtle, borderBottom: LINE }}>
              {["구성원", "권한", "변경 활동", "최근 회사 접속"].map((h) => <span key={h} style={LABEL}>{h}</span>)}
            </div>
            {shown.map((m, i) => (
              <div key={m.email} className="grid grid-cols-[1fr_auto] md:grid-cols-[2fr_1fr_1fr_1.4fr] px-4 py-3.5 items-center gap-x-3 gap-y-1" style={{ borderTop: i ? LINE : undefined }}>
                <div className="min-w-0">
                  <p style={{ ...VALUE, fontWeight: 600 }}>{m.name}{m.me && <span style={{ color: color.text.secondary, fontWeight: 500 }}> (나)</span>}</p>
                  <p className="truncate" style={{ ...LABEL, marginTop: 2 }}>{m.email}</p>
                  {m.linked && <p style={{ ...LABEL, fontSize: 12, marginTop: 2 }}>연결된 계정 {m.linked}개</p>}
                </div>
                <span><Badge tone={m.role === "관리자" ? "brand" : "neutral"} >{m.role}</Badge></span>
                <span style={{ ...VALUE, fontVariantNumeric: "tabular-nums" }}>{m.changes}건</span>
                <span style={{ ...VALUE, color: color.text.secondary, fontVariantNumeric: "tabular-nums" }}>{m.lastSeen}</span>
              </div>
            ))}
          </SettingsCard>
          <p style={NOTE}>마지막으로 본 때: {checkedAt}. 승인하거나 권한을 바꾼 뒤 새로 고침하면 최신 현황이 보여요.</p>
        </section>

        {/* 외부 이메일 접근 요청 */}
        <section id="company-requests" className="flex flex-col gap-4 scroll-mt-6">
          <SettingsSectionHead title="외부 이메일 접근 요청" desc="승인하면 일반 구성원이 돼요. 승인 전에는 회사 자료를 볼 수 없어요." />
          <SettingsCard className="flex flex-col items-center text-center" style={{ padding: "36px 24px" }}>
            <span className="size-11 flex items-center justify-center" style={{ borderRadius: radius.control, background: color.surface.hover }}><Inbox size={20} color={color.text.secondary} /></span>
            <p style={{ ...VALUE, fontWeight: 600, marginTop: 12 }}>아직 들어온 요청이 없어요</p>
            <p style={{ ...NOTE, marginTop: 4 }}>회사 이메일이 아닌 사람이 접근을 요청하면 여기에 보여요.</p>
          </SettingsCard>
        </section>

        <button type="button" onClick={onOpenWiki} className="self-start inline-flex items-center gap-1 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]" style={{ ...f, fontWeight: 600, fontSize: 14, color: color.brand }}>
          회사 위키 만들기와 올리기 안내<ChevronRight size={16} />
        </button>
      </div>
    </PageContainer>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="px-5 py-5" style={{ background: color.surface.default }}>
      <p style={LABEL}>{label}</p>
      <p style={{ ...f, fontWeight: 700, fontSize: 22, color: color.text.primary, letterSpacing: "-0.6px", marginTop: 6, fontVariantNumeric: "tabular-nums" }}>{value}</p>
      <p style={{ ...LABEL, fontSize: 12, marginTop: 4 }}>{note}</p>
    </div>
  );
}

function Kpi({ label, value, note, divider }: { label: string; value: string; note: string; divider?: boolean }) {
  return (
    <div className="px-5 py-4" style={{ borderLeft: divider ? LINE : undefined }}>
      <p style={LABEL}>{label}</p>
      <p style={{ ...f, fontWeight: 700, fontSize: 22, color: color.text.primary, letterSpacing: "-0.6px", marginTop: 4, fontVariantNumeric: "tabular-nums" }}>{value}</p>
      <p style={{ ...LABEL, fontSize: 12, marginTop: 2 }}>{note}</p>
    </div>
  );
}

function QuickLink({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="h-9 px-3.5 inline-flex items-center gap-1 outline-none hover:bg-[#f1f5f9] focus-visible:ring-2 focus-visible:ring-[#4f7bff]"
      style={{ ...f, fontWeight: 500, fontSize: 13.5, color: color.text.primary, borderRadius: radius.full, boxShadow: `inset 0 0 0 1px ${color.border.default}`, background: color.surface.default }}>
      {children}<ChevronRight size={14} color={color.text.secondary} />
    </button>
  );
}

/** 고를 게 2~4개뿐인 거르기: 한눈에 보이고 한 번에 바꾸는 단추 묶음 */
function Segmented({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex p-1 gap-1" style={{ background: color.surface.hover, borderRadius: radius.control }}>
      {options.map(([v, l]) => {
        const on = v === value;
        return (
          <button key={v} type="button" role="radio" aria-checked={on} onClick={() => onChange(v)}
            className="h-8 px-3 outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]"
            style={{ ...f, fontWeight: on ? 600 : 500, fontSize: 13.5, color: on ? color.text.primary : color.text.secondary, background: on ? color.surface.default : "transparent", borderRadius: 10, boxShadow: on ? "0 1px 2px rgba(15,23,42,.08)" : undefined }}>
            {l}
          </button>
        );
      })}
    </div>
  );
}

/** 구성원 거르기. 고른 사람이 있으면 파란 테두리로 걸려 있다는 걸 보여 준다 */
function MemberSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const on = value !== "all";
  return (
    <span className="relative inline-flex">
      <Users size={15} color={on ? color.brand : color.text.secondary} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
      <select aria-label="구성원" value={value} onChange={(e) => onChange(e.target.value)}
        className="appearance-none h-10 pl-9 pr-9 outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-[#4f7bff]"
        style={{ ...f, fontWeight: 500, fontSize: 13.5, color: on ? color.brand : color.text.primary, background: on ? color.surface.accent : color.surface.default, borderRadius: radius.control, boxShadow: `inset 0 0 0 1px ${on ? color.brand : color.border.default}` }}>
        <option value="all">전체 구성원</option>
        {MEMBERS.map((m) => <option key={m.name} value={m.name}>{m.me ? `${m.name} (나)` : m.name}</option>)}
      </select>
      <ChevronDown size={16} color={on ? color.brand : color.text.secondary} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
    </span>
  );
}

/** 날마다 막대. 올리거나 누르면 그날 날짜와 건수가 뜨고, 가장 많은 날에는 숫자를 늘 붙인다. 아래에 처음 · 가운데 · 끝 날짜 */
function Bars({ series, from }: { series: number[]; from: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...series, 1);
  const peakK = series.indexOf(Math.max(...series));
  const mid = Math.floor((series.length - 1) / 2);
  return (
    <div>
      <div className="relative flex items-end gap-[3px] h-40 pt-6" onMouseLeave={() => setHover(null)}
        role="img" aria-label={`${dayLabel(from)}부터 ${dayLabel(from + series.length - 1)}까지 날마다 회사 변경 활동, 가장 많은 날 ${max}건`}>
        {!series.some(Boolean) && <span className="absolute inset-0 flex items-center justify-center" style={{ ...LABEL }}>이 기간에 변경한 기록이 없어요</span>}
        {series.map((n, k) => {
          const h = n ? Math.max(6, (n / max) * 100) : 0;
          const active = hover === k;
          return (
            <div key={k} className="relative flex-1 h-full flex items-end cursor-default" onMouseEnter={() => setHover(k)} onClick={() => setHover(k)}>
              <span className="absolute inset-x-0 bottom-0 top-0 rounded-[4px]" style={{ background: active ? color.surface.subtle : "transparent" }} />
              <span className="relative w-full rounded-t-[3px]" style={{ height: n ? `${h}%` : 2, background: n ? (active || hover === null ? color.brand : "#a9c0ff") : color.border.default }} />
              {k === peakK && n > 0 && hover === null && (
                <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap" style={{ ...LABEL, fontSize: 12, fontWeight: 700, color: color.text.primary, bottom: `calc(${h}% + 4px)` }}>{n}건</span>
              )}
              {active && (
                <span className="absolute left-1/2 -translate-x-1/2 z-10 whitespace-nowrap px-2.5 py-1.5 rounded-lg pointer-events-none"
                  style={{ ...f, fontSize: 12, fontWeight: 600, color: "#fff", background: color.text.primary, bottom: `calc(${n ? h : 0}% + 8px)` }}>
                  {dayLabel(from + k)} <span style={{ fontWeight: 700 }}>{n}건</span>
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex justify-between mt-2" style={{ ...LABEL, fontSize: 12, fontVariantNumeric: "tabular-nums" }}>
        <span>{dayLabel(from)}</span>{series.length > 2 && <span>{dayLabel(from + mid)}</span>}<span>{dayLabel(from + series.length - 1)}</span>
      </div>
    </div>
  );
}

function LogList({ rows }: { rows: { who: string; at: string; text: string }[] }) {
  if (!rows.length) return <p style={{ ...NOTE, padding: "24px 0" }}>이 기간에 남은 기록이 없어요.</p>;
  return (
    <SettingsCard>
      {rows.map((r, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3.5" style={{ borderTop: i ? LINE : undefined }}>
          <span className="size-8 shrink-0 rounded-full flex items-center justify-center" style={{ ...f, fontWeight: 700, fontSize: 13, color: color.brand, background: color.surface.accent }}>{r.who.slice(0, 1).toUpperCase()}</span>
          <div className="flex-1 min-w-0">
            <p style={VALUE}><b style={{ fontWeight: 600 }}>{r.who}</b> {r.text}</p>
          </div>
          <span className="shrink-0" style={{ ...LABEL, fontVariantNumeric: "tabular-nums" }}>{r.at}</span>
        </div>
      ))}
    </SettingsCard>
  );
}

export default CompanyAdminScreen;
