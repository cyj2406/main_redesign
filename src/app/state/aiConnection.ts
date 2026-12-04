import { useSyncExternalStore } from "react";

/**
 * 설정 › AI 연결(2026-11-27, 딸깍 데스크톱 설정 내용 반영).
 * 이 컴퓨터에 설치된 AI 구독 프로그램(Codex CLI, Claude Code) 연결 상태 · 채팅을 맡길 AI · 각 모델.
 * 서버가 없어 연결 상태는 예시 값이고, 고른 값만 localStorage 에 남긴다.
 */
export type AgentId = "codex" | "claude";
export type ChatOwner = "auto" | AgentId;

/** short: 입력창 모델 메뉴에 쓰는 한 줄 설명(설정은 desc 전체) */
export interface ModelOption { id: string; label: string; desc: string; short?: string; recommended?: boolean; legacy?: boolean }

/** 모델 이름은 대시 없이 띄어 쓴다(화면 문구 대시 금지 규칙) */
export const CODEX_MODELS: ModelOption[] = [
  { id: "gpt-6.1-terra", label: "GPT 6.1 Terra", desc: "속도와 품질의 중간이에요. 단순한 문서 작업에 알맞아요.", short: "속도와 품질의 중간" },
  { id: "gpt-6.1-sol", label: "GPT 6.1 Sol", desc: "문서 작성과 채팅 등 대부분의 작업에 알맞아요.", short: "대부분의 작업에 알맞아요", recommended: true },
  { id: "gpt-6-astra", label: "GPT 6 Astra", desc: "가장 똑똑해요. 어렵고 긴 작업에 쓰세요. 답이 느리고 구독 한도가 빨리 줄어요.", short: "가장 똑똑하지만 한도가 빨리 줄어요" },
  { id: "gpt-6-luna", label: "GPT 6 Luna", desc: "가장 빨라요. 짧은 질문과 간단한 수정에 쓰세요. 복잡한 문서는 품질이 떨어질 수 있어요.", short: "가장 빨라요. 짧은 질문에 알맞아요" },
  { id: "gpt-5.5-terra", label: "GPT 5.5 Terra", desc: "이전 세대 모델이에요.", legacy: true },
  { id: "gpt-5.5-sol", label: "GPT 5.5 Sol", desc: "이전 세대 모델이에요.", legacy: true },
  { id: "gpt-5-astra", label: "GPT 5 Astra", desc: "이전 세대 모델이에요.", legacy: true },
  { id: "gpt-5-luna", label: "GPT 5 Luna", desc: "이전 세대 모델이에요.", legacy: true },
];

export const CLAUDE_MODELS: ModelOption[] = [
  { id: "default", label: "구독 기본 모델", desc: "Claude Code가 구독에 맞춰 고르는 모델이에요. 잘 모르겠으면 그대로 두세요.", short: "구독에 맞춰 알아서 골라요", recommended: true },
  { id: "sonnet", label: "Claude Sonnet", desc: "문서 작성과 채팅 등 대부분의 작업에 알맞아요. 빠르고 한도가 천천히 줄어요.", short: "대부분의 작업에 알맞아요" },
  { id: "opus", label: "Claude Opus", desc: "더 똑똑해요. 어렵고 긴 작업에 쓰세요. 구독 한도가 빨리 줄어요.", short: "어렵고 긴 작업에 알맞아요" },
  { id: "fable", label: "Claude Fable", desc: "가장 똑똑해요. 구독에 따라 쓸 수 없을 수 있고, 한도가 가장 빨리 줄어요.", short: "가장 똑똑해요. 구독에 따라 못 쓸 수 있어요" },
  { id: "haiku", label: "Claude Haiku", desc: "가장 빨라요. 짧은 질문과 간단한 수정에 쓰세요.", short: "가장 빨라요" },
];

export const AGENT_NAME: Record<AgentId, string> = { codex: "Codex CLI", claude: "Claude Code" };

