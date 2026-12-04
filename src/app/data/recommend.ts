import type { ToolIconId } from "@/app/components/common/ToolIcon";
import type { EditorTarget } from "@/app/components/doceditor/docTemplates";

/**
 * "무엇을 만들지 추천받기" 규칙(2026-12-04, 시안).
 * 한 줄 문장 + 고른 목적 · 쓸 곳 → 결과물 2~3개. 실제 서비스에서는 AI가 고르지만 화면은 같다.
 * 결과물 이름과 아이콘은 홈 기능 격자(featureCatalog)와 같다.
 */

export type Purpose = "promo" | "sell" | "notice" | "recruit" | "report";
export type Place = "sns" | "store" | "link" | "present" | "print";

export const PURPOSES: [Purpose, string][] = [["promo", "홍보"], ["sell", "판매"], ["notice", "안내"], ["recruit", "모집"], ["report", "보고"]];
export const PLACES: [Place, string][] = [["sns", "SNS"], ["store", "스마트스토어"], ["link", "링크 공유"], ["present", "발표"], ["print", "인쇄"]];

/** 문장 속 낱말로 목적과 쓸 곳을 짐작한다(고른 칩이 있으면 칩이 먼저) */
const PURPOSE_WORDS: Record<Purpose, RegExp> = {
  promo: /홍보|광고|알리|이벤트|할인|행사|오픈|출시|신메뉴|캠페인|마케팅/,
  sell: /판매|팔|상품|제품|스토어|쇼핑|구매|주문/,
  notice: /안내|공지|휴무|일정|변경|알림|공문|가이드/,
  recruit: /모집|신청|참가|채용|구인|회원|수강/,
  report: /보고|실적|회의|결과|분석|정리|성과|계획|제안/,
};
const PLACE_WORDS: Record<Place, RegExp> = {
  sns: /인스타|SNS|sns|피드|릴스|쇼츠|틱톡|페이스북|블로그/,
  store: /스마트스토어|쿠팡|쇼핑몰|스토어|오픈마켓|상세/,
  link: /링크|웹|홈페이지|사이트|페이지|카톡|문자/,
  present: /발표|회의|PT|피티|세미나|강의|미팅|보고회/,
  print: /인쇄|전단|브로셔|리플렛|포스터|현수막|책자|카탈로그/,
};

export function guessPurpose(text: string): Purpose | undefined {
  return (Object.keys(PURPOSE_WORDS) as Purpose[]).find((p) => PURPOSE_WORDS[p].test(text));
}
export function guessPlace(text: string): Place | undefined {
  return (Object.keys(PLACE_WORDS) as Place[]).find((p) => PLACE_WORDS[p].test(text));
}

export interface Candidate { id: string; name: string; icon: ToolIconId; target: EditorTarget }
const C: Record<string, Candidate> = {
  cardnews: { id: "cardnews", name: "카드뉴스", icon: "card-news", target: { kind: "image", preset: "cardnews" } },
  image: { id: "image", name: "이미지", icon: "image", target: { kind: "image", preset: "image" } },
  detail: { id: "detail", name: "상세페이지", icon: "detail-page", target: { kind: "image", preset: "detail" } },
  landing: { id: "landing", name: "랜딩페이지", icon: "landing-page", target: { kind: "image", preset: "landing" } },
  webslide: { id: "webslide", name: "웹 슬라이드", icon: "web-slide", target: { kind: "image", preset: "webslide" } },
  video: { id: "video", name: "영상", icon: "video", target: { kind: "video" } },
  ppt: { id: "ppt", name: "PPTX", icon: "pptx", target: { kind: "ppt" } },
  word: { id: "word", name: "DOCX", icon: "docx", target: { kind: "word" } },
  hangul: { id: "hangul", name: "HWP", icon: "hwp", target: { kind: "hangul" } },
  excel: { id: "excel", name: "XLSX", icon: "xlsx", target: { kind: "excel" } },
  layout: { id: "layout", name: "Layout", icon: "layout", target: { kind: "layout" } },
};

