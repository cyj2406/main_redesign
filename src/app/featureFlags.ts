/**
 * 시안 스위치(2026-12-04).
 *
 * RECOMMEND_HELPER
 *   true  → 검색창 안 버튼이 "무엇을 만들지 추천받기" 화면(home/RecommendScreen.tsx)을 연다.
 *           막연한 사람이 한 줄을 적으면 결과물 2~3개와 템플릿을 추천하고, 고르면 편집기로 간다.
 *   false → 예전 "요청 작성 도우미"(home/RequestHelpScreen.tsx: 만들 작업 → 주제 → 템플릿 확인 → AI 작업 화면)로 돌아간다.
 * 예전 화면 파일은 지우지 않았다. 이 값 하나만 바꾸면 이름, 툴팁, 안내 말풍선, 열리는 화면이 모두 같이 바뀐다.
 */
export const RECOMMEND_HELPER = true;

export const HELPER_NAME = RECOMMEND_HELPER ? "무엇을 만들지 추천받기" : "요청 작성 도우미";
export const HELPER_TIP = RECOMMEND_HELPER
  ? "하고 싶은 일을 한 줄로 적으면 만들 결과물과 템플릿을 골라 드려요."
  : "몇 가지 질문에 답하면 요청 내용을 정리해 드려요.";