/** 연결이 왜 끊겼는지(2026-12-04). 없으면 사용자가 로그아웃한 것. 다시 연결하면 지운다 */
export type LostReason = "expired" | "limit";

/**
 * AI 한 줄의 상태(2026-12-04, 설정 › AI 연결 경우의 수). 개발 명세의 상태표와 같은 이름을 쓴다.
 *   notInstalled 설치 안 됨 · loggedOut 로그인 필요 · loggingIn 로그인 중 · checking 확인 중 · connected 연결됨
 *   expired 로그인 풀림 · limit 사용량 다 씀 · error 연결 실패
 * connected 와 lostReason 으로 알 수 없는 것(설치 안 됨, 로그인 중, 확인 중, 연결 실패)만 phase 에 따로 둔다.
 */
export type AgentStatus = "notInstalled" | "loggedOut" | "loggingIn" | "checking" | "connected" | "expired" | "limit" | "error";
export type AgentPhase = "notInstalled" | "loggingIn" | "checking" | "error";

export interface AiConnectionState {
  connected: Record<AgentId, boolean>;
  lostReason?: Partial<Record<AgentId, LostReason>>;
  phase?: Partial<Record<AgentId, AgentPhase>>;
  /** 구독 남은 사용량(%). 없으면 넉넉함. 연결된 채로 줄어드는 값이라 상태(AgentStatus)와 따로 둔다(2026-12-04) */
  usageLeft?: Partial<Record<AgentId, number>>;
  chatOwner: ChatOwner;
  codexModel: string;
  claudeModel: string;
}

const KEY = "ddalkkak.aiConnection.v1";
const DEFAULT: AiConnectionState = { connected: { codex: true, claude: true }, chatOwner: "codex", codexModel: "gpt-6-luna", claudeModel: "sonnet" };

function load(): AiConnectionState {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return { ...DEFAULT, ...JSON.parse(raw) };
  } catch { /* 저장소를 못 읽는 환경: 기본값 */ }
  return DEFAULT;
}

let state: AiConnectionState = typeof window === "undefined" ? DEFAULT : load();
const listeners = new Set<() => void>();

export function updateAiConnection(patch: Partial<AiConnectionState>) {
  state = { ...state, ...patch };
  // 다시 연결된 쪽은 끊긴 이유를 지운다
  if (patch.connected && state.lostReason) {
    const lr = { ...state.lostReason };
    (Object.keys(lr) as AgentId[]).forEach((a) => { if (state.connected[a]) delete lr[a]; });
    const ph = { ...state.phase };
    (Object.keys(ph) as AgentId[]).forEach((a) => { if (state.connected[a] && ph[a] !== "checking") delete ph[a]; });
    state = { ...state, lostReason: lr, phase: ph };
  }
  try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 저장 불가: 이번 세션만 */ }
  listeners.forEach((l) => l());
}

export function useAiConnection() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => state,
    () => state,
  );
}

/** 지금 채팅을 실제로 맡고 있는 쪽. 자동이면 Codex가 먼저, 고른 쪽이 끊겼으면 다른 쪽 */
export function activeChatAgent(s: AiConnectionState): AgentId | null {
  const first: AgentId = s.chatOwner === "claude" ? "claude" : "codex";
  const other: AgentId = first === "codex" ? "claude" : "codex";
  if (s.connected[first]) return first;
  if (s.connected[other]) return other;
  return null;
}

export function modelLabel(list: ModelOption[], id: string) {
  return list.find((m) => m.id === id)?.label ?? id;
}

/**
 * 딸깍 AI 패널 입력창의 모델 버튼(2026-11-27). 예전 "딸깍 AI 높음·보통·낮음 + 내 키" 대신 설정 › AI 연결과 같은 목록을 쓴다.
 * id 형식: "codex:gpt-6-luna" · "claude:sonnet". 새 대화는 설정에서 채팅을 맡은 AI와 그 모델로 시작하고,
 * 대화에서 바꾼 건 그 대화에만 쓴다(설정 값은 그대로).
 */
