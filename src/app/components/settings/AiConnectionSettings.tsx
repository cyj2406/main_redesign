import { useEffect, useRef, useState } from "react";
import { ChevronDown, FlaskConical, MoreHorizontal } from "lucide-react";

import { Badge } from "@/app/components/common/Badge";
import { Button } from "@/app/components/common/Button";
import { showToast } from "@/app/components/common/Toast";
import { IconTooltip } from "@/app/components/viewer/IconTooltip";
import {
  AGENT_NAME, AGENT_SHORT, CLAUDE_MODELS, CODEX_MODELS, STATUS_DOT, USAGE_RESET, activeChatAgent, setUsageLeft, usageLow, agentStatus, setAgentStatus, updateAiConnection, useAiConnection,
  type AgentId, type AgentStatus, type ChatOwner,
} from "@/app/state/aiConnection";
import { color, f, shadow } from "@/app/styleTokens";
import { SettingsCard, SettingsGroupLabel, SettingsRadioList, SettingsSectionHead } from "./SettingsKit";

/**
 * 설정 › AI 연결(2026-11-27 2차, 사용자 "잘 못하는 사람들도 쉽게, 필요 없는 정보는 생략").
 * 처음 보는 사람이 알아야 하는 것만 위에 둔다:
 *   ① 지금 AI를 쓸 수 있는지(섹션 설명 한 줄)  ② 어떤 AI가 연결돼 있는지(한 줄씩, 버튼 하나)  ③ 채팅을 누가 맡을지(둘 다 연결됐을 때만)
 * 모델 고르기만 "고급 설정"으로 접는다(기본 닫힘). 잘 몰라도 그대로 두면 되는 값이라서.
 * 앱 정보(버전, 업데이트 확인, 로그 폴더)는 AI 연결과 상관이 없어 설정 맨 아래 "앱 정보" 탭으로 옮겼다(2026-12-04, AppInfoSettings).
 * 경우의 수(2026-12-04): AI마다 8가지 상태(AgentStatus)와 "하나도 안 됨" 안내. 위의 시안용 상태 미리보기로 하나씩 볼 수 있다.
 * 뺀 것: "할 수 있는 일" 칩, 로그 경로와 chat-failures.jsonl 설명, 긴 이어받기 설명. 다른 계정으로 로그인 · 로그아웃은 ⋯ 메뉴로.
 */

/** 연결됐을 때 이름 아래 한 줄. 둘 중 무엇을 고를지 알려 주는 유일한 정보라 남긴다 */
const AGENT_SUB: Record<AgentId, string> = { codex: "글과 이미지를 만들어요", claude: "글을 써요" };

