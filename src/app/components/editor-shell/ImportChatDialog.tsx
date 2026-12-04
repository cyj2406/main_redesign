import { useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, MessagesSquare, Search, X } from "lucide-react";

import { Modal } from "@/app/components/common/Modal";
import { readRecentEditorFiles } from "@/app/state/recentEditorFiles";
import { color, f, radius } from "@/app/styleTokens";

/**
 * 다른 대화 가져오기(2026-12-04). 딸깍 AI 입력창 ＋ 메뉴에서 연다.
 * 개발 서버 편집기 입력창 아래 버튼 줄(첨부, 대화 가져오기, 보내기, 폴더, 스킬…) 가운데 이것만 ＋ 메뉴로 옮겼다.
 * 저장된 대화를 골라 이번 요청에 참고 자료로 붙인다(파일 올리기와 같은 첨부 칩, 종류 chat).
 *
 * 목록: 이 브라우저의 편집기 파일 대화(readRecentEditorFiles) + 시안용 채팅, 업무 비서, 간편업무 대화.
 * 실제 서비스는 대화 목록 API 가 이 자리를 채운다.
 */

export interface ImportableChat { id: string; title: string; source: string; at: number }

const d = (s: string) => new Date(s).getTime();
/** 시안용 대화(개발 서버 "다른 대화 가져오기" 목록과 같은 종류) */
const SAMPLE_CHATS: ImportableChat[] = [
  { id: "c1", title: "지난 업무를 요약하고 오늘 할 일을 우선순위별로 정리해 줘", source: "업무 비서", at: d("2026-12-04T09:33:43") },
  { id: "c2", title: "팝 강조 카드뉴스", source: "편집기", at: d("2026-12-03T16:36:37") },
  { id: "c3", title: "나라장터에서 우리 회사에 맞는 입찰 공고를 찾아 줘", source: "간편업무", at: d("2026-12-03T16:22:24") },
  { id: "c4", title: "[답장 초안] 딸깍 1차 오픈 업무 상태 확인", source: "간편업무", at: d("2026-12-03T16:20:05") },
  { id: "c5", title: "최근 받은 메일 5개를 읽고 답장 초안 써 줘", source: "업무 비서", at: d("2026-12-02T10:12:00") },
  { id: "c6", title: "여름철 학교 안전 PPT 제작", source: "채팅", at: d("2026-07-21T14:02:00") },
  { id: "c7", title: "주택임대차 표준계약서 작성 안내", source: "채팅", at: d("2026-07-21T11:40:00") },
  { id: "c8", title: "출근하기 싫은 운동화 영상 제작", source: "채팅", at: d("2026-07-08T17:20:00") },
  { id: "c9", title: "템플릿 기반 자기소개서 작성 요청", source: "채팅", at: d("2026-07-07T15:05:00") },
  { id: "c10", title: "회사 소개서 작성 요청", source: "채팅", at: d("2026-07-07T10:31:00") },
  { id: "c11", title: "Flowly 랜딩페이지 제작", source: "채팅", at: d("2026-07-03T13:12:00") },
  { id: "c12", title: "딸깍넷 카드뉴스 프롬프트 제작", source: "채팅", at: d("2026-07-03T09:48:00") },
];

export function importableChats(): ImportableChat[] {
  const files = readRecentEditorFiles(40).map((rf) => ({ id: `f-${rf.kind}-${rf.id}`, title: `${rf.app}, ${rf.name}`, source: "편집기", at: rf.updatedAt }));
  return [...files, ...SAMPLE_CHATS].sort((a, b) => b.at - a.at);
}

/** "2026. 12. 4. 오전 11:02" */
function fmt(at: number) {
  const t = new Date(at);
  const h = t.getHours();
  return `${t.getFullYear()}. ${t.getMonth() + 1}. ${t.getDate()}. ${h < 12 ? "오전" : "오후"} ${h % 12 === 0 ? 12 : h % 12}:${String(t.getMinutes()).padStart(2, "0")}`;
}

const PAGE = 8;

