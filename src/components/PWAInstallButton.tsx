import { useEffect, useRef, useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (showIOSGuide && !dialog.open) {
      dialog.showModal();
    } else if (!showIOSGuide && dialog.open) {
      dialog.close();
    }
  }, [showIOSGuide]);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="홈 화면에 My Menu 앱 설치하기"
        className="inline-flex items-center gap-1.5 min-h-[36px] md:min-h-[40px] px-3 md:px-gutter-md rounded-md bg-light-primary text-light-on-primary shadow-sm hover:opacity-95 active:scale-[0.98] transition duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          install_mobile
        </span>
        <span className="font-label text-label-md">앱 설치</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="iOS 홈 화면에 앱 추가 방법 보기"
          className="inline-flex items-center gap-1.5 min-h-[36px] md:min-h-[40px] px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container transition duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[17px] text-light-secondary" aria-hidden="true">
            add_to_home_screen
          </span>
          <span className="font-label text-label-md">앱 설치</span>
        </button>

        <dialog
          ref={dialogRef}
          aria-labelledby="ios-pwa-install-title"
          onCancel={(e) => {
            e.preventDefault();
            setShowIOSGuide(false);
          }}
          onClick={(e) => {
            if (e.target === dialogRef.current) {
              setShowIOSGuide(false);
            }
          }}
          className="m-auto w-[calc(100%-24px)] max-w-sm rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-xl p-gutter-lg text-light-on-surface"
        >
          <div className="flex flex-col gap-gutter-md">
            <header className="flex items-start justify-between gap-gutter-md">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-md bg-light-primary text-light-on-primary inline-flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    add_to_home_screen
                  </span>
                </span>
                <h2 id="ios-pwa-install-title" className="font-title text-title-md text-light-on-surface">
                  iPhone · iPad 홈 화면에 추가
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="닫기"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </header>

            <ol className="rounded-lg bg-light-surface-container-low/70 border border-light-outline-variant/60 p-gutter-md flex flex-col gap-2 font-body text-body-md text-light-on-surface-variant">
              <li>
                1. Safari 브라우저 하단(또는 상단)의{' '}
                <strong className="font-semibold text-light-on-surface">공유(↑)</strong> 버튼을 눌러 주세요.
              </li>
              <li>
                2. 메뉴를 아래로 내려{' '}
                <strong className="font-semibold text-light-on-surface">홈 화면에 추가</strong>를 선택하면 앱처럼 바로 실행할 수 있어요.
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[44px] rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:opacity-95 transition cursor-pointer"
            >
              확인
            </button>
          </div>
        </dialog>
      </>
    );
  }

  return null;
}