export function AiConnectionSettings() {
  const s = useAiConnection();
  const [checking, setChecking] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const active = activeChatAgent(s);
  const both = s.connected.codex && s.connected.claude;
  const none = !s.connected.codex && !s.connected.claude;

  // 다시 확인: 두 줄 모두 "확인 중"으로 바꿨다가 원래 상태로 되돌린다(시안). 실제 앱은 확인 결과로 바뀐다
  const recheck = () => {
    const before = { codex: agentStatus(s, "codex"), claude: agentStatus(s, "claude") };
    setChecking(true);
    AGENTS.forEach((a) => setAgentStatus(a, "checking"));
    window.setTimeout(() => {
      AGENTS.forEach((a) => setAgentStatus(a, before[a] === "checking" ? "connected" : before[a]));
      setChecking(false);
      showToast("연결 상태를 다시 확인했어요.");
    }, 900);
  };

  return (
    <div className="flex flex-col gap-8" style={f}>
      <StatePreview />

      {/* ① 제목 + 지금 상태 한 줄(2026-11-27 3차, 사용자 "초록 카드가 AI 디자인 같다"):
          색 채운 상태 카드를 없애고 다른 설정 섹션과 같은 머리(제목 · 설명 · 오른쪽 버튼)에 상태를 한 줄로.
          Linear · Vercel 설정처럼 상태는 작은 점 + 글자만. 연결됨 색은 아래 줄의 StatusPill이 맡는다 */}
      <SettingsSectionHead
        title="AI 연결"
        desc={active
          ? `이 컴퓨터에 로그인된 AI 구독으로 작업해요. 지금 채팅은 ${AGENT_NAME[active]}가 맡고 있어요.`
          : "AI를 하나 연결해야 작업할 수 있어요. 글과 이미지를 모두 만드는 Codex부터 연결해 보세요."}
        action={<Button variant="secondary" size="sm" onClick={recheck} loading={checking}>다시 확인</Button>}
      />

      {/* ② 연결한 AI. 하나도 안 됐으면 위에 안내 한 줄 + Codex에 추천 배지(글과 이미지를 다 만들어서) */}
      <div className="flex flex-col gap-2.5">
        <SettingsGroupLabel>이 컴퓨터의 AI</SettingsGroupLabel>
        <SettingsCard>
          {AGENTS.map((id, i) => <AgentRow key={id} id={id} divider={i > 0} />)}
        </SettingsCard>
      </div>

      {/* ③ 채팅을 맡길 AI: 둘 다 있을 때만 고를 게 있다 */}
      {both && (
        <div className="flex flex-col gap-2.5">
          <SettingsGroupLabel>채팅과 문서 작업은 누가 할까요?</SettingsGroupLabel>
          <SettingsRadioList
            label="채팅과 문서 작업을 맡길 AI"
            value={s.chatOwner}
            onChange={(v) => updateAiConnection({ chatOwner: v as ChatOwner })}
            options={[
              { id: "auto", label: "알아서", desc: "하나가 막히면 다른 쪽이 이어서 해요.", badge: <Badge tone="brand">추천</Badge> },
              { id: "codex", label: "Codex" },
              { id: "claude", label: "Claude Code", desc: "이미지는 Codex가 만들어요." },
            ]}
          />
        </div>
      )}

      {/* ④ 고급 설정(접힘). 연결된 AI가 없으면 고를 모델도 없어 숨긴다 */}
      {!none && (
        <div className="flex flex-col gap-4">
          <button
            type="button" onClick={() => setAdvanced((v) => !v)} aria-expanded={advanced}
            className="self-start h-9 -ml-2 px-2 rounded-lg inline-flex items-center gap-1 outline-none hover:bg-[#f1f5f9] focus-visible:ring-2 focus-visible:ring-[#4f7bff]"
            style={{ fontSize: 14, fontWeight: 600, color: "#334155" }}
          >
            고급 설정
            <ChevronDown size={16} strokeWidth={2} style={{ transform: advanced ? "rotate(180deg)" : undefined, transition: "transform 150ms" }} />
            {!advanced && <span style={{ fontSize: 13, fontWeight: 400, color: color.text.secondary, marginLeft: 4 }}>모델 고르기</span>}
          </button>
          {advanced && <Advanced />}
        </div>
      )}
    </div>
  );
}

const AGENTS: AgentId[] = ["codex", "claude"];

/* 로그인 흐름(시안): 로그인 중 → 1.8초 뒤 연결됨. [취소]하면 누르기 전 상태로 */
const loginTimers: Partial<Record<AgentId, number>> = {};
const beforeLogin: Partial<Record<AgentId, AgentStatus>> = {};
function startLogin(a: AgentId, from: AgentStatus) {
  beforeLogin[a] = from === "loggingIn" ? "loggedOut" : from;
  setAgentStatus(a, "loggingIn");
  window.clearTimeout(loginTimers[a]);
  loginTimers[a] = window.setTimeout(() => { setAgentStatus(a, "connected"); showToast(`${AGENT_NAME[a]}에 연결했어요.`); }, 1800);
}
function cancelLogin(a: AgentId) {
  window.clearTimeout(loginTimers[a]);
  setAgentStatus(a, beforeLogin[a] ?? "loggedOut");
}
function retry(a: AgentId) {
  setAgentStatus(a, "checking");
  window.setTimeout(() => { setAgentStatus(a, "connected"); showToast(`${AGENT_NAME[a]}에 다시 연결했어요.`); }, 900);
}

