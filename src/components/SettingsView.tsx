import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { TOPIC_CATEGORIES } from '../data/catalog';
import type { AppState, LikedMenuItem, MealTime } from '../types/menu';
import type { LocationConsentStatus } from '../utils/locationConsent';
import { buildAutoPromptText, formatPriceText, parsePriceNumber } from '../utils/storage';
import { DishThumbnail } from './DishThumbnail';
import { DraggableChipRow } from './DraggableChipRow';
import { MealTimeSlider } from './MealTimeSlider';

type InfoModalTopic = 'privacy' | 'ai' | 'terms';

interface SettingsViewProps {
  state: AppState;
  locationConsent: LocationConsentStatus | null;
  onMealTimeChange: (mealTime: MealTime) => void;
  onToggleTopic: (topic: string) => void;
  onPriceChange: (field: 'minPrice' | 'maxPrice', value: string, finalize?: boolean) => void;
  onSavePrompt: (customPrompt: string) => void;
  onAddOrEditLikedMenu: (item: { id?: string; name: string; note: string }) => void;
  onDeleteLikedMenu: (id: string) => void;
  onRestoreLikedMenu: (item: LikedMenuItem, index: number) => void;
  onOpenLocationConsent: () => void;
  onResetLocalData: () => void;
  onGoToHome: () => void;
}

