import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BookOpen, Clock, FileText, Home, Library, Link2, List, MoreHorizontal, Network, Search, Shuffle, Sparkles, Tag } from "lucide-react";

import { Badge } from "@/app/components/common/Badge";
import { IconButton } from "@/app/components/common/IconButton";
import { showToast } from "@/app/components/common/Toast";
import { color, f, radius, shadow } from "@/app/styleTokens";

import { WikiEdit, WikiHistory } from "./WikiEdit";
import { Inline, WikiMarkdown, headingsOf } from "./WikiMarkdown";
import { WikiOntology } from "./WikiOntology";
import {
  TYPE_COLOR, WIKI_FIRST_READ, WIKI_GROUPS, WIKI_LAST_LOG, WIKI_LOG, WIKI_NAME, WIKI_SOURCES, WIKI_SOURCE_COUNT, WIKI_TYPES,
  docTitle, type WikiDoc,
} from "./wikiData";
import { fmtShort, useWikiStore, type WikiStore } from "./wikiStore";

/**
 * 회사 위키(2026-12-04). 개발 서버 /workspace/wiki 의 기능을 그대로 옮기고 모양만 디자인 시스템으로 그렸다.
 * 화면: 대문, 문서, 최근 바뀜, 모든 문서, 분류(와 분류 하나), 검색 결과, 온톨로지, 편집, 변경 이력.
 * 머리 줄(위키 이름, 검색, 임의 문서, 문서 목록, ⋯)과 탭(온톨로지, 편집, 변경 이력, 회사 관리)은 모든 화면 공통.
 * 넓은 화면(1024px 이상)은 왼쪽에 위키 목차가 붙는다.
 */

export type WikiView =
  | { k: "main" }
  | { k: "doc"; id: string }
  | { k: "recent" }
  | { k: "all" }
  | { k: "categories" }
  | { k: "category"; name: string }
  | { k: "search"; q: string }
  | { k: "ontology" }
  | { k: "edit"; id: string }
  | { k: "history"; id: string };

const cardStyle = { background: color.surface.default, border: `1px solid ${color.border.default}`, borderRadius: radius.card, boxShadow: shadow.card } as const;
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]";
const linkCls = `hover:underline underline-offset-2 rounded-sm ${focusRing}`;

