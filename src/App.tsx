import { useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { HomeView } from './components/HomeView';
import { LocationConsentModal } from './components/LocationConsentModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsView } from './components/SettingsView';
import { SplashScreen } from './components/SplashScreen';
import { StoreFinderView } from './components/StoreFinderView';
import { DEFAULT_STATE, resolveDishImage } from './data/catalog';
import type { AppState, AppTab, LikedMenuItem, MealTime, MenuItem } from './types/menu';
import {
  type GeoCoordinates,
  type LocationConsentStatus,
  readLocationConsent,
  writeLocationConsent,
} from './utils/locationConsent';
import {
  buildAutoPromptText,
  clampPriceInputValue,
  generateRandomHomeCondition,
  loadAppState,
  normalizePriceRange,
  parsePriceNumber,
  saveAppState,
} from './utils/storage';

function getInitialTab(): AppTab {
  const hash = window.location.hash.replace('#/', '');
  if (hash === 'home' || hash === 'stores' || hash === 'settings') {
    return hash;
  }
  return 'splash';
}

function checkIsEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function getDeniedLocationGuidance(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (/iPhone|iPad|iPod/i.test(ua)) {
    return "위치 권한이 차단되어 있어요. Safari 주소창 왼쪽 아이콘(또는 기기 설정 > Safari > 위치)에서 '허용'으로 바꾼 뒤 다시 눌러 주세요.";
  }
  if (/Android/i.test(ua)) {
    return "위치 권한이 차단되어 있어요. 브라우저 주소창 왼쪽 설정 아이콘 > 권한 > 위치를 '허용'으로 바꾼 뒤 다시 눌러 주세요.";
  }
  return "브라우저 위치 권한이 차단되어 있어요. 주소창 왼쪽 아이콘에서 위치 권한을 '허용'으로 바꾼 뒤 다시 눌러 주세요.";
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>(getInitialTab);
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [selectedStoreMenu, setSelectedStoreMenu] = useState<string>('');
  const [hasReceivedRecommendations, setHasReceivedRecommendations] = useState(false);
  const [homeViewMode, setHomeViewMode] = useState<'setup' | 'results'>('setup');
  const [recommendedMenus, setRecommendedMenus] = useState<MenuItem[]>([]);
  const [isRecommending, setIsRecommending] = useState(false);
  const [recommendError, setRecommendError] = useState<string | null>(null);
  const [isMapsQuotaExceeded, setIsMapsQuotaExceeded] = useState(false);
  const [locationConsent, setLocationConsent] = useState<LocationConsentStatus | null>(() =>
    readLocationConsent()
  );
  const [userLocation, setUserLocation] = useState<GeoCoordinates | null>(null);
  const [isLocationConsentOpen, setIsLocationConsentOpen] = useState(false);
  const [isRequestingLocation, setIsRequestingLocation] = useState(false);
  const [locationConsentError, setLocationConsentError] = useState<string | null>(null);
  const [isEmbeddedLocationBlocked, setIsEmbeddedLocationBlocked] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const recommendAbortRef = useRef<AbortController | null>(null);
  const locationNoticeTimerRef = useRef<number | null>(null);
  const autoLocateAttemptedRef = useRef(false);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    return () => {
      if (locationNoticeTimerRef.current !== null) {
        window.clearTimeout(locationNoticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onQuotaExceeded = () => setIsMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#/', '');
      if (hash === 'home' || hash === 'stores' || hash === 'settings') {
        setActiveTab(hash);
      } else if (hash === '') {
        setActiveTab('splash');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const showLocationNotice = useCallback((message: string, durationMs = 2600) => {
    setLocationNotice(message);
    if (locationNoticeTimerRef.current !== null) {
      window.clearTimeout(locationNoticeTimerRef.current);
    }
    locationNoticeTimerRef.current = window.setTimeout(() => {
      setLocationNotice(null);
      locationNoticeTimerRef.current = null;
    }, durationMs);
  }, []);

  const requestCurrentLocation = useCallback(
    (options?: { fromModal?: boolean; silentIfFailed?: boolean }) => {
      const fromModal = options?.fromModal ?? false;
      const silentIfFailed = options?.silentIfFailed ?? false;

      if (!navigator.geolocation) {
        const msg =
          '이 브라우저에서는 위치 정보를 지원하지 않아 기본 위치(역삼역 주변)로 검색해요.';
        if (fromModal) {
          setLocationConsentError(msg);
        } else if (!silentIfFailed) {
          showLocationNotice(msg);
        }
        return;
      }

      setLocationConsentError(null);
      setIsEmbeddedLocationBlocked(false);
      setIsRequestingLocation(true);
      if (!fromModal && !silentIfFailed) {
        setLocationNotice('현재 위치를 확인하고 있어요...');
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          writeLocationConsent('granted');
          setLocationConsent('granted');
          setUserLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
          setLocationConsentError(null);
          setIsEmbeddedLocationBlocked(false);
          setIsRequestingLocation(false);
          setIsLocationConsentOpen(false);
          if (!silentIfFailed) {
            showLocationNotice('현재 위치 기준으로 주변 매장을 찾았어요.', 2400);
          }
        },
        (err) => {
          setIsRequestingLocation(false);
          const isPermissionDenied = err.code === err.PERMISSION_DENIED;
          const errMsg = (err.message || '').toLowerCase();
          const inIframe = checkIsEmbeddedIframe();
          const isPolicyBlocked =
            isPermissionDenied &&
            (inIframe ||
              errMsg.includes('permissions policy') ||
              errMsg.includes('feature policy'));

          if (isPermissionDenied) {
            if (!isPolicyBlocked) {
              writeLocationConsent('denied');
              setLocationConsent('denied');
            }
            setUserLocation(null);
          }

          setIsEmbeddedLocationBlocked(isPolicyBlocked);

          const message = isPolicyBlocked
            ? '현재 미리보기(임베드) 화면에서는 브라우저 보안 정책상 위치 권한 팝업이 제한될 수 있어요. 새 창이나 모바일 브라우저에서 열면 실제 위치 동의 창이 뜹니다.'
            : isPermissionDenied
              ? getDeniedLocationGuidance()
              : err.code === err.TIMEOUT
                ? '현재 위치를 확인하는 데 시간이 오래 걸리고 있어요. 실외나 Wi-Fi 환경에서 다시 시도하거나 기본 위치로 이용해 주세요.'
                : '현재 위치를 확인할 수 없어 역삼역 기준으로 검색해요.';

          if (fromModal) {
            setLocationConsentError(message);
          } else if (!silentIfFailed) {
            showLocationNotice(message, 3400);
          } else {
            setLocationNotice(null);
          }
        },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
      );
    },
    [showLocationNotice]
  );

  useEffect(() => {
    if (autoLocateAttemptedRef.current) return;
    if (locationConsent === 'granted') {
      autoLocateAttemptedRef.current = true;
      requestCurrentLocation({ silentIfFailed: true });
    }
  }, [locationConsent, requestCurrentLocation]);

  useEffect(() => {
    if (activeTab === 'stores' && locationConsent === null) {
      setLocationConsentError(null);
      setIsLocationConsentOpen(true);
    }
  }, [activeTab, locationConsent]);

  const handleDeclineOrRevokeLocation = () => {
    const wasGranted = locationConsent === 'granted';
    writeLocationConsent('denied');
    setLocationConsent('denied');
    setUserLocation(null);
    setLocationConsentError(null);
    setIsEmbeddedLocationBlocked(false);
    setIsRequestingLocation(false);
    setIsLocationConsentOpen(false);
    if (wasGranted) {
      showLocationNotice('위치 사용을 해제하고 역삼역 기준으로 검색해요.', 2600);
    }
  };

  const handleOpenLocationConsent = () => {
    setLocationConsentError(null);
    setIsEmbeddedLocationBlocked(false);
    setIsLocationConsentOpen(true);
  };

  const handleRefreshLocation = () => {
    if (locationConsent !== 'granted') {
      handleOpenLocationConsent();
      return;
    }
    requestCurrentLocation();
  };

  const handleResetLocalData = () => {
    try {
      localStorage.removeItem('mymenu_state');
    } catch {
      // Ignore storage errors in restricted environments
    }
    writeLocationConsent(null);
    setLocationConsent(null);
    setUserLocation(null);
    setLocationConsentError(null);
    setIsEmbeddedLocationBlocked(false);
    setRecommendedMenus([]);
    setHasReceivedRecommendations(false);
    setHomeViewMode('setup');
    setSelectedStoreMenu('');
    setState(structuredClone(DEFAULT_STATE));
  };

  const navigateTo = (tab: AppTab) => {
    setActiveTab(tab);
    window.location.hash = tab === 'splash' ? '' : `#/${tab}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSplashStart = () => {
    navigateTo('home');
    if (locationConsent === null) {
      setLocationConsentError(null);
      setIsLocationConsentOpen(true);
    }
  };

  const handleCancelRecommend = useCallback(() => {
    recommendAbortRef.current?.abort();
    recommendAbortRef.current = null;
    setIsRecommending(false);
    setRecommendError(null);
  }, []);

  const fetchAiRecommendations = useCallback(
    async (
      excludeMenuNames: string[] = [],
      overrides?: {
        promptOverride?: string;
        mealTime?: MealTime;
        topics?: string[];
        minPrice?: string;
        maxPrice?: string;
      }
    ) => {
      recommendAbortRef.current?.abort();
      const controller = new AbortController();
      recommendAbortRef.current = controller;

      const sourceMealTime = overrides?.mealTime ?? state.homeMealTime;
      const sourceTopics = overrides?.topics ?? state.homeTopics;
      const sourceMinPrice = overrides?.minPrice ?? state.homeMinPrice;
      const sourceMaxPrice = overrides?.maxPrice ?? state.homeMaxPrice;

      const normalizedPrices = normalizePriceRange(
        sourceMinPrice,
        sourceMaxPrice,
        'max'
      );
      if (
        !overrides &&
        (normalizedPrices.minPrice !== state.homeMinPrice ||
          normalizedPrices.maxPrice !== state.homeMaxPrice)
      ) {
        setState((prev) => ({
          ...prev,
          homeMinPrice: normalizedPrices.minPrice,
          homeMaxPrice: normalizedPrices.maxPrice,
        }));
      }

      const autoPrompt = buildAutoPromptText(
        sourceTopics,
        normalizedPrices.minPrice,
        normalizedPrices.maxPrice,
        sourceMealTime
      );
      const customPrompt =
        typeof overrides?.promptOverride === 'string'
          ? overrides.promptOverride.trim()
          : state.homeCustomPrompt.trim();
      const isCustomPrompt =
        customPrompt.length > 0 && customPrompt !== autoPrompt.trim();
      const effectivePrompt = isCustomPrompt ? customPrompt : autoPrompt;

      setIsRecommending(true);
      setRecommendError(null);

      try {
        const res = await fetch('/api/recommend', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            prompt: effectivePrompt,
            isCustomPrompt,
            mealTime: isCustomPrompt ? '' : sourceMealTime,
            selectedTopics: isCustomPrompt ? [] : sourceTopics,
            minPrice: isCustomPrompt ? '' : normalizedPrices.minPrice,
            maxPrice: isCustomPrompt ? '' : normalizedPrices.maxPrice,
            likedMenus: state.likedMenus.map((m) => ({
              name: m.name,
              tags: m.tags,
              note: m.note,
            })),
            excludeMenuNames,
          }),
        });

        const payload = (await res.json().catch(() => ({}))) as {
          menus?: MenuItem[];
          error?: string;
        };

        if (!res.ok) {
          throw new Error(
            payload.error || `메뉴 추천 요청에 실패했습니다. (HTTP ${res.status})`
          );
        }

        if (!Array.isArray(payload.menus) || payload.menus.length === 0) {
          throw new Error('추천 메뉴 결과를 받지 못했습니다. 다시 시도해 주세요.');
        }

        const enriched: MenuItem[] = payload.menus.map((menu, idx) => ({
          id: menu.id || `ai-menu-${Date.now()}-${idx}`,
          name: menu.name,
          tags: Array.isArray(menu.tags) ? menu.tags : [],
          desc: menu.desc,
          price: menu.price,
          image: menu.image || resolveDishImage(menu.name, menu.id),
        }));

        setRecommendedMenus(enriched);
        setHasReceivedRecommendations(true);
        setHomeViewMode('results');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const message =
          err instanceof Error
            ? err.message
            : '메뉴 추천을 불러오는 중 문제가 발생했습니다.';
        setRecommendError(message);
      } finally {
        if (recommendAbortRef.current === controller) {
          setIsRecommending(false);
        }
      }
    },
    [
      state.homeCustomPrompt,
      state.homeMealTime,
      state.homeTopics,
      state.homeMinPrice,
      state.homeMaxPrice,
      state.likedMenus,
    ]
  );

  // Independent Home handlers
  const handleHomeMealTimeChange = (mealTime: MealTime) => {
    setState((prev) => ({
      ...prev,
      homeMealTime: mealTime,
      homeCustomPrompt: '',
    }));
  };

  const handleToggleHomeTopic = (topic: string) => {
    setState((prev) => {
      const exists = prev.homeTopics.includes(topic);
      const nextTopics = exists
        ? prev.homeTopics.filter((t) => t !== topic)
        : [...prev.homeTopics, topic];
      return {
        ...prev,
        homeTopics: nextTopics,
        homeCustomPrompt: '',
      };
    });
  };

  const handleHomePriceChange = (
    field: 'minPrice' | 'maxPrice',
    value: string,
    finalize = false
  ) => {
    setState((prev) => {
      const cleaned = clampPriceInputValue(value);
      if (field === 'minPrice') {
        const nextNum = parsePriceNumber(cleaned);
        const maxNum = parsePriceNumber(prev.homeMaxPrice);
        const clampedMin =
          nextNum !== null && maxNum !== null && nextNum > maxNum
            ? String(maxNum)
            : cleaned;
        if (clampedMin === prev.homeMinPrice) {
          return prev;
        }
        return {
          ...prev,
          homeMinPrice: clampedMin,
          homeCustomPrompt: '',
        };
      }
      if (finalize) {
        const normalized = normalizePriceRange(prev.homeMinPrice, cleaned, 'max');
        if (
          normalized.minPrice === prev.homeMinPrice &&
          normalized.maxPrice === prev.homeMaxPrice
        ) {
          return prev;
        }
        return {
          ...prev,
          homeMinPrice: normalized.minPrice,
          homeMaxPrice: normalized.maxPrice,
          homeCustomPrompt: '',
        };
      }
      if (cleaned === prev.homeMaxPrice) {
        return prev;
      }
      return {
        ...prev,
        homeMaxPrice: cleaned,
        homeCustomPrompt: '',
      };
    });
  };

  const handleUpdateHomePrompt = (prompt: string) => {
    setState((prev) => ({
      ...prev,
      homeCustomPrompt: prompt,
    }));
  };

  const handleResetHomePrompt = () => {
    setState((prev) => ({
      ...prev,
      homeCustomPrompt: '',
    }));
  };

  const handleApplyPreferencesToHome = () => {
    setState((prev) => {
      const normalized = normalizePriceRange(
        prev.settingsMinPrice,
        prev.settingsMaxPrice,
        'max'
      );
      return {
        ...prev,
        homeMealTime: prev.settingsMealTime,
        homeTopics: [...prev.preferredTopics],
        homeMinPrice: normalized.minPrice,
        homeMaxPrice: normalized.maxPrice,
        homeCustomPrompt: prev.settingsCustomPrompt,
      };
    });
  };

  // Independent Personal Settings handlers
  const handleSettingsMealTimeChange = (mealTime: MealTime) => {
    setState((prev) => ({
      ...prev,
      settingsMealTime: mealTime,
      settingsCustomPrompt: '',
    }));
  };

  const handleTogglePreferredTopic = (topic: string) => {
    setState((prev) => {
      const exists = prev.preferredTopics.includes(topic);
      const nextTopics = exists
        ? prev.preferredTopics.filter((t) => t !== topic)
        : [...prev.preferredTopics, topic];
      return {
        ...prev,
        preferredTopics: nextTopics,
        settingsCustomPrompt: '',
      };
    });
  };

  const handleSettingsPriceChange = (
    field: 'minPrice' | 'maxPrice',
    value: string,
    finalize = false
  ) => {
    setState((prev) => {
      const cleaned = clampPriceInputValue(value);
      if (field === 'minPrice') {
        const nextNum = parsePriceNumber(cleaned);
        const maxNum = parsePriceNumber(prev.settingsMaxPrice);
        const clampedMin =
          nextNum !== null && maxNum !== null && nextNum > maxNum
            ? String(maxNum)
            : cleaned;
        if (clampedMin === prev.settingsMinPrice) {
          return prev;
        }
        return {
          ...prev,
          settingsMinPrice: clampedMin,
          settingsCustomPrompt: '',
        };
      }
      if (finalize) {
        const normalized = normalizePriceRange(prev.settingsMinPrice, cleaned, 'max');
        if (
          normalized.minPrice === prev.settingsMinPrice &&
          normalized.maxPrice === prev.settingsMaxPrice
        ) {
          return prev;
        }
        return {
          ...prev,
          settingsMinPrice: normalized.minPrice,
          settingsMaxPrice: normalized.maxPrice,
          settingsCustomPrompt: '',
        };
      }
      if (cleaned === prev.settingsMaxPrice) {
        return prev;
      }
      return {
        ...prev,
        settingsMaxPrice: cleaned,
        settingsCustomPrompt: '',
      };
    });
  };

  const handleUpdateSettingsPrompt = (prompt: string) => {
    setState((prev) => ({
      ...prev,
      settingsCustomPrompt: prompt,
    }));
  };

  const handleToggleLike = (menu: MenuItem) => {
    setState((prev) => {
      const alreadyLiked = prev.likedMenus.some(
        (m) => m.id === menu.id || m.name === menu.name
      );
      if (alreadyLiked) {
        return {
          ...prev,
          likedMenus: prev.likedMenus.filter((m) => m.id !== menu.id && m.name !== menu.name),
        };
      }
      return {
        ...prev,
        likedMenus: [
          {
            id: menu.id,
            name: menu.name,
            tags: menu.tags.slice(0, 2),
            status: 'in_progress',
            note: '홈에서 좋아요 저장됨',
            image: resolveDishImage(menu.name, menu.id, menu.image),
          },
          ...prev.likedMenus,
        ],
      };
    });
  };

  const handleAddOrEditLikedMenu = (payload: { id?: string; name: string; note: string }) => {
    const targetId = payload.id ?? `custom-${Date.now()}`;
    const localImage = resolveDishImage(payload.name, payload.id);

    setState((prev) => {
      if (payload.id) {
        return {
          ...prev,
          likedMenus: prev.likedMenus.map((m) =>
            m.id === payload.id
              ? {
                  ...m,
                  name: payload.name,
                  note: payload.note,
                  image: localImage ?? m.image,
                }
              : m
          ),
        };
      }
      return {
        ...prev,
        likedMenus: [
          {
            id: targetId,
            name: payload.name,
            tags: ['직접 추가'],
            status: 'in_progress',
            note: payload.note,
            image: localImage,
          },
          ...prev.likedMenus,
        ],
      };
    });

    if (!localImage) {
      void fetch(`/api/dish-image?name=${encodeURIComponent(payload.name)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { image?: string | null } | null) => {
          const fetchedImage = data?.image;
          if (!fetchedImage) return;
          setState((prev) => ({
            ...prev,
            likedMenus: prev.likedMenus.map((m) =>
              m.id === targetId && m.name === payload.name
                ? { ...m, image: fetchedImage }
                : m
            ),
          }));
        })
        .catch(() => {
          // Ignore optional thumbnail lookup errors
        });
    }
  };

  const handleDeleteLikedMenu = (id: string) => {
    setState((prev) => ({
      ...prev,
      likedMenus: prev.likedMenus.filter((m) => m.id !== id),
    }));
  };

  const handleRestoreLikedMenu = (item: LikedMenuItem, index: number) => {
    setState((prev) => {
      if (prev.likedMenus.some((m) => m.id === item.id)) {
        return prev;
      }
      const next = [...prev.likedMenus];
      const safeIndex = Math.max(0, Math.min(index, next.length));
      next.splice(safeIndex, 0, item);
      return {
        ...prev,
        likedMenus: next,
      };
    });
  };

  const handleOpenRecommendations = (promptOverride?: string) => {
    void fetchAiRecommendations(
      [],
      typeof promptOverride === 'string' ? { promptOverride } : undefined
    );
  };

  const handleRandomizeHomeConditions = () => {
    const randomCondition = generateRandomHomeCondition({
      mealTime: state.homeMealTime,
      topics: state.homeTopics,
      minPrice: state.homeMinPrice,
      maxPrice: state.homeMaxPrice,
    });
    setState((prev) => ({
      ...prev,
      homeMealTime: randomCondition.mealTime,
      homeTopics: randomCondition.topics,
      homeMinPrice: randomCondition.minPrice,
      homeMaxPrice: randomCondition.maxPrice,
      homeCustomPrompt: '',
    }));
  };

  const handleRequestRecommendations = () => {
    const excludeNames = recommendedMenus.map((m) => m.name);
    void fetchAiRecommendations(excludeNames);
  };

  const handleFindStores = (menuName: string) => {
    setHasReceivedRecommendations(true);
    setSelectedStoreMenu(menuName);
    navigateTo('stores');
  };

  const quotaBanner = isMapsQuotaExceeded ? (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold text-amber-950 hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  ) : null;

  if (activeTab === 'splash') {
    return (
      <>
        {quotaBanner}
        <SplashScreen onStart={handleSplashStart} />
        <OfflineIndicator />
      </>
    );
  }

  const recommendedStoreMenuNames = hasReceivedRecommendations
    ? recommendedMenus.map((m) => m.name)
    : [];

  return (
    <div className={activeTab === 'stores' ? 'h-dvh flex flex-col overflow-hidden' : undefined}>
      {quotaBanner}
      <AppShell
        activeTab={activeTab}
        onNavigate={navigateTo}
        likedCount={state.likedMenus.length}
      >
        {activeTab === 'home' && (
          <HomeView
            state={state}
            homeViewMode={homeViewMode}
            recommendedMenus={recommendedMenus}
            isRecommending={isRecommending}
            recommendError={recommendError}
            onMealTimeChange={handleHomeMealTimeChange}
            onToggleTopic={handleToggleHomeTopic}
            onPriceChange={handleHomePriceChange}
            onUpdateCustomPrompt={handleUpdateHomePrompt}
            onResetPromptToTopics={handleResetHomePrompt}
            onApplyPreferencesToHome={handleApplyPreferencesToHome}
            onRandomizeConditions={handleRandomizeHomeConditions}
            onOpenRecommendations={handleOpenRecommendations}
            onRequestRecommendations={handleRequestRecommendations}
            onCancelRecommend={handleCancelRecommend}
            onBackToSetup={() => {
              setHomeViewMode('setup');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onToggleLike={handleToggleLike}
            onFindStores={handleFindStores}
          />
        )}

        {activeTab === 'stores' && (
          <StoreFinderView
            activeMenu={selectedStoreMenu}
            onSelectMenu={setSelectedStoreMenu}
            recommendedMenuNames={recommendedStoreMenuNames}
            locationConsent={locationConsent}
            userLocation={userLocation}
            locationNotice={locationNotice}
            onClearLocationNotice={() => setLocationNotice(null)}
            onOpenLocationConsent={handleOpenLocationConsent}
            onRefreshLocation={handleRefreshLocation}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            state={state}
            locationConsent={locationConsent}
            onMealTimeChange={handleSettingsMealTimeChange}
            onToggleTopic={handleTogglePreferredTopic}
            onPriceChange={handleSettingsPriceChange}
            onSavePrompt={handleUpdateSettingsPrompt}
            onAddOrEditLikedMenu={handleAddOrEditLikedMenu}
            onDeleteLikedMenu={handleDeleteLikedMenu}
            onRestoreLikedMenu={handleRestoreLikedMenu}
            onOpenLocationConsent={handleOpenLocationConsent}
            onResetLocalData={handleResetLocalData}
            onGoToHome={() => {
              setHomeViewMode('setup');
              navigateTo('home');
            }}
          />
        )}
      </AppShell>

      <LocationConsentModal
        isOpen={isLocationConsentOpen}
        consentStatus={locationConsent}
        isRequesting={isRequestingLocation}
        errorMessage={locationConsentError}
        isEmbeddedBlocked={isEmbeddedLocationBlocked}
        onGrant={() => requestCurrentLocation({ fromModal: true })}
        onDeclineOrRevoke={handleDeclineOrRevokeLocation}
        onClose={() => setIsLocationConsentOpen(false)}
      />
      <OfflineIndicator />
    </div>
  );
}
