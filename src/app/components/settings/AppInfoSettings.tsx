import { useState } from "react";
import { Download, FolderOpen, RefreshCw } from "lucide-react";

import { Button } from "@/app/components/common/Button";
import { showToast } from "@/app/components/common/Toast";
import { IconTooltip } from "@/app/components/viewer/IconTooltip";
import { color, f } from "@/app/styleTokens";

import { SettingsCard, SettingsSectionHead } from "./SettingsKit";

/**
 * 설정 › 앱 정보(2026-12-04). 설정 목록 맨 아래 탭.
 * 원래 딸깍 데스크톱은 AI 연결 탭 아래에 앱 버전과 로그를 뒀는데, AI 연결과 상관이 없고
 * 버전을 찾는 사람이 AI 연결을 열어 볼 가능성이 낮아 탭을 따로 뺐다.
 * 이용약관, 개인정보 처리방침, 오픈소스 고지가 생기면 이 탭의 카드에 줄로 더한다.
 */
export const APP_VERSION = "0.6.0";
export const APP_COMMIT = "4ea768a19";
const LOG_PATH = "~/Library/Application Support/net.ddalkkak.desktop/logs";

/** 시안용: 업데이트 확인을 누르면 이 버전이 새로 나온 것처럼 보여 준다 */
const MOCK_NEXT_VERSION = "0.7.0";

/**
 * 업데이트 상태. 딸깍 데스크톱은 자동 업데이트가 없고, 새 버전은 설치 파일을 받아 다시 설치한다.
 *   latest → (업데이트 확인) checking → available: "새 버전이 나왔어요" + [설치 파일 받기]
 * 받은 설치 파일을 열어 설치하면 앱이 새 버전으로 바뀐다. 지금 쓰던 작업과 설정은 그대로 남는다.
 */
type UpdateState = "latest" | "checking" | "available";

export function AppInfoSettings() {
  const [state, setState] = useState<UpdateState>("latest");
  const checkUpdate = () => {
    setState("checking");
    window.setTimeout(() => setState("available"), 800);
  };
  const download = () => showToast("설치 파일을 받고 있어요. 받은 파일을 열어 설치해 주세요.");

  return (
    <div className="flex flex-col gap-4" style={f}>
      <SettingsSectionHead title="앱 정보" desc="새 버전이 나오면 설치 파일을 받아 다시 설치해요. 작업과 설정은 그대로 남아요." />
      <SettingsCard>
        <div className="flex items-center gap-3 px-4 py-3.5">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2" style={{ fontSize: 14, fontWeight: 600, color: color.text.primary }}>
              딸깍 데스크톱 {APP_VERSION}
              <span className="font-mono rounded-[6px] px-1.5 py-0.5" style={{ fontSize: 12, fontWeight: 400, color: color.text.secondary, background: color.surface.hover }}>{APP_COMMIT}</span>
            </p>
            {state === "available"
              ? (
                <p className="flex items-center gap-1.5" style={{ fontSize: 13, color: color.brand, fontWeight: 500, marginTop: 1 }} aria-live="polite">
                  <span className="size-1.5 rounded-full" style={{ background: color.brand }} aria-hidden />
                  새 버전 {MOCK_NEXT_VERSION}이 나왔어요. 설치 파일을 받아 설치하면 바뀌어요
                </p>
              )
              : <p style={{ fontSize: 13, color: "#047857", marginTop: 1 }}>최신 버전이에요</p>}
          </div>
          {state === "available" ? (
            <Button variant="primary" size="md" onClick={download}>
              <Download size={15} strokeWidth={2} />설치 파일 받기
            </Button>
          ) : (
            <Button variant="secondary" size="md" loading={state === "checking"} onClick={checkUpdate}>
              <RefreshCw size={15} strokeWidth={1.8} />업데이트 확인
            </Button>
          )}
        </div>
        <div className="flex items-center gap-3 px-4 py-3.5" style={{ borderTop: `1px solid ${color.surface.hover}` }}>
          <div className="min-w-0 flex-1">
            <p style={{ fontSize: 14, fontWeight: 600, color: color.text.primary }}>문제가 생겼나요?</p>
            <p style={{ fontSize: 13, color: color.text.secondary, marginTop: 1 }}>문의할 때 로그 폴더의 파일을 함께 보내 주세요.</p>
          </div>
          <IconTooltip label={LOG_PATH}>
            <span><Button variant="secondary" size="md" onClick={() => showToast("로그 폴더는 데스크톱 앱에서 열 수 있어요.")}>
              <FolderOpen size={15} strokeWidth={1.8} />로그 폴더 열기
            </Button></span>
          </IconTooltip>
        </div>
      </SettingsCard>
    </div>
  );
}