/** 메타 줄: 항목 사이를 작은 점으로 나눈다(문장 안 · 대신) */
function Meta({ items }: { items: ReactNode[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1" style={{ ...f, fontSize: 13, color: color.text.secondary }}>
      {items.map((x, i) => (
        <span key={i} className="inline-flex items-center gap-2">
          {i > 0 && <span aria-hidden className="size-[3px] rounded-full" style={{ background: color.text.muted }} />}
          {x}
        </span>
      ))}
    </div>
  );
}

function SectionTitle({ icon, children, right }: { icon?: ReactNode; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="flex items-center gap-2" style={{ ...f, fontSize: 18, fontWeight: 700, letterSpacing: "-0.4px", color: color.text.primary }}>{icon}{children}</h2>
      {right}
    </div>
  );
}

function TypeBadge({ type }: { type: string }) {
  return <Badge tone="neutral">{type}</Badge>;
}

const LOG_TONE = { schema: "brand", 묻기: "warning", 점검: "neutral", 넣기: "brand" } as const;

export function WikiScreen({ onCompanyAdmin }: { onCompanyAdmin?: () => void }) {
  const store = useWikiStore();
  const [view, setView] = useState<WikiView>({ k: "main" });
  const scrollRef = useRef<HTMLDivElement>(null);
  const go = (v: WikiView) => { setView(v); scrollRef.current?.scrollTo({ top: 0 }); };
  const openDoc = (id: string) => go({ k: "doc", id });
  /** 편집과 변경 이력 탭이 고를 문서: 지금 보는 문서, 없으면 목차(index) */
  const currentDoc = view.k === "doc" || view.k === "edit" || view.k === "history" ? view.id : "index";
  const tab = view.k === "ontology" ? "ontology" : view.k === "edit" ? "edit" : view.k === "history" ? "history" : null;

  return (
    <main className="flex-1 min-h-0 flex flex-col" style={{ background: color.surface.subtle }}>
      <WikiBar store={store} go={go} openDoc={openDoc} />
      {/* 탭 */}
      <div className="shrink-0 bg-white flex items-end gap-1 px-4 md:px-6 overflow-x-auto" style={{ borderBottom: `1px solid ${color.border.default}`, scrollbarWidth: "none" }} role="tablist" aria-label="위키 메뉴">
        {([
          ["ontology", "온톨로지", () => go({ k: "ontology" })],
          ["edit", "편집", () => go({ k: "edit", id: currentDoc })],
          ["history", "변경 이력", () => go({ k: "history", id: currentDoc })],
          ["admin", "회사 관리", () => (onCompanyAdmin ? onCompanyAdmin() : showToast("회사 관리는 준비 중이에요."))],
        ] as const).map(([key, label, on]) => {
          const on_ = tab === key;
          return (
            <button key={key} type="button" role="tab" aria-selected={on_} onClick={on}
              className={`h-11 px-3 shrink-0 relative rounded-t-md ${focusRing}`}
              style={{ ...f, fontSize: 14, fontWeight: on_ ? 700 : 500, color: on_ ? color.text.primary : color.text.secondary }}>
              {label}
              {on_ && <span className="absolute left-3 right-3 bottom-0 h-[2px] rounded-full" style={{ background: color.text.primary }} />}
            </button>
          );
        })}
      </div>
      <div className="flex-1 min-h-0 flex">
        <WikiNav store={store} view={view} go={go} openDoc={openDoc} />
        <div ref={scrollRef} className="flex-1 min-w-0 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
          {view.k === "main" && <WikiMain store={store} go={go} openDoc={openDoc} />}
          {view.k === "doc" && <WikiDocView store={store} id={view.id} go={go} openDoc={openDoc} />}
          {view.k === "recent" && <WikiRecent store={store} openDoc={openDoc} />}
          {view.k === "all" && <WikiAll store={store} openDoc={openDoc} />}
          {view.k === "categories" && <WikiCategories store={store} go={go} />}
          {view.k === "category" && <WikiCategory store={store} name={view.name} openDoc={openDoc} go={go} />}
          {view.k === "search" && <WikiSearch store={store} q={view.q} openDoc={openDoc} />}
          {view.k === "ontology" && <WikiOntology store={store} openDoc={openDoc} />}
          {view.k === "edit" && <WikiEdit key={view.id} store={store} id={view.id} onHistory={() => go({ k: "history", id: view.id })} openDoc={openDoc} />}
          {view.k === "history" && <WikiHistory key={view.id} store={store} id={view.id} onEdit={() => go({ k: "edit", id: view.id })} />}
        </div>
      </div>
    </main>
  );
}

/* ───────── 머리 줄 ───────── */

function WikiSearchBox({ store, go, openDoc, big = false }: { store: WikiStore; go: (v: WikiView) => void; openDoc: (id: string) => void; big?: boolean }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const hits = useMemo(() => {
    const t = q.trim().replace(/_/g, " ");
    if (!t) return [];
    return store.docs.filter((d) => docTitle(d.id).includes(t) || d.summary.includes(t)).slice(0, 8);
  }, [q, store.docs]);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", down, true);
    return () => document.removeEventListener("pointerdown", down, true);
  }, [open]);
  const submit = () => {
    const t = q.trim();
    if (!t) return;
    setOpen(false);
    const exact = store.docs.find((d) => docTitle(d.id) === t.replace(/_/g, " "));
    if (hits[hi] && open && hits.length) openDoc(hits[hi].id);
    else if (exact) openDoc(exact.id);
    else go({ k: "search", q: t });
    setQ("");
  };
  return (
    <div ref={wrap} className={`relative ${big ? "w-full max-w-[560px]" : "w-full max-w-[400px]"}`}>
      <div className={`flex items-center gap-2 px-3 ${big ? "h-12" : "h-10"} focus-within:ring-2 focus-within:ring-[#4f7bff]`}
        style={{ background: big ? color.surface.default : color.surface.subtle, border: `1px solid ${color.border.default}`, borderRadius: radius.control }}>
        <Search size={big ? 18 : 16} strokeWidth={1.8} color={color.text.secondary} aria-hidden />
        <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); setHi(0); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, hits.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
            else if (e.key === "Enter") submit();
            else if (e.key === "Escape") setOpen(false);
          }}
          placeholder="위키 검색" aria-label="위키 검색" role="combobox" aria-expanded={open && hits.length > 0}
          className="field-inline flex-1 min-w-0 bg-transparent outline-none" style={{ outline: "none", boxShadow: "none", ...f, fontSize: big ? 15 : 14, color: color.text.primary }} />
      </div>
      {open && hits.length > 0 && (
        <div role="listbox" className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-white py-1.5" style={{ border: `1px solid ${color.border.default}`, borderRadius: 12, boxShadow: shadow.popover }}>
          {hits.map((d, i) => (
            <button key={d.id} type="button" role="option" aria-selected={i === hi} onMouseEnter={() => setHi(i)}
              onClick={() => { setOpen(false); setQ(""); openDoc(d.id); }}
              className="w-full flex items-center gap-2 px-3 h-10 text-left"
              style={{ background: i === hi ? color.surface.hover : "transparent" }}>
              <FileText size={15} strokeWidth={1.8} color={color.text.secondary} aria-hidden />
              <span className="truncate" style={{ ...f, fontSize: 14, fontWeight: 600, color: color.text.primary }}>{docTitle(d.id)}</span>
              <span className="truncate flex-1" style={{ ...f, fontSize: 12.5, color: color.text.secondary }}>{d.summary}</span>
            </button>
          ))}
          <button type="button" onClick={submit} className="w-full flex items-center gap-2 px-3 h-9 text-left hover:bg-[#f1f5f9]" style={{ ...f, fontSize: 13, color: color.brand, fontWeight: 600 }}>
            <Search size={14} strokeWidth={2} aria-hidden />'{q.trim()}' 들어간 문서 모두 찾기
          </button>
        </div>
      )}
    </div>
  );
}

