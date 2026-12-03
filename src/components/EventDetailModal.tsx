import React, { useEffect, useState } from 'react';
import { ExternalLink, Heart, ImageOff, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EventItem } from '../domain/EventItem';
import { geoLocationService } from '../domain/GeoLocationService';
import { appTheme } from '../theme/theme';

interface EventDetailModalProps {
  readonly event: EventItem | null;
  readonly todayIso: string;
  readonly distanceKm: number | null;
  readonly isFavorite: boolean;
  readonly onClose: () => void;
  readonly onToggleFavorite: (eventId: string) => void;
}

const MODAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * 美術館カタログの収蔵詳細ビューに着想を得たイベント詳細モーダル。
 * Escキー対応・背面スクロール固定・定義リスト形式の開催データ・お気に入り登録機能を備える。
 */
export const EventDetailModal: React.FC<EventDetailModalProps> = ({
  event,
  todayIso,
  distanceKm,
  isFavorite,
  onClose,
  onToggleFavorite,
}) => {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [event?.id, event?.imageUrl]);

  useEffect(() => {
    if (!event) {
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [event, onClose]);

  const isToday = event ? event.isHeldToday(todayIso) : false;
  const safeSourceUrl = event ? event.getValidatedSourceUrl() : null;
  const showImage = event ? event.hasImage() && !imageFailed : false;

  return (
    <AnimatePresence>
      {event && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-detail-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: MODAL_EASE }}
          className={appTheme.surfaces.modalBackdrop}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.985 }}
            transition={{ duration: 0.18, ease: MODAL_EASE }}
            className={appTheme.surfaces.modalSheet}
            onClick={(e) => e.stopPropagation()}
          >
            {/* モーダル上部ヘッダー */}
            <div className={appTheme.surfaces.modalHeader}>
              <div className={appTheme.typography.metaLine}>
                <span className={appTheme.typography.tabular}>{event.accessionCode}</span>
                <span aria-hidden="true">·</span>
                {isToday && (
                  <>
                    <span className={appTheme.typography.metaEmphasisToday}>本日開催</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>{event.getGenreLabel()}</span>
                {event.isScraped && event.sourceName && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className={appTheme.typography.metaEmphasisAccent}>
                      外部取得: {event.sourceName}
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="詳細を閉じる"
                className={`${appTheme.controls.iconButton} ${appTheme.controls.focusRing}`}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* スクロール可能な本文 */}
            <div className={appTheme.surfaces.modalBody}>
              {/* ヒーロービジュアル */}
              <div className="aspect-[16/9] w-full rounded-[var(--radius-md)] overflow-hidden border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)]">
                {showImage ? (
                  <img
                    src={event.imageUrl}
                    alt={event.title}
                    referrerPolicy="no-referrer"
                    onError={() => setImageFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className={appTheme.surfaces.noImagePlaceholder}>
                    <ImageOff className="w-8 h-8 mb-2 opacity-70" aria-hidden="true" />
                    <span className="text-xs font-medium text-[var(--color-ink-secondary)]">
                      画像なし
                    </span>
                    <span className={appTheme.typography.caption}>{event.getGenreLabel()}</span>
                  </div>
                )}
              </div>

              {/* タイトル・概要 */}
              <div className="space-y-2">
                <h2 id="event-detail-title" className={appTheme.typography.sectionHeading}>
                  {event.title}
                </h2>
                <p className="text-sm font-medium text-[var(--color-ink-secondary)]">
                  {event.subtitle}
                </p>
                <p className={`${appTheme.typography.body} pt-2`}>{event.summary}</p>
              </div>

              {/* 見どころリスト */}
              <div className="pt-4 border-t border-[var(--color-border-hairline)]">
                <h3 className="text-xs font-semibold text-[var(--color-ink-muted)] mb-3">
                  見どころ・開催ポイント
                </h3>
                <ul className="space-y-2">
                  {event.highlights.map((point) => (
                    <li
                      key={point}
                      className="text-sm text-[var(--color-ink-primary)] flex items-baseline gap-2.5"
                    >
                      <span className="text-[var(--color-ink-muted)]" aria-hidden="true">
                        —
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 収蔵データ風メタデータ定義リスト */}
              <dl className="pt-4 border-t border-[var(--color-border-hairline)] divide-y divide-[var(--color-border-hairline)] text-sm">
                <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt className="text-[var(--color-ink-muted)]">開催日程</dt>
                  <dd className={`sm:col-span-2 ${appTheme.typography.tabular}`}>
                    {event.getFormattedSchedule(todayIso)}
                  </dd>
                </div>
                <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt className="text-[var(--color-ink-muted)]">開催時間</dt>
                  <dd className={`sm:col-span-2 ${appTheme.typography.tabular}`}>{event.timeRange}</dd>
                </div>
                <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt className="text-[var(--color-ink-muted)]">会場</dt>
                  <dd className="sm:col-span-2 font-medium">{event.venueName}</dd>
                </div>
                <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt className="text-[var(--color-ink-muted)]">所在地・アクセス</dt>
                  <dd className="sm:col-span-2 space-y-0.5">
                    <p>{event.address}</p>
                    <p className="text-xs text-[var(--color-ink-muted)]">{event.accessInfo}</p>
                  </dd>
                </div>
                {distanceKm !== null && (
                  <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <dt className="text-[var(--color-ink-muted)]">現在地からの距離</dt>
                    <dd
                      className={`sm:col-span-2 ${appTheme.typography.metaEmphasisAccent} ${appTheme.typography.tabular}`}
                    >
                      約 {geoLocationService.formatDistance(distanceKm)}
                    </dd>
                  </div>
                )}
                <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt className="text-[var(--color-ink-muted)]">入場料</dt>
                  <dd className="sm:col-span-2">{event.admissionText}</dd>
                </div>
                <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt className="text-[var(--color-ink-muted)]">主催</dt>
                  <dd className="sm:col-span-2">{event.organizer}</dd>
                </div>
                {event.isScraped && event.sourceName && (
                  <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <dt className="text-[var(--color-ink-muted)]">情報取得元</dt>
                    <dd className="sm:col-span-2">
                      <span>{event.sourceName}</span>
                      {safeSourceUrl && (
                        <a
                          href={safeSourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`ml-3 inline-flex items-center gap-1 ${appTheme.controls.textLink} ${appTheme.controls.focusRing}`}
                        >
                          <span>元サイトを開く</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            {/* フッターアクション */}
            <div className={appTheme.surfaces.modalFooter}>
              <button
                type="button"
                onClick={() => onToggleFavorite(event.id)}
                className={`${appTheme.controls.secondaryButton} ${appTheme.controls.focusRing}`}
              >
                <Heart
                  className={`w-4 h-4 ${
                    isFavorite
                      ? 'fill-[var(--color-status-today)] text-[var(--color-status-today)]'
                      : ''
                  }`}
                  aria-hidden="true"
                />
                <span>{isFavorite ? 'お気に入り登録済み' : 'お気に入りに追加'}</span>
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                {safeSourceUrl && (
                  <a
                    href={safeSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${appTheme.controls.secondaryButton} ${appTheme.controls.focusRing}`}
                  >
                    <span>元サイトで詳細を見る</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className={`${appTheme.controls.primaryButton} ${appTheme.controls.focusRing}`}
                >
                  閉じる
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
