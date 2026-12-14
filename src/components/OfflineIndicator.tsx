import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[68px] md:bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-full bg-light-on-surface text-light-surface px-3.5 py-2 text-[12px] font-label shadow-lg"
    >
      <span className="h-2 w-2 rounded-full bg-light-primary animate-pulse shrink-0" aria-hidden="true" />
      <span>오프라인 상태예요 · 저장된 화면과 설정을 사용 중입니다</span>
    </div>
  );
}
