import { useCallback, useEffect, useMemo, useState } from "react";

import { WIKI_DOCS, WIKI_UPLOADED_AT, docMarkdown, type WikiDoc } from "./wikiData";

/**
 * 회사 위키 시안의 저장소(2026-12-04). 고친 본문과 버전 기록을 이 브라우저에만 남긴다.
 * 실제 서비스는 위키 폴더(wiki/*.md)와 git 기록이 이 자리를 맡는다.
 */

export type VersionHow = "업로드" | "직접 편집" | "AI 제안" | "되돌리기";
export interface WikiVersion { at: string; who: string; how: VersionHow; note?: string; text: string }

interface Persisted { texts: Record<string, string>; versions: Record<string, WikiVersion[]>; aiRef: boolean }

const KEY = "ddalkkak.wiki.v1";
const EVENT = "ddalkkak:wiki";

function load(): Persisted {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Persisted | null;
    if (v && v.texts && v.versions) return { aiRef: true, ...v };
  } catch { /* 처음 상태로 */ }
  return { texts: {}, versions: {}, aiRef: true };
}

export function useWikiStore() {
  const [s, setS] = useState<Persisted>(load);
  useEffect(() => {
    const on = () => setS(load());
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  const save = useCallback((next: Persisted) => {
    setS(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* 이번 세션만 */ }
  }, []);

  const docs = WIKI_DOCS;
  const byId = useMemo(() => new Map(docs.map((d) => [d.id, d])), [docs]);
  const exists = useCallback((id: string) => byId.has(id), [byId]);
  const original = useCallback((d: WikiDoc) => docMarkdown(d, docs), [docs]);
  const textOf = useCallback((id: string) => {
    const d = byId.get(id);
    return s.texts[id] ?? (d ? original(d) : "");
  }, [byId, s.texts, original]);
  const versionsOf = useCallback((id: string): WikiVersion[] => {
    const d = byId.get(id);
    const first: WikiVersion = { at: WIKI_UPLOADED_AT, who: "운영자", how: "업로드", text: d ? original(d) : "" };
    return [first, ...(s.versions[id] ?? [])];
  }, [byId, s.versions, original]);
  const updatedAt = useCallback((id: string) => { const v = versionsOf(id); return v[v.length - 1].at; }, [versionsOf]);

  const commit = useCallback((id: string, text: string, how: VersionHow, note?: string) => {
    const at = new Date().toISOString().slice(0, 19);
    save({
      ...s,
      texts: { ...s.texts, [id]: text },
      versions: { ...s.versions, [id]: [...(s.versions[id] ?? []), { at, who: "나", how, note: note?.trim() || undefined, text }] },
    });
  }, [s, save]);

  const setAiRef = useCallback((on: boolean) => save({ ...s, aiRef: on }), [s, save]);

  /** 본문의 [[링크]]까지 더한 나가는 연결 */
  const linksOf = useCallback((id: string) => {
    const d = byId.get(id);
    const set = new Set(d?.links ?? []);
    for (const m of textOf(id).matchAll(/\[\[([^\]|#]+)/g)) {
      const t = m[1].trim().replace(/ /g, "_");
      if (t !== id && byId.has(t)) set.add(t);
    }
    return [...set];
  }, [byId, textOf]);
  const backlinksOf = useCallback((id: string) => docs.filter((d) => d.id !== id && linksOf(d.id).includes(id)).map((d) => d.id), [docs, linksOf]);

  return { docs, byId, exists, textOf, versionsOf, updatedAt, commit, aiRef: s.aiRef, setAiRef, linksOf, backlinksOf };
}

export type WikiStore = ReturnType<typeof useWikiStore>;

/** "2026. 11. 25. 오후 5:08:33" */
export function fmtFull(iso: string) {
  const d = new Date(iso);
  const h = d.getHours();
  const ap = h < 12 ? "오전" : "오후";
  const hh = h % 12 === 0 ? 12 : h % 12;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}. ${ap} ${hh}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
/** "2026-11-25 17:08" */
export function fmtShort(iso: string) {
  return iso.slice(0, 16).replace("T", " ");
}