export function ImportChatDialog({ attachedIds, onPick, onClose }: { attachedIds: string[]; onPick: (c: ImportableChat) => void; onClose: () => void }) {
  const all = useMemo(importableChats, []);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const list = all.filter((c) => !q.trim() || c.title.toLowerCase().includes(q.trim().toLowerCase()));
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const cur = Math.min(page, pages - 1);
  const shown = list.slice(cur * PAGE, cur * PAGE + PAGE);
  const navBtn = (on: boolean) => ({ ...f, fontSize: 13.5, fontWeight: 600, color: on ? "#334155" : color.text.muted, border: `1px solid ${color.border.default}`, background: "#fff" });

  return (
    <Modal ariaLabel="다른 대화 가져오기" maxWidth={640} onClose={onClose}>
      {(close) => (
        <div className="flex flex-col" style={{ ...f, maxHeight: "min(760px, calc(100dvh - 32px))" }}>
          <div className="flex items-start gap-3 px-6 pt-6">
            <div className="flex-1 min-w-0">
              <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.5px", color: color.text.primary }}>다른 대화 가져오기</h2>
              <p className="mt-1" style={{ fontSize: 14, color: color.text.secondary }}>저장된 대화를 이번 요청에 참고 자료로 붙여요. 할 일을 적고 보내면 시작해요.</p>
            </div>
            <button type="button" aria-label="닫기" onClick={close} className="size-9 -mr-2 -mt-1 rounded-lg flex items-center justify-center hover:bg-[#f1f5f9] outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]">
              <X size={18} color="#475569" />
            </button>
          </div>
          <div className="px-6 pt-4">
            <div className="flex items-center gap-2 h-11 px-3 focus-within:ring-2 focus-within:ring-[#4f7bff]" style={{ background: color.surface.subtle, border: `1px solid ${color.border.default}`, borderRadius: radius.control }}>
              <Search size={16} color={color.text.secondary} aria-hidden />
              <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder="대화 제목으로 찾기" aria-label="대화 제목으로 찾기"
                className="field-inline flex-1 min-w-0 bg-transparent" style={{ fontSize: 14, color: color.text.primary, outline: "none", boxShadow: "none" }} />
            </div>
          </div>
          <ul className="flex-1 min-h-0 overflow-y-auto ui-scroll px-3 py-2 mt-2" aria-label="대화 목록">
            {shown.length === 0 && <li className="px-3 py-10 text-center" style={{ fontSize: 14, color: color.text.secondary }}>찾는 대화가 없어요</li>}
            {shown.map((c) => {
              const added = attachedIds.includes(c.id);
              return (
                <li key={c.id}>
                  <button type="button" disabled={added} onClick={() => { onPick(c); close(); }}
                    className="w-full flex items-start gap-3 px-3 py-3 rounded-xl text-left hover:bg-[#f8fafc] disabled:hover:bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]">
                    <MessagesSquare size={16} color={color.text.secondary} className="shrink-0 mt-0.5" aria-hidden />
                    <span className="flex-1 min-w-0">
                      <span className="block line-clamp-2" style={{ fontSize: 15, fontWeight: 600, lineHeight: "22px", color: added ? color.text.muted : color.text.primary, wordBreak: "keep-all" }}>{c.title}</span>
                      <span className="mt-0.5 flex items-center gap-1.5" style={{ fontSize: 12.5, color: color.text.secondary }}>
                        {c.source}<span aria-hidden className="size-[3px] rounded-full" style={{ background: color.text.muted }} />{fmt(c.at)}
                      </span>
                    </span>
                    {added && <span className="shrink-0 inline-flex items-center gap-1 mt-0.5" style={{ fontSize: 12.5, fontWeight: 600, color: color.brand }}><Check size={13} />붙였어요</span>}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="flex items-center justify-between px-6 py-4" style={{ borderTop: `1px solid ${color.surface.hover}` }}>
            <button type="button" disabled={cur === 0} onClick={() => setPage(cur - 1)} className="h-9 pl-2 pr-3 rounded-[10px] inline-flex items-center gap-1 hover:bg-[#f8fafc] disabled:hover:bg-white outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]" style={navBtn(cur > 0)}>
              <ChevronLeft size={15} />이전
            </button>
            <span style={{ fontSize: 13, color: color.text.secondary }}>{cur + 1} / {pages}</span>
            <button type="button" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} className="h-9 pl-3 pr-2 rounded-[10px] inline-flex items-center gap-1 hover:bg-[#f8fafc] disabled:hover:bg-white outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]" style={navBtn(cur < pages - 1)}>
              다음<ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