/**
 * 상태마다 이름 아래 한 줄(명세 상태표와 같은 내용). 색 알약 대신 작은 점 하나와 회색 글자(2026-12-04, 사용자 "AI 디자인 같지 않게").
 * 연결됨은 text 없이 그 AI가 하는 일(AGENT_SUB)을 보여 준다.
 * 로그인 풀림, 사용량 다 씀 문구는 AI 패널 입력창의 끊김 알림(lostText)과 맞춘다.
 */
const ROW: Record<AgentStatus, string | undefined> = {
  notInstalled: "이 컴퓨터에 설치되어 있지 않아요",
  loggedOut: "로그인하면 바로 쓸 수 있어요",
  loggingIn: "브라우저에서 로그인을 마쳐 주세요",
  checking: "연결 상태를 확인하고 있어요",
  connected: undefined,
  expired: "로그인이 풀렸어요",
  limit: "사용량을 다 썼어요",
  error: "응답이 없어요. 계속 안 되면 로그를 보내 주세요",
};

/** AI 한 줄: 아이콘 · 이름 · 한 줄 설명 / 상태 표시 + 그 상태에서 할 일 버튼 */
function AgentRow({ id, divider }: { id: AgentId; divider: boolean }) {
  const s = useAiConnection();
  const st = agentStatus(s, id);
  const name = AGENT_NAME[id];
  // 연결됨인데 구독 사용량이 얼마 안 남았으면 주황 점과 남은 양, 다시 채워지는 시각(2026-12-04)
  const low = usageLow(s, id);
  const text = st === "limit" ? `${ROW.limit}. ${USAGE_RESET[id]}에 다시 채워져요`
    : low !== null ? `사용량이 ${low}% 남았어요. ${USAGE_RESET[id]}에 다시 채워져요` : ROW[st];
  const dot = low !== null ? STATUS_DOT.limit : STATUS_DOT[st];
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const down = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [menu]);

  const action = (() => {
    switch (st) {
      case "notInstalled":
        return <Button variant="dark" size="sm" onClick={() => showToast(`${name} 설치 안내를 열었어요. 설치가 끝나면 다시 확인을 눌러 주세요.`)}>설치하기</Button>;
      case "loggedOut":
        return <Button variant="dark" size="sm" onClick={() => startLogin(id, st)}>로그인</Button>;
      case "loggingIn":
        return <Button variant="secondary" size="sm" onClick={() => cancelLogin(id)}>취소</Button>;
      case "expired":
        return <Button variant="dark" size="sm" onClick={() => startLogin(id, st)}>다시 로그인</Button>;
      case "limit":
        return <Button variant="secondary" size="sm" onClick={() => startLogin(id, st)}>다른 계정으로 로그인</Button>;
      case "error":
        return (
          <>
            <Button variant="secondary" size="sm" onClick={() => showToast("로그 폴더는 데스크톱 앱에서 열 수 있어요.")}>로그 보기</Button>
            <Button variant="dark" size="sm" onClick={() => retry(id)}>다시 시도</Button>
          </>
        );
      case "connected":
        return (
          <>
            <IconTooltip label="계정 관리">
              <button
                type="button" aria-label={`${name} 계정 관리`} aria-expanded={menu} onClick={() => setMenu((v) => !v)}
                className="size-9 rounded-lg flex items-center justify-center outline-none hover:bg-[#f1f5f9] focus-visible:ring-2 focus-visible:ring-[#4f7bff]"
              >
                <MoreHorizontal size={18} color="#475569" />
              </button>
            </IconTooltip>
            {menu && (
              <div role="menu" className="absolute right-0 top-11 z-20 bg-white rounded-xl py-1 w-[220px]" style={{ boxShadow: shadow.popover, border: `1px solid ${color.border.default}` }}>
                <button role="menuitem" type="button" className="w-full flex items-center px-3 h-10 text-left hover:bg-[#f8fafc] outline-none focus-visible:bg-[#f1f5f9]"
                  onClick={() => { setMenu(false); startLogin(id, "connected"); }}>
                  <span style={{ fontSize: 14, color: color.text.primary }}>다른 계정으로 로그인</span>
                </button>
                <button role="menuitem" type="button" className="w-full flex items-center px-3 h-10 text-left hover:bg-[#fef2f2] outline-none focus-visible:bg-[#fef2f2]"
                  onClick={() => { setMenu(false); setAgentStatus(id, "loggedOut"); showToast(`${name}에서 로그아웃했어요.`, "success", { label: "되돌리기", onClick: () => setAgentStatus(id, "connected") }); }}>
                  <span style={{ fontSize: 14, color: "#dc2626" }}>로그아웃</span>
                </button>
                <p style={{ fontSize: 12, color: color.text.secondary, padding: "6px 12px 8px", lineHeight: 1.5, borderTop: `1px solid ${color.surface.hover}`, marginTop: 4 }}>
                  구독 한도가 찼다면 다른 계정으로 로그인해 보세요.
                </p>
              </div>
            )}
          </>
        );
      default:
        return null;
    }
  })();

  return (
    <div className="flex items-center gap-4 px-4 py-3" style={{ borderTop: divider ? `1px solid ${color.surface.hover}` : undefined }}>
      <div className="min-w-0 flex-1">
        <p style={{ fontSize: 14, fontWeight: 600, color: color.text.primary, letterSpacing: "-0.2px" }}>{name}</p>
        <p className="flex items-center gap-1.5" style={{ fontSize: 13, color: color.text.secondary, marginTop: 2, wordBreak: "keep-all" }}>
          <span className={`size-1.5 rounded-full shrink-0${dot.pulse ? " animate-pulse" : ""}`} style={{ background: dot.dot }} aria-hidden />
          {text ?? `연결됨, ${AGENT_SUB[id]}`}
        </p>
      </div>
      <div ref={ref} className="relative flex items-center gap-1.5 shrink-0">{action}</div>
    </div>
  );
}

