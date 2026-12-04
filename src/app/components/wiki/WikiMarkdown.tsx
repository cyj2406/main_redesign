import { Fragment, type ReactNode } from "react";

import { color, f } from "@/app/styleTokens";

/**
 * 위키 본문 그리기(2026-12-04). 개발 서버 위키가 쓰는 마크다운 중 실제로 쓰는 것만 다룬다:
 * # 제목(문서 머리에서 따로 그리므로 본문에서는 뺀다), ## 소제목(번호를 붙여 목차와 맞춘다),
 * - 목록, 1. 번호 목록, 빈 줄로 나눈 문단, [[링크]], [S02] 출처, **굵게**.
 * 없는 문서로 가는 링크는 빨간 링크(위키 관례)로 그린다.
 */

export interface WikiHeading { id: string; num: number; text: string }

export function stripFrontMatter(md: string) {
  return md.replace(/^---\n[\s\S]*?\n---\n?/, "");
}

export function headingsOf(md: string): WikiHeading[] {
  let n = 0;
  return stripFrontMatter(md).split("\n").filter((l) => l.startsWith("## ")).map((l) => {
    n += 1;
    return { id: `h-${n}`, num: n, text: l.slice(3).trim() };
  });
}

const linkStyle = { color: color.brand, fontWeight: 500 } as const;

/** 한 줄 안의 [[링크]], [S02], **굵게** */
export function Inline({ text, exists, onOpen, onSource }: { text: string; exists: (id: string) => boolean; onOpen: (id: string) => void; onSource?: (code: string) => void }) {
  const out: ReactNode[] = [];
  const re = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|\[([SW]\d{2})\]|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) {
      const id = m[1].split("#")[0].trim().replace(/ /g, "_");
      const label = (m[2] ?? m[1].split("#")[0]).replace(/_/g, " ");
      const ok = exists(id);
      out.push(
        <button key={k++} type="button" onClick={() => ok && onOpen(id)}
          className="hover:underline underline-offset-2 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]"
          style={ok ? linkStyle : { color: "#dc2626", fontWeight: 500, cursor: "default" }}
          title={ok ? undefined : "아직 없는 문서예요"}>
          {label}
        </button>,
      );
    } else if (m[3]) {
      out.push(
        <button key={k++} type="button" onClick={() => onSource?.(m![3])}
          className="align-super text-[11px] px-0.5 hover:underline rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-[#4f7bff]"
          style={{ color: color.brand }}>
          [{m[3]}]
        </button>,
      );
    } else if (m[4]) {
      out.push(<strong key={k++} style={{ fontWeight: 700, color: color.text.primary }}>{m[4]}</strong>);
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out.map((x, i) => <Fragment key={i}>{x}</Fragment>)}</>;
}

export function WikiMarkdown({ md, exists, onOpen, onSource, lead = true }: { md: string; exists: (id: string) => boolean; onOpen: (id: string) => void; onSource?: (code: string) => void; lead?: boolean }) {
  const lines = stripFrontMatter(md).split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let h = 0;
  let firstPara = true;
  const body = { ...f, fontSize: 15, lineHeight: "26px", color: "#334155", letterSpacing: "-0.2px" } as const;
  const inl = (t: string) => <Inline text={t} exists={exists} onOpen={onOpen} onSource={onSource} />;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim() || l.startsWith("# ")) { i++; continue; }
    if (l.startsWith("## ")) {
      h += 1;
      blocks.push(
        <h2 key={`h${i}`} id={`h-${h}`} className="mt-8 mb-3 pb-2 scroll-mt-24" style={{ ...f, fontSize: 20, fontWeight: 700, letterSpacing: "-0.5px", color: color.text.primary, borderBottom: `1px solid ${color.border.default}` }}>
          <span style={{ color: color.brand }}>{h}.</span> {l.slice(3)}
        </h2>,
      );
      i++; continue;
    }
    if (/^(- |\d+\. )/.test(l)) {
      const ordered = /^\d+\. /.test(l);
      const items: string[] = [];
      while (i < lines.length && /^(- |\d+\. )/.test(lines[i])) { items.push(lines[i].replace(/^(- |\d+\. )/, "")); i++; }
      const Tag = ordered ? "ol" : "ul";
      blocks.push(
        <Tag key={`l${i}`} className={`my-2 pl-6 flex flex-col gap-1.5 ${ordered ? "list-decimal" : "list-disc"}`} style={body}>
          {items.map((t, j) => <li key={j} className="pl-1">{inl(t)}</li>)}
        </Tag>,
      );
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#|- |\d+\. )/.test(lines[i])) { para.push(lines[i]); i++; }
    const isLead = lead && firstPara && h === 0;
    firstPara = false;
    blocks.push(
      isLead ? (
        <p key={`p${i}`} className="my-3 pl-4 py-1" style={{ ...body, borderLeft: `3px solid ${color.brand}` }}>{inl(para.join(" "))}</p>
      ) : (
        <p key={`p${i}`} className="my-3" style={body}>{inl(para.join(" "))}</p>
      ),
    );
  }
  return <div>{blocks}</div>;
}