function WikiBar({ store, go, openDoc }: { store: WikiStore; go: (v: WikiView) => void; openDoc: (id: string) => void }) {
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const down = (e: PointerEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenu(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down, true); document.removeEventListener("keydown", key); };
  }, [menu]);
  const random = () => {
    const pool = store.docs.filter((d) => d.group);
    openDoc(pool[Math.floor(Math.random() * pool.length)].id);
  };
  return (
    <div className="shrink-0 h-14 bg-white flex items-center gap-3 px-4 md:px-6" style={{ borderBottom: `1px solid ${color.border.default}` }}>
      <button type="button" onClick={() => go({ k: "main" })} className={`flex items-center gap-2 shrink-0 rounded-md ${focusRing}`}>
        <BookOpen size={20} strokeWidth={1.8} color={color.brand} aria-hidden />
        <span style={{ ...f, fontSize: 17, fontWeight: 700, letterSpacing: "-0.4px", color: color.text.primary }}>{WIKI_NAME}</span>
      </button>
      <Badge tone="brand">조직</Badge>
      <div className="flex-1 min-w-0 hidden sm:flex"><WikiSearchBox store={store} go={go} openDoc={openDoc} /></div>
      <div className="flex items-center gap-1 ml-auto">
        <IconButton aria-label="임의 문서" title="임의 문서" onClick={random} className="size-9 flex items-center justify-center"><Shuffle size={18} strokeWidth={1.8} /></IconButton>
        <IconButton aria-label="문서 목록" title="문서 목록" onClick={() => go({ k: "all" })} className="size-9 flex items-center justify-center"><List size={18} strokeWidth={1.8} /></IconButton>
        <div className="relative" ref={menuRef}>
          <IconButton aria-label="위키 메뉴" aria-expanded={menu} onClick={() => setMenu((v) => !v)} className="size-9 flex items-center justify-center"><MoreHorizontal size={18} strokeWidth={1.8} /></IconButton>
          {menu && (
            <div role="menu" className="absolute right-0 top-full mt-1.5 z-30 w-[180px] bg-white py-1.5" style={{ border: `1px solid ${color.border.default}`, borderRadius: 12, boxShadow: shadow.popover }}>
              {[
                ["새로 고침", () => showToast("위키를 새로 불러왔어요.")],
                ["위키 내리기", () => showToast("위키 내리기는 준비 중이에요.")],
              ].map(([label, on]) => (
                <button key={label as string} type="button" role="menuitem" onClick={() => { setMenu(false); (on as () => void)(); }}
                  className="w-[calc(100%-12px)] mx-1.5 h-9 px-2.5 rounded-lg text-left hover:bg-[#f1f5f9]"
                  style={{ ...f, fontSize: 14, fontWeight: 500, color: label === "위키 내리기" ? "#dc2626" : "#1e293b" }}>
                  {label as string}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ───────── 왼쪽 목차 ───────── */

function WikiNav({ store, view, go, openDoc }: { store: WikiStore; view: WikiView; go: (v: WikiView) => void; openDoc: (id: string) => void }) {
  const item = (on: boolean, icon: ReactNode, label: string, click: () => void) => (
    <button key={label} type="button" onClick={click} aria-current={on ? "page" : undefined}
      className={`w-full h-9 px-2.5 rounded-lg flex items-center gap-2.5 text-left ${focusRing} ${on ? "" : "hover:bg-[#f1f5f9]"}`}
      style={{ ...f, fontSize: 14, fontWeight: on ? 600 : 500, color: on ? color.brand : "#1e293b", background: on ? color.surface.accent : undefined }}>
      {icon}{label}
    </button>
  );
  const ic = (C: typeof Home) => <C size={16} strokeWidth={1.8} aria-hidden />;
  const cap = (t: string) => <p className="px-2.5 pt-5 pb-1.5" style={{ ...f, fontSize: 12, fontWeight: 600, color: color.text.muted }}>{t}</p>;
  return (
    <nav aria-label="위키 목차" className="hidden lg:block w-[232px] shrink-0 overflow-y-auto bg-white px-2 pb-8" style={{ borderRight: `1px solid ${color.border.default}`, scrollbarWidth: "thin" }}>
      {cap("둘러보기")}
      {item(view.k === "ontology", ic(Network), "온톨로지", () => go({ k: "ontology" }))}
      {item(view.k === "main", ic(Home), "대문", () => go({ k: "main" }))}
      {item(view.k === "recent", ic(Clock), "최근 바뀜", () => go({ k: "recent" }))}
      {item(view.k === "all", ic(Library), "모든 문서", () => go({ k: "all" }))}
      {item(view.k === "categories" || view.k === "category", ic(Tag), "분류", () => go({ k: "categories" }))}
      {WIKI_GROUPS.map((g) => (
        <div key={g}>
          {cap(g)}
          {store.docs.filter((d) => d.group === g).map((d) => {
            const on = (view.k === "doc" || view.k === "edit" || view.k === "history") && view.id === d.id;
            return (
              <button key={d.id} type="button" onClick={() => openDoc(d.id)} aria-current={on ? "page" : undefined}
                className={`w-full min-h-8 py-1 px-2.5 rounded-lg text-left truncate block ${focusRing} ${on ? "" : "hover:bg-[#f1f5f9]"}`}
                style={{ ...f, fontSize: 13.5, fontWeight: on ? 600 : 400, color: on ? color.brand : "#334155", background: on ? color.surface.accent : undefined }}>
                {docTitle(d.id)}
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

/* ───────── 대문 ───────── */

function Wrap({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return <div className={`mx-auto w-full px-4 md:px-8 pt-6 pb-16 ${wide ? "max-w-[1160px]" : "max-w-[1080px]"}`}>{children}</div>;
}

function WikiMain({ store, go, openDoc }: { store: WikiStore; go: (v: WikiView) => void; openDoc: (id: string) => void }) {
  const cats = useCategories(store);
  return (
    <Wrap wide>
      <section className="p-6 md:p-8" style={{ ...cardStyle, borderRadius: radius.cardEmphasis }}>
        <p style={{ ...f, fontSize: 13, fontWeight: 600, color: color.brand }}>회사 위키</p>
        <h1 className="mt-1" style={{ ...f, fontSize: 30, fontWeight: 800, letterSpacing: "-1px", color: color.text.primary }}>{WIKI_NAME}</h1>
        <div className="mt-2"><Meta items={[`문서 ${store.docs.length}개`, `출처 ${WIKI_SOURCE_COUNT}개`, `마지막 기록 ${WIKI_LAST_LOG}`]} /></div>
        <div className="mt-5"><WikiSearchBox store={store} go={go} openDoc={openDoc} big /></div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => openDoc(WIKI_FIRST_READ)}
            className={`h-9 px-3.5 rounded-full flex items-center gap-1.5 hover:bg-[#f8fafc] ${focusRing}`}
            style={{ ...f, fontSize: 13.5, fontWeight: 600, color: color.text.primary, border: `1px solid ${color.border.default}`, background: "#fff" }}>
            <BookOpen size={15} strokeWidth={1.8} color={color.brand} aria-hidden />먼저 읽기
            <span style={{ fontWeight: 500, color: color.text.secondary }}>{docTitle(WIKI_FIRST_READ)}</span>
          </button>
          <button type="button" role="switch" aria-checked={store.aiRef}
            onClick={() => { store.setAiRef(!store.aiRef); showToast(store.aiRef ? "이제 AI가 이 위키를 참고하지 않아요." : "이제 AI가 이 위키를 참고해요."); }}
            className={`h-9 px-3.5 rounded-full flex items-center gap-1.5 ${focusRing}`}
            style={{ ...f, fontSize: 13.5, fontWeight: 600, color: store.aiRef ? "#047857" : color.text.secondary, border: `1px solid ${store.aiRef ? "#6ee7b7" : color.border.default}`, background: store.aiRef ? "#ecfdf5" : "#fff" }}>
            <Sparkles size={15} strokeWidth={1.8} aria-hidden />AI 참고 {store.aiRef ? "켜짐" : "꺼짐"}
            <span className="hidden md:inline" style={{ fontWeight: 500, fontSize: 12.5, opacity: 0.85 }}>
              {store.aiRef ? "채팅과 편집기 AI가 묻지 않아도 이 위키를 읽고 인용해요" : "켜면 채팅과 편집기 AI가 이 위키를 읽고 인용해요"}
            </span>
          </button>
        </div>
      </section>

      <div className="mt-8 grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-8">
        <section>
          <SectionTitle>둘러보기</SectionTitle>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {WIKI_GROUPS.map((g) => (
              <div key={g} className="p-5" style={cardStyle}>
                <h3 className="mb-2.5" style={{ ...f, fontSize: 15, fontWeight: 700, color: color.text.primary }}>{g}</h3>
                <ul className="flex flex-col gap-1.5">
                  {store.docs.filter((d) => d.group === g).map((d) => (
                    <li key={d.id} style={{ ...f, fontSize: 13.5, lineHeight: "20px", color: color.text.secondary }}>
                      <button type="button" onClick={() => openDoc(d.id)} className={linkCls} style={{ color: color.brand, fontWeight: 600, fontSize: 14 }}>{docTitle(d.id)}</button>
                      <span className="ml-1.5">{d.summary}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
        <aside className="flex flex-col gap-8">
          <section>
            <SectionTitle icon={<Clock size={17} strokeWidth={2} aria-hidden />}
              right={<button type="button" onClick={() => go({ k: "recent" })} className={linkCls} style={{ ...f, fontSize: 13, fontWeight: 600, color: color.brand }}>기록 전체 보기</button>}>
              최근 바뀜
            </SectionTitle>
            <ul className="flex flex-col gap-2">
              {WIKI_LOG.slice(0, 5).map((l, i) => (
                <li key={i} className="px-4 py-3" style={{ ...cardStyle, boxShadow: "none" }}>
                  <div className="flex items-center gap-2">
                    <span style={{ ...f, fontSize: 12.5, color: color.text.secondary }}>{l.date}</span>
                    <Badge tone={LOG_TONE[l.kind]}>{l.kind}</Badge>
                  </div>
                  <p className="mt-1" style={{ ...f, fontSize: 14, fontWeight: 600, color: color.text.primary }}>{l.title}</p>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <SectionTitle icon={<Tag size={17} strokeWidth={2} aria-hidden />}>분류</SectionTitle>
            <CategoryPills cats={cats} go={go} />
          </section>
          <p className="px-4 py-3" style={{ ...f, fontSize: 13, lineHeight: "20px", color: color.text.secondary, border: `1px dashed ${color.border.default}`, borderRadius: radius.control }}>
            AI가 AGENTS.md 규칙에 따라 자료를 정리해요. 직접 고치거나 AI 채팅으로 바꿀 내용을 제안할 수 있고, 바뀐 기록도 볼 수 있어요.
          </p>
        </aside>
      </div>
    </Wrap>
  );
}

/* ───────── 분류 ───────── */

function useCategories(store: WikiStore) {
  return useMemo(() => {
    const m = new Map<string, number>();
    for (const d of store.docs) {
      m.set(d.type, (m.get(d.type) ?? 0) + 1);
      if (d.group) m.set(d.group, (m.get(d.group) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [store.docs]);
}

function CategoryPills({ cats, go }: { cats: [string, number][]; go: (v: WikiView) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {cats.map(([name, n]) => (
        <button key={name} type="button" onClick={() => go({ k: "category", name })}
          className={`h-8 px-3 rounded-full hover:bg-[#f1f5f9] ${focusRing}`}
          style={{ ...f, fontSize: 13, fontWeight: 500, color: "#1e293b", border: `1px solid ${color.border.default}`, background: "#fff" }}>
          {name} <span style={{ color: color.text.muted }}>{n}</span>
        </button>
      ))}
    </div>
  );
}

function PageHead({ title, sub }: { title: string; sub?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 style={{ ...f, fontSize: 26, fontWeight: 700, letterSpacing: "-0.8px", color: color.text.primary }}>{title}</h1>
      {sub && <div className="mt-1.5" style={{ ...f, fontSize: 14, color: color.text.secondary }}>{sub}</div>}
    </div>
  );
}

function DocRow({ d, onOpen }: { d: WikiDoc; onOpen: () => void }) {
  return (
    <li>
      <button type="button" onClick={onOpen} className={`w-full flex items-center gap-3 px-4 h-12 text-left hover:bg-[#f8fafc] ${focusRing}`}>
        <span className="size-2 rounded-full shrink-0" style={{ background: TYPE_COLOR[d.type] }} aria-hidden />
        <span className="shrink-0" style={{ ...f, fontSize: 14.5, fontWeight: 600, color: color.text.primary }}>{docTitle(d.id)}</span>
        <span className="flex-1 min-w-0 truncate" style={{ ...f, fontSize: 13, color: color.text.secondary }}>{d.summary}</span>
        <TypeBadge type={d.type} />
      </button>
    </li>
  );
}

function WikiCategories({ store, go }: { store: WikiStore; go: (v: WikiView) => void }) {
  const cats = useCategories(store);
  return (
    <Wrap>
      <PageHead title="분류" sub={`분류 ${cats.length}개. 종류와 묶음으로 나눠요.`} />
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
        {cats.map(([name, n]) => {
          const isType = (WIKI_TYPES as string[]).includes(name);
          return (
            <button key={name} type="button" onClick={() => go({ k: "category", name })}
              className={`p-4 text-left hover:border-[#cbd5e1] ${focusRing}`} style={cardStyle}>
              <div className="flex items-center gap-2">
                {isType && <span className="size-2 rounded-full" style={{ background: TYPE_COLOR[name as keyof typeof TYPE_COLOR] }} aria-hidden />}
                <span style={{ ...f, fontSize: 15, fontWeight: 700, color: color.text.primary }}>{name}</span>
              </div>
              <p className="mt-1" style={{ ...f, fontSize: 13, color: color.text.secondary }}>문서 {n}개</p>
            </button>
          );
        })}
      </div>
    </Wrap>
  );
}

function WikiCategory({ store, name, openDoc, go }: { store: WikiStore; name: string; openDoc: (id: string) => void; go: (v: WikiView) => void }) {
  const list = store.docs.filter((d) => d.type === name || d.group === name);
  return (
    <Wrap>
      <button type="button" onClick={() => go({ k: "categories" })} className={`${linkCls} mb-2`} style={{ ...f, fontSize: 13, fontWeight: 600, color: color.brand }}>분류</button>
      <PageHead title={name} sub={`문서 ${list.length}개`} />
      <ul className="overflow-hidden divide-y divide-[#f1f5f9]" style={cardStyle}>
        {list.map((d) => <DocRow key={d.id} d={d} onOpen={() => openDoc(d.id)} />)}
      </ul>
    </Wrap>
  );
}

/* ───────── 모든 문서 ───────── */

const CHO = ["ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
const SOFT: Record<string, string> = { ㄲ: "ㄱ", ㄸ: "ㄷ", ㅃ: "ㅂ", ㅆ: "ㅅ", ㅉ: "ㅈ" };
function initialOf(id: string) {
  const c = id.charCodeAt(0);
  if (c >= 0xac00 && c <= 0xd7a3) { const ch = CHO[Math.floor((c - 0xac00) / 588)]; return SOFT[ch] ?? ch; }
  if (/[0-9]/.test(id[0])) return "0-9";
  return id[0].toUpperCase();
}
const initialRank = (s: string) => (s === "0-9" ? 3 : /[A-Z]/.test(s) ? 2 : 1);

function WikiAll({ store, openDoc }: { store: WikiStore; openDoc: (id: string) => void }) {
  const groups = useMemo(() => {
    const m = new Map<string, WikiDoc[]>();
    for (const d of [...store.docs].sort((a, b) => a.id.localeCompare(b.id, "ko"))) {
      const k = initialOf(d.id);
      m.set(k, [...(m.get(k) ?? []), d]);
    }
    return [...m.entries()].sort((a, b) => initialRank(a[0]) - initialRank(b[0]) || a[0].localeCompare(b[0], "ko"));
  }, [store.docs]);
  return (
    <Wrap>
      <PageHead title="모든 문서" sub={`${store.docs.length}개`} />
      <div className="flex flex-wrap gap-1 mb-5" aria-label="첫 글자로 가기">
        {groups.map(([k]) => (
          <a key={k} href={`#wiki-ix-${k}`} onClick={(e) => { e.preventDefault(); document.getElementById(`wiki-ix-${k}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
            className={`min-w-9 h-9 px-2 rounded-lg flex items-center justify-center hover:bg-[#f1f5f9] ${focusRing}`}
            style={{ ...f, fontSize: 14, fontWeight: 600, color: "#334155", border: `1px solid ${color.border.default}`, background: "#fff" }}>{k}</a>
        ))}
      </div>
      <div className="flex flex-col gap-5">
        {groups.map(([k, list]) => (
          <section key={k} id={`wiki-ix-${k}`} className="scroll-mt-4">
            <h2 className="mb-2 px-1" style={{ ...f, fontSize: 15, fontWeight: 700, color: color.brand }}>{k}</h2>
            <ul className="overflow-hidden divide-y divide-[#f1f5f9]" style={cardStyle}>
              {list.map((d) => <DocRow key={d.id} d={d} onOpen={() => openDoc(d.id)} />)}
            </ul>
          </section>
        ))}
      </div>
    </Wrap>
  );
}

/* ───────── 검색 결과 ───────── */

function WikiSearch({ store, q, openDoc }: { store: WikiStore; q: string; openDoc: (id: string) => void }) {
  const t = q.replace(/_/g, " ");
  const hits = store.docs.filter((d) => docTitle(d.id).includes(t) || d.summary.includes(t) || store.textOf(d.id).includes(t));
  return (
    <Wrap>
      <PageHead title={`'${q}' 찾은 결과`} sub={hits.length ? `문서 ${hits.length}개에서 찾았어요.` : "찾은 문서가 없어요. 다른 말로 찾아보세요."} />
      {hits.length > 0 && (
        <ul className="overflow-hidden divide-y divide-[#f1f5f9]" style={cardStyle}>
          {hits.map((d) => <DocRow key={d.id} d={d} onOpen={() => openDoc(d.id)} />)}
        </ul>
      )}
    </Wrap>
  );
}

/* ───────── 최근 바뀜 ───────── */

function WikiRecent({ store, openDoc }: { store: WikiStore; openDoc: (id: string) => void }) {
  const edited = [...store.docs].sort((a, b) => store.updatedAt(b.id).localeCompare(store.updatedAt(a.id)) || a.id.localeCompare(b.id, "ko")).slice(0, 20);
  return (
    <Wrap wide>
      <PageHead title="최근 바뀜" />
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-8">
        <section>
          <SectionTitle>위키 기록</SectionTitle>
          <ol className="flex flex-col gap-3">
            {WIKI_LOG.map((l, i) => (
              <li key={i} className="p-5" style={cardStyle}>
                <div className="flex items-center gap-2">
                  <span style={{ ...f, fontSize: 13, color: color.text.secondary }}>{l.date}</span>
                  <Badge tone={LOG_TONE[l.kind]}>{l.kind}</Badge>
                </div>
                <p className="mt-1.5" style={{ ...f, fontSize: 15.5, fontWeight: 700, color: color.text.primary }}>{l.title}</p>
                <ul className="mt-2 flex flex-col gap-1">
                  {l.detail.map((t, j) => (
                    <li key={j} style={{ ...f, fontSize: 13.5, lineHeight: "21px", color: "#475569" }}>
                      <Inline text={t} exists={store.exists} onOpen={openDoc} />
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <SectionTitle>최근 고친 문서</SectionTitle>
          <ul className="overflow-hidden divide-y divide-[#f1f5f9]" style={cardStyle}>
            {edited.map((d) => (
              <li key={d.id}>
                <button type="button" onClick={() => openDoc(d.id)} className={`w-full px-4 py-2.5 text-left hover:bg-[#f8fafc] ${focusRing}`}>
                  <span className="block truncate" style={{ ...f, fontSize: 14, fontWeight: 600, color: color.brand }}>{docTitle(d.id)}</span>
                  <span style={{ ...f, fontSize: 12.5, color: color.text.secondary }}>{fmtShort(store.updatedAt(d.id))}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Wrap>
  );
}

/* ───────── 문서 ───────── */

function FourbroLogo() {
  return (
    <div className="flex items-center justify-center gap-2.5 py-6" aria-label="fourbro 로고">
      <span className="size-9 rotate-45 rounded-[8px]" style={{ background: "linear-gradient(135deg,#60a5fa,#1d4ed8)" }} aria-hidden />
      <span style={{ ...f, fontSize: 30, fontWeight: 700, letterSpacing: "-1px", color: "#1e3a8a" }}>fourbro</span>
    </div>
  );
}

function WikiDocView({ store, id, go, openDoc }: { store: WikiStore; id: string; go: (v: WikiView) => void; openDoc: (id: string) => void }) {
  const d = store.byId.get(id);
  const [tocOpen, setTocOpen] = useState(true);
  if (!d) return <Wrap><PageHead title="없는 문서예요" sub="목록에서 다른 문서를 골라 주세요." /></Wrap>;
  const md = store.textOf(id);
  const heads = headingsOf(md);
  const back = store.backlinksOf(id);
  const sources = d.sources ?? [];
  const scrollTo = (el: string) => document.getElementById(el)?.scrollIntoView({ behavior: "smooth", block: "start" });
  return (
    <Wrap wide>
      <h1 style={{ ...f, fontSize: 28, fontWeight: 800, letterSpacing: "-0.9px", lineHeight: "36px", color: color.text.primary }}>{d.heading ?? docTitle(d.id)}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => scrollTo("wiki-backlinks")} title="이 문서를 가리키는 문서"
          className={`h-8 px-2.5 rounded-lg flex items-center gap-1.5 hover:bg-[#f1f5f9] ${focusRing}`}
          style={{ ...f, fontSize: 13, fontWeight: 600, color: "#334155", border: `1px solid ${color.border.default}`, background: "#fff" }}>
          <Link2 size={14} strokeWidth={2} aria-hidden />{back.length}
        </button>
        <button type="button" onClick={() => showToast("원본 파일은 데스크톱 앱에서 열려요.")}
          className={`h-8 px-2.5 rounded-lg flex items-center gap-1.5 hover:bg-[#f1f5f9] ${focusRing}`}
          style={{ ...f, fontSize: 13, fontWeight: 600, color: "#334155", border: `1px solid ${color.border.default}`, background: "#fff" }}>
          <FileText size={14} strokeWidth={2} aria-hidden />원본 열기
        </button>
        <button type="button" onClick={() => go({ k: "edit", id })}
          className={`h-8 px-2.5 rounded-lg flex items-center gap-1.5 hover:bg-[#f1f5f9] ${focusRing}`}
          style={{ ...f, fontSize: 13, fontWeight: 600, color: "#334155", border: `1px solid ${color.border.default}`, background: "#fff" }}>
          편집
        </button>
      </div>
      <div className="mt-3"><Meta items={[`최근 수정 ${store.updatedAt(id).slice(0, 10)}`, `문서 파일 wiki/${d.id}.md`, `출처 ${sources.length}개`]} /></div>

      <div className="mt-6 flex flex-col-reverse xl:flex-row gap-6 items-start">
        <article className="flex-1 min-w-0 w-full">
          {heads.length > 0 && (
            <div className="inline-block min-w-[220px] mb-4 px-4 py-3" style={{ background: color.surface.subtle, border: `1px solid ${color.border.default}`, borderRadius: 12 }}>
              <div className="flex items-center justify-between gap-6">
                <span style={{ ...f, fontSize: 13.5, fontWeight: 700, color: color.text.primary }}>목차</span>
                <button type="button" onClick={() => setTocOpen((v) => !v)} className={linkCls} style={{ ...f, fontSize: 12.5, color: color.brand }}>{tocOpen ? "숨기기" : "보기"}</button>
              </div>
              {tocOpen && (
                <ol className="mt-2 flex flex-col gap-1">
                  {heads.map((h) => (
                    <li key={h.id}><button type="button" onClick={() => scrollTo(h.id)} className={linkCls} style={{ ...f, fontSize: 13.5, color: color.brand }}>{h.num}. {h.text}</button></li>
                  ))}
                </ol>
              )}
            </div>
          )}
          <WikiMarkdown md={md} exists={store.exists} onOpen={openDoc} onSource={(c) => scrollTo(`src-${c}`)} />

          {sources.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-3 pb-2" style={{ ...f, fontSize: 18, fontWeight: 700, color: color.text.primary, borderBottom: `1px solid ${color.border.default}` }}>출처</h2>
              <ul className="flex flex-col gap-2.5">
                {sources.map((c) => (
                  <li key={c} id={`src-${c}`} className="flex gap-3 scroll-mt-4" style={{ ...f, fontSize: 13.5, lineHeight: "21px", color: "#475569" }}>
                    <span className="shrink-0 font-semibold" style={{ color: color.brand }}>[{c}]</span>
                    <span>{WIKI_SOURCES[c] ?? "출처목록에서 확인해요."}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="mt-10 px-4 py-3 flex flex-wrap items-center gap-2" style={{ background: color.surface.subtle, border: `1px solid ${color.border.default}`, borderRadius: 12 }}>
            <span style={{ ...f, fontSize: 13.5, fontWeight: 700, color: color.text.primary }}>분류</span>
            {[d.type, d.group].filter(Boolean).map((c) => (
              <button key={c} type="button" onClick={() => go({ k: "category", name: c! })} className={linkCls} style={{ ...f, fontSize: 13.5, color: color.brand }}>{c}</button>
            ))}
          </div>

          <section id="wiki-backlinks" className="mt-6 scroll-mt-4">
            <h2 className="mb-2" style={{ ...f, fontSize: 15, fontWeight: 700, color: color.text.primary }}>이 문서를 가리키는 문서 <span style={{ color: color.text.muted }}>{back.length}</span></h2>
            {back.length ? (
              <div className="flex flex-wrap gap-1.5">
                {back.map((b) => (
                  <button key={b} type="button" onClick={() => openDoc(b)} className={`h-8 px-3 rounded-full hover:bg-[#f1f5f9] ${focusRing}`}
                    style={{ ...f, fontSize: 13, fontWeight: 500, color: color.brand, border: `1px solid ${color.border.default}`, background: "#fff" }}>{docTitle(b)}</button>
                ))}
              </div>
            ) : <p style={{ ...f, fontSize: 13.5, color: color.text.secondary }}>아직 이 문서를 가리키는 문서가 없어요.</p>}
          </section>
        </article>

        {d.infobox && (
          <aside className="w-full xl:w-[340px] shrink-0 overflow-hidden" style={cardStyle} aria-label="정보 상자">
            <div className="h-10 flex items-center justify-center" style={{ background: "#1e3a8a", ...f, fontSize: 14, fontWeight: 700, color: "#fff" }}>{docTitle(d.id)}</div>
            {d.infobox.image === "fourbro" && <FourbroLogo />}
            <dl className="divide-y divide-[#f1f5f9]" style={{ borderTop: `1px solid ${color.border.default}` }}>
              {d.infobox.rows.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[76px_1fr] gap-3 px-4 py-2.5">
                  <dt style={{ ...f, fontSize: 13, fontWeight: 700, color: color.text.primary }}>{k}</dt>
                  <dd style={{ ...f, fontSize: 13, lineHeight: "20px", color: "#475569" }}><Inline text={v} exists={store.exists} onOpen={openDoc} /></dd>
                </div>
              ))}
            </dl>
          </aside>
        )}
      </div>
    </Wrap>
  );
}

