/**
 * 콘텐츠 제작 종류별 편집기 설정(2026-12-04).
 * 홈 "콘텐츠 제작"의 이미지 · 카드뉴스 · 상세페이지 · 웹 슬라이드 · 랜딩페이지는 모두 이미지 편집기(DocEditor kind "image")로 들어간다.
 * 편집기 모양은 같고 아래 값(이름, 아이콘, 캔버스 크기, 템플릿)만 다르다. 템플릿은 docTemplates.ts 의 preset 으로 나뉜다.
 */
import artImage from "@/assets/home/features/image.png";
import artCardnews from "@/assets/home/features/cardnews.png";
import artDetail from "@/assets/home/features/detail-page.png";
import artWebSlide from "@/assets/home/features/web-slide.png";
import artLanding from "@/assets/home/features/landing-page.png";

import type { ContentPreset, PaperLayout } from "./docTemplates";

export interface ContentPresetConf {
  /** 상단 바 편집기 이름 */
  appName: string;
  /** 짧은 이름(다운로드 창 제목, AI 안내) */
  label: string;
  icon: string;
  /** 새 파일 이름 */
  untitled: string;
  /** 캔버스 모양(가로:세로는 PaperThumb.layoutRatio) */
  layout: PaperLayout;
  /** 캔버스 실제 크기(px) */
  width: number;
  height: number;
  /** 템플릿 검색창 안내 */
  searchHint: string;
  /** 템플릿 패널 맨 앞 빈 칸 이름 */
  blank: string;
  /** 딸깍 AI 입력창 예시 */
  example: string;
}

export const CONTENT_PRESET: Record<ContentPreset, ContentPresetConf> = {
  image: { appName: "이미지 디자인", label: "이미지", icon: artImage, untitled: "제목 없는 이미지", layout: "square", width: 1080, height: 1080, searchHint: "할인, 썸네일, 배너…", blank: "빈 캔버스", example: "가을 할인 이벤트 이미지 만들어 줘" },
  cardnews: { appName: "카드뉴스", label: "카드뉴스", icon: artCardnews, untitled: "제목 없는 카드뉴스", layout: "portrait", width: 1080, height: 1350, searchHint: "체크리스트, 신메뉴, 공지…", blank: "빈 카드뉴스", example: "이사 전 체크리스트 카드뉴스 5장 만들어 줘" },
  detail: { appName: "상세페이지", label: "상세페이지", icon: artDetail, untitled: "제목 없는 상세페이지", layout: "tall", width: 860, height: 1720, searchHint: "디저트, 화장품, 가전…", blank: "빈 상세페이지", example: "수제 쿠키 상세페이지 만들어 줘" },
  webslide: { appName: "웹 슬라이드", label: "웹 슬라이드", icon: artWebSlide, untitled: "제목 없는 웹 슬라이드", layout: "slide", width: 1920, height: 1080, searchHint: "서비스 소개, 강의, 보고…", blank: "빈 웹 슬라이드", example: "우리 서비스 소개 웹 슬라이드 5장 만들어 줘" },
  landing: { appName: "랜딩페이지", label: "랜딩페이지", icon: artLanding, untitled: "제목 없는 랜딩페이지", layout: "web", width: 1440, height: 900, searchHint: "서비스 소개, 이벤트, 모집…", blank: "빈 랜딩페이지", example: "연말 할인 이벤트 랜딩페이지 만들어 줘" },
};
