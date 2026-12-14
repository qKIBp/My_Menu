import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { DishThumbnail } from './DishThumbnail';
import { DraggableChipRow } from './DraggableChipRow';
import {
  StoreDetailModal,
  type RealStorePlace,
  type StoreAttributionItem,
  type StoreExtraDetails,
  type StorePhotoItem,
  type StoreReviewItem,
} from './StoreDetailModal';
import type { GeoCoordinates, LocationConsentStatus } from '../utils/locationConsent';

interface StoreFinderViewProps {
  activeMenu: string;
  onSelectMenu: (menuName: string) => void;
  recommendedMenuNames: string[];
  locationConsent: LocationConsentStatus | null;
  userLocation: GeoCoordinates | null;
  locationNotice: string | null;
  onClearLocationNotice: () => void;
  onOpenLocationConsent: () => void;
  onRefreshLocation: () => void;
}

interface RouteSummary {
  distanceMeters: number;
  durationMillis: number;
}

type TravelModeOption = 'WALKING' | 'TRANSIT' | 'DRIVING';

const DEFAULT_CENTER: google.maps.LatLngLiteral = {
  lat: 37.5006,
  lng: 127.0365,
};

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '';

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('QuotaExceeded') ||
    msg.includes('OverQuota') ||
    msg.includes('429')
  );
}

function formatDistanceMeters(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) return '-';
  if (meters < 1000) return `${Math.round(meters)}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}

function formatDurationMinutes(durationMillis: number): string {
  const minutes = Math.max(1, Math.round(durationMillis / 60000));
  if (minutes < 60) return `약 ${minutes}분`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem > 0 ? `약 ${hours}시간 ${rem}분` : `약 ${hours}시간`;
}

function haversineDistanceMeters(
  a: google.maps.LatLngLiteral,
  b: google.maps.LatLngLiteral
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const KO_DAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'] as const;

function extractTodayHours(
  openingHours?: google.maps.places.OpeningHours | null
): string | undefined {
  const descriptions = openingHours?.weekdayDescriptions;
  if (!descriptions || descriptions.length === 0) return undefined;
  const todayLabel = KO_DAYS[new Date().getDay()];
  const match = descriptions.find((d) => d.startsWith(todayLabel));
  if (!match) return descriptions[0];
  return match.replace(`${todayLabel}:`, '').trim() || match;
}

function formatBusinessStatus(status?: string | null): string {
  if (status === 'OPERATIONAL') return '영업 중';
  if (status === 'CLOSED_TEMPORARILY') return '임시 휴업';
  if (status === 'CLOSED_PERMANENTLY') return '폐업';
  return '영업 정보 확인';
}

interface SearchedLocationAnchor {
  name: string;
  address: string;
  lat: number;
  lng: number;
}

const STORE_PLACE_FIELDS: string[] = [
  'id',
  'displayName',
  'location',
  'formattedAddress',
  'businessStatus',
  'primaryTypeDisplayName',
  'primaryType',
  'types',
  'nationalPhoneNumber',
  'regularOpeningHours',
  'websiteURI',
  'googleMapsURI',
  'rating',
  'userRatingCount',
  'photos',
];

const FOOD_PLACE_TYPES = new Set([
  'restaurant',
  'cafe',
  'bakery',
  'bar',
  'meal_takeaway',
  'meal_delivery',
  'food_court',
  'ice_cream_shop',
  'coffee_shop',
  'fast_food_restaurant',
  'ramen_restaurant',
  'korean_restaurant',
  'japanese_restaurant',
  'chinese_restaurant',
  'italian_restaurant',
  'pizza_restaurant',
  'hamburger_restaurant',
  'sandwich_shop',
  'seafood_restaurant',
  'steak_house',
  'sushi_restaurant',
  'barbecue_restaurant',
]);

function isFoodPlace(place: google.maps.places.Place): boolean {
  if (place.primaryType && FOOD_PLACE_TYPES.has(place.primaryType)) {
    return true;
  }
  return Array.isArray(place.types) && place.types.some((t) => FOOD_PLACE_TYPES.has(t));
}

function buildBoundsAround(
  center: google.maps.LatLngLiteral,
  deltaLat = 0.025,
  deltaLng = 0.03
): google.maps.LatLngBoundsLiteral {
  return {
    south: center.lat - deltaLat,
    west: center.lng - deltaLng,
    north: center.lat + deltaLat,
    east: center.lng + deltaLng,
  };
}

function extractCoreDishKeyword(menuName: string): string {
  const words = menuName.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return menuName.trim();
  if (words.length === 2) return words[1];
  return words.slice(-2).join(' ');
}

function mapPlaceToStore(
  p: google.maps.places.Place,
  origin: google.maps.LatLngLiteral,
  spherical?: typeof google.maps.geometry.spherical
): RealStorePlace {
  const loc = p.location!;
  const lat = loc.lat();
  const lng = loc.lng();
  const distanceMeters = spherical
    ? spherical.computeDistanceBetween(origin, { lat, lng })
    : haversineDistanceMeters(origin, { lat, lng });

  const photos: StorePhotoItem[] = (p.photos ?? []).slice(0, 4).map((photo) => {
    const attr = photo.authorAttributions?.[0];
    return {
      uri: photo.getURI({ maxWidth: 800, maxHeight: 600 }),
      attribution:
        attr?.displayName && attr?.uri
          ? {
              displayName: attr.displayName,
              uri: attr.uri,
            }
          : undefined,
    };
  });

  const firstPhoto = p.photos?.[0];
  const photoUri = firstPhoto
    ? firstPhoto.getURI({ maxWidth: 400, maxHeight: 400 })
    : undefined;
  const firstAttribution = firstPhoto?.authorAttributions?.[0];
  const photoAttribution =
    firstAttribution?.displayName && firstAttribution?.uri
      ? {
          displayName: firstAttribution.displayName,
          uri: firstAttribution.uri,
        }
      : undefined;

  const attributions: StoreAttributionItem[] = (p.attributions ?? [])
    .filter((a): a is google.maps.places.Attribution & { provider: string } =>
      Boolean(a.provider)
    )
    .map((a) => ({
      provider: a.provider,
      providerUri: a.providerURI ?? undefined,
    }));

  return {
    id: p.id,
    name: p.displayName || '이름 없는 매장',
    address: p.formattedAddress || '주소 정보 없음',
    lat,
    lng,
    distanceMeters,
    distanceText: formatDistanceMeters(distanceMeters),
    ratingText: typeof p.rating === 'number' ? p.rating.toFixed(1) : '-',
    userRatingCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : undefined,
    statusText: formatBusinessStatus(p.businessStatus),
    primaryTypeName: p.primaryTypeDisplayName || undefined,
    phoneNumber: p.nationalPhoneNumber || undefined,
    todayHours: extractTodayHours(p.regularOpeningHours),
    weekdayHours: p.regularOpeningHours?.weekdayDescriptions ?? undefined,
    websiteUri: p.websiteURI || undefined,
    googleMapsUri: p.googleMapsURI || '',
    photoUri,
    photoAttribution,
    photos,
    attributions: attributions.length > 0 ? attributions : undefined,
  };
}

function buildStoreInfoUrl(store: RealStorePlace): string {
  if (store.googleMapsUri) return store.googleMapsUri;
  const params = new URLSearchParams({
    api: '1',
    query: `${store.name} ${store.address}`.trim(),
    query_place_id: store.id,
  });
  return `https://www.google.com/maps/search/?${params.toString()}`;
}