export type PanelModelId = string;

export const panelModelId = (agent: AgentId, model: string): PanelModelId => `${agent}:${model}`;
export const panelAgentOf = (id: PanelModelId): AgentId | null => (id.startsWith("codex:") ? "codex" : id.startsWith("claude:") ? "claude" : null);
export const isConnectionModel = (id: string | undefined) => !!id && panelAgentOf(id) !== null;

/** 설정 기준 기본값. 연결된 AI가 없으면 null */
export function panelDefault(s: AiConnectionState): PanelModelId | null {
  const a = activeChatAgent(s);
  if (!a) return null;
  return panelModelId(a, a === "codex" ? s.codexModel : s.claudeModel);
}

/** 고른 모델의 AI가 끊겼으면 기본값으로 */
export function validPanelModel(id: PanelModelId | null, s: AiConnectionState): PanelModelId | null {
  const a = id ? panelAgentOf(id) : null;
  return a && s.connected[a] ? id : panelDefault(s);
}

/** 버튼(short)과 결과 줄에 쓰는 이름. short는 "Sonnet"처럼 앞의 "Claude"를 뗀다 */
export function panelModelLabel(id: PanelModelId, short = false): string {
  const a = panelAgentOf(id);
  if (!a) return id;
  const m = id.slice(id.indexOf(":") + 1);
  if (a === "codex") return modelLabel(CODEX_MODELS, m);
  if (m === "default") return short ? "Claude 기본" : "Claude 구독 기본 모델";
  const label = modelLabel(CLAUDE_MODELS, m);
  return short ? label.replace(/^Claude /, "") : label;
}

/** 사람이 읽는 끊긴 이유. 칩 툴팁, 모델 메뉴, 작업 중 멈춤 안내가 같이 쓴다 */
export function lostText(s: AiConnectionState, a: AgentId): string {
  const st = agentStatus(s, a);
  return st === "expired" ? "로그인이 풀렸어요"
    : st === "limit" ? `사용량을 다 썼어요. ${USAGE_RESET[a]}에 다시 채워져요`
    : st === "notInstalled" ? "설치가 필요해요"
    : st === "loggingIn" ? "로그인하는 중이에요"
    : st === "error" ? "응답이 없어요"
    : st === "checking" ? "연결을 확인하고 있어요"
    : "로그인이 필요해요";
}

/**
 * 상태 점 색(2026-12-04). 설정 › AI 연결 줄과 AI 패널 모델 메뉴가 같이 쓴다.
 * 초록 연결됨, 회색 깜빡임 진행 중, 연한 회색 아직 안 함, 주황 사람이 풀 수 있음, 빨강 원인 모름.
 */
export const STATUS_DOT: Record<AgentStatus, { dot: string; pulse?: boolean }> = {
  notInstalled: { dot: "#cbd5e1" }, loggedOut: { dot: "#cbd5e1" },
  loggingIn: { dot: "#94a3b8", pulse: true }, checking: { dot: "#94a3b8", pulse: true },
  connected: { dot: "#22c55e" }, expired: { dot: "#f59e0b" }, limit: { dot: "#f59e0b" }, error: { dot: "#ef4444" },
};

/** 모델 메뉴의 끊긴 AI 줄 오른쪽 글자. 없으면 누를 수 없는 줄(진행 중) */
export const STATUS_ACTION: Record<AgentStatus, string | null> = {
  notInstalled: "설치하기", loggedOut: "로그인", loggingIn: null, checking: null,
  connected: null, expired: "다시 로그인", limit: "다른 계정으로", error: "다시 시도",
};

