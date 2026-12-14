import type { ReactNode } from 'react';
import type { AppTab } from '../types/menu';
import { PWAInstallButton } from './PWAInstallButton';

interface AppShellProps {
  activeTab: Exclude<AppTab, 'splash'>;
  onNavigate: (tab: Exclude<AppTab, 'splash'>) => void;
  likedCount: number;
  children: ReactNode;
}

export function AppShell({ activeTab, onNavigate, likedCount, children }: AppShellProps) {
  const isFullBleed = activeTab === 'stores';

  return (
    <div
      className={
        isFullBleed
          ? 'flex-1 min-h-0 bg-light-surface text-light-on-surface font-body antialiased flex flex-col overflow-hidden'
          : 'min-h-screen bg-light-surface text-light-on-surface font-body antialiased flex flex-col'
      }
    >
      <div
        className={
          isFullBleed
            ? 'flex-1 min-h-0 flex flex-col w-full max-w-lg md:max-w-4xl mx-auto bg-light-surface md:my-gutter-lg md:rounded-xl md:border md:border-light-outline-variant/60 md:shadow-sm relative pb-[60px] md:pb-0 overflow-hidden'
            : 'min-h-screen md:min-h-[calc(100vh-48px)] flex flex-col w-full max-w-lg md:max-w-4xl mx-auto bg-light-surface md:my-gutter-xl md:rounded-xl md:border md:border-light-outline-variant/60 md:shadow-sm relative pb-20 md:pb-6'
        }
      >
        {/* Shared App Header */}
        <header className="sticky top-0 z-20 shrink-0 bg-light-surface-container-lowest/95 backdrop-blur-sm border-b border-light-outline-variant/60 px-page-margin md:px-gutter-xl py-gutter-md flex items-center justify-between gap-4 md:gap-8 md:rounded-t-xl">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="w-9 h-9 rounded-md bg-light-primary text-light-on-primary inline-flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                restaurant_menu
              </span>
            </span>
            <span className="font-display text-display-lg-mobile text-light-on-surface tracking-tight whitespace-nowrap shrink-0">
              My Menu
            </span>
          </button>

          {/* Desktop Navigation Links */}
          <nav aria-label="주요 메뉴" className="hidden md:flex items-center gap-8">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              aria-current={activeTab === 'home' ? 'page' : undefined}
              className={`min-h-[40px] px-gutter-sm font-label text-label-lg whitespace-nowrap shrink-0 transition duration-state-change cursor-pointer border-b-2 ${
                activeTab === 'home'
                  ? 'border-light-primary text-light-on-surface'
                  : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              홈
            </button>
            <button
              type="button"
              onClick={() => onNavigate('stores')}
              aria-current={activeTab === 'stores' ? 'page' : undefined}
              className={`min-h-[40px] px-gutter-sm font-label text-label-lg whitespace-nowrap shrink-0 transition duration-state-change cursor-pointer border-b-2 ${
                activeTab === 'stores'
                  ? 'border-light-primary text-light-on-surface'
                  : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              매장찾기
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              aria-current={activeTab === 'settings' ? 'page' : undefined}
              className={`min-h-[40px] px-gutter-sm font-label text-label-lg whitespace-nowrap shrink-0 transition duration-state-change cursor-pointer border-b-2 ${
                activeTab === 'settings'
                  ? 'border-light-primary text-light-on-surface'
                  : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              개인 설정
            </button>
          </nav>

          {/* Header Right Actions (Install Prompt + Desktop Liked Count) */}
          <div className="flex items-center gap-gutter-sm shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="hidden md:inline-flex items-center gap-gutter-xs min-h-[40px] px-gutter-lg py-gutter-xs rounded-md bg-light-primary-container text-light-on-primary-container hover:opacity-90 transition duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span
                className="material-symbols-outlined text-[18px] text-light-secondary"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                favorite
              </span>
              <span className="font-label text-label-md tabular-nums">좋아요 {likedCount}</span>
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main
          className={
            isFullBleed
              ? 'flex-1 min-h-0 relative flex flex-col overflow-hidden'
              : 'flex-1 px-page-margin md:px-gutter-xl py-gutter-xl flex flex-col gap-gutter-xl'
          }
        >
          {children}
        </main>

        {/* Mobile Fixed Bottom Navigation Bar */}
        <nav
          aria-label="하단 주요 메뉴"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 max-w-lg mx-auto bg-light-surface-container-lowest/95 backdrop-blur-sm border-t border-light-outline-variant/60 px-gutter-md py-gutter-xs grid grid-cols-3 gap-gutter-xs"
        >
          <button
            type="button"
            onClick={() => onNavigate('home')}
            aria-current={activeTab === 'home' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center min-h-[52px] rounded-md transition duration-state-change cursor-pointer ${
              activeTab === 'home'
                ? 'text-light-on-primary-container bg-light-primary-container'
                : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[22px] ${
                activeTab === 'home' ? 'text-light-primary' : ''
              }`}
              style={activeTab === 'home' ? { fontVariationSettings: "'FILL' 1" } : undefined}
              aria-hidden="true"
            >
              home
            </span>
            <span className="font-label text-label-md whitespace-nowrap">홈</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('stores')}
            aria-current={activeTab === 'stores' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center min-h-[52px] rounded-md transition duration-state-change cursor-pointer ${
              activeTab === 'stores'
                ? 'text-light-on-primary-container bg-light-primary-container'
                : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[22px] ${
                activeTab === 'stores' ? 'text-light-primary' : ''
              }`}
              style={activeTab === 'stores' ? { fontVariationSettings: "'FILL' 1" } : undefined}
              aria-hidden="true"
            >
              location_on
            </span>
            <span className="font-label text-label-md whitespace-nowrap">매장찾기</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-current={activeTab === 'settings' ? 'page' : undefined}
            className={`flex flex-col items-center justify-center min-h-[52px] rounded-md transition duration-state-change cursor-pointer ${
              activeTab === 'settings'
                ? 'text-light-on-primary-container bg-light-primary-container'
                : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[22px] ${
                activeTab === 'settings' ? 'text-light-primary' : ''
              }`}
              style={activeTab === 'settings' ? { fontVariationSettings: "'FILL' 1" } : undefined}
              aria-hidden="true"
            >
              tune
            </span>
            <span className="font-label text-label-md whitespace-nowrap">개인 설정</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
