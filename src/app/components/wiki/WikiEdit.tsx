import { useEffect, useRef, useState } from "react";
import { ArrowUp, History, Sparkles, X } from "lucide-react";

import { Badge } from "@/app/components/common/Badge";
import { Button } from "@/app/components/common/Button";
import { IconButton } from "@/app/components/common/IconButton";
import { showToast } from "@/app/components/common/Toast";
import { color, f, radius, shadow } from "@/app/styleTokens";

import { WikiMarkdown, stripFrontMatter } from "./WikiMarkdown";
import { docTitle, frontMatter } from "./wikiData";
import { fmtFull, type VersionHow, type WikiStore } from "./wikiStore";

/**
 * 위키 편집과 변경 이력(2026-12-04). 개발 서버와 같은 기능:
 * 편집: 파일 경로, 마크다운 편집칸과 미리보기, 변경 설명, [변경 저장], 저장 상태, [변경 이력], [AI 채팅] 칸(명령 3개).
 * 변경 이력: 최근 200개 버전, 버전을 고르면 지금 문서와 비교, [편집으로].
 * 머리 정보(---)는 위키가 자동으로 채우는 값이라 편집칸 위에 읽기 전용으로 보여 준다.
 */

const panel = { background: "#fff", border: `1px solid ${color.border.default}`, borderRadius: radius.card, boxShadow: shadow.card } as const;
const mono = { fontFamily: "'SFMono-Regular', ui-monospace, Menlo, Consolas, monospace" } as const;

