import { useEffect, useRef, useState } from 'react';
import { DishThumbnail } from './DishThumbnail';

export interface StorePhotoItem {
  uri: string;
  attribution?: {
    displayName: string;
    uri: string;
  };
}

export interface StoreReviewItem {
  rating?: number;
  text: string;
  relativeTime?: string;
  authorName?: string;
  authorUri?: string;
}

export interface StoreAttributionItem {
  provider: string;
  providerUri?: string;
}

export interface RealStorePlace {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  distanceMeters: number;
  distanceText: string;
  ratingText: string;
  userRatingCount?: number;
  statusText: string;
  primaryTypeName?: string;
  phoneNumber?: string;
  todayHours?: string;
  weekdayHours?: string[];
  websiteUri?: string;
  googleMapsUri: string;
  photoUri?: string;
  photoAttribution?: {
    displayName: string;
    uri: string;
  };
  photos?: StorePhotoItem[];
  attributions?: StoreAttributionItem[];
}

export interface StoreExtraDetails {
  editorialSummary?: string;
  hasDineIn?: boolean;
  hasTakeout?: boolean;
  hasDelivery?: boolean;
  isReservable?: boolean;
  reviews: StoreReviewItem[];
  attributions?: StoreAttributionItem[];
}

interface StoreDetailModalProps {
  store: RealStorePlace | null;
  extraDetails: StoreExtraDetails | null;
  isLoadingDetails: boolean;
  googleMapsUrl: string;
  onClose: () => void;
  onStartDirections: (storeId: string) => void;
}

