import { useEffect, useMemo, useRef, useState } from 'react';
import { TOPIC_CATEGORIES } from '../data/catalog';
import type { AppState, MealTime, MenuItem } from '../types/menu';
import { buildAutoPromptText, formatPriceText, parsePriceNumber } from '../utils/storage';
import { DishThumbnail } from './DishThumbnail';
import { DraggableChipRow } from './DraggableChipRow';
import { MealTimeSlider } from './MealTimeSlider';

interface HomeViewProps {
  state: AppState;
  homeViewMode: 'setup' | 'results';
  recommendedMenus: MenuItem[];
  isRecommending: boolean;
  recommendError: string | null;
  onMealTimeChange: (mealTime: MealTime) => void;
  onToggleTopic: (topic: string) => void;
  onPriceChange: (field: 'minPrice' | 'maxPrice', value: string, finalize?: boolean) => void;
  onUpdateCustomPrompt: (prompt: string) => void;
  onResetPromptToTopics: () => void;
  onApplyPreferencesToHome: () => void;
  onRandomizeConditions: () => void;
  onOpenRecommendations: (promptOverride?: string) => void;
  onRequestRecommendations: () => void;
  onCancelRecommend: () => void;
  onBackToSetup: () => void;
  onToggleLike: (menu: MenuItem) => void;
  onFindStores: (menuName: string) => void;
}