/** 지금 한 AI의 상태. phase 가 있으면 그것, 아니면 연결 여부와 끊긴 이유로 정한다 */
export function agentStatus(s: AiConnectionState, a: AgentId): AgentStatus {
  const ph = s.phase?.[a];
  if (ph) return ph;
  if (s.connected[a]) return "connected";
  return s.lostReason?.[a] ?? "loggedOut";
}

/** 한 AI를 어떤 상태로 바꾼다. 설정의 버튼과 시안용 상태 미리보기가 같이 쓴다 */
/**
 * 구독 사용량(2026-12-04). Codex, Claude 구독은 몇 시간 단위로 사용량이 다시 채워진다.
 * 시안은 다시 채워지는 시각을 예시 값으로 둔다. 실제로는 각 CLI가 알려 주는 시각을 쓴다.
 */
export const USAGE_RESET: Record<AgentId, string> = { codex: "오후 3시", claude: "오후 5시" };
/** 이 아래로 남으면 "곧 다 써요"를 알린다 */
export const USAGE_LOW = 20;
export function usageLow(s: AiConnectionState, a: AgentId): number | null {
  const n = s.usageLeft?.[a];
  return s.connected[a] && n !== undefined && n <= USAGE_LOW ? n : null;
}
export function setUsageLeft(a: AgentId, n: number | undefined) {
  const usageLeft = { ...state.usageLeft };
  if (n === undefined) delete usageLeft[a]; else usageLeft[a] = n;
  state = { ...state, usageLeft };
  try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 저장 불가: 이번 세션만 */ }
  listeners.forEach((l) => l());
}

export function setAgentStatus(a: AgentId, st: AgentStatus) {
  const connected = { ...state.connected, [a]: st === "connected" || st === "checking" };
  const lostReason = { ...state.lostReason };
  delete lostReason[a];
  if (st === "expired" || st === "limit") lostReason[a] = st;
  const phase = { ...state.phase };
  delete phase[a];
  if (st === "notInstalled" || st === "loggingIn" || st === "checking" || st === "error") phase[a] = st;
  state = { ...state, connected, lostReason, phase };
  try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 저장 불가: 이번 세션만 */ }
  listeners.forEach((l) => l());
}

/** 짧은 AI 이름: 안내 문장 안에서 쓴다 */
export const AGENT_SHORT: Record<AgentId, string> = { codex: "Codex", claude: "Claude" };

/**
 * 끊김 미리 보기(시안 확인용, 화면에는 버튼이 없다). 브라우저 콘솔에서
 *   __ddalkkakAi.lose("codex", "expired")   // 로그인 만료
 *   __ddalkkakAi.lose("claude", "limit")    // 구독 한도
 *   __ddalkkakAi.reset()                    // 둘 다 다시 연결
 * 작업 중에 부르면 "작업 중 끊김" 안내를 볼 수 있다.
 */
if (typeof window !== "undefined") {
  (window as unknown as { __ddalkkakAi: unknown }).__ddalkkakAi = {
    lose: (a: AgentId, reason?: LostReason) => updateAiConnection({ connected: { ...state.connected, [a]: false }, lostReason: { ...state.lostReason, ...(reason ? { [a]: reason } : {}) } }),
    reset: () => updateAiConnection({ connected: { codex: true, claude: true }, lostReason: {}, phase: {}, usageLeft: {} }),
    /** __ddalkkakAi.usage("codex", 10) 처럼 남은 사용량(%)을 바꾼다. undefined면 넉넉함 */
    usage: (a: AgentId, n?: number) => setUsageLeft(a, n),
    /** __ddalkkakAi.set("codex", "limit") 처럼 한 AI 상태를 바로 바꾼다(시안 확인용) */
    set: (a: AgentId, st: AgentStatus) => setAgentStatus(a, st),
    /** __ddalkkakAi.credit(0) 처럼 딸깍 크레딧 잔액을 바꾼다(시안 확인용) */
    credit: (n: number) => import("./creditBalance").then((m) => m.setCreditBalance(n)),
  };
}