function buildDirectionsUrl(store: RealStorePlace): string {
  if (store.googleMapsUri) return store.googleMapsUri;
  const params = new URLSearchParams({
    api: '1',
    destination: `${store.lat},${store.lng}`,
    destination_place_id: store.id,
  });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

interface RouteOverlayProps {
  origin: google.maps.LatLngLiteral;
  destination: google.maps.LatLngLiteral | null;
  travelMode: TravelModeOption;
  onRouteResult: (details: RouteSummary | null, error: string | null, loading: boolean) => void;
}

type ComputeRoutesPromise = ReturnType<typeof google.maps.routes.Route.computeRoutes>;

function RouteOverlay({
  origin,
  destination,
  travelMode,
  onRouteResult,
}: RouteOverlayProps) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ComputeRoutesPromise } | null>(null);
  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const onRouteResultRef = useRef(onRouteResult);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    onRouteResultRef.current = onRouteResult;
  });

  const originKey = `${origin.lat.toFixed(5)},${origin.lng.toFixed(5)}`;
  const destinationKey = destination
    ? `${destination.lat.toFixed(5)},${destination.lng.toFixed(5)}`
    : '';

  useEffect(() => {
    if (!destinationKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      onRouteResultRef.current(null, null, false);
      return;
    }

    if (!routesLib || !map) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      onRouteResultRef.current(null, null, true);
      return;
    }

    const requestKey = `${originKey}->${destinationKey}:${travelMode}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    const reusesInFlight = inFlightRef.current?.key === requestKey;
    let activePromise: ComputeRoutesPromise;

    if (reusesInFlight && inFlightRef.current) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: originRef.current,
        destination: destinationRef.current!,
        travelMode,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onRouteResultRef.current(null, null, true);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;

        if (!routes || routes.length === 0) {
          onRouteResultRef.current(
            null,
            '이 이동 수단의 경로를 찾을 수 없어 Google 지도 길찾기를 이용해 주세요.',
            false
          );
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#EA580C',
            strokeOpacity: 0.9,
            strokeWeight: 5,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, {
            top: 112,
            right: 32,
            bottom: 220,
            left: 32,
          });
        }

        const details: RouteSummary = {
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationMillis: primaryRoute.durationMillis ?? 0,
        };
        onRouteResultRef.current(details, null, false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onRouteResultRef.current(
          null,
          '실시간 경로 계산을 지원하지 않는 구간입니다. Google 지도에서 바로 길찾기를 확인해 보세요.',
          false
        );
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destinationKey, travelMode]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

interface MapViewportSyncProps {
  stores: RealStorePlace[];
  selectedStore: RealStorePlace | null;
  searchCenter: google.maps.LatLngLiteral;
  isNavigating: boolean;
}

function MapViewportSync({
  stores,
  selectedStore,
  searchCenter,
  isNavigating,
}: MapViewportSyncProps) {
  const map = useMap();
  const coreLib = useMapsLibrary('core');
  const lastStoresSignatureRef = useRef<string>('');
  const lastSelectedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!map || !coreLib || isNavigating) return;
    const centerKey = `${searchCenter.lat.toFixed(4)},${searchCenter.lng.toFixed(4)}`;
    const signature = `${centerKey}::${stores.map((s) => s.id).join('|')}`;
    if (signature === lastStoresSignatureRef.current) return;
    lastStoresSignatureRef.current = signature;
    lastSelectedIdRef.current = null;

    if (stores.length === 0) {
      map.panTo(searchCenter);
      map.setZoom(15);
      return;
    }

    const bounds = new coreLib.LatLngBounds();
    bounds.extend(searchCenter);
    stores.forEach((s) => bounds.extend({ lat: s.lat, lng: s.lng }));
    map.fitBounds(bounds, { top: 112, right: 32, bottom: 220, left: 32 });
  }, [map, coreLib, stores, searchCenter, isNavigating]);

  useEffect(() => {
    if (!map || !selectedStore || isNavigating) return;
    if (lastSelectedIdRef.current === selectedStore.id) return;
    lastSelectedIdRef.current = selectedStore.id;
    map.panTo({ lat: selectedStore.lat, lng: selectedStore.lng });
  }, [map, selectedStore, isNavigating]);

  return null;
}

interface StoreSearchOutcome {
  anchor: SearchedLocationAnchor | null;
  stores: RealStorePlace[];
}

type SearchPlacesPromise = Promise<StoreSearchOutcome>;
type DrawerSnap = 'peek' | 'half' | 'full';

function StoreFinderContent({
  activeMenu,
  onSelectMenu,
  recommendedMenuNames,
  locationConsent,
  userLocation,
  locationNotice,
  onClearLocationNotice,
  onOpenLocationConsent,
  onRefreshLocation,
}: StoreFinderViewProps) {
  const apiStatus = useApiLoadingStatus();
  const placesLib = useMapsLibrary('places');
  const geometryLib = useMapsLibrary('geometry');

  const [inputQuery, setInputQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [searchedLocation, setSearchedLocation] = useState<SearchedLocationAnchor | null>(null);

  const baseCenter = useMemo<google.maps.LatLngLiteral>(
    () => (locationConsent === 'granted' && userLocation ? userLocation : DEFAULT_CENTER),
    [locationConsent, userLocation]
  );
  const baseLocationLabel =
    locationConsent === 'granted' && userLocation ? '내 현재 위치 주변' : '역삼역 주변 기준';

  const activeCenter = useMemo<google.maps.LatLngLiteral>(
    () => (searchedLocation ? { lat: searchedLocation.lat, lng: searchedLocation.lng } : baseCenter),
    [searchedLocation, baseCenter]
  );
  const routeOrigin =
    locationConsent === 'granted' && userLocation ? userLocation : activeCenter;

  const [stores, setStores] = useState<RealStorePlace[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchRetryNonce, setSearchRetryNonce] = useState(0);

  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(null);
  const [infoWindowStoreId, setInfoWindowStoreId] = useState<string | null>(null);
  const [detailStoreId, setDetailStoreId] = useState<string | null>(null);
  const [detailExtraMap, setDetailExtraMap] = useState<Record<string, StoreExtraDetails>>({});
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [navigatingStoreId, setNavigatingStoreId] = useState<string | null>(null);
  const [travelMode, setTravelMode] = useState<TravelModeOption>('TRANSIT');
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [isRouting, setIsRouting] = useState(false);

  const [drawerSnap, setDrawerSnap] = useState<DrawerSnap>('half');
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const dragStartRef = useRef<{ y: number; active: boolean } | null>(null);

  const markerRefs = useRef<Record<string, google.maps.marker.AdvancedMarkerElement | null>>({});
  const lastSearchKeyRef = useRef<string | null>(null);
  const inFlightSearchRef = useRef<{ key: string; promise: SearchPlacesPromise } | null>(null);
  const activeDetailFetchIdRef = useRef<string | null>(null);
  const geometryLibRef = useRef(geometryLib);
  const baseCenterRef = useRef(baseCenter);

  useEffect(() => {
    geometryLibRef.current = geometryLib;
    baseCenterRef.current = baseCenter;
  });

  const menuChips = useMemo(
    () => Array.from(new Set(recommendedMenuNames)),
    [recommendedMenuNames]
  );

  const effectiveActiveMenu = useMemo(() => {
    if (menuChips.length === 0) return '';
    return activeMenu && menuChips.includes(activeMenu) ? activeMenu : menuChips[0];
  }, [activeMenu, menuChips]);

  const baseCenterKey = `${baseCenter.lat.toFixed(5)},${baseCenter.lng.toFixed(5)}`;

  useEffect(() => {
    if (!placesLib) return;

    const trimmedQuery = submittedQuery.trim();
    const requestKey = `${trimmedQuery}|${effectiveActiveMenu}@${baseCenterKey}#${searchRetryNonce}`;
    if (lastSearchKeyRef.current === requestKey) return;

    let cancelled = false;
    const reusesInFlight = inFlightSearchRef.current?.key === requestKey;
    let activePromise: SearchPlacesPromise;

    if (reusesInFlight && inFlightSearchRef.current) {
      activePromise = inFlightSearchRef.current.promise;
    } else {
      lastSearchKeyRef.current = null;
      const fallbackOrigin = baseCenterRef.current;

      const executeSearch = async (): Promise<StoreSearchOutcome> => {
        const spherical = geometryLibRef.current?.spherical;

        // 1. Place search query provided -> resolve searched location first
        if (trimmedQuery) {
          const anchorRes = await placesLib.Place.searchByText({
            textQuery: trimmedQuery,
            fields: STORE_PLACE_FIELDS,
            locationBias: {
              center: fallbackOrigin,
              radius: 5000,
            },
            maxResultCount: 1,
            language: 'ko',
            region: 'KR',
            internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
          });

          const anchorPlace = (anchorRes.places ?? []).find((p) => p.location != null);
          if (!anchorPlace || !anchorPlace.location) {
            return { anchor: null, stores: [] };
          }

          const anchorCenter: google.maps.LatLngLiteral = {
            lat: anchorPlace.location.lat(),
            lng: anchorPlace.location.lng(),
          };
          const anchor: SearchedLocationAnchor = {
            name: anchorPlace.displayName || trimmedQuery,
            address: anchorPlace.formattedAddress || '',
            lat: anchorCenter.lat,
            lng: anchorCenter.lng,
          };

          // Case A: After menu recommendation -> find places selling the recommended menu near searched location
          if (effectiveActiveMenu) {
            const coreDish = extractCoreDishKeyword(effectiveActiveMenu);
            let { places } = await placesLib.Place.searchByText({
              textQuery: `${anchor.name} ${effectiveActiveMenu}`,
              fields: STORE_PLACE_FIELDS,
              locationRestriction: buildBoundsAround(anchorCenter, 0.025, 0.03),
              maxResultCount: 6,
              language: 'ko',
              region: 'KR',
              internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
            });

            if ((!places || places.length === 0) && coreDish !== effectiveActiveMenu) {
              const retryRes = await placesLib.Place.searchByText({
                textQuery: `${anchor.name} ${coreDish}`,
                fields: STORE_PLACE_FIELDS,
                locationRestriction: buildBoundsAround(anchorCenter, 0.03, 0.035),
                maxResultCount: 6,
                language: 'ko',
                region: 'KR',
                internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
              });
              places = retryRes.places;
            }

            if (!places || places.length === 0) {
              const biasRes = await placesLib.Place.searchByText({
                textQuery: coreDish,
                fields: STORE_PLACE_FIELDS,
                locationBias: {
                  center: anchorCenter,
                  radius: 2000,
                },
                maxResultCount: 6,
                language: 'ko',
                region: 'KR',
                internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
              });
              places = biasRes.places;
            }

            const mapped = (places ?? [])
              .filter((p) => p.location != null)
              .map((p) => mapPlaceToStore(p, anchorCenter, spherical))
              .sort((a, b) => a.distanceMeters - b.distanceMeters);

            return { anchor, stores: mapped };
          }

          // Case B: Before menu recommendation -> find popular nearby restaurants around searched location
          let nearbyRes = await placesLib.Place.searchNearby({
            fields: STORE_PLACE_FIELDS,
            locationRestriction: {
              center: anchorCenter,
              radius: 1200,
            },
            includedPrimaryTypes: ['restaurant'],
            rankPreference: placesLib.SearchNearbyRankPreference.POPULARITY,
            maxResultCount: 6,
            language: 'ko',
            region: 'KR',
            internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
          });

          if (!nearbyRes.places || nearbyRes.places.length < 2) {
            nearbyRes = await placesLib.Place.searchNearby({
              fields: STORE_PLACE_FIELDS,
              locationRestriction: {
                center: anchorCenter,
                radius: 2500,
              },
              includedTypes: ['restaurant', 'cafe', 'bakery'],
              rankPreference: placesLib.SearchNearbyRankPreference.POPULARITY,
              maxResultCount: 6,
              language: 'ko',
              region: 'KR',
              internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
            });
          }

          const combinedPlaces: google.maps.places.Place[] = [];
          const seenIds = new Set<string>();
          if (isFoodPlace(anchorPlace)) {
            seenIds.add(anchorPlace.id);
            combinedPlaces.push(anchorPlace);
          }
          for (const p of nearbyRes.places ?? []) {
            if (!p.location || seenIds.has(p.id)) continue;
            seenIds.add(p.id);
            combinedPlaces.push(p);
            if (combinedPlaces.length >= 6) break;
          }

          const mapped = combinedPlaces
            .map((p) => mapPlaceToStore(p, anchorCenter, spherical))
            .sort((a, b) => a.distanceMeters - b.distanceMeters);

          return { anchor, stores: mapped };
        }

        // 2. No place search query -> use current/default center
        if (effectiveActiveMenu) {
          const coreDish = extractCoreDishKeyword(effectiveActiveMenu);
          let { places } = await placesLib.Place.searchByText({
            textQuery: `${effectiveActiveMenu} 맛집`,
            fields: STORE_PLACE_FIELDS,
            locationBias: {
              center: fallbackOrigin,
              radius: 1500,
            },
            maxResultCount: 6,
            language: 'ko',
            region: 'KR',
            internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
          });

          if ((!places || places.length === 0) && coreDish !== effectiveActiveMenu) {
            const retryRes = await placesLib.Place.searchByText({
              textQuery: `${coreDish} 맛집`,
              fields: STORE_PLACE_FIELDS,
              locationBias: {
                center: fallbackOrigin,
                radius: 2500,
              },
              maxResultCount: 6,
              language: 'ko',
              region: 'KR',
              internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
            });
            places = retryRes.places;
          }

          const mapped = (places ?? [])
            .filter((p) => p.location != null)
            .map((p) => mapPlaceToStore(p, fallbackOrigin, spherical))
            .sort((a, b) => a.distanceMeters - b.distanceMeters);

          return { anchor: null, stores: mapped };
        }

        // Before recommendation & no search query: popular restaurants near current/default location
        let nearbyRes = await placesLib.Place.searchNearby({
          fields: STORE_PLACE_FIELDS,
          locationRestriction: {
            center: fallbackOrigin,
            radius: 1500,
          },
          includedPrimaryTypes: ['restaurant'],
          rankPreference: placesLib.SearchNearbyRankPreference.POPULARITY,
          maxResultCount: 6,
          language: 'ko',
          region: 'KR',
          internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
        });

        if (!nearbyRes.places || nearbyRes.places.length === 0) {
          nearbyRes = await placesLib.Place.searchNearby({
            fields: STORE_PLACE_FIELDS,
            locationRestriction: {
              center: fallbackOrigin,
              radius: 3000,
            },
            includedTypes: ['restaurant', 'cafe', 'bakery'],
            rankPreference: placesLib.SearchNearbyRankPreference.POPULARITY,
            maxResultCount: 6,
            language: 'ko',
            region: 'KR',
            internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
          });
        }

        const mapped = (nearbyRes.places ?? [])
          .filter((p) => p.location != null)
          .map((p) => mapPlaceToStore(p, fallbackOrigin, spherical))
          .sort((a, b) => a.distanceMeters - b.distanceMeters);

        return { anchor: null, stores: mapped };
      };

      activePromise = executeSearch();
      inFlightSearchRef.current = { key: requestKey, promise: activePromise };
    }

    setIsSearching(true);
    setSearchError(null);

    activePromise
      .then(({ anchor, stores: mapped }) => {
        if (cancelled) return;
        if (inFlightSearchRef.current?.key === requestKey) {
          inFlightSearchRef.current = null;
        }
        lastSearchKeyRef.current = requestKey;
        setIsSearching(false);
        setSearchedLocation(anchor);
        setStores(mapped);
        setSelectedStoreId(mapped[0]?.id ?? null);
        setInfoWindowStoreId(null);
        setDetailStoreId(null);
        setNavigatingStoreId(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightSearchRef.current?.key === requestKey) {
          inFlightSearchRef.current = null;
        }
        lastSearchKeyRef.current = requestKey;
        setIsSearching(false);
        setSearchedLocation(null);
        setStores([]);

        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setSearchError(
          '주변 매장 정보를 불러오지 못했습니다. 잠시 후 다시 검색해 주세요.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, submittedQuery, effectiveActiveMenu, baseCenterKey, searchRetryNonce]);

  const activeStore =
    stores.find((s) => s.id === selectedStoreId) || stores[0] || null;
  const infoWindowStore =
    stores.find((s) => s.id === infoWindowStoreId) || null;
  const detailStore =
    stores.find((s) => s.id === detailStoreId) || null;
  const navigatingStore =
    stores.find((s) => s.id === navigatingStoreId) || null;

  const handleOpenStoreDetail = useCallback(
    (store: RealStorePlace) => {
      setSelectedStoreId(store.id);
      setInfoWindowStoreId(null);
      onClearLocationNotice();
      setDetailStoreId(store.id);

      if (detailExtraMap[store.id] || !placesLib) {
        setIsLoadingDetails(false);
        return;
      }

      activeDetailFetchIdRef.current = store.id;
      setIsLoadingDetails(true);

      const place = new placesLib.Place({
        id: store.id,
        requestedLanguage: 'ko',
      });

      place
        .fetchFields({
          fields: [
            'editorialSummary',
            'reviews',
            'hasDineIn',
            'hasTakeout',
            'hasDelivery',
            'isReservable',
          ],
        })
        .then(() => {
          const reviews: StoreReviewItem[] = (place.reviews ?? [])
            .filter((r) => Boolean(r.text || r.rating))
            .slice(0, 3)
            .map((r) => ({
              rating: typeof r.rating === 'number' ? r.rating : undefined,
              text: r.text ?? '',
              relativeTime: r.relativePublishTimeDescription ?? undefined,
              authorName: r.authorAttribution?.displayName ?? undefined,
              authorUri: r.authorAttribution?.uri ?? undefined,
            }));

          const placeAttributions: StoreAttributionItem[] = (place.attributions ?? [])
            .filter((a): a is google.maps.places.Attribution & { provider: string } =>
              Boolean(a.provider)
            )
            .map((a) => ({
              provider: a.provider,
              providerUri: a.providerURI ?? undefined,
            }));

          const details: StoreExtraDetails = {
            editorialSummary: place.editorialSummary ?? undefined,
            hasDineIn: place.hasDineIn ?? undefined,
            hasTakeout: place.hasTakeout ?? undefined,
            hasDelivery: place.hasDelivery ?? undefined,
            isReservable: place.isReservable ?? undefined,
            reviews,
            attributions: placeAttributions.length > 0 ? placeAttributions : undefined,
          };

          setDetailExtraMap((prev) => ({ ...prev, [store.id]: details }));
        })
        .catch((err: unknown) => {
          if (isQuotaError(err)) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          setDetailExtraMap((prev) => ({
            ...prev,
            [store.id]: { reviews: [] },
          }));
        })
        .finally(() => {
          if (activeDetailFetchIdRef.current === store.id) {
            setIsLoadingDetails(false);
          }
        });
    },
    [detailExtraMap, onClearLocationNotice, placesLib]
  );

  const handleCloseStoreDetail = () => {
    activeDetailFetchIdRef.current = null;
    setDetailStoreId(null);
    setIsLoadingDetails(false);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lastSearchKeyRef.current = null;
    setSubmittedQuery(inputQuery.trim());
  };

  const handleClearSearch = () => {
    lastSearchKeyRef.current = null;
    setInputQuery('');
    setSubmittedQuery('');
    setSearchedLocation(null);
  };

  const handleToggleDirections = (storeId: string) => {
    setSelectedStoreId(storeId);
    setInfoWindowStoreId(null);
    setNavigatingStoreId((prev) => {
      const next = prev === storeId ? null : storeId;
      if (next && drawerSnap === 'full') {
        setDrawerSnap('half');
      }
      return next;
    });
  };

  const handleRouteResult = useCallback(
    (details: RouteSummary | null, error: string | null, loading: boolean) => {
      setRouteSummary(details);
      setRouteError(error);
      setIsRouting(loading);
    },
    []
  );

  const handleDrawerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { y: e.clientY, active: true };
    setDragOffsetPx(0);
  };

  const handleDrawerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current?.active) return;
    const delta = e.clientY - dragStartRef.current.y;
    setDragOffsetPx(Math.max(-140, Math.min(140, delta)));
  };

  const handleDrawerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current?.active) return;
    const delta = e.clientY - dragStartRef.current.y;
    dragStartRef.current = null;
    setDragOffsetPx(0);

    if (delta < -36) {
      setDrawerSnap((prev) => (prev === 'peek' ? 'half' : 'full'));
    } else if (delta > 36) {
      setDrawerSnap((prev) => (prev === 'full' ? 'half' : 'peek'));
    } else if (Math.abs(delta) < 8) {
      setDrawerSnap((prev) => (prev === 'peek' ? 'half' : prev === 'half' ? 'full' : 'half'));
    }
  };

  const cycleDrawerToggle = () => {
    setDrawerSnap((prev) => (prev === 'full' ? 'half' : prev === 'half' ? 'peek' : 'half'));
  };

  const drawerHeightClass =
    drawerSnap === 'full'
      ? 'h-[78%]'
      : drawerSnap === 'half'
        ? 'h-[46%]'
        : 'h-[92px]';

  const drawerContextText = searchedLocation
    ? effectiveActiveMenu
      ? `${searchedLocation.name} 근처 · '${effectiveActiveMenu}' 판매 매장`
      : `${searchedLocation.name} 근처 추천 매장`
    : effectiveActiveMenu
      ? `${baseLocationLabel} · '${effectiveActiveMenu}' 추천 매장`
      : `${baseLocationLabel} 인기 매장`;

  const mapsFailed =
    apiStatus === APILoadingStatus.FAILED || apiStatus === APILoadingStatus.AUTH_FAILURE;

  return (
    <div className="relative w-full h-full flex-1 min-h-[460px] overflow-hidden bg-light-surface-container-low">
      {/* Full-Screen Google Map Layer */}
      <div className="absolute inset-0 w-full h-full">
        {mapsFailed ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-gutter-xl text-center gap-gutter-sm bg-light-surface-container-low">
            <span className="material-symbols-outlined text-[32px] text-light-error" aria-hidden="true">
              map
            </span>
            <p className="font-title text-title-md text-light-on-surface">
              지도를 불러오지 못했어요
            </p>
            <p className="font-body text-body-md text-light-on-surface-variant">
              네트워크 상태나 Google Maps API 설정을 확인해 주세요.
            </p>
          </div>
        ) : (
          <GoogleMap
            className="w-full h-full"
            defaultCenter={baseCenter}
            defaultZoom={15}
            mapId="DEMO_MAP_ID"
            gestureHandling="greedy"
            mapTypeControl={false}
            streetViewControl={false}
            fullscreenControl={false}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            onClick={() => setInfoWindowStoreId(null)}
          >
            {/* Reference / User Position Marker */}
            <AdvancedMarker position={baseCenter} title={baseLocationLabel}>
              <div
                className="w-4 h-4 rounded-full bg-light-secondary border-2 border-white shadow-md ring-4 ring-light-secondary/25"
                aria-label={baseLocationLabel}
              />
            </AdvancedMarker>

            {/* Searched Place Anchor Marker */}
            {searchedLocation && (
              <AdvancedMarker
                position={{ lat: searchedLocation.lat, lng: searchedLocation.lng }}
                title={`검색 위치: ${searchedLocation.name}`}
                zIndex={25}
              >
                <div className="flex flex-col items-center pointer-events-none">
                  <span className="px-2 py-0.5 rounded-full bg-light-on-surface text-white font-label text-[11px] font-semibold shadow-md whitespace-nowrap mb-0.5 max-w-[140px] truncate">
                    {searchedLocation.name}
                  </span>
                  <span className="w-3.5 h-3.5 rounded-full bg-light-on-surface border-2 border-white shadow-md" />
                </div>
              </AdvancedMarker>
            )}

            {/* Store Markers */}
            {stores.map((store, index) => {
              const isSelected = activeStore?.id === store.id;
              return (
                <AdvancedMarker
                  key={store.id}
                  ref={(el) => {
                    markerRefs.current[store.id] = el;
                  }}
                  position={{ lat: store.lat, lng: store.lng }}
                  title={store.name}
                  zIndex={isSelected ? 20 : 10}
                  onClick={() => {
                    setSelectedStoreId(store.id);
                    setInfoWindowStoreId(store.id);
                    onClearLocationNotice();
                  }}
                >
                  <Pin
                    background={isSelected ? '#EA580C' : '#FFF7ED'}
                    borderColor={isSelected ? '#9A3412' : '#EA580C'}
                    glyphColor={isSelected ? '#FFFFFF' : '#C2410C'}
                    glyphText={String(index + 1)}
                    scale={isSelected ? 1.15 : 1}
                  />
                </AdvancedMarker>
              );
            })}

            {infoWindowStore && markerRefs.current[infoWindowStore.id] && (
              <InfoWindow
                anchor={markerRefs.current[infoWindowStore.id]}
                onClose={() => setInfoWindowStoreId(null)}
              >
                <div className="p-1 max-w-[220px] flex flex-col gap-1 text-light-on-surface">
                  <p className="font-title text-[14px] font-semibold leading-snug">
                    {infoWindowStore.name}
                  </p>
                  <p className="font-body text-[12px] text-light-on-surface-variant leading-snug">
                    {infoWindowStore.address}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-1 text-[12px]">
                    <span className="font-label text-light-primary">
                      ★ {infoWindowStore.ratingText} · {infoWindowStore.distanceText}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenStoreDetail(infoWindowStore)}
                      className="font-label text-light-primary underline cursor-pointer"
                    >
                      상세 정보 보기
                    </button>
                  </div>
                  {infoWindowStore.photoUri &&
                    infoWindowStore.photoAttribution &&
                    /^https?:\/\//i.test(infoWindowStore.photoAttribution.uri) && (
                      <a
                        href={infoWindowStore.photoAttribution.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-light-outline hover:underline truncate"
                      >
                        사진: {infoWindowStore.photoAttribution.displayName}
                      </a>
                    )}
                </div>
              </InfoWindow>
            )}

            <MapViewportSync
              stores={stores}
              selectedStore={activeStore}
              searchCenter={activeCenter}
              isNavigating={Boolean(navigatingStore)}
            />

            <RouteOverlay
              origin={routeOrigin}
              destination={
                navigatingStore
                  ? { lat: navigatingStore.lat, lng: navigatingStore.lng }
                  : null
              }
              travelMode={travelMode}
              onRouteResult={handleRouteResult}
            />
          </GoogleMap>
        )}
      </div>

      {/* Top Floating Search & Menu Filter Chips */}
      <div className="absolute top-3 left-3 right-3 z-10 pointer-events-none flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <form
            onSubmit={handleSearchSubmit}
            className="pointer-events-auto flex-1 min-w-0 bg-light-surface-container-lowest/95 backdrop-blur-md border border-light-outline-variant/70 rounded-lg shadow-md p-1 flex items-center gap-1"
          >
            <label className="flex-1 min-w-0 flex items-center">
              <span className="sr-only">장소, 지역 또는 가게 검색</span>
              <div className="relative w-full flex items-center">
                <span
                  className="material-symbols-outlined text-[19px] text-light-outline absolute left-2.5 pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="text"
                  enterKeyHint="search"
                  value={inputQuery}
                  onChange={(e) => setInputQuery(e.target.value)}
                  placeholder="장소·지역 검색 (예: 강남역, 홍대입구)"
                  className="w-full min-h-[38px] pl-9 pr-8 bg-transparent text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none"
                />
                {(inputQuery.length > 0 || submittedQuery.length > 0) && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    aria-label="검색어 지우고 내 위치로 돌아가기"
                    className="absolute right-1 w-7 h-7 rounded-full inline-flex items-center justify-center text-light-outline hover:text-light-on-surface hover:bg-light-surface-container-low transition cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                )}
              </div>
            </label>
            <button
              type="submit"
              className="min-h-[38px] px-3.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-md whitespace-nowrap shrink-0 hover:opacity-95 transition cursor-pointer"
            >
              검색
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              if (locationConsent === 'granted') {
                handleClearSearch();
              }
              onRefreshLocation();
            }}
            aria-label={locationConsent === 'granted' ? '현재 위치로 이동' : '위치 권한 동의 및 현재 위치로 이동'}
            className="pointer-events-auto w-[46px] h-[46px] rounded-lg bg-light-surface-container-lowest/95 backdrop-blur-md border border-light-outline-variant/70 shadow-md flex items-center justify-center text-light-primary hover:bg-light-primary-container transition duration-state-change cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              my_location
            </span>
          </button>
        </div>

        {/* Floating Menu Filter Chips */}
        {menuChips.length > 0 && (
          <DraggableChipRow className="pointer-events-auto gap-1.5 !pb-0">
            {menuChips.map((menu) => {
              const isSelected = menu === effectiveActiveMenu;
              return (
                <button
                  key={menu}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    onSelectMenu(menu);
                    setSelectedStoreId(null);
                    setInfoWindowStoreId(null);
                    setNavigatingStoreId(null);
                  }}
                  className={`inline-flex items-center justify-center h-8 px-3 rounded-full border shadow-sm transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-light-primary text-light-on-primary border-light-primary'
                      : 'bg-light-surface-container-lowest/95 backdrop-blur-sm text-light-on-surface-variant border-light-outline-variant/80 hover:bg-light-surface-container-low'
                  }`}
                >
                  <span className="font-label text-label-md whitespace-nowrap">{menu}</span>
                </button>
              );
            })}
          </DraggableChipRow>
        )}

        {locationNotice && (
          <div className="self-start bg-light-surface-container-lowest/95 backdrop-blur-sm border border-light-outline-variant/70 rounded-full px-3 py-1 shadow-sm flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[15px] text-light-primary" aria-hidden="true">
              near_me
            </span>
            <span className="font-label text-[12px] text-light-on-surface">{locationNotice}</span>
          </div>
        )}
      </div>

      {/* Bottom Interactive Store Drawer */}
      <section
        aria-labelledby="stores-heading"
        style={
          dragOffsetPx !== 0
            ? { transform: `translateY(${Math.max(0, dragOffsetPx)}px)` }
            : undefined
        }
        className={`absolute inset-x-0 bottom-0 z-20 ${drawerHeightClass} bg-light-surface rounded-t-2xl border-t border-light-outline-variant/70 shadow-[0_-8px_28px_rgba(30,27,24,0.12)] flex flex-col transition-[height] duration-200 ease-out`}
      >
        {/* Drag Handle & Drawer Header */}
        <div
          onPointerDown={handleDrawerPointerDown}
          onPointerMove={handleDrawerPointerMove}
          onPointerUp={handleDrawerPointerUp}
          onPointerCancel={handleDrawerPointerUp}
          className="shrink-0 pt-2 pb-2.5 px-gutter-lg border-b border-light-outline-variant/50 bg-light-surface-container-lowest rounded-t-2xl select-none touch-none cursor-grab active:cursor-grabbing"
        >
          <div className="w-10 h-1 rounded-full bg-light-outline-variant mx-auto mb-1.5" aria-hidden="true" />
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <h1 id="stores-heading" className="font-title text-title-md sm:text-title-lg text-light-on-surface truncate">
                  근처 추천 매장
                </h1>
                <span className="font-label text-label-md text-light-secondary tabular-nums shrink-0">
                  {isSearching ? '검색 중...' : `총 ${stores.length}곳`}
                </span>
              </div>
              <p className="font-body text-[11px] sm:text-[12px] text-light-on-surface-variant truncate mt-0.5">
                {drawerContextText}
              </p>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {searchedLocation ? (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="검색 위치 초기화하고 내 위치 기준으로 보기"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-light-primary-container/80 hover:bg-light-primary-container text-light-on-primary-container transition cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    location_on
                  </span>
                  <span className="font-label text-[11px] font-semibold max-w-[96px] sm:max-w-[140px] truncate">
                    {searchedLocation.name}
                  </span>
                  <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                    close
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenLocationConsent}
                  aria-label="위치 정보 사용 설정 열기"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-light-surface-container-low hover:bg-light-surface-container text-light-on-surface-variant transition cursor-pointer"
                >
                  <span
                    className={`material-symbols-outlined text-[14px] ${
                      locationConsent === 'granted' ? 'text-light-primary' : 'text-light-outline'
                    }`}
                    aria-hidden="true"
                  >
                    {locationConsent === 'granted' ? 'my_location' : 'location_off'}
                  </span>
                  <span className="font-mono text-[11px] max-w-[104px] sm:max-w-none truncate">
                    {baseLocationLabel}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={cycleDrawerToggle}
                aria-label={drawerSnap === 'peek' ? '매장 목록 펼치기' : '매장 목록 내리기'}
                className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container transition cursor-pointer"
              >
                <span
                  className={`material-symbols-outlined text-[20px] transition-transform duration-200 ${
                    drawerSnap === 'peek' ? 'rotate-0' : 'rotate-180'
                  }`}
                  aria-hidden="true"
                >
                  keyboard_arrow_up
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Store List inside Drawer */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md">
          {isSearching ? (
            <div className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
              <span
                className="w-8 h-8 rounded-full border-3 border-light-primary/25 border-t-light-primary animate-spin"
                aria-hidden="true"
              />
              <p className="font-body text-body-md text-light-on-surface-variant">
                Google 지도에서 주변 매장을 찾고 있어요...
              </p>
            </div>
          ) : searchError ? (
            <div className="bg-light-error-container/40 rounded-lg border border-light-error/30 p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-[32px] text-light-error" aria-hidden="true">
                error
              </span>
              <p className="font-title text-title-md text-light-on-surface">
                매장 검색에 실패했어요
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {searchError}
              </p>
              <button
                type="button"
                onClick={() => {
                  lastSearchKeyRef.current = null;
                  setSearchRetryNonce((n) => n + 1);
                }}
                className="mt-gutter-xs min-h-[40px] px-gutter-lg rounded-md bg-light-primary text-light-on-primary font-label text-label-md cursor-pointer"
              >
                다시 검색
              </button>
            </div>
          ) : stores.length === 0 ? (
            <div className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-[32px] text-light-outline" aria-hidden="true">
                storefront
              </span>
              <p className="font-title text-title-md text-light-on-surface">
                조건에 맞는 매장이 없어요
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant">
                검색어를 바꾸거나 다른 메뉴를 선택해 보세요.
              </p>
              {submittedQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="mt-gutter-xs min-h-[40px] px-gutter-lg rounded-md bg-light-primary-container text-light-on-primary-container font-label text-label-md cursor-pointer"
                >
                  검색어 초기화
                </button>
              )}
            </div>
          ) : (
            stores.map((store, index) => {
              const isSelected = activeStore?.id === store.id;
              const isNavigating = navigatingStoreId === store.id;
              return (
                <article
                  key={store.id}
                  className={`bg-light-surface-container-lowest rounded-lg border p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-sm sm:gap-gutter-md shadow-sm transition duration-state-change ${
                    isSelected
                      ? 'border-light-primary ring-2 ring-light-primary/15'
                      : 'border-light-outline-variant/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenStoreDetail(store)}
                    aria-label={`${store.name} 상세 정보 팝업 열기`}
                    className="group w-full text-left flex items-start gap-gutter-sm sm:gap-gutter-md rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary cursor-pointer"
                  >
                    <DishThumbnail
                      name={store.name}
                      image={store.photoUri}
                      variant="store"
                      size="md"
                    />
                    <div className="flex-1 min-w-0 flex flex-col gap-0.5 sm:gap-gutter-xs">
                      <div className="flex items-start justify-between gap-gutter-xs sm:gap-gutter-sm">
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-[11px] font-bold shrink-0">
                              {index + 1}
                            </span>
                            <h3 className="font-title text-[15px] leading-snug sm:text-title-lg text-light-on-surface group-hover:text-light-primary transition-colors truncate">
                              {store.name}
                            </h3>
                          </div>
                          <div className="flex items-center gap-1 font-label text-[11px] leading-tight sm:text-label-sm text-light-on-surface-variant min-w-0">
                            {store.primaryTypeName && (
                              <>
                                <span className="shrink-0 text-light-secondary">{store.primaryTypeName}</span>
                                <span aria-hidden="true" className="text-light-outline shrink-0">
                                  ·
                                </span>
                              </>
                            )}
                            <span className="shrink-0">{store.statusText}</span>
                            <span aria-hidden="true" className="text-light-outline shrink-0">
                              ·
                            </span>
                            <span className="truncate">{store.address}</span>
                          </div>
                        </div>
                        <span className="font-mono text-[11px] sm:text-mono-sm text-light-on-surface-variant bg-light-surface-container-low px-gutter-xs sm:px-gutter-sm py-0.5 sm:py-gutter-xs rounded-md shrink-0 tabular-nums">
                          {store.distanceText}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-gutter-md gap-y-1 text-[12px] sm:text-body-md text-light-on-surface-variant pt-0.5 sm:pt-1">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <span
                            className="material-symbols-outlined text-[16px] sm:text-[18px] text-light-primary"
                            style={{ fontVariationSettings: "'FILL' 1" }}
                            aria-hidden="true"
                          >
                            star
                          </span>
                          <span className="font-label text-[12px] sm:text-label-lg text-light-on-surface">
                            {store.ratingText}
                          </span>
                          {store.userRatingCount !== undefined && (
                            <span className="text-[11px] text-light-on-surface-variant">
                              ({store.userRatingCount.toLocaleString()})
                            </span>
                          )}
                        </span>
                        {store.todayHours && (
                          <span className="inline-flex items-center gap-1 text-[11px] sm:text-[12px] text-light-on-surface-variant truncate max-w-[200px]">
                            <span className="material-symbols-outlined text-[14px] text-light-outline shrink-0" aria-hidden="true">
                              schedule
                            </span>
                            <span className="truncate">{store.todayHours}</span>
                          </span>
                        )}
                        {store.phoneNumber && (
                          <span className="inline-flex items-center gap-1 text-[11px] sm:text-[12px] text-light-on-surface-variant tabular-nums">
                            <span className="material-symbols-outlined text-[14px] text-light-outline shrink-0" aria-hidden="true">
                              call
                            </span>
                            <span>{store.phoneNumber}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  {isNavigating && (
                    <div className="rounded-md bg-light-primary-container/70 px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs text-[12px] font-label text-light-on-primary-container">
                      <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                        <div className="flex items-center gap-1">
                          {(
                            [
                              { id: 'TRANSIT', label: '대중교통' },
                              { id: 'WALKING', label: '도보' },
                              { id: 'DRIVING', label: '자동차' },
                            ] as const
                          ).map((mode) => (
                            <button
                              key={mode.id}
                              type="button"
                              onClick={() => setTravelMode(mode.id)}
                              className={`px-2 py-1 rounded text-[11px] transition cursor-pointer ${
                                travelMode === mode.id
                                  ? 'bg-light-primary text-light-on-primary'
                                  : 'bg-white/70 text-light-on-surface-variant hover:bg-white'
                              }`}
                            >
                              {mode.label}
                            </button>
                          ))}
                        </div>
                        {routeSummary && !isRouting && (
                          <span className="tabular-nums font-semibold">
                            {formatDistanceMeters(routeSummary.distanceMeters)} ·{' '}
                            {formatDurationMinutes(routeSummary.durationMillis)}
                          </span>
                        )}
                      </div>

                      {isRouting ? (
                        <p className="text-[11px] text-light-on-primary-container/80">
                          경로를 계산하고 있어요...
                        </p>
                      ) : routeError ? (
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <p className="text-[11px] text-light-on-primary-container/90">
                            {routeError}
                          </p>
                          <a
                            href={buildDirectionsUrl(store)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] underline font-semibold shrink-0"
                          >
                            Google 지도 길찾기 열기
                          </a>
                        </div>
                      ) : routeSummary ? (
                        <p className="text-[11px] text-light-on-primary-container/90">
                          지도에 추천 경로를 표시했어요.
                        </p>
                      ) : null}
                    </div>
                  )}

                  <footer className="flex items-center justify-end gap-gutter-xs sm:gap-gutter-sm pt-gutter-xs sm:pt-gutter-sm border-t border-light-outline-variant/40">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStoreId(store.id);
                        setInfoWindowStoreId(store.id);
                        onClearLocationNotice();
                        if (drawerSnap === 'full') {
                          setDrawerSnap('half');
                        }
                      }}
                      className="min-h-[36px] sm:min-h-[40px] px-gutter-md rounded-md bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container transition duration-state-change cursor-pointer"
                    >
                      <span className="font-label text-label-md sm:text-label-lg whitespace-nowrap">
                        지도에서 보기
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleDirections(store.id)}
                      className="inline-flex items-center gap-gutter-xs min-h-[36px] sm:min-h-[40px] px-gutter-md sm:px-gutter-lg rounded-md bg-light-primary text-light-on-primary hover:opacity-95 transition duration-state-change cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px] sm:text-[18px]" aria-hidden="true">
                        directions
                      </span>
                      <span className="font-label text-label-md sm:text-label-lg whitespace-nowrap">
                        {isNavigating ? '경로 닫기' : '길찾기'}
                      </span>
                    </button>
                  </footer>
                </article>
              );
            })
          )}
        </div>
      </section>

      <StoreDetailModal
        store={detailStore}
        extraDetails={detailStore ? detailExtraMap[detailStore.id] ?? null : null}
        isLoadingDetails={isLoadingDetails}
        googleMapsUrl={detailStore ? buildStoreInfoUrl(detailStore) : '#'}
        onClose={handleCloseStoreDetail}
        onStartDirections={(storeId) => {
          setSelectedStoreId(storeId);
          setInfoWindowStoreId(null);
          setNavigatingStoreId(storeId);
          if (drawerSnap === 'full') {
            setDrawerSnap('half');
          }
        }}
      />
    </div>
  );
}

export function StoreFinderView(props: StoreFinderViewProps) {
  if (!MAPS_API_KEY || MAPS_API_KEY === 'MY_GOOGLE_MAPS_API_KEY') {
    return (
      <div className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
        <span className="material-symbols-outlined text-[32px] text-light-primary" aria-hidden="true">
          map
        </span>
        <h1 className="font-title text-title-lg text-light-on-surface">
          Google Maps 연결이 필요합니다
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
          지도와 주변 매장 검색을 사용하려면 Google Maps API 설정을 활성화해 주세요.
        </p>
      </div>
    );
  }

  return (
    <APIProvider apiKey={MAPS_API_KEY} language="ko" region="KR">
      <StoreFinderContent {...props} />
    </APIProvider>
  );
}