export function HomeView({
  state,
  homeViewMode,
  recommendedMenus,
  isRecommending,
  recommendError,
  onMealTimeChange,
  onToggleTopic,
  onPriceChange,
  onUpdateCustomPrompt,
  onResetPromptToTopics,
  onApplyPreferencesToHome,
  onRandomizeConditions,
  onOpenRecommendations,
  onRequestRecommendations,
  onCancelRecommend,
  onBackToSetup,
  onToggleLike,
  onFindStores,
}: HomeViewProps) {
  const loadingDialogRef = useRef<HTMLDialogElement>(null);
  const promptTextareaRef = useRef<HTMLTextAreaElement>(null);
  const [activeCategoryId, setActiveCategoryId] = useState<(typeof TOPIC_CATEGORIES)[number]['id']>('genre');
  const [isEditingPrompt, setIsEditingPrompt] = useState(false);
  const [draftPrompt, setDraftPrompt] = useState('');

  const activeCategory = useMemo(
    () => TOPIC_CATEGORIES.find((c) => c.id === activeCategoryId) ?? TOPIC_CATEGORIES[0],
    [activeCategoryId]
  );

  const autoPromptText = useMemo(
    () =>
      buildAutoPromptText(
        state.homeTopics,
        state.homeMinPrice,
        state.homeMaxPrice,
        state.homeMealTime
      ),
    [state.homeTopics, state.homeMinPrice, state.homeMaxPrice, state.homeMealTime]
  );

  const showLoadingDialog = isRecommending || Boolean(recommendError);

  useEffect(() => {
    const dialog = loadingDialogRef.current;
    if (!dialog) return;

    if (showLoadingDialog) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [showLoadingDialog]);

  useEffect(() => {
    if (isEditingPrompt && promptTextareaRef.current) {
      const el = promptTextareaRef.current;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    }
  }, [isEditingPrompt]);

  const isLiked = (menuId: string) => state.likedMenus.some((m) => m.id === menuId);

  const startEditingPrompt = () => {
    const currentText =
      state.homeCustomPrompt.trim().length > 0 ? state.homeCustomPrompt : autoPromptText;
    setDraftPrompt(currentText);
    setIsEditingPrompt(true);
  };

  const handlePromptDraftChange = (nextValue: string) => {
    setDraftPrompt(nextValue);
    const trimmed = nextValue.trim();
    if (trimmed.length > 0 && trimmed !== autoPromptText.trim()) {
      onUpdateCustomPrompt(nextValue);
    } else {
      onUpdateCustomPrompt('');
    }
  };

  const handlePromptBlur = () => {
    setIsEditingPrompt(false);
    const trimmed = draftPrompt.trim();
    if (trimmed.length === 0 || trimmed === autoPromptText.trim()) {
      onUpdateCustomPrompt('');
    } else {
      onUpdateCustomPrompt(trimmed);
    }
  };

  const handleResetPrompt = () => {
    setIsEditingPrompt(false);
    setDraftPrompt('');
    onResetPromptToTopics();
  };

  const handleRecommendClick = () => {
    const rawPrompt = isEditingPrompt ? draftPrompt : state.homeCustomPrompt;
    const trimmed = rawPrompt.trim();
    const isCustom = trimmed.length > 0 && trimmed !== autoPromptText.trim();
    setIsEditingPrompt(false);
    if (isCustom) {
      onUpdateCustomPrompt(trimmed);
      onOpenRecommendations(trimmed);
    } else {
      onUpdateCustomPrompt('');
      onOpenRecommendations('');
    }
  };

  const parsedMinPrice = parsePriceNumber(state.homeMinPrice);
  const parsedMaxPrice = parsePriceNumber(state.homeMaxPrice);
  const isMaxBelowMinDraft =
    parsedMinPrice !== null && parsedMaxPrice !== null && parsedMaxPrice < parsedMinPrice;

  const isPromptModified = isEditingPrompt
    ? draftPrompt.trim() !== autoPromptText.trim()
    : state.homeCustomPrompt.trim().length > 0 &&
      state.homeCustomPrompt.trim() !== autoPromptText.trim();

  const appliedPromptSummary =
    state.homeCustomPrompt.trim().length > 0 ? state.homeCustomPrompt.trim() : autoPromptText;

  const isShowingResultsPage = homeViewMode === 'results' && recommendedMenus.length > 0;

  const renderChip = (label: string) => {
    const isSelected = state.homeTopics.includes(label);
    return (
      <button
        key={label}
        type="button"
        aria-pressed={isSelected}
        onClick={() => onToggleTopic(label)}
        className={`inline-flex items-center justify-center h-9 px-3 rounded-full border whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change ease-state-change cursor-pointer ${
          isSelected
            ? 'bg-light-primary text-light-on-primary border-light-primary'
            : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container-low'
        }`}
      >
        <span className="font-label text-[13px] font-semibold leading-none whitespace-nowrap">
          {label}
        </span>
      </button>
    );
  };

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-gutter-lg">
      {isShowingResultsPage ? (
        <section aria-labelledby="results-page-heading" className="flex flex-col gap-gutter-lg">
          {/* Recommended Menus Page Header */}
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
              <button
                type="button"
                onClick={onBackToSetup}
                className="inline-flex items-center gap-gutter-xs min-h-[38px] px-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low transition duration-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_back
                </span>
                <span className="font-label text-label-md whitespace-nowrap">조건 다시 고르기</span>
              </button>

              <button
                type="button"
                disabled={isRecommending}
                onClick={onRequestRecommendations}
                className="inline-flex items-center gap-gutter-xs min-h-[38px] px-gutter-md rounded-md bg-light-primary-container text-light-on-primary-container hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition duration-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  refresh
                </span>
                <span className="font-label text-label-md whitespace-nowrap">다시 추천받기</span>
              </button>
            </div>

            <div>
              <div className="flex items-center gap-gutter-xs">
                <span className="material-symbols-outlined text-[24px] text-light-primary" aria-hidden="true">
                  auto_awesome
                </span>
                <h1
                  id="results-page-heading"
                  className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance"
                >
                  추천된 메뉴
                </h1>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty mt-0.5">
                마음에 들면 좋아요를 눌러 저장하고 근처 매장을 찾아보세요.
              </p>
            </div>

            {/* Applied Prompt Summary */}
            <div className="rounded-md bg-light-surface-container-low/70 border border-light-outline-variant/60 px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md">
              <p className="font-body text-body-md text-light-on-surface-variant line-clamp-2">
                {appliedPromptSummary}
              </p>
              <button
                type="button"
                onClick={onBackToSetup}
                className="font-label text-label-md text-light-secondary hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                조건 수정
              </button>
            </div>
          </div>

          {/* Recommended Menu Cards */}
          <div className="flex flex-col gap-gutter-md">
            {recommendedMenus.map((menu) => {
              const liked = isLiked(menu.id) || state.likedMenus.some((m) => m.name === menu.name);
              const displayTags = menu.tags.slice(0, 3);
              return (
                <article
                  key={menu.id}
                  className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 shadow-sm p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md"
                >
                  <div className="flex items-start gap-gutter-sm sm:gap-gutter-md">
                    <DishThumbnail name={menu.name} id={menu.id} image={menu.image} variant="menu" size="md" />
                    <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between gap-gutter-xs">
                        <h2 className="font-title font-semibold text-title-md sm:text-title-lg text-light-on-surface truncate">
                          {menu.name}
                        </h2>
                        <button
                          type="button"
                          aria-label={liked ? '좋아요 취소' : '좋아요 저장'}
                          aria-pressed={liked}
                          onClick={() => onToggleLike(menu)}
                          className={`inline-flex items-center justify-center w-10 h-10 rounded-full shrink-0 transition duration-state-change cursor-pointer ${
                            liked
                              ? 'bg-light-error-container text-light-error'
                              : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-primary-container hover:text-light-on-primary-container'
                          }`}
                        >
                          <span
                            className="material-symbols-outlined text-[20px]"
                            style={liked ? { fontVariationSettings: "'FILL' 1" } : undefined}
                            aria-hidden="true"
                          >
                            favorite
                          </span>
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-label text-label-md text-light-on-surface-variant">
                        {displayTags.map((tag, idx) => (
                          <span key={tag} className="inline-flex items-center gap-1.5">
                            {idx > 0 && (
                              <span aria-hidden="true" className="text-light-outline">
                                ·
                              </span>
                            )}
                            <span>{tag}</span>
                          </span>
                        ))}
                        {menu.price && (
                          <>
                            <span aria-hidden="true" className="text-light-outline">
                              ·
                            </span>
                            <span className="tabular-nums text-light-on-surface">{menu.price}</span>
                          </>
                        )}
                      </div>
                      <p className="font-body text-body-md text-light-on-surface-variant pt-0.5">
                        {menu.desc}
                      </p>
                    </div>
                  </div>

                  <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant/40">
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      {liked ? '좋아요 목록에 저장됨' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => onFindStores(menu.name)}
                      className="inline-flex items-center justify-center gap-gutter-xs min-h-[40px] px-gutter-lg rounded-md bg-light-primary text-light-on-primary hover:opacity-95 active:scale-[0.98] transition duration-state-change cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        location_on
                      </span>
                      <span className="font-label text-label-lg whitespace-nowrap">근처 매장 찾기</span>
                    </button>
                  </footer>
                </article>
              );
            })}
          </div>

          {/* Bottom Actions */}
          <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              onClick={onBackToSetup}
              className="w-full min-w-0 h-[48px] inline-flex items-center justify-center gap-gutter-xs px-2.5 sm:px-gutter-lg rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition duration-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                tune
              </span>
              <span className="font-label text-[13px] sm:text-[14px] font-semibold leading-none whitespace-nowrap">
                조건 바꾸기
              </span>
            </button>
            <button
              type="button"
              disabled={isRecommending}
              onClick={onRequestRecommendations}
              className="w-full min-w-0 h-[48px] inline-flex items-center justify-center gap-gutter-xs px-2.5 sm:px-gutter-lg rounded-md bg-light-primary border border-transparent text-light-on-primary shadow-sm hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed transition duration-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                refresh
              </span>
              <span className="font-label text-[13px] sm:text-[14px] font-semibold leading-none whitespace-nowrap">
                다른 메뉴 추천받기
              </span>
            </button>
          </div>
        </section>
      ) : (
        /* Topic Selection + Price Range + Prompt */
        <section aria-labelledby="topics-heading" className="flex flex-col gap-gutter-md">
          <div className="flex items-start justify-between gap-gutter-sm">
            <div>
              <h1
                id="topics-heading"
                className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance"
              >
                오늘 어떤 메뉴가 끌리나요?
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty mt-0.5">
                원하는 주제와 가격대를 고르면 딱 맞는 메뉴를 추천해드려요.
              </p>
            </div>
            <span className="font-label text-label-md text-light-on-surface-variant shrink-0 tabular-nums pt-1">
              {state.homeTopics.length + (state.homeMealTime ? 1 : 0)}개 선택됨
            </span>
          </div>

          <div className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
            {/* GNB-style Category Navigation */}
            <div className="flex flex-col gap-gutter-md">
              <div role="tablist" aria-label="메뉴 조건 카테고리" className="border-b border-light-outline-variant/60">
                <DraggableChipRow className="gap-5 sm:gap-6 pr-3 !pb-0">
                  {TOPIC_CATEGORIES.map((category) => {
                    const isActive = category.id === activeCategory.id;
                    const selectedCount = category.items.filter((item) =>
                      state.homeTopics.includes(item)
                    ).length;
                    return (
                      <button
                        key={category.id}
                        type="button"
                        role="tab"
                        id={`home-tab-${category.id}`}
                        aria-selected={isActive}
                        aria-controls={`home-panel-${category.id}`}
                        onClick={() => setActiveCategoryId(category.id)}
                        className={`relative inline-flex items-center min-h-[42px] pt-1 px-0.5 font-label text-label-lg whitespace-nowrap shrink-0 border-b-2 transition-colors duration-state-change cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
                          isActive
                            ? 'border-light-primary text-light-on-surface'
                            : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
                        }`}
                      >
                        <span className="relative inline-flex items-center">
                          <span>{category.label}</span>
                          {selectedCount > 0 && (
                            <span
                              className={`absolute -top-2 -right-2.5 inline-flex items-center justify-center min-w-[14px] h-[14px] px-[3px] rounded-full text-[9px] font-bold tabular-nums leading-none pointer-events-none ring-1 ring-light-surface-container-lowest ${
                                isActive
                                  ? 'bg-light-primary text-light-on-primary'
                                  : 'bg-light-primary-container text-light-on-primary-container'
                              }`}
                            >
                              {selectedCount}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </DraggableChipRow>
              </div>

              <div
                role="tabpanel"
                id={`home-panel-${activeCategory.id}`}
                aria-labelledby={`home-tab-${activeCategory.id}`}
                className="flex flex-wrap items-start content-start gap-1.5 sm:gap-gutter-sm min-h-[84px]"
              >
                {activeCategory.items.map(renderChip)}
              </div>
            </div>

            {/* 식사 시간 슬라이더 */}
            <MealTimeSlider
              id="home-meal-time-slider"
              value={state.homeMealTime}
              onChange={onMealTimeChange}
            />

            {/* 희망 가격대 */}
            <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline-variant/40">
              <h2 id="home-price-heading" className="font-label text-label-lg text-light-on-surface-variant">
                희망 가격대
              </h2>
              <div className="flex items-center gap-gutter-sm">
                <div className="flex-1 relative flex items-center">
                  <input
                    id="home-min-price-input"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={parsedMaxPrice ?? undefined}
                    step={1000}
                    value={state.homeMinPrice}
                    onChange={(e) => onPriceChange('minPrice', e.target.value)}
                    onBlur={(e) => onPriceChange('minPrice', e.target.value, true)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.currentTarget.blur();
                      }
                    }}
                    placeholder="최소"
                    aria-label="최소 가격 (원)"
                    className="w-full min-h-[44px] pl-gutter-md pr-8 rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface tabular-nums placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition duration-state-change"
                  />
                  <span
                    className="absolute right-3 font-label text-label-md text-light-on-surface-variant pointer-events-none"
                    aria-hidden="true"
                  >
                    원
                  </span>
                </div>
                <span className="font-title text-title-md text-light-on-surface-variant shrink-0" aria-hidden="true">
                  ~
                </span>
                <div className="flex-1 relative flex items-center">
                  <input
                    id="home-max-price-input"
                    type="number"
                    inputMode="numeric"
                    min={parsedMinPrice ?? 0}
                    step={1000}
                    value={state.homeMaxPrice}
                    onChange={(e) => onPriceChange('maxPrice', e.target.value)}
                    onBlur={(e) => onPriceChange('maxPrice', e.target.value, true)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.currentTarget.blur();
                      }
                    }}
                    placeholder="최대"
                    aria-label="최대 가격 (원)"
                    className="w-full min-h-[44px] pl-gutter-md pr-8 rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface tabular-nums placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition duration-state-change"
                  />
                  <span
                    className="absolute right-3 font-label text-label-md text-light-on-surface-variant pointer-events-none"
                    aria-hidden="true"
                  >
                    원
                  </span>
                </div>
              </div>
              {isMaxBelowMinDraft && (
                <p className="font-body text-[12px] text-light-secondary">
                  최대 금액은 최소 금액({parsedMinPrice.toLocaleString()}원) 이상이어야 해요. 입력을 마치면 자동으로 맞춰집니다.
                </p>
              )}
            </div>

            {/* 추천 프롬프트 액션 영역 */}
            <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant/40">
              <div className="flex items-center justify-between gap-gutter-xs">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingPrompt(false);
                    setDraftPrompt('');
                    onApplyPreferencesToHome();
                  }}
                  className="h-[34px] inline-flex items-center justify-center gap-1 px-2.5 sm:px-3 rounded-md bg-light-primary text-light-on-primary shadow-sm hover:opacity-95 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition duration-state-change ease-state-change cursor-pointer shrink-0"
                >
                  <span className="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">
                    tune
                  </span>
                  <span className="font-label text-[12px] font-semibold leading-none whitespace-nowrap">
                    설정된 선호 추천
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!isPromptModified}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleResetPrompt}
                  className="h-[34px] inline-flex items-center justify-center gap-1 px-2.5 sm:px-3 rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:text-light-on-surface-variant disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition duration-state-change ease-state-change cursor-pointer shrink-0 ml-auto"
                >
                  <span className="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">
                    refresh
                  </span>
                  <span className="font-label text-[12px] font-semibold leading-none whitespace-nowrap">
                    주제로 다시 생성
                  </span>
                </button>
              </div>

              {isEditingPrompt ? (
                <textarea
                  ref={promptTextareaRef}
                  value={draftPrompt}
                  onChange={(e) => handlePromptDraftChange(e.target.value)}
                  onBlur={handlePromptBlur}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.currentTarget.blur();
                    }
                  }}
                  aria-label="추천 프롬프트 직접 수정"
                  placeholder="예: 1만원 이하로 매콤하고 든든한 점심 메뉴 추천해줘."
                  className="w-full h-[128px] rounded-md bg-light-surface-container-lowest border-2 border-light-primary p-gutter-md font-body text-body-md text-light-on-surface leading-relaxed placeholder:text-light-outline resize-none focus:outline-none"
                />
              ) : (
                <div
                  onClick={startEditingPrompt}
                  title="눌러서 프롬프트 직접 수정"
                  className="h-[128px] overflow-y-auto rounded-md bg-light-surface-container-low/50 border border-light-outline-variant/60 hover:border-light-primary/60 p-gutter-md cursor-text transition-colors duration-state-change"
                >
                  {state.homeCustomPrompt.trim().length > 0 ? (
                    <p className="font-body text-body-md text-light-on-surface leading-relaxed whitespace-pre-wrap">
                      {state.homeCustomPrompt.trim()}
                    </p>
                  ) : (
                    <div className="font-body text-body-md text-light-on-surface leading-relaxed flex flex-wrap items-center gap-x-1.5 gap-y-1.5">
                      {state.homeMealTime && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onMealTimeChange('');
                            }}
                            aria-label={`${state.homeMealTime} 선택 해제`}
                            className="inline-flex items-center justify-center h-7 px-2.5 rounded-full border bg-light-secondary-container text-light-on-secondary-container border-light-secondary/30 whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90 transition-opacity duration-state-change"
                          >
                            <span className="font-label text-[12px] font-semibold leading-none whitespace-nowrap">
                              {state.homeMealTime}
                            </span>
                          </button>
                          <span>에</span>
                        </>
                      )}
                      {state.homeTopics.length > 0 ? (
                        state.homeTopics.map((topic) => (
                          <button
                            key={topic}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleTopic(topic);
                            }}
                            aria-label={`${topic} 선택 해제`}
                            className="inline-flex items-center justify-center h-7 px-2.5 rounded-full border bg-light-primary text-light-on-primary border-light-primary whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90 transition-opacity duration-state-change"
                          >
                            <span className="font-label text-[12px] font-semibold leading-none whitespace-nowrap">
                              {topic}
                            </span>
                          </button>
                        ))
                      ) : (
                        <span className="inline-flex items-center justify-center h-7 px-2.5 rounded-full bg-light-surface-container text-light-on-surface-variant font-label text-[12px] font-semibold leading-none whitespace-nowrap">
                          다양한 음식
                        </span>
                      )}
                      <span>위주로</span>
                      <span className="inline-flex items-center h-7 px-2 rounded-sm bg-light-primary-container text-light-on-primary-container font-label text-[12px] font-semibold leading-none tabular-nums whitespace-nowrap">
                        {formatPriceText(state.homeMinPrice, state.homeMaxPrice)}
                      </span>
                      <span>에 맞춰 먹기 좋은 음식을 추천해줘.</span>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-gutter-sm">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleRecommendClick}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-md bg-light-primary text-light-on-primary shadow-sm hover:opacity-95 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition duration-state-change ease-state-change cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    auto_awesome
                  </span>
                  <span className="font-label text-label-lg whitespace-nowrap">
                    이 프롬프트로 메뉴 추천받기
                  </span>
                </button>

                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setIsEditingPrompt(false);
                    setDraftPrompt('');
                    onRandomizeConditions();
                  }}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded-md bg-light-primary-container text-light-on-primary-container border border-light-primary/30 hover:bg-light-primary-container/80 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition duration-state-change ease-state-change cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    casino
                  </span>
                  <span className="font-label text-label-lg whitespace-nowrap">
                    랜덤 조건 뽑기
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Loading / Error Popup Dialog */}
      <dialog
        ref={loadingDialogRef}
        aria-labelledby="recommend-loading-title"
        onCancel={(e) => {
          e.preventDefault();
          onCancelRecommend();
        }}
        onClick={(e) => {
          if (e.target === loadingDialogRef.current && recommendError) {
            onCancelRecommend();
          }
        }}
        className="m-auto w-[calc(100%-24px)] sm:w-[calc(100%-32px)] max-w-md max-h-[88dvh] overflow-y-auto no-scrollbar rounded-2xl sm:rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-xl p-gutter-lg sm:p-gutter-xl text-light-on-surface"
      >
        {isRecommending ? (
          <div className="py-6 px-gutter-md flex flex-col items-center justify-center text-center gap-gutter-md">
            <span
              className="w-10 h-10 rounded-full border-3 border-light-primary/25 border-t-light-primary animate-spin"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-1.5">
              <h2 id="recommend-loading-title" className="font-title text-title-md text-light-on-surface">
                AI가 메뉴를 추천하고 있어요
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                {appliedPromptSummary}
              </p>
            </div>
            <button
              type="button"
              onClick={onCancelRecommend}
              className="mt-gutter-xs min-h-[38px] px-gutter-lg rounded-md bg-light-surface-container-low text-light-on-surface-variant hover:text-light-on-surface font-label text-label-md transition cursor-pointer"
            >
              취소
            </button>
          </div>
        ) : recommendError ? (
          <div className="py-2 flex flex-col items-center text-center gap-gutter-md">
            <span className="material-symbols-outlined text-[32px] text-light-error" aria-hidden="true">
              error
            </span>
            <div className="flex flex-col gap-1">
              <h2 id="recommend-loading-title" className="font-title text-title-md text-light-on-surface">
                메뉴 추천을 불러오지 못했어요
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant break-keep">
                {recommendError}
              </p>
            </div>
            <div className="flex items-center justify-center gap-gutter-sm pt-gutter-xs w-full">
              <button
                type="button"
                onClick={onCancelRecommend}
                className="min-h-[42px] px-gutter-lg rounded-md bg-light-surface-container-low text-light-on-surface font-label text-label-md cursor-pointer"
              >
                닫기
              </button>
              <button
                type="button"
                onClick={onRequestRecommendations}
                className="inline-flex items-center gap-gutter-xs min-h-[42px] px-gutter-lg rounded-md bg-light-primary text-light-on-primary font-label text-label-md cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  refresh
                </span>
                <span>다시 시도</span>
              </button>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