export function SettingsView({
  state,
  locationConsent,
  onMealTimeChange,
  onToggleTopic,
  onPriceChange,
  onSavePrompt,
  onAddOrEditLikedMenu,
  onDeleteLikedMenu,
  onRestoreLikedMenu,
  onOpenLocationConsent,
  onResetLocalData,
  onGoToHome,
}: SettingsViewProps) {
  const [activeCategoryId, setActiveCategoryId] = useState<(typeof TOPIC_CATEGORIES)[number]['id']>('genre');
  const [isEditingPrompt, setIsEditingPrompt] = useState(false);
  const [draftPrompt, setDraftPrompt] = useState('');
  const [showSavedToast, setShowSavedToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('기본 설정이 저장되었습니다.');
  const [undoDeleted, setUndoDeleted] = useState<{ item: LikedMenuItem; index: number } | null>(null);
  const [activeInfoModal, setActiveInfoModal] = useState<InfoModalTopic | null>(null);
  const [confirmResetStep, setConfirmResetStep] = useState(false);

  const promptTextareaRef = useRef<HTMLTextAreaElement>(null);
  const editDialogRef = useRef<HTMLDialogElement>(null);
  const infoDialogRef = useRef<HTMLDialogElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [editingItem, setEditingItem] = useState<LikedMenuItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formNote, setFormNote] = useState('');

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const activeCategory = useMemo(
    () => TOPIC_CATEGORIES.find((c) => c.id === activeCategoryId) ?? TOPIC_CATEGORIES[0],
    [activeCategoryId]
  );

  const autoPromptText = useMemo(
    () =>
      buildAutoPromptText(
        state.preferredTopics,
        state.settingsMinPrice,
        state.settingsMaxPrice,
        state.settingsMealTime
      ),
    [state.preferredTopics, state.settingsMinPrice, state.settingsMaxPrice, state.settingsMealTime]
  );

  useEffect(() => {
    if (isEditingPrompt && promptTextareaRef.current) {
      const el = promptTextareaRef.current;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    }
  }, [isEditingPrompt]);

  const startEditingPrompt = () => {
    const currentText =
      state.settingsCustomPrompt.trim().length > 0 ? state.settingsCustomPrompt : autoPromptText;
    setDraftPrompt(currentText);
    setIsEditingPrompt(true);
  };

  const handlePromptDraftChange = (nextValue: string) => {
    setDraftPrompt(nextValue);
    const trimmed = nextValue.trim();
    if (trimmed.length > 0 && trimmed !== autoPromptText.trim()) {
      onSavePrompt(nextValue);
    } else {
      onSavePrompt('');
    }
  };

  const handlePromptBlur = () => {
    setIsEditingPrompt(false);
    const trimmed = draftPrompt.trim();
    if (trimmed.length === 0 || trimmed === autoPromptText.trim()) {
      onSavePrompt('');
    } else {
      onSavePrompt(trimmed);
    }
  };

  const parsedMinPrice = parsePriceNumber(state.settingsMinPrice);
  const parsedMaxPrice = parsePriceNumber(state.settingsMaxPrice);
  const isMaxBelowMinDraft =
    parsedMinPrice !== null && parsedMaxPrice !== null && parsedMaxPrice < parsedMinPrice;
  const isSettingsPromptModified = isEditingPrompt
    ? draftPrompt.trim() !== autoPromptText.trim()
    : state.settingsCustomPrompt.trim().length > 0 &&
      state.settingsCustomPrompt.trim() !== autoPromptText.trim();

  const triggerToast = (message: string, durationMs = 2200) => {
    setUndoDeleted(null);
    setToastMessage(message);
    setShowSavedToast(true);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setShowSavedToast(false);
      toastTimerRef.current = null;
    }, durationMs);
  };

  const handleSaveSettingsPrompt = () => {
    const rawPrompt = isEditingPrompt ? draftPrompt : state.settingsCustomPrompt;
    const trimmed = rawPrompt.trim();
    const isCustom = trimmed.length > 0 && trimmed !== autoPromptText.trim();
    setIsEditingPrompt(false);
    if (isMaxBelowMinDraft) {
      onPriceChange('maxPrice', state.settingsMaxPrice, true);
    }
    onSavePrompt(isCustom ? trimmed : '');
    triggerToast('기본 설정이 저장되었습니다.');
  };

  const handleResetSettingsPrompt = () => {
    setIsEditingPrompt(false);
    setDraftPrompt('');
    onSavePrompt('');
  };

  const openInfoModal = (topic: InfoModalTopic) => {
    setConfirmResetStep(false);
    setActiveInfoModal(topic);
    infoDialogRef.current?.showModal();
  };

  const closeInfoModal = () => {
    infoDialogRef.current?.close();
    setActiveInfoModal(null);
    setConfirmResetStep(false);
  };

  const handleConfirmResetData = () => {
    onResetLocalData();
    closeInfoModal();
    triggerToast('저장된 설정과 동의가 초기화되었습니다.');
  };

  const openAddEditModal = (item: LikedMenuItem | null) => {
    setEditingItem(item);
    setFormName(item ? item.name : '');
    setFormNote(item ? item.note : '');
    editDialogRef.current?.showModal();
  };

  const closeAddEditModal = () => {
    editDialogRef.current?.close();
  };

  const handleEditFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = formName.trim();
    if (!trimmedName) return;
    onAddOrEditLikedMenu({
      id: editingItem?.id,
      name: trimmedName,
      note: formNote.trim(),
    });
    closeAddEditModal();
  };

  const handleDeleteWithUndo = (item: LikedMenuItem, index: number) => {
    onDeleteLikedMenu(item.id);
    setUndoDeleted({ item, index });
    setToastMessage(`'${item.name}'을(를) 삭제했어요.`);
    setShowSavedToast(true);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setShowSavedToast(false);
      setUndoDeleted(null);
      toastTimerRef.current = null;
    }, 4500);
  };

  const handleUndoDelete = () => {
    if (!undoDeleted) return;
    onRestoreLikedMenu(undoDeleted.item, undoDeleted.index);
    triggerToast(`'${undoDeleted.item.name}'을(를) 되돌렸어요.`, 2000);
  };

  const renderPrefChip = (topic: string) => {
    const isSelected = state.preferredTopics.includes(topic);
    return (
      <button
        key={topic}
        type="button"
        aria-pressed={isSelected}
        onClick={() => onToggleTopic(topic)}
        className={`inline-flex items-center justify-center h-9 px-3 rounded-full border whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change cursor-pointer ${
          isSelected
            ? 'bg-light-primary text-light-on-primary border-light-primary'
            : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container-low'
        }`}
      >
        <span className="font-label text-[13px] font-semibold leading-none whitespace-nowrap">{topic}</span>
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      <div className="flex items-start justify-between gap-gutter-sm">
        <div>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            개인 설정
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
            나만의 기본 메뉴 주제와 프롬프트, 좋아요 목록을 관리해요.
          </p>
        </div>
        <span className="font-label text-label-md text-light-on-surface-variant shrink-0 tabular-nums pt-1">
          {state.preferredTopics.length + (state.settingsMealTime ? 1 : 0)}개 선택됨
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left Column: Independent Personal Preferences */}
        <section
          aria-label="기본 선호 조건"
          className="lg:col-span-6 bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 shadow-sm p-gutter-lg flex flex-col gap-gutter-md"
        >
          {/* GNB-style Category Navigation */}
          <div className="flex flex-col gap-gutter-md">
            <div role="tablist" aria-label="선호 조건 카테고리" className="border-b border-light-outline-variant/60">
              <DraggableChipRow className="gap-5 sm:gap-6 pr-3 !pb-0">
                {TOPIC_CATEGORIES.map((category) => {
                  const isActive = category.id === activeCategory.id;
                  const selectedCount = category.items.filter((item) =>
                    state.preferredTopics.includes(item)
                  ).length;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      role="tab"
                      id={`settings-tab-${category.id}`}
                      aria-selected={isActive}
                      aria-controls={`settings-panel-${category.id}`}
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
              id={`settings-panel-${activeCategory.id}`}
              aria-labelledby={`settings-tab-${activeCategory.id}`}
              className="flex flex-wrap items-start content-start gap-1.5 min-h-[84px]"
            >
              {activeCategory.items.map(renderPrefChip)}
            </div>
          </div>

          {/* 식사 시간 슬라이더 */}
          <MealTimeSlider
            id="settings-meal-time-slider"
            value={state.settingsMealTime}
            onChange={onMealTimeChange}
          />

          {/* 희망 가격대 */}
          <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline-variant/40">
            <h2 id="pref-price-heading" className="font-label text-label-lg text-light-on-surface-variant">
              희망 가격대
            </h2>
            <div className="flex items-center gap-gutter-sm">
              <div className="flex-1 relative flex items-center">
                <input
                  id="settings-min-price-input"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={parsedMaxPrice ?? undefined}
                  step={1000}
                  value={state.settingsMinPrice}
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
                  id="settings-max-price-input"
                  type="number"
                  inputMode="numeric"
                  min={parsedMinPrice ?? 0}
                  step={1000}
                  value={state.settingsMaxPrice}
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

          {/* 프롬프트 영역 */}
          <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant/40">
            <div className="min-h-[36px] flex items-center justify-between gap-gutter-xs flex-wrap">
              <span className="font-label text-label-lg text-light-on-surface-variant">기본 프롬프트</span>
              <button
                type="button"
                disabled={!isSettingsPromptModified}
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleResetSettingsPrompt}
                className="inline-flex items-center justify-center gap-gutter-xs min-h-[36px] px-gutter-sm py-gutter-xs rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:text-light-on-surface-variant disabled:active:scale-100 transition duration-state-change cursor-pointer ml-auto"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  refresh
                </span>
                <span className="font-label text-label-md whitespace-nowrap">주제로 다시 생성</span>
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
                aria-label="기본 프롬프트 직접 수정"
                placeholder="예: 1만원 이하로 매콤하고 든든한 점심 메뉴 추천해줘."
                className="w-full h-[128px] rounded-md bg-light-surface-container-lowest border-2 border-light-primary p-gutter-md font-body text-body-md text-light-on-surface leading-relaxed placeholder:text-light-outline resize-none focus:outline-none"
              />
            ) : (
              <div
                onClick={startEditingPrompt}
                title="눌러서 프롬프트 직접 수정"
                className="h-[128px] overflow-y-auto rounded-md bg-light-surface-container-low/50 border border-light-outline-variant/60 hover:border-light-primary/60 p-gutter-md cursor-text transition-colors duration-state-change"
              >
                {state.settingsCustomPrompt.trim().length > 0 ? (
                  <p className="font-body text-body-md text-light-on-surface leading-relaxed whitespace-pre-wrap">
                    {state.settingsCustomPrompt.trim()}
                  </p>
                ) : (
                  <div className="font-body text-body-md text-light-on-surface leading-relaxed flex flex-wrap items-center gap-x-1.5 gap-y-1.5">
                    {state.settingsMealTime && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onMealTimeChange('');
                          }}
                          aria-label={`${state.settingsMealTime} 선택 해제`}
                          className="inline-flex items-center justify-center h-7 px-2.5 rounded-full border bg-light-secondary-container text-light-on-secondary-container border-light-secondary/30 whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90 transition-opacity duration-state-change"
                        >
                          <span className="font-label text-[12px] font-semibold leading-none whitespace-nowrap">
                            {state.settingsMealTime}
                          </span>
                        </button>
                        <span>에</span>
                      </>
                    )}
                    {state.preferredTopics.length > 0 ? (
                      state.preferredTopics.map((topic) => (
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
                      {formatPriceText(state.settingsMinPrice, state.settingsMaxPrice)}
                    </span>
                    <span>에 맞춰 먹기 좋은 음식을 추천해줘.</span>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleSaveSettingsPrompt}
              className="w-full inline-flex items-center justify-center gap-gutter-xs min-h-[48px] px-gutter-lg rounded-md bg-light-primary text-light-on-primary shadow-sm hover:opacity-95 active:scale-[0.98] transition duration-state-change cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                check
              </span>
              <span className="font-label text-label-lg whitespace-nowrap">기본 설정 저장</span>
            </button>
          </div>
        </section>

        {/* Right Column: Liked Menus List + Disclosures & Consents */}
        <div className="lg:col-span-6 flex flex-col gap-gutter-xl">
          <section aria-labelledby="liked-list-heading" className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 id="liked-list-heading" className="font-title text-title-lg text-light-on-surface">
                좋아요 목록
              </h2>
              <button
                type="button"
                onClick={() => openAddEditModal(null)}
                className="inline-flex items-center gap-gutter-xs min-h-[40px] px-gutter-md rounded-md bg-light-primary text-light-on-primary hover:opacity-95 transition duration-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  add
                </span>
                <span className="font-label text-label-md whitespace-nowrap">좋아요 메뉴 추가</span>
              </button>
            </div>

            <div className="flex flex-col gap-gutter-md">
              {state.likedMenus.length === 0 ? (
                <div className="bg-light-surface-container-lowest rounded-lg border border-dashed border-light-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
                  <div className="w-12 h-12 rounded-full bg-light-primary-container text-light-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                      favorite_border
                    </span>
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <p className="font-title text-title-md text-light-on-surface">
                      아직 좋아요 표시한 메뉴가 없어요
                    </p>
                    <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                      메뉴를 추천받고 만족스러운 메뉴에 좋아요를 눌러보세요.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onGoToHome}
                    className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-xl rounded-md bg-light-primary text-light-on-primary hover:opacity-95 transition duration-state-change cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      auto_awesome
                    </span>
                    <span className="font-label text-label-lg whitespace-nowrap">메뉴 추천받으러 가기</span>
                  </button>
                </div>
              ) : (
                state.likedMenus.map((item, index) => (
                  <article
                    key={item.id}
                    className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 shadow-sm p-gutter-md flex items-center justify-between gap-gutter-md"
                  >
                    <div className="flex items-center gap-gutter-md min-w-0 flex-1">
                      <DishThumbnail name={item.name} id={item.id} image={item.image} variant="menu" size="sm" />
                      <div className="flex flex-col gap-gutter-xs min-w-0">
                        <h3 className="font-title text-title-md text-light-on-surface truncate">
                          {item.name}
                        </h3>
                        {item.note && (
                          <p className="font-body text-body-md text-light-on-surface-variant truncate">
                            {item.note}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-gutter-xs shrink-0">
                      <button
                        type="button"
                        onClick={() => openAddEditModal(item)}
                        aria-label={`${item.name} 수정`}
                        className="w-11 h-11 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low flex items-center justify-center transition cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                          edit
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteWithUndo(item, index)}
                        aria-label={`${item.name} 삭제`}
                        className="w-11 h-11 rounded-full text-light-error hover:bg-light-error-container/60 flex items-center justify-center transition cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                          delete_outline
                        </span>
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>

          {/* Service Disclosures & User Consent Settings */}
          <section aria-labelledby="service-info-heading" className="flex flex-col gap-gutter-md">
            <h2 id="service-info-heading" className="font-title text-title-lg text-light-on-surface">
              안내 및 동의 관리
            </h2>

            <div className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 shadow-sm divide-y divide-light-outline-variant/50 overflow-hidden">
              <button
                type="button"
                onClick={onOpenLocationConsent}
                className="w-full min-h-[52px] px-gutter-lg py-3.5 flex items-center justify-between gap-gutter-md text-left hover:bg-light-surface-container-low/70 active:bg-light-surface-container-low transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-light-primary cursor-pointer"
              >
                <span className="font-body text-[15px] font-medium text-light-on-surface">
                  위치 정보 이용 동의
                </span>
                <span className="inline-flex items-center gap-2 shrink-0">
                  <span
                    className={`font-label text-label-md ${
                      locationConsent === 'granted'
                        ? 'text-light-primary'
                        : 'text-light-on-surface-variant'
                    }`}
                  >
                    {locationConsent === 'granted'
                      ? '허용됨'
                      : locationConsent === 'denied'
                        ? '미동의'
                        : '미설정'}
                  </span>
                  <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant" aria-hidden="true">
                    chevron_right
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => openInfoModal('privacy')}
                className="w-full min-h-[52px] px-gutter-lg py-3.5 flex items-center justify-between gap-gutter-md text-left hover:bg-light-surface-container-low/70 active:bg-light-surface-container-low transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-light-primary cursor-pointer"
              >
                <span className="font-body text-[15px] font-medium text-light-on-surface">
                  개인정보 및 데이터 저장 안내
                </span>
                <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant shrink-0" aria-hidden="true">
                  chevron_right
                </span>
              </button>

              <button
                type="button"
                onClick={() => openInfoModal('ai')}
                className="w-full min-h-[52px] px-gutter-lg py-3.5 flex items-center justify-between gap-gutter-md text-left hover:bg-light-surface-container-low/70 active:bg-light-surface-container-low transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-light-primary cursor-pointer"
              >
                <span className="font-body text-[15px] font-medium text-light-on-surface">
                  AI 메뉴 추천 및 이미지 안내
                </span>
                <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant shrink-0" aria-hidden="true">
                  chevron_right
                </span>
              </button>

              <button
                type="button"
                onClick={() => openInfoModal('terms')}
                className="w-full min-h-[52px] px-gutter-lg py-3.5 flex items-center justify-between gap-gutter-md text-left hover:bg-light-surface-container-low/70 active:bg-light-surface-container-low transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-light-primary cursor-pointer"
              >
                <span className="font-body text-[15px] font-medium text-light-on-surface">
                  Google Maps 및 외부 서비스 약관
                </span>
                <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant shrink-0" aria-hidden="true">
                  chevron_right
                </span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Add / Edit Liked Menu Modal */}
      <dialog
        ref={editDialogRef}
        aria-labelledby="edit-modal-title"
        onClick={(e) => {
          if (e.target === editDialogRef.current) closeAddEditModal();
        }}
        className="m-auto w-[calc(100%-24px)] sm:w-[calc(100%-32px)] max-w-md max-h-[88dvh] overflow-y-auto no-scrollbar rounded-2xl sm:rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-xl p-gutter-lg sm:p-gutter-xl text-light-on-surface"
      >
        <form onSubmit={handleEditFormSubmit} className="flex flex-col gap-gutter-lg">
          <header className="flex items-start justify-between gap-gutter-md">
            <h2 id="edit-modal-title" className="font-title text-title-lg text-light-on-surface">
              {editingItem ? '좋아요 메뉴 수정' : '좋아요 메뉴 추가'}
            </h2>
            <button
              type="button"
              onClick={closeAddEditModal}
              aria-label="닫기"
              className="inline-flex items-center justify-center w-11 h-11 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </header>

          <div className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">메뉴 이름</span>
              <input
                type="text"
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="예: 매운 떡볶이"
                className="w-full min-h-[44px] px-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface">메모 (선택)</span>
              <input
                type="text"
                value={formNote}
                onChange={(e) => setFormNote(e.target.value)}
                placeholder="예: 친구랑 시험 끝나고 가기"
                className="w-full min-h-[44px] px-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </label>
          </div>

          <footer className="flex items-center justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={closeAddEditModal}
              className="min-h-[44px] px-gutter-lg rounded-md bg-light-surface-container-low text-light-on-surface font-label text-label-lg cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-gutter-xl rounded-md bg-light-primary text-light-on-primary font-label text-label-lg cursor-pointer"
            >
              저장하기
            </button>
          </footer>
        </form>
      </dialog>

      {/* Service Disclosure Detail Modal */}
      <dialog
        ref={infoDialogRef}
        aria-labelledby="info-modal-title"
        onCancel={(e) => {
          e.preventDefault();
          closeInfoModal();
        }}
        onClick={(e) => {
          if (e.target === infoDialogRef.current) closeInfoModal();
        }}
        className="m-auto w-[calc(100%-24px)] sm:w-[calc(100%-32px)] max-w-md max-h-[86dvh] rounded-2xl sm:rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-xl p-0 text-light-on-surface overflow-hidden"
      >
        <div className="flex flex-col max-h-[86dvh]">
          <header className="shrink-0 px-gutter-lg py-gutter-md border-b border-light-outline-variant/50 flex items-center justify-between gap-gutter-md">
            <h2 id="info-modal-title" className="font-title text-title-lg text-light-on-surface break-keep">
              {activeInfoModal === 'privacy' && '개인정보 및 데이터 저장 안내'}
              {activeInfoModal === 'ai' && 'AI 메뉴 추천 및 이미지 안내'}
              {activeInfoModal === 'terms' && 'Google Maps 및 외부 서비스 약관'}
            </h2>
            <button
              type="button"
              onClick={closeInfoModal}
              aria-label="닫기"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer shrink-0 -mr-1"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </header>

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain no-scrollbar px-gutter-lg py-gutter-lg">
            {activeInfoModal === 'privacy' && (
              <div className="flex flex-col gap-gutter-md font-body text-body-md text-light-on-surface-variant">
                <div className="rounded-lg bg-light-surface-container-low/70 border border-light-outline-variant/60 p-gutter-md flex flex-col gap-2">
                  <p>
                    • <strong className="font-semibold text-light-on-surface">기기 내 로컬 저장:</strong> 선택한 음식 주제, 희망 가격대, 기본 프롬프트, 좋아요 목록, 위치 동의 여부는 현재 브라우저의 로컬 저장소(localStorage)에만 저장됩니다.
                  </p>
                  <p>
                    • <strong className="font-semibold text-light-on-surface">서버 미보관:</strong> 별도 회원가입이나 사용자 추적 데이터베이스를 운영하지 않으며, 브라우저 데이터를 지우면 설정도 함께 삭제됩니다.
                  </p>
                  <p>
                    • <strong className="font-semibold text-light-on-surface">위치 정보 활용:</strong> 위치 권한에 동의한 경우 현재 좌표는 주변 매장 검색과 거리·경로 안내에만 일시적으로 사용됩니다.
                  </p>
                </div>

                <div className="rounded-lg border border-light-outline-variant/60 p-gutter-md flex flex-col gap-2">
                  <p className="font-label text-label-lg text-light-on-surface">저장된 설정 및 동의 초기화</p>
                  <p className="text-[13px] leading-relaxed">
                    좋아요 목록, 개인 설정, 위치 정보 이용 동의를 모두 초기 상태로 되돌릴 수 있어요.
                  </p>
                  {confirmResetStep ? (
                    <div className="flex items-center justify-end gap-gutter-xs pt-1">
                      <button
                        type="button"
                        onClick={() => setConfirmResetStep(false)}
                        className="min-h-[40px] px-3 rounded-md bg-light-surface-container-low text-light-on-surface font-label text-label-md cursor-pointer"
                      >
                        취소
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmResetData}
                        className="min-h-[40px] px-3.5 rounded-md bg-light-error text-light-on-error font-label text-label-md cursor-pointer"
                      >
                        초기화 확인
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmResetStep(true)}
                      className="self-start inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-md bg-light-error-container/60 text-light-on-error-container hover:bg-light-error-container font-label text-label-md transition cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        restart_alt
                      </span>
                      <span>저장된 데이터 초기화</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {activeInfoModal === 'ai' && (
              <div className="rounded-lg bg-light-surface-container-low/70 border border-light-outline-variant/60 p-gutter-md flex flex-col gap-2 font-body text-body-md text-light-on-surface-variant">
                <p>
                  • <strong className="font-semibold text-light-on-surface">AI 메뉴 추천:</strong> 선택한 음식 주제, 희망 가격대, 직접 입력한 프롬프트 및 좋아요 목록을 바탕으로 AI가 메뉴와 예상 가격, 추천 이유를 제안합니다.
                </p>
                <p>
                  • <strong className="font-semibold text-light-on-surface">참고용 정보 안내:</strong> 추천된 예상 가격, 조리 설명, 매장별 메뉴 제공 여부는 AI 추정 정보이므로 실제 매장의 가격·구성과 다를 수 있습니다.
                </p>
                <p>
                  • <strong className="font-semibold text-light-on-surface">메뉴 이미지 출처:</strong> 대표 음식 사진은 앱 내 기본 이미지 또는 Wikimedia Commons · Wikipedia 공개 이미지를 바탕으로 제공되며, 일부 메뉴는 기본 일러스트로 표시될 수 있습니다.
                </p>
              </div>
            )}

            {activeInfoModal === 'terms' && (
              <div className="flex flex-col gap-gutter-md font-body text-body-md text-light-on-surface-variant">
                <div className="rounded-lg bg-light-surface-container-low/70 border border-light-outline-variant/60 p-gutter-md flex flex-col gap-2">
                  <p>
                    • <strong className="font-semibold text-light-on-surface">Google Maps Platform:</strong> 주변 매장 검색, 영업시간, 평점, 방문자 리뷰, 매장 사진 및 앱 내 길찾기 기능은 Google Maps Platform 서비스를 통해 제공됩니다.
                  </p>
                  <p>
                    • <strong className="font-semibold text-light-on-surface">외부 링크 이동:</strong> 매장 상세에서 Google 지도 열기, 전화 연결, 매장 웹사이트 링크를 누르면 외부 앱 또는 제3자 웹사이트로 이동합니다.
                  </p>
                </div>

                <div className="rounded-lg border border-light-outline-variant/60 divide-y divide-light-outline-variant/50 overflow-hidden">
                  <a
                    href="https://cloud.google.com/maps-platform/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[48px] px-gutter-md py-3 flex items-center justify-between gap-2 text-light-on-surface hover:bg-light-surface-container-low/70 transition-colors"
                  >
                    <span className="font-label text-label-lg">Google Maps Platform 서비스 약관</span>
                    <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant shrink-0" aria-hidden="true">
                      open_in_new
                    </span>
                  </a>
                  <a
                    href="https://policies.google.com/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[48px] px-gutter-md py-3 flex items-center justify-between gap-2 text-light-on-surface hover:bg-light-surface-container-low/70 transition-colors"
                  >
                    <span className="font-label text-label-lg">Google 개인정보처리방침</span>
                    <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant shrink-0" aria-hidden="true">
                      open_in_new
                    </span>
                  </a>
                </div>
              </div>
            )}
          </div>

          <footer className="shrink-0 px-gutter-lg py-gutter-md border-t border-light-outline-variant/50 flex justify-end bg-light-surface-container-lowest">
            <button
              type="button"
              onClick={closeInfoModal}
              className="w-full sm:w-auto min-h-[44px] px-gutter-xl rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:opacity-95 transition cursor-pointer"
            >
              확인
            </button>
          </footer>
        </div>
      </dialog>

      {/* Floating Save / Undo Delete Snackbar */}
      <div
        role="status"
        aria-live="polite"
        aria-hidden={!showSavedToast}
        className={`fixed bottom-[76px] md:bottom-8 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-24px)] px-4 py-2.5 rounded-full bg-light-on-surface text-light-surface shadow-lg flex items-center gap-3 transition-all duration-200 ${
          showSavedToast
            ? `opacity-100 translate-y-0 ${undoDeleted ? 'pointer-events-auto' : 'pointer-events-none'}`
            : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
      >
        {!undoDeleted && (
          <span
            className="material-symbols-outlined text-[18px] text-emerald-400 shrink-0"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            check_circle
          </span>
        )}
        <span className="font-label text-label-md truncate">{toastMessage}</span>
        {undoDeleted && (
          <button
            type="button"
            onClick={handleUndoDelete}
            className="inline-flex items-center justify-center min-h-[32px] px-2.5 -my-1 rounded-full text-light-primary hover:bg-white/10 active:bg-white/15 font-label text-label-md whitespace-nowrap shrink-0 transition cursor-pointer"
          >
            되돌리기
          </button>
        )}
      </div>
    </div>
  );
}