/** 결과물마다 "왜 이걸 추천하는지" 한 줄. 쓸 곳에 따라 말을 바꾼다 */
const REASON: Record<string, Partial<Record<Place | "any", string>>> = {
  cardnews: { sns: "인스타그램 피드에 여러 장으로 넘겨 보게 올리기 좋아요", any: "핵심을 여러 장에 나눠 SNS에 올리기 좋아요" },
  image: { sns: "피드나 스토리에 한 장으로 바로 올릴 수 있어요", store: "상품 대표 이미지나 배너로 쓰기 좋아요", any: "배너, 썸네일처럼 한 장으로 보여 줄 때 좋아요" },
  detail: { store: "스마트스토어 상품 페이지에 그대로 넣을 수 있어요", any: "상품의 장점과 가격을 길게 차례로 보여 줘요" },
  landing: { link: "링크 하나로 보내면 누구나 휴대폰에서 바로 열어요", any: "신청 버튼까지 한 페이지에 담아 링크로 공유해요" },
  webslide: { link: "링크로 보내면 넘겨 보는 발표 자료가 돼요", present: "화면에 띄워 넘기며 발표하기 좋아요", any: "웹에서 넘겨 보는 짧은 발표 자료예요" },
  video: { sns: "릴스나 쇼츠로 올리면 더 많이 보여요", any: "짧은 영상으로 눈길을 끌 수 있어요" },
  ppt: { present: "회의실 화면에 띄워 발표하기 좋아요", any: "파워포인트로 열고 고칠 수 있는 발표 자료예요" },
  word: { any: "보고서나 제안서처럼 글이 많은 문서에 맞아요" },
  hangul: { print: "공문이나 안내문을 한글 파일로 인쇄할 수 있어요", any: "공문, 신청서처럼 한글 파일이 필요할 때 써요" },
  excel: { any: "숫자와 표를 정리하고 계산할 때 좋아요" },
  layout: { print: "브로셔나 리플렛을 인쇄용으로 배치해요", any: "글과 사진을 책자처럼 배치해요" },
};
export const reasonFor = (id: string, place?: Place) => REASON[id][place ?? "any"] ?? REASON[id].any ?? "";

/** 목적 × 쓸 곳 → 추천 순서. 쓸 곳을 모르면 목적만으로 */
const BY_PURPOSE: Record<Purpose, string[]> = {
  promo: ["cardnews", "landing", "video", "image"],
  sell: ["detail", "image", "cardnews", "landing"],
  notice: ["cardnews", "hangul", "landing", "image"],
  recruit: ["landing", "cardnews", "hangul"],
  report: ["ppt", "word", "webslide", "excel"],
};
const BY_PLACE: Record<Place, string[]> = {
  sns: ["cardnews", "image", "video"],
  store: ["detail", "image"],
  link: ["landing", "webslide"],
  present: ["ppt", "webslide"],
  print: ["layout", "hangul", "word"],
};

export interface Recommendation { purpose?: Purpose; place?: Place; guessed: boolean; items: Candidate[] }

export function recommend(text: string, chosenPurpose?: Purpose, chosenPlace?: Place): Recommendation {
  const purpose = chosenPurpose ?? guessPurpose(text);
  const place = chosenPlace ?? guessPlace(text);
  const score = new Map<string, number>();
  const add = (ids: string[], w: number) => ids.forEach((id, i) => score.set(id, (score.get(id) ?? 0) + w - i * 0.3));
  if (purpose) add(BY_PURPOSE[purpose], 3);
  if (place) add(BY_PLACE[place], 4);
  if (!purpose && !place) add(BY_PURPOSE.promo, 1);
  const items = [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => C[id]);
  return { purpose, place, guessed: !purpose || !place, items };
}

export const RECOMMEND_SAMPLES = [
  "가을 할인 행사를 인스타그램에 알리고 싶어요",
  "새로 나온 수제 쿠키를 스마트스토어에서 팔아요",
  "다음 주 회의에서 3분기 실적을 보고해요",
  "주말 원데이 클래스 참가자를 모집해요",
];
