import { useEffect, useState } from 'react';

interface SplashScreenProps {
  onStart: () => void;
}

export function SplashScreen({ onStart }: SplashScreenProps) {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let active = true;
    const minDelay = new Promise<void>((resolve) => {
      window.setTimeout(resolve, 1400);
    });
    const fontsReady =
      typeof document !== 'undefined' && document.fonts?.ready
        ? document.fonts.ready.then(() => undefined)
        : Promise.resolve();

    Promise.all([minDelay, fontsReady]).then(() => {
      if (active) {
        setIsReady(true);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface flex flex-col justify-center">
      <main className="min-h-screen md:min-h-[680px] flex flex-col justify-between max-w-lg w-full mx-auto bg-light-surface md:my-gutter-xl md:rounded-xl md:border md:border-light-outline-variant/60 md:shadow-sm px-gutter-xl py-section">
        <div aria-hidden="true" className="h-10" />

        <div className="flex flex-col items-center text-center gap-gutter-lg">
          <div className="w-24 h-24 rounded-xl bg-light-primary text-light-on-primary shadow-md flex items-center justify-center">
            <span className="material-symbols-outlined text-[44px]" aria-hidden="true">
              restaurant_menu
            </span>
          </div>

          <div className="flex flex-col items-center gap-gutter-sm">
            <h1 className="font-display text-display-lg text-light-on-surface tracking-tight">
              My Menu
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant text-balance max-w-xs">
              오늘 뭐 먹지? 내 취향에 딱 맞는 메뉴와 근처 맛집을 바로 추천해드려요.
            </p>
          </div>

          <div
            role="progressbar"
            aria-label={isReady ? '앱 준비 완료' : '앱 준비 중'}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={isReady ? 100 : 65}
            className="w-32 h-1.5 rounded-full bg-light-primary-container overflow-hidden mt-gutter-sm"
          >
            <div className="w-full h-full rounded-full bg-light-primary animate-splash-load" />
          </div>
        </div>

        <div className="flex flex-col items-center gap-gutter-md">
          <button
            type="button"
            onClick={onStart}
            className={`w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-md bg-light-primary text-light-on-primary shadow-sm hover:opacity-95 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition duration-surface-enter ease-surface-enter cursor-pointer ${
              isReady ? 'opacity-100' : 'opacity-90'
            }`}
          >
            <span className="font-label text-label-lg whitespace-nowrap">메뉴 추천 시작하기</span>
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
          <span className="font-label text-label-sm text-light-on-surface-variant">
            My Menu PWA
          </span>
        </div>
      </main>
    </div>
  );
}