function toSafeHttpUrl(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function StoreDetailModal({
  store,
  extraDetails,
  isLoadingDetails,
  googleMapsUrl,
  onClose,
  onStartDirections,
}: StoreDetailModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const [showAllHours, setShowAllHours] = useState(false);

  useEffect(() => {
    setSelectedPhotoIndex(0);
    setShowAllHours(false);
  }, [store?.id]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (store) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [store]);

  const photos: StorePhotoItem[] =
    store?.photos && store.photos.length > 0
      ? store.photos
      : store?.photoUri
        ? [{ uri: store.photoUri, attribution: store.photoAttribution }]
        : [];

  const activePhoto = photos[selectedPhotoIndex] ?? photos[0];

  const serviceBadges = [
    extraDetails?.hasDineIn ? '매장 식사' : null,
    extraDetails?.hasTakeout ? '포장 가능' : null,
    extraDetails?.hasDelivery ? '배달 가능' : null,
    extraDetails?.isReservable ? '예약 가능' : null,
  ].filter((badge): badge is string => Boolean(badge));

  const mergedAttributions =
    extraDetails?.attributions && extraDetails.attributions.length > 0
      ? extraDetails.attributions
      : store?.attributions ?? [];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="store-detail-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      className="m-auto w-[calc(100%-24px)] sm:w-[calc(100%-32px)] max-w-lg max-h-[88dvh] rounded-2xl sm:rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-2xl p-0 text-light-on-surface overflow-hidden"
    >
      {store && (
        <div className="flex flex-col max-h-[88dvh]">
          {/* Modal Top Header */}
          <header className="shrink-0 px-gutter-md sm:px-gutter-lg py-gutter-md border-b border-light-outline-variant/50 bg-light-surface-container-lowest flex items-start justify-between gap-gutter-md">
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap text-[12px] font-label">
                {store.primaryTypeName && (
                  <span className="px-2 py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container">
                    {store.primaryTypeName}
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-full bg-light-surface-container-low text-light-on-surface-variant">
                  {store.statusText}
                </span>
                <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
                  {store.distanceText}
                </span>
              </div>
              <h2
                id="store-detail-title"
                className="font-title text-title-lg sm:text-[20px] text-light-on-surface leading-snug break-keep"
              >
                {store.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="상세 정보 닫기"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low transition cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </header>

          {/* Scrollable Store Details Body */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain no-scrollbar px-gutter-md sm:px-gutter-lg py-gutter-md sm:py-gutter-lg flex flex-col gap-gutter-lg">
            {/* Photo Banner / Gallery */}
            {activePhoto ? (
              <div className="flex flex-col gap-2">
                <div className="relative w-full h-44 sm:h-56 rounded-lg overflow-hidden bg-light-surface-container-low border border-light-outline-variant/50">
                  <img
                    src={activePhoto.uri}
                    alt={`${store.name} 매장 사진`}
                    className="w-full h-full object-cover"
                  />
                  {activePhoto.attribution && toSafeHttpUrl(activePhoto.attribution.uri) && (
                    <a
                      href={toSafeHttpUrl(activePhoto.attribution.uri)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/60 text-white text-[11px] hover:underline max-w-[85%] truncate"
                    >
                      사진: {activePhoto.attribution.displayName}
                    </a>
                  )}
                </div>

                {photos.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                    {photos.map((photo, idx) => (
                      <button
                        key={photo.uri}
                        type="button"
                        onClick={() => setSelectedPhotoIndex(idx)}
                        aria-label={`${idx + 1}번째 사진 보기`}
                        className={`w-16 h-12 rounded-md overflow-hidden border-2 shrink-0 transition cursor-pointer ${
                          idx === selectedPhotoIndex
                            ? 'border-light-primary'
                            : 'border-transparent opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={photo.uri}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-gutter-md p-gutter-md rounded-lg bg-light-surface-container-low/70 border border-light-outline-variant/50">
                <DishThumbnail name={store.name} variant="store" size="md" />
                <p className="font-body text-body-md text-light-on-surface-variant">
                  매장 사진이 등록되지 않았어요. 아래 Google 지도에서 더 많은 정보를 확인할 수 있어요.
                </p>
              </div>
            )}

            {/* Rating & Quick Highlights */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-light-primary-container/60 text-light-on-primary-container">
                <span
                  className="material-symbols-outlined text-[17px] text-light-primary"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  star
                </span>
                <span className="font-label text-label-lg tabular-nums">
                  {store.ratingText}
                </span>
                {store.userRatingCount !== undefined && (
                  <span className="font-body text-[12px] text-light-on-surface-variant">
                    ({store.userRatingCount.toLocaleString()}개 리뷰)
                  </span>
                )}
              </div>

              {serviceBadges.map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center px-2.5 py-1 rounded-md bg-light-surface-container-low text-light-on-surface-variant font-label text-label-md"
                >
                  {badge}
                </span>
              ))}
            </div>

            {/* Editorial Summary */}
            {extraDetails?.editorialSummary && (
              <p className="font-body text-body-md text-light-on-surface leading-relaxed bg-light-surface-container-low/60 border border-light-outline-variant/40 rounded-lg p-gutter-md">
                {extraDetails.editorialSummary}
              </p>
            )}

            {/* Core Info List */}
            <div className="flex flex-col gap-gutter-md rounded-lg border border-light-outline-variant/60 p-gutter-md bg-light-surface-container-lowest">
              <div className="flex items-start gap-gutter-sm">
                <span className="material-symbols-outlined text-[19px] text-light-primary shrink-0 mt-0.5" aria-hidden="true">
                  location_on
                </span>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="font-label text-label-sm text-light-on-surface-variant">주소</span>
                  <span className="font-body text-body-md text-light-on-surface break-keep">
                    {store.address}
                  </span>
                </div>
              </div>

              {(store.todayHours || (store.weekdayHours && store.weekdayHours.length > 0)) && (
                <div className="flex items-start gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant/40">
                  <span className="material-symbols-outlined text-[19px] text-light-primary shrink-0 mt-0.5" aria-hidden="true">
                    schedule
                  </span>
                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        영업시간
                      </span>
                      {store.weekdayHours && store.weekdayHours.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setShowAllHours((prev) => !prev)}
                          className="font-label text-[12px] text-light-secondary hover:underline cursor-pointer"
                        >
                          {showAllHours ? '접기' : '요일별 전체 보기'}
                        </button>
                      )}
                    </div>
                    {store.todayHours && !showAllHours && (
                      <span className="font-body text-body-md text-light-on-surface">
                        오늘 · {store.todayHours}
                      </span>
                    )}
                    {showAllHours && store.weekdayHours && (
                      <ul className="flex flex-col gap-0.5 text-[13px] text-light-on-surface-variant">
                        {store.weekdayHours.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {store.phoneNumber && (
                <div className="flex items-start gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant/40">
                  <span className="material-symbols-outlined text-[19px] text-light-primary shrink-0 mt-0.5" aria-hidden="true">
                    call
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-label text-label-sm text-light-on-surface-variant">전화번호</span>
                    <a
                      href={`tel:${store.phoneNumber.replace(/[^\d+\-() ]/g, '')}`}
                      className="font-body text-body-md text-light-on-surface hover:text-light-primary tabular-nums"
                    >
                      {store.phoneNumber}
                    </a>
                  </div>
                </div>
              )}

              {toSafeHttpUrl(store.websiteUri) && (
                <div className="flex items-start gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant/40">
                  <span className="material-symbols-outlined text-[19px] text-light-primary shrink-0 mt-0.5" aria-hidden="true">
                    language
                  </span>
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-label text-label-sm text-light-on-surface-variant">웹사이트</span>
                    <a
                      href={toSafeHttpUrl(store.websiteUri)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-body text-body-md text-light-secondary hover:underline truncate"
                    >
                      {store.websiteUri}
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Extra Place Details & Visitor Reviews */}
            {isLoadingDetails ? (
              <div className="flex items-center gap-2 px-gutter-md py-gutter-sm rounded-lg bg-light-surface-container-low/60 text-body-md text-light-on-surface-variant">
                <span
                  className="w-4 h-4 rounded-full border-2 border-light-primary/30 border-t-light-primary animate-spin shrink-0"
                  aria-hidden="true"
                />
                <span className="text-[13px]">상세 소개와 방문자 리뷰를 불러오고 있어요...</span>
              </div>
            ) : extraDetails && extraDetails.reviews.length > 0 ? (
              <section aria-label="방문자 리뷰" className="flex flex-col gap-gutter-sm">
                <h3 className="font-title text-title-md text-light-on-surface">
                  방문자 리뷰
                </h3>
                <div className="flex flex-col gap-gutter-sm">
                  {extraDetails.reviews.map((review, idx) => (
                    <article
                      key={`${review.authorName ?? 'review'}-${idx}`}
                      className="rounded-lg bg-light-surface-container-low/60 border border-light-outline-variant/50 p-gutter-md flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {toSafeHttpUrl(review.authorUri) ? (
                            <a
                              href={toSafeHttpUrl(review.authorUri)!}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-label text-label-md text-light-on-surface hover:text-light-primary hover:underline truncate"
                            >
                              {review.authorName || 'Google 사용자'}
                            </a>
                          ) : (
                            <span className="font-label text-label-md text-light-on-surface truncate">
                              {review.authorName || 'Google 사용자'}
                            </span>
                          )}
                          {review.relativeTime && (
                            <span className="text-[11px] text-light-on-surface-variant">
                              · {review.relativeTime}
                            </span>
                          )}
                        </div>
                        {typeof review.rating === 'number' && (
                          <span className="inline-flex items-center gap-0.5 text-[12px] font-label text-light-primary tabular-nums shrink-0">
                            <span
                              className="material-symbols-outlined text-[14px]"
                              style={{ fontVariationSettings: "'FILL' 1" }}
                              aria-hidden="true"
                            >
                              star
                            </span>
                            {review.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                      {review.text && (
                        <p className="font-body text-[13px] text-light-on-surface-variant leading-relaxed line-clamp-4">
                          {review.text}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            ) : null}

            {/* Required Place Attributions if present */}
            {mergedAttributions.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-light-outline">
                <span>정보 제공:</span>
                {mergedAttributions.map((attr, idx) =>
                  toSafeHttpUrl(attr.providerUri) ? (
                    <a
                      key={`${attr.provider}-${idx}`}
                      href={toSafeHttpUrl(attr.providerUri)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-light-on-surface-variant"
                    >
                      {attr.provider}
                    </a>
                  ) : (
                    <span key={`${attr.provider}-${idx}`}>{attr.provider}</span>
                  )
                )}
              </div>
            )}
          </div>

          {/* Sticky Footer Actions */}
          <footer className="shrink-0 px-gutter-md sm:px-gutter-lg py-gutter-md border-t border-light-outline-variant/60 bg-light-surface-container-lowest flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartDirections(store.id);
              }}
              className="inline-flex items-center justify-center gap-1 sm:gap-gutter-xs min-h-[44px] sm:min-h-[46px] px-3 sm:px-gutter-lg rounded-md bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container transition cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                directions
              </span>
              <span className="font-label text-[13px] sm:text-label-lg whitespace-nowrap">앱 내 길찾기</span>
            </button>
            <a
              href={toSafeHttpUrl(googleMapsUrl) ?? 'https://maps.google.com'}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-0 inline-flex items-center justify-center gap-1 sm:gap-gutter-xs min-h-[44px] sm:min-h-[46px] px-3 sm:px-gutter-lg rounded-md bg-light-primary text-light-on-primary shadow-sm hover:opacity-95 transition cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                open_in_new
              </span>
              <span className="font-label text-[13px] sm:text-label-lg whitespace-nowrap truncate">Google 지도에서 보기</span>
            </a>
          </footer>
        </div>
      )}
    </dialog>
  );
}