function Head({ path, sub, children }: { path: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
      <div className="min-w-0">
        <h1 className="truncate" style={{ ...f, fontSize: 22, fontWeight: 700, letterSpacing: "-0.6px", color: color.text.primary }}>{path}</h1>
        <p className="mt-1" style={{ ...f, fontSize: 13.5, color: color.text.secondary }}>{sub}</p>
      </div>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}

const smallBtn = (on = false) => ({
  ...f, fontSize: 13.5, fontWeight: 600, color: on ? color.brand : "#334155",
  border: `1px solid ${on ? "#bfd0ff" : color.border.default}`, background: on ? color.surface.accent : "#fff",
});

interface Msg { role: "me" | "ai"; text: string; apply?: { label: string; run: () => void } }

const COMMANDS = ["요약 다시 쓰기", "출처 빠진 줄 찾기", "관련 문서 링크 달기"] as const;

export function WikiEdit({ store, id, onHistory, openDoc }: { store: WikiStore; id: string; onHistory: () => void; openDoc: (id: string) => void }) {
  const d = store.byId.get(id);
  const saved = stripFrontMatter(store.textOf(id));
  const [draft, setDraft] = useState(saved);
  const [preview, setPreview] = useState(false);
  const [note, setNote] = useState("");
  const [aiTouched, setAiTouched] = useState(false);
  const [chat, setChat] = useState(() => typeof window !== "undefined" && window.innerWidth >= 1280);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [ask, setAsk] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [msgs]);
  if (!d) return null;
  const dirty = draft !== saved;

  const save = () => {
    const how: VersionHow = aiTouched ? "AI 제안" : "직접 편집";
    store.commit(id, draft, how, note);
    setNote(""); setAiTouched(false);
    showToast("저장했어요. 변경 이력에 남겼어요.");
  };

  const runCommand = (c: string) => {
    const reply = (m: Msg) => window.setTimeout(() => setMsgs((x) => [...x, m]), 450);
    setMsgs((x) => [...x, { role: "me", text: c }]);
    if (c === "관련 문서 링크 달기") {
      const missing = d.links.filter((l) => !draft.includes(`[[${l}]]`));
      if (!missing.length) return reply({ role: "ai", text: "본문에 관련 문서 링크가 이미 다 있어요." });
      return reply({
        role: "ai", text: `본문에 없는 관련 문서 ${missing.length}개를 찾았어요. 본문 끝에 '관련 문서'로 넣을까요?`,
        apply: { label: "본문에 넣기", run: () => { setDraft((t) => `${t.trimEnd()}\n\n## 관련 문서\n${missing.map((l) => `- [[${l}]]`).join("\n")}\n`); setAiTouched(true); setPreview(false); } },
      });
    }
    if (c === "출처 빠진 줄 찾기") {
      const lines = draft.split("\n").filter((l) => l.trim() && !l.startsWith("#") && !/\[[SW]\d{2}\]/.test(l) && !/^- \[\[[^\]]+\]\]/.test(l.trim()));
      if (!lines.length) return reply({ role: "ai", text: "출처 번호가 빠진 줄이 없어요." });
      const ex = lines.slice(0, 3).map((l) => `"${l.replace(/^(- |\d+\. )/, "").slice(0, 28)}…"`).join(", ");
      return reply({ role: "ai", text: `출처 번호가 없는 줄이 ${lines.length}개 있어요. 예를 들면 ${ex}. 출처목록에서 번호를 찾아 붙여 주세요.` });
    }
    if (c === "요약 다시 쓰기") {
      const lead = `${docTitle(d.id)}: ${d.summary}.`;
      return reply({
        role: "ai", text: `첫 문단을 이렇게 바꿔 볼까요? "${lead}"`,
        apply: { label: "첫 문단 바꾸기", run: () => { setDraft((t) => replaceLead(t, lead)); setAiTouched(true); setPreview(false); } },
      });
    }
    reply({ role: "ai", text: "이 시안에서는 아래 명령 세 가지만 해 볼 수 있어요. 실제 서비스에서는 요청대로 수정안을 만들어 줘요." });
  };

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 md:px-8 pt-6 pb-10">
      <Head path={`wiki/${d.id}.md`} sub="직접 고치거나 AI와 함께 고쳐요">
        <button type="button" onClick={onHistory} className="h-9 px-3 rounded-[10px] flex items-center gap-1.5 hover:bg-[#f8fafc] outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]" style={smallBtn()}>
          <History size={15} strokeWidth={1.8} aria-hidden />변경 이력
        </button>
        <button type="button" onClick={() => setChat((v) => !v)} aria-pressed={chat} className="h-9 px-3 rounded-[10px] flex items-center gap-1.5 outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]" style={smallBtn(chat)}>
          <Sparkles size={15} strokeWidth={1.8} aria-hidden />AI 채팅
        </button>
      </Head>

      <div className={`grid gap-4 ${chat ? "grid-cols-1 xl:grid-cols-[1fr_360px]" : "grid-cols-1"}`}>
        <section className="p-4 md:p-5 flex flex-col" style={panel}>
          <div className="flex items-center justify-between mb-3">
            <span style={{ ...f, fontSize: 14, fontWeight: 700, color: color.text.primary }}>{preview ? "미리보기" : "Markdown 문서"}</span>
            <button type="button" onClick={() => setPreview((v) => !v)} className="h-8 px-3 rounded-lg hover:bg-[#f1f5f9] outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]" style={{ ...f, fontSize: 13, fontWeight: 600, color: "#334155" }}>
              {preview ? "편집하기" : "미리보기"}
            </button>
          </div>
          <pre className="ui-scroll px-3 py-2 mb-2 rounded-lg overflow-x-auto" style={{ ...mono, fontSize: 12.5, lineHeight: "19px", color: color.text.secondary, background: color.surface.subtle }} aria-label="머리 정보, 위키가 채워요">
            {frontMatter(d, store.updatedAt(id).slice(0, 10)).trimEnd()}
          </pre>
          {preview ? (
            <div className="min-h-[420px] px-1"><WikiMarkdown md={draft} exists={store.exists} onOpen={openDoc} /></div>
          ) : (
            <textarea value={draft} onChange={(e) => setDraft(e.target.value)} spellCheck={false} aria-label="Markdown 문서"
              className="ui-field-scroll w-full min-h-[420px] h-[52vh] resize-y p-3 rounded-lg outline-none focus:ring-2 focus:ring-[#4f7bff]"
              style={{ ...mono, fontSize: 13.5, lineHeight: "22px", color: color.text.primary, border: `1px solid ${color.border.default}` }} />
          )}
          <label className="mt-4 mb-1.5 block" style={{ ...f, fontSize: 13.5, fontWeight: 600, color: color.text.primary }} htmlFor="wiki-note">변경 설명</label>
          <input id="wiki-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="무엇을 왜 고쳤는지 적어 주세요"
            className="h-11 px-3 rounded-[12px] outline-none focus:ring-2 focus:ring-[#4f7bff]"
            style={{ ...f, fontSize: 14, background: color.surface.subtle, border: `1px solid ${color.border.default}` }} />
          <div className="mt-3 flex items-center gap-3">
            <Button variant="primary" size="md" disabled={!dirty} onClick={save}>변경 저장</Button>
            <span style={{ ...f, fontSize: 13, color: dirty ? "#b45309" : color.text.secondary }}>{dirty ? "저장하지 않은 변경이 있어요" : "모든 변경을 저장했어요"}</span>
            {dirty && <button type="button" onClick={() => { setDraft(saved); setAiTouched(false); }} className="ml-auto hover:underline" style={{ ...f, fontSize: 13, color: color.text.secondary }}>되돌리기</button>}
          </div>
        </section>

        {chat && (
          <section className="flex flex-col min-h-[520px] xl:h-[calc(52vh+250px)]" style={panel} aria-label="딸깍 AI">
            <div className="h-12 px-4 flex items-center justify-between" style={{ borderBottom: `1px solid ${color.border.default}` }}>
              <span className="flex items-center gap-2" style={{ ...f, fontSize: 14.5, fontWeight: 700, color: color.text.primary }}><Sparkles size={16} strokeWidth={1.8} color={color.brand} aria-hidden />딸깍 AI</span>
              <IconButton aria-label="AI 채팅 닫기" onClick={() => setChat(false)} className="size-8 flex items-center justify-center"><X size={16} strokeWidth={1.8} /></IconButton>
            </div>
            <div ref={listRef} className="ui-scroll flex-1 min-h-0 overflow-y-auto px-4 py-4 flex flex-col gap-3">
              {msgs.length === 0 && (
                <p style={{ ...f, fontSize: 13.5, lineHeight: "21px", color: color.text.secondary }}>
                  하고 싶은 작업을 말로 적어 주세요. 예를 들면 "첨부 자료를 읽고 회사 소개와 관련 문서의 수정안을 만들어 줘"처럼요.
                </p>
              )}
              {msgs.map((m, i) => (
                <div key={i} className={m.role === "me" ? "self-end max-w-[85%]" : "self-start max-w-[92%]"}>
                  <div className="px-3.5 py-2.5 rounded-2xl" style={{ ...f, fontSize: 13.5, lineHeight: "20px", color: m.role === "me" ? "#fff" : "#1e293b", background: m.role === "me" ? color.brand : color.surface.hover }}>{m.text}</div>
                  {m.apply && (
                    <button type="button" onClick={() => { m.apply!.run(); setMsgs((x) => x.map((y, j) => (j === i ? { ...y, apply: undefined } : y))); showToast("편집칸에 넣었어요. 확인하고 저장해 주세요."); }}
                      className="mt-1.5 h-8 px-3 rounded-lg hover:bg-[#f8fafc]" style={smallBtn()}>{m.apply.label}</button>
                  )}
                </div>
              ))}
            </div>
            <div className="px-3 pb-3">
              <p className="px-1 pb-1.5" style={{ ...f, fontSize: 12, fontWeight: 600, color: color.text.muted }}>쓸 수 있는 명령 {COMMANDS.length}개</p>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {COMMANDS.map((c) => (
                  <button key={c} type="button" onClick={() => runCommand(c)} className="h-8 px-3 rounded-full hover:bg-[#f1f5f9] outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]"
                    style={{ ...f, fontSize: 12.5, fontWeight: 500, color: "#334155", border: `1px solid ${color.border.default}` }}>{c}</button>
                ))}
              </div>
              <form onSubmit={(e) => { e.preventDefault(); if (ask.trim()) { runCommand(ask.trim()); setAsk(""); } }}
                className="flex items-center gap-2 pl-3.5 pr-1.5 h-12 rounded-[14px] focus-within:ring-2 focus-within:ring-[#4f7bff]" style={{ border: `1px solid ${color.border.default}` }}>
                <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="이 문서에 대해 물어보세요" aria-label="AI에게 보낼 말" className="flex-1 min-w-0 bg-transparent outline-none" style={{ ...f, fontSize: 14 }} />
                <button type="submit" aria-label="보내기" disabled={!ask.trim()} className="size-9 rounded-full flex items-center justify-center" style={{ background: ask.trim() ? color.text.primary : "#e2e8f0", color: "#fff" }}>
                  <ArrowUp size={17} strokeWidth={2.2} />
                </button>
              </form>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function replaceLead(md: string, lead: string) {
  const lines = md.split("\n");
  const i = lines.findIndex((l) => l.trim() && !l.startsWith("#"));
  if (i < 0 || /^(- |\d+\. )/.test(lines[i])) {
    const h = lines.findIndex((l) => l.startsWith("# "));
    lines.splice(h + 1, 0, "", lead);
    return lines.join("\n");
  }
  let j = i;
  while (j < lines.length && lines[j].trim() && !/^(#|- |\d+\. )/.test(lines[j])) j++;
  lines.splice(i, j - i, lead);
  return lines.join("\n");
}

/* ───────── 변경 이력 ───────── */

type DiffLine = { t: "same" | "add" | "del"; s: string };
function diffLines(a: string, b: string): DiffLine[] {
  const x = a.split("\n"), y = b.split("\n");
  const n = x.length, m = y.length;
  const L: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: DiffLine[] = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (x[i] === y[j]) { out.push({ t: "same", s: x[i] }); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) { out.push({ t: "del", s: x[i] }); i++; }
    else { out.push({ t: "add", s: y[j] }); j++; }
  }
  while (i < n) out.push({ t: "del", s: x[i++] });
  while (j < m) out.push({ t: "add", s: y[j++] });
  return out;
}

export function WikiHistory({ store, id, onEdit }: { store: WikiStore; id: string; onEdit: () => void }) {
  const versions = store.versionsOf(id).slice(-200).reverse();
  const [pick, setPick] = useState<number | null>(null);
  const current = versions[0];
  const chosen = pick !== null ? versions[pick] : null;
  const diff = chosen && pick !== 0 ? diffLines(stripFrontMatter(chosen.text), stripFrontMatter(current.text)) : null;
  const changed = diff ? diff.filter((l) => l.t !== "same").length : 0;
  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 md:px-8 pt-6 pb-16">
      <Head path={`wiki/${id}.md`} sub="변경 이력, 최근 버전 200개까지 보여요">
        <button type="button" onClick={onEdit} className="h-9 px-3 rounded-[10px] hover:bg-[#f8fafc] outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]" style={smallBtn()}>편집으로</button>
      </Head>
      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-4 items-start">
        <section>
          <h2 className="mb-2" style={{ ...f, fontSize: 15, fontWeight: 700, color: color.text.primary }}>버전 목록</h2>
          <ul className="flex flex-col gap-2">
            {versions.map((v, i) => {
              const on = pick === i;
              return (
                <li key={`${v.at}-${i}`}>
                  <button type="button" onClick={() => setPick(i)} aria-pressed={on}
                    className="w-full text-left px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]"
                    style={{ ...panel, boxShadow: "none", borderColor: on ? color.brand : color.border.default, background: on ? color.surface.accent : "#fff" }}>
                    <span className="flex items-center gap-2" style={{ ...f, fontSize: 14, fontWeight: 700, color: color.text.primary }}>
                      {fmtFull(v.at)}{i === 0 && <Badge tone="brand">지금</Badge>}
                    </span>
                    <span className="block mt-0.5" style={{ ...f, fontSize: 13, color: color.text.secondary }}>{v.who}, {v.how}</span>
                    {v.note && <span className="block mt-1" style={{ ...f, fontSize: 13, color: "#334155" }}>{v.note}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="p-5 min-h-[240px]" style={panel}>
          {!chosen && <p style={{ ...f, fontSize: 14, color: color.text.secondary }}>버전을 고르면 지금 문서와 비교할 수 있어요.</p>}
          {chosen && pick === 0 && <p style={{ ...f, fontSize: 14, color: color.text.secondary }}>지금 문서예요. 다른 버전을 고르면 바뀐 줄을 보여 드려요.</p>}
          {diff && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <p style={{ ...f, fontSize: 14, fontWeight: 700, color: color.text.primary }}>{fmtFull(chosen!.at)} 버전과 지금 문서 비교 <span style={{ fontWeight: 500, color: color.text.secondary }}>바뀐 줄 {changed}개</span></p>
                <Button variant="secondary" size="md" onClick={() => { store.commit(id, chosen!.text, "되돌리기", `${fmtFull(chosen!.at)} 버전으로 되돌림`); setPick(null); showToast("이 버전으로 되돌렸어요. 변경 이력에 남겼어요."); }}>이 버전으로 되돌리기</Button>
              </div>
              <div className="ui-scroll rounded-lg overflow-x-auto" style={{ border: `1px solid ${color.border.default}` }}>
                {diff.map((l, i) => (
                  <div key={i} className="px-3 whitespace-pre-wrap" style={{ ...mono, fontSize: 12.5, lineHeight: "20px", background: l.t === "add" ? "#ecfdf5" : l.t === "del" ? "#fef2f2" : "transparent", color: l.t === "add" ? "#065f46" : l.t === "del" ? "#991b1b" : "#475569" }}>
                    <span aria-hidden className="inline-block w-4 select-none">{l.t === "add" ? "+" : l.t === "del" ? "−" : " "}</span>{l.s || " "}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
