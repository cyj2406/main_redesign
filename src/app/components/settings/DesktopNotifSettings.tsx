import { Bell, ExternalLink } from "lucide-react";

import { Button } from "@/app/components/common/Button";
import { showToast } from "@/app/components/common/Toast";
import { f } from "@/app/styleTokens";

/**
 * 설정 › 알림 아래쪽 운영체제 안내와 버튼(2026-12-04).
 * 처음엔 "데스크톱 알림" 토글을 따로 뒀지만 위 "작업 알림 받기"와 하는 일이 같아 토글은 하나로 합쳤다.
 * 여기엔 허용 안내, [시스템 알림 설정 열기], [테스트 알림 보내기]만 남는다.
 * 웹 시안이라 시스템 설정 열기는 안내만 하고, 테스트 알림은 브라우저 알림이 허용돼 있으면 실제로 한 번 띄운다.
 */
function osName() {
  const p = typeof navigator === "undefined" ? "" : navigator.userAgent;
  return /Mac/i.test(p) ? "macOS" : /Win/i.test(p) ? "Windows" : "운영체제";
}

/** hint=false: 위에 브라우저 차단 안내가 이미 있으면 운영체제 안내 줄은 숨긴다(안내 두 줄이 겹치지 않게) */
export function DesktopNotifSettings({ enabled, hint = true }: { enabled: boolean; hint?: boolean }) {
  const os = osName();

  const sendTest = () => {
    if (!enabled) { showToast("작업 알림 받기를 먼저 켜 주세요.", "error"); return; }
    const body = "테스트 알림이에요. 작업이 끝나면 이렇게 알려 드려요.";
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      new Notification("딸깍", { body });
      showToast("테스트 알림을 보냈어요.");
    } else {
      showToast(`테스트 알림을 보냈어요. 안 보이면 ${os} 알림 설정을 확인해 주세요.`);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {hint && <p style={{ ...f, fontSize: 13, color: "#64748b", letterSpacing: "-0.2px", lineHeight: 1.6, wordBreak: "keep-all" }}>
        알림이 오지 않으면 {os} 시스템 설정에서 딸깍 알림을 허용해 주세요. 배너 모양도 거기서 정해요.
      </p>}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="md" onClick={() => showToast("시스템 알림 설정은 데스크톱 앱에서 열려요.")}>
          <ExternalLink size={15} strokeWidth={1.8} />시스템 알림 설정 열기
        </Button>
        <Button variant="secondary" size="md" onClick={sendTest}>
          <Bell size={15} strokeWidth={1.8} />테스트 알림 보내기
        </Button>
      </div>
    </div>
  );
}