/**
 * 상태 미리보기(시안 전용, 실제 서비스에는 없다). 개발자가 AI마다 8가지 상태를 골라 모양과 문구를 확인한다.
 * 명세 페이지의 상태표와 같은 이름. 고른 값은 실제 연결 상태 저장소를 바꾸므로 AI 패널 입력창에도 그대로 보인다.
 */
const STATUS_LABEL: Record<AgentStatus, string> = {
  notInstalled: "설치 안 됨", loggedOut: "로그인 필요", loggingIn: "로그인 중", checking: "확인 중",
  connected: "연결됨", expired: "로그인 풀림", limit: "사용량 다 씀", error: "연결 실패",
};
function StatePreview() {
  const s = useAiConnection();
  const sel = (a: AgentId) => (
    <label className="flex items-center gap-2" style={{ fontSize: 13, color: color.text.secondary }}>
      {AGENT_SHORT[a]}
      <select value={agentStatus(s, a)} onChange={(e) => setAgentStatus(a, e.target.value as AgentStatus)}
        className="h-8 rounded-lg px-2 bg-white outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]"
        style={{ fontSize: 13, color: color.text.primary, border: `1px solid ${color.border.default}` }}>
        {(Object.keys(STATUS_LABEL) as AgentStatus[]).map((k) => <option key={k} value={k}>{STATUS_LABEL[k]}</option>)}
      </select>
      <select aria-label={`${AGENT_SHORT[a]} 남은 사용량`} value={s.usageLeft?.[a] ?? ""} onChange={(e) => setUsageLeft(a, e.target.value === "" ? undefined : Number(e.target.value))}
        className="h-8 rounded-lg px-2 bg-white outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]"
        style={{ fontSize: 13, color: color.text.primary, border: `1px solid ${color.border.default}` }}>
        <option value="">사용량 넉넉함</option><option value="10">사용량 10% 남음</option>
      </select>
    </label>
  );
  const preset = (label: string, c: AgentStatus, cl: AgentStatus) => (
    <button type="button" onClick={() => { setAgentStatus("codex", c); setAgentStatus("claude", cl); }}
      className="h-8 px-2.5 rounded-lg outline-none hover:bg-white focus-visible:ring-2 focus-visible:ring-[#4f7bff]"
      style={{ fontSize: 13, fontWeight: 600, color: "#475569" }}>{label}</button>
  );
  return (
    <div className="rounded-xl px-3.5 py-3 flex flex-col gap-2.5" style={{ border: `1px dashed #cbd5e1`, background: color.surface.subtle }}>
      <p className="flex items-center gap-1.5" style={{ fontSize: 12.5, fontWeight: 700, color: "#475569" }}>
        <FlaskConical size={14} aria-hidden />시안 확인용 상태 미리보기
        <span style={{ fontWeight: 400, color: color.text.secondary }}>실제 서비스에는 나오지 않아요</span>
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {sel("codex")}{sel("claude")}
        <span className="flex items-center">
          {preset("둘 다 연결", "connected", "connected")}
          {preset("하나만", "connected", "loggedOut")}
          {preset("하나도 안 됨", "loggedOut", "notInstalled")}
        </span>
      </div>
    </div>
  );
}

