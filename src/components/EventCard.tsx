import React, { useEffect, useState } from 'react';
import { ArrowRight, Heart, ImageOff } from 'lucide-react';
import { EventItem } from '../domain/EventItem';
import { geoLocationService } from '../domain/GeoLocationService';
import { appTheme } from '../theme/theme';

interface EventCardProps {
  readonly event: EventItem;
  readonly todayIso: string;
  readonly distanceKm: number | null;
  readonly isToday: boolean;
  readonly isFavorite: boolean;
  readonly onSelect: (event: EventItem) => void;
  readonly onToggleFavorite: (eventId: string) => void;
}

/**
 * 検索結果の先頭イベントをエディトリアル誌の巻頭特集のように引き立てる
 * フル幅2カラム構成のリードイベントカード。
 */
export const FeaturedEventCard: React.FC<EventCardProps> = ({
  event,
  todayIso,
  distanceKm,
  isToday,
  isFavorite,
  onSelect,
  onToggleFavorite,
}) => {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = event.hasImage() && !imageFailed;
  const previewHighlights = event.highlights.slice(0, 2);

  useEffect(() => {
    setImageFailed(false);
  }, [event.id, event.imageUrl]);

  return (
    <article className={appTheme.surfaces.featuredCard}>
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* 左カラム: ワイドビジュアル（16:10・画像なし時は専用プレースホルダー表示） */}
        <div className="relative lg:col-span-7 aspect-[16/10] lg:aspect-auto lg:min-h-[320px] overflow-hidden bg-[var(--color-surface-subtle)] border-b lg:border-b-0 lg:border-r border-[var(--color-border-hairline)]">
          <button
            type="button"
            onClick={() => onSelect(event)}
            className={`block w-full h-full text-left cursor-pointer ${appTheme.controls.mediaButtonFocus}`}
            aria-label={`${event.title} の詳細を見る`}
          >
            {showImage ? (
              <img
                src={event.imageUrl}
                alt={`${event.title}（${event.prefecture}${event.city}）`}
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="w-full h-full object-cover transition-transform duration-300 ease-[var(--ease-editorial)] group-hover:scale-[1.03]"
              />
            ) : (
              <div className={appTheme.surfaces.noImagePlaceholder}>
                <ImageOff className="w-8 h-8 mb-2 opacity-70" aria-hidden="true" />
                <span className="text-xs font-medium text-[var(--color-ink-secondary)]">
                  画像なし
                </span>
                <span className="text-[11px] text-[var(--color-ink-muted)] mt-0.5">
                  {event.getGenreLabel()}
                </span>
              </div>
            )}
          </button>

          {/* お気に入りトグルボタン */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(event.id);
            }}
            aria-label={isFavorite ? 'お気に入りから外す' : 'お気に入りに追加'}
            aria-pressed={isFavorite}
            className={`absolute top-3.5 right-3.5 ${appTheme.controls.iconButton} ${appTheme.controls.focusRing}`}
          >
            <Heart
              className={`w-4 h-4 ${
                isFavorite ? 'fill-[var(--color-status-today)] text-[var(--color-status-today)]' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* 右カラム: 巻頭サマリー・見どころ抜粋・開催データ */}
        <div className="lg:col-span-5 p-5 sm:p-6 lg:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className={appTheme.typography.metaLine}>
              <span className={appTheme.typography.metaEmphasisAccent}>注目の催し</span>
              <span aria-hidden="true">·</span>
              {isToday && (
                <>
                  <span className={appTheme.typography.metaEmphasisToday}>本日開催</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>{event.getGenreLabel()}</span>
              <span aria-hidden="true">·</span>
              <span>
                {event.prefecture} {event.city}
              </span>
              {event.isScraped && event.sourceName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className={appTheme.typography.metaEmphasisAccent}>
                    取得元: {event.sourceName}
                  </span>
                </>
              )}
            </div>

            <div>
              <h3 className={appTheme.typography.featuredCardTitle}>
                <button
                  type="button"
                  onClick={() => onSelect(event)}
                  className={`text-left cursor-pointer ${appTheme.controls.focusRing}`}
                >
                  {event.title}
                </button>
              </h3>
              <p className="mt-2 text-sm text-[var(--color-ink-secondary)] leading-relaxed line-clamp-2">
                {event.subtitle}
              </p>
            </div>

            {previewHighlights.length > 0 && (
              <ul className="space-y-1.5 pt-1">
                {previewHighlights.map((point) => (
                  <li
                    key={point}
                    className="text-xs text-[var(--color-ink-secondary)] flex items-baseline gap-2"
                  >
                    <span className="text-[var(--color-ink-muted)] shrink-0" aria-hidden="true">
                      —
                    </span>
                    <span className="line-clamp-1">{point}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-4">
            <dl className="pt-3.5 border-t border-[var(--color-border-hairline)] space-y-1.5 text-xs text-[var(--color-ink-secondary)]">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[var(--color-ink-muted)] shrink-0">開催</dt>
                <dd className={`text-right ${appTheme.typography.tabular}`}>
                  {event.getFormattedSchedule(todayIso)} / {event.timeRange}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[var(--color-ink-muted)] shrink-0">会場</dt>
                <dd className="text-right truncate max-w-[240px]" title={event.venueName}>
                  {event.venueName}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[var(--color-ink-muted)] shrink-0">料金</dt>
                <dd className="text-right font-medium text-[var(--color-ink-primary)]">
                  {event.admissionText}
                </dd>
              </div>
              {distanceKm !== null && (
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-[var(--color-ink-muted)] shrink-0">現在地より</dt>
                  <dd
                    className={`text-right ${appTheme.typography.metaEmphasisAccent} ${appTheme.typography.tabular}`}
                  >
                    約 {geoLocationService.formatDistance(distanceKm)}
                  </dd>
                </div>
              )}
            </dl>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onSelect(event)}
                className={`${appTheme.controls.primaryButton} ${appTheme.controls.focusRing} flex-1`}
              >
                <span>詳細を見る</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};

/**
 * ゼロピル規律（装飾バッジ不使用・タイポグラフィ区切り）に基づいた
 * エディトリアル仕様のイベントカードコンポーネント。
 */
export const EventCard: React.FC<EventCardProps> = ({
  event,
  todayIso,
  distanceKm,
  isToday,
  isFavorite,
  onSelect,
  onToggleFavorite,
}) => {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = event.hasImage() && !imageFailed;

  useEffect(() => {
    setImageFailed(false);
  }, [event.id, event.imageUrl]);

  return (
    <article className={appTheme.surfaces.card}>
      {/* 4:3 メディア領域（画像なし時は他イベント画像を流用せず専用プレースホルダー表示） */}
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[var(--color-surface-subtle)] border-b border-[var(--color-border-hairline)]">
        <button
          type="button"
          onClick={() => onSelect(event)}
          className={`block w-full h-full text-left cursor-pointer ${appTheme.controls.mediaButtonFocus}`}
          aria-label={`${event.title} の詳細を見る`}
        >
          {showImage ? (
            <img
              src={event.imageUrl}
              alt={`${event.title}（${event.prefecture}${event.city}）`}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImageFailed(true)}
              className="w-full h-full object-cover transition-transform duration-300 ease-[var(--ease-editorial)] group-hover:scale-[1.03]"
            />
          ) : (
            <div className={appTheme.surfaces.noImagePlaceholder}>
              <ImageOff className="w-7 h-7 mb-2 opacity-70" aria-hidden="true" />
              <span className="text-xs font-medium text-[var(--color-ink-secondary)]">
                画像なし
              </span>
              <span className="text-[11px] text-[var(--color-ink-muted)] mt-0.5">
                {event.getGenreLabel()}
              </span>
            </div>
          )}
        </button>

        {/* お気に入りトグルボタン */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(event.id);
          }}
          aria-label={isFavorite ? 'お気に入りから外す' : 'お気に入りに追加'}
          aria-pressed={isFavorite}
          className={`absolute top-3 right-3 ${appTheme.controls.iconButton} ${appTheme.controls.focusRing}`}
        >
          <Heart
            className={`w-4 h-4 ${
              isFavorite ? 'fill-[var(--color-status-today)] text-[var(--color-status-today)]' : ''
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* コンテンツ領域（装飾ピルを使わず落ち着いたテキスト区切りで情報を整理・等高整列） */}
      <div className="p-5 flex-1 flex flex-col gap-3">
        <div className={appTheme.typography.metaLine}>
          {isToday && (
            <>
              <span className={appTheme.typography.metaEmphasisToday}>本日開催</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>{event.getGenreLabel()}</span>
          <span aria-hidden="true">·</span>
          <span>
            {event.prefecture} {event.city}
          </span>
          {event.isScraped && event.sourceName && (
            <>
              <span aria-hidden="true">·</span>
              <span className={appTheme.typography.metaEmphasisAccent}>
                取得元: {event.sourceName}
              </span>
            </>
          )}
        </div>

        <div>
          <h3 className={appTheme.typography.cardTitle}>
            <button
              type="button"
              onClick={() => onSelect(event)}
              className={`text-left cursor-pointer ${appTheme.controls.focusRing}`}
            >
              {event.title}
            </button>
          </h3>
          <p className="mt-1.5 text-sm text-[var(--color-ink-secondary)] line-clamp-2 leading-relaxed">
            {event.subtitle}
          </p>
        </div>

        {/* 開催日程・会場・距離の整列リスト */}
        <dl className="mt-auto pt-3 border-t border-[var(--color-border-hairline)] space-y-1.5 text-xs text-[var(--color-ink-secondary)]">
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-[var(--color-ink-muted)] shrink-0">開催</dt>
            <dd className={`text-right ${appTheme.typography.tabular}`}>
              {event.getFormattedSchedule(todayIso)} / {event.timeRange}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-[var(--color-ink-muted)] shrink-0">会場</dt>
            <dd className="text-right truncate max-w-[220px]" title={event.venueName}>
              {event.venueName}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-[var(--color-ink-muted)] shrink-0">料金</dt>
            <dd className="text-right font-medium text-[var(--color-ink-primary)]">
              {event.admissionText}
            </dd>
          </div>
          {distanceKm !== null && (
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-[var(--color-ink-muted)] shrink-0">現在地より</dt>
              <dd
                className={`text-right ${appTheme.typography.metaEmphasisAccent} ${appTheme.typography.tabular}`}
              >
                約 {geoLocationService.formatDistance(distanceKm)}
              </dd>
            </div>
          )}
        </dl>

        {/* カード下部アクション */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => onSelect(event)}
            className={`${appTheme.controls.compactSecondaryButton} ${appTheme.controls.focusRing} w-full`}
          >
            詳細を見る
          </button>
        </div>
      </div>
    </article>
  );
};

interface CompactEventRowProps {
  readonly event: EventItem;
  readonly todayIso: string;
  readonly distanceKm: number | null;
  readonly isToday: boolean;
  readonly isFavorite: boolean;
  readonly onSelect: (event: EventItem) => void;
  readonly onToggleFavorite: (eventId: string) => void;
}

/**
 * リスト表示時に視認性と一覧性を高める横長イベント行カード。
 */
export const CompactEventRow: React.FC<CompactEventRowProps> = ({
  event,
  todayIso,
  distanceKm,
  isToday,
  isFavorite,
  onSelect,
  onToggleFavorite,
}) => {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = event.hasImage() && !imageFailed;

  useEffect(() => {
    setImageFailed(false);
  }, [event.id, event.imageUrl]);

  return (
    <article className={`${appTheme.surfaces.listRow} p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:gap-6`}>
      {/* サムネイル */}
      <button
        type="button"
        onClick={() => onSelect(event)}
        className={`w-full sm:w-44 aspect-[4/3] shrink-0 rounded-[var(--radius-sm)] overflow-hidden bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] cursor-pointer ${appTheme.controls.mediaButtonFocus}`}
        aria-label={`${event.title} の詳細を見る`}
      >
        {showImage ? (
          <img
            src={event.imageUrl}
            alt={event.title}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 ease-[var(--ease-editorial)] group-hover:scale-[1.03]"
          />
        ) : (
          <div className={appTheme.surfaces.noImagePlaceholder}>
            <ImageOff className="w-5 h-5 mb-1 opacity-70" aria-hidden="true" />
            <span className="text-[11px] text-[var(--color-ink-muted)]">画像なし</span>
          </div>
        )}
      </button>

      {/* テキスト情報 */}
      <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
        <div>
          <div className={appTheme.typography.metaLine}>
            {isToday && (
              <>
                <span className={appTheme.typography.metaEmphasisToday}>本日開催</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{event.getGenreLabel()}</span>
            <span aria-hidden="true">·</span>
            <span>
              {event.prefecture} {event.city}
            </span>
            {distanceKm !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  className={`${appTheme.typography.metaEmphasisAccent} ${appTheme.typography.tabular}`}
                >
                  現在地より約 {geoLocationService.formatDistance(distanceKm)}
                </span>
              </>
            )}
            {event.isScraped && event.sourceName && (
              <>
                <span aria-hidden="true">·</span>
                <span className={appTheme.typography.metaEmphasisAccent}>
                  取得元: {event.sourceName}
                </span>
              </>
            )}
          </div>

          <h3 className={`mt-1.5 ${appTheme.typography.cardTitle}`}>
            <button
              type="button"
              onClick={() => onSelect(event)}
              className={`text-left cursor-pointer ${appTheme.controls.focusRing}`}
            >
              {event.title}
            </button>
          </h3>

          <p className="mt-1 text-sm text-[var(--color-ink-secondary)] line-clamp-2">
            {event.subtitle}
          </p>

          <p className="mt-2 text-xs text-[var(--color-ink-muted)]">
            {event.venueName} ·{' '}
            <span className={appTheme.typography.tabular}>
              {event.getFormattedSchedule(todayIso)} {event.timeRange}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--color-border-hairline)]">
          <span className="text-xs font-medium text-[var(--color-ink-primary)]">
            {event.admissionText}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleFavorite(event.id)}
              aria-label={isFavorite ? 'お気に入りから外す' : 'お気に入りに追加'}
              aria-pressed={isFavorite}
              className={`${appTheme.controls.compactGhostButton} ${appTheme.controls.focusRing}`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  isFavorite
                    ? 'fill-[var(--color-status-today)] text-[var(--color-status-today)]'
                    : ''
                }`}
                aria-hidden="true"
              />
              <span>{isFavorite ? '登録済み' : 'お気に入り'}</span>
            </button>
            <button
              type="button"
              onClick={() => onSelect(event)}
              className={`${appTheme.controls.compactSecondaryButton} ${appTheme.controls.focusRing}`}
            >
              詳細を見る
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
