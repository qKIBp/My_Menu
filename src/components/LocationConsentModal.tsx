import { useEffect, useRef } from 'react';
import type { LocationConsentStatus } from '../utils/locationConsent';

interface LocationConsentModalProps {
  isOpen: boolean;
  consentStatus: LocationConsentStatus | null;
  isRequesting: boolean;
  errorMessage: string | null;
  isEmbeddedBlocked?: boolean;
  onGrant: () => void;
  onDeclineOrRevoke: () => void;
  onClose: () => void;
}

export function LocationConsentModal({
  isOpen,
  consentStatus,
  isRequesting,
  errorMessage,
  isEmbeddedBlocked = false,
  onGrant,
  onDeclineOrRevoke,
  onClose,
}: LocationConsentModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const onGrantRef = useRef(onGrant);

  useEffect(() => {
    onGrantRef.current = onGrant;
  }, [onGrant]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // If the user changes browser/mobile location permission in settings while this modal is open,
  // automatically pick up the granted permission and fetch their coordinates.
  useEffect(() => {
    if (!isOpen || !errorMessage || isEmbeddedBlocked) return;
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) return;

    let active = true;
    let statusObj: PermissionStatus | null = null;
    const handleChange = () => {
      if (active && statusObj?.state === 'granted') {
        onGrantRef.current();
      }
    };

    navigator.permissions
      .query({ name: 'geolocation' })
      .then((status) => {
        if (!active) return;
        statusObj = status;
        if (status.state === 'granted') {
          onGrantRef.current();
          return;
        }
        status.addEventListener('change', handleChange);
      })
      .catch(() => {
        // Ignore on browsers where permissions.query('geolocation') is unavailable
      });

    return () => {
      active = false;
      statusObj?.removeEventListener('change', handleChange);
    };
  }, [isOpen, errorMessage, isEmbeddedBlocked]);

  const isGranted = consentStatus === 'granted';
  const standaloneUrl = typeof window !== 'undefined' ? window.location.href : '#';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="location-consent-title"
      aria-describedby="location-consent-desc"
      onCancel={(e) => {
        e.preventDefault();
        if (isGranted) {
          onClose();
        } else {
          onDeclineOrRevoke();
        }
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current && !isRequesting) {
          if (isGranted) {
            onClose();
          } else {
            onDeclineOrRevoke();
          }
        }
      }}
      className="m-auto w-[calc(100%-24px)] sm:w-[calc(100%-32px)] max-w-md max-h-[88dvh] overflow-y-auto no-scrollbar rounded-2xl sm:rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-xl p-gutter-lg sm:p-gutter-xl text-light-on-surface"
    >
      <div className="flex flex-col gap-gutter-lg">
        <header className="flex items-start gap-gutter-md">
          <div className="w-11 h-11 rounded-full bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              share_location
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <h2 id="location-consent-title" className="font-title text-title-lg text-light-on-surface">
              {isGranted ? '위치 정보 사용 설정' : '현재 위치 사용에 동의할까요?'}
            </h2>
            <p className="font-label text-label-md text-light-secondary mt-0.5">
              {isGranted
                ? '현재 내 위치 기준으로 매장을 찾고 있어요'
                : '동의하기를 누르면 브라우저 위치 권한 요청 창이 열려요'}
            </p>
          </div>
        </header>

        <div id="location-consent-desc" className="flex flex-col gap-gutter-sm">
          <div className="rounded-lg bg-light-surface-container-low/70 border border-light-outline-variant/60 p-gutter-md flex flex-col gap-1.5 font-body text-body-md text-light-on-surface-variant">
            <p>
              • <strong className="font-semibold text-light-on-surface">이용 목적:</strong> 현재 위치 기준 주변 매장 검색 및 거리·경로 안내
            </p>
            <p>
              • <strong className="font-semibold text-light-on-surface">보관 안내:</strong> 위치 정보는 검색에만 활용되며 별도로 저장하지 않아요
            </p>
            <p>
              • <strong className="font-semibold text-light-on-surface">선택 안내:</strong> 동의하지 않아도 역삼역 주변이나 지역명 검색으로 이용할 수 있어요
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-md bg-light-error-container/50 border border-light-error/30 px-gutter-md py-gutter-sm flex flex-col gap-2 text-body-md text-light-on-error-container"
            >
              <div className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[18px] text-light-error shrink-0 mt-0.5" aria-hidden="true">
                  info
                </span>
                <p className="text-[13px] leading-snug">{errorMessage}</p>
              </div>
              {isEmbeddedBlocked && (
                <a
                  href={standaloneUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-md bg-light-surface-container-lowest border border-light-error/30 text-light-on-surface font-label text-[13px] hover:bg-light-surface-container-low transition"
                >
                  <span className="material-symbols-outlined text-[16px] text-light-primary" aria-hidden="true">
                    open_in_new
                  </span>
                  <span>새 창에서 열어 위치 권한 허용하기</span>
                </a>
              )}
            </div>
          )}
        </div>

        <footer className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-gutter-sm">
          <button
            type="button"
            disabled={isRequesting}
            onClick={onDeclineOrRevoke}
            className="min-h-[48px] sm:min-h-[44px] px-gutter-lg rounded-md bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container disabled:opacity-50 transition cursor-pointer"
          >
            <span className="font-label text-label-lg whitespace-nowrap">
              {isGranted ? '위치 사용 해제' : '역삼역 기준으로 보기'}
            </span>
          </button>
          <button
            type="button"
            disabled={isRequesting}
            onClick={onGrant}
            className="inline-flex items-center justify-center gap-gutter-xs min-h-[48px] sm:min-h-[44px] px-gutter-xl rounded-md bg-light-primary text-light-on-primary hover:opacity-95 disabled:opacity-60 transition cursor-pointer"
          >
            {isRequesting ? (
              <>
                <span
                  className="w-4 h-4 rounded-full border-2 border-light-on-primary/30 border-t-light-on-primary animate-spin"
                  aria-hidden="true"
                />
                <span className="font-label text-label-lg whitespace-nowrap">위치 확인 중...</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  my_location
                </span>
                <span className="font-label text-label-lg whitespace-nowrap">
                  {isGranted ? '현재 위치 새로고침' : '위치 권한 동의하기'}
                </span>
              </>
            )}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