/** 고급 설정: 모델. 잘 몰라도 그대로 두면 된다 */
function Advanced() {
  const s = useAiConnection();
  const [showLegacy, setShowLegacy] = useState(false);
  const recommended = <Badge tone="brand">추천</Badge>;
  const codexOptions = CODEX_MODELS.filter((m) => !m.legacy || showLegacy || m.id === s.codexModel);

  return (
    <div className="flex flex-col gap-7">
      <p className="rounded-xl px-3.5 py-2.5" style={{ fontSize: 13, color: "#334155", background: color.surface.subtle, lineHeight: 1.55 }}>
        잘 모르겠으면 그대로 두세요. 바꾸면 다음 요청부터 적용돼요.
      </p>

      {s.connected.codex && (
        <div className="flex flex-col gap-2.5">
          <SettingsGroupLabel>Codex 모델</SettingsGroupLabel>
          <SettingsRadioList
            label="Codex 모델" value={s.codexModel} onChange={(v) => updateAiConnection({ codexModel: v })}
            options={codexOptions.map((m) => ({ id: m.id, label: m.label, desc: m.desc, badge: m.recommended ? recommended : undefined }))}
          />
          <button type="button" onClick={() => setShowLegacy((v) => !v)} aria-expanded={showLegacy}
            className="self-start rounded-md px-1 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#4f7bff]"
            style={{ fontSize: 13, fontWeight: 600, color: color.text.secondary }}>
            {showLegacy ? "이전 모델 접기" : "이전 모델도 보기"}
          </button>
        </div>
      )}

      {s.connected.claude && (
        <div className="flex flex-col gap-2.5">
          <SettingsGroupLabel>Claude 모델</SettingsGroupLabel>
          <SettingsRadioList
            label="Claude 모델" value={s.claudeModel} onChange={(v) => updateAiConnection({ claudeModel: v })}
            options={CLAUDE_MODELS.map((m) => ({ id: m.id, label: m.label, desc: m.desc, badge: m.recommended ? recommended : undefined }))}
          />
        </div>
      )}

    </div>
  );
}

