import React, { useState } from 'react';
import { ArrowUpRight, Calendar, Compass, MapPin } from 'lucide-react';
import { DateHelper } from '../domain/DateHelper';
import { EventItem } from '../domain/EventItem';
import { EDITORIAL_MEDIA } from '../domain/EventRepository';
import { PrefectureEventCount } from '../domain/EventSearchEngine';
import { appTheme } from '../theme/theme';

interface EditorialHeroProps {
  readonly todayIso: string;
  readonly activeConditionSummary: string;
  readonly matchedCount: number;
  readonly activePrefectureCount: number;
  readonly prefectureCounts: readonly PrefectureEventCount[];
  readonly selectedPrefecture: string;
  readonly featuredEvent: EventItem | null;
  readonly onOpenFeaturedEvent: (event: EventItem) => void;
  readonly onSelectPrefecture: (prefecture: string) => void;
  readonly onScrollToSearch: () => void;
  readonly onRequestNearby: () => void;
}

/**
 * 文化誌・美術館カタログの品格を備えたタイトル＆ヒーローセクション。
 * タイトル画面バージョンを明示し、現在の検索条件に一致する単一の件数と
 * 該当都道府県ごとの内訳を1スクリーン内に整理する。
 */
export const EditorialHero: React.FC<EditorialHeroProps> = ({
  todayIso,
  activeConditionSummary,
  matchedCount,
  activePrefectureCount,
  prefectureCounts,
  selectedPrefecture,
  featuredEvent,
  onOpenFeaturedEvent,
  onSelectPrefecture,
  onScrollToSearch,
  onRequestNearby,
}) => {
  const [heroImageFailed, setHeroImageFailed] = useState(false);
  const formattedToday = DateHelper.formatJapaneseFullDate(todayIso);

  const heroMediaContent = (
    <>
      {!heroImageFailed ? (
        <img
          src={EDITORIAL_MEDIA.hero}
          alt="夕暮れの歴史的建築と和紙提灯が水盤に映る夜間特別公開の風景"
          referrerPolicy="no-referrer"
          onError={() => setHeroImageFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 ease-[var(--ease-editorial)] group-hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-stone-200 via-stone-100 to-slate-200">
          <MapPin className="w-8 h-8 text-[var(--color-ink-muted)] mb-2" aria-hidden="true" />
          <p className={appTheme.typography.subHeading}>全国イベント特集</p>
        </div>
      )}
      <div
        className={`absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-4 ${appTheme.surfaces.mediaScrim}`}
      >
        <div className="min-w-0 text-left">
          <p className="text-xs text-stone-200 font-tabular">
            特集ピックアップ · 本日夜間公開
          </p>
          <p className="font-editorial text-base sm:text-lg font-semibold text-white mt-0.5 truncate">
            {featuredEvent
              ? featuredEvent.title
              : '光と建築の夜間特別公開 — 和紙と陰翳の回廊'}
          </p>
        </div>
        {featuredEvent && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-100 shrink-0 group-hover:underline underline-offset-4">
            <span>詳細を見る</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        )}
      </div>
    </>
  );

  return (
    <section id="top" className={`${appTheme.layout.dividerHairline} py-8 lg:py-12`}>
      <div className={appTheme.layout.container}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* 左カラム: タイトル・本日日付・主要導線 */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-6">
            <div className={appTheme.layout.stackBase}>
              <div className={appTheme.typography.metaLine}>
                <span className={appTheme.typography.metaEmphasisToday}>本日開催ガイド</span>
                <span aria-hidden="true">·</span>
                <time dateTime={todayIso} className={appTheme.typography.tabular}>
                  {formattedToday}
                </time>
                <span aria-hidden="true">·</span>
                <span className={appTheme.typography.tabular}>Ver. {appTheme.appVersion}</span>
              </div>

              <h1 className={appTheme.typography.heroTitle}>
                今日、この街と全国で開かれる催しをめぐる。
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onScrollToSearch}
                className={`${appTheme.controls.primaryButton} ${appTheme.controls.focusRing}`}
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                <span>本日のイベントを見る</span>
              </button>
              <button
                type="button"
                onClick={onRequestNearby}
                className={`${appTheme.controls.secondaryButton} ${appTheme.controls.focusRing}`}
              >
                <Compass className="w-4 h-4" aria-hidden="true" />
                <span>現在地から都道府県を指定</span>
              </button>
            </div>
          </div>

          {/* 右カラム: エディトリアル写真（特集詳細モーダル連動・フォールバック付き・高さ同期） */}
          <div className="lg:col-span-6">
            {featuredEvent ? (
              <button
                type="button"
                onClick={() => onOpenFeaturedEvent(featuredEvent)}
                aria-label={`特集ピックアップ: ${featuredEvent.title} の詳細を見る`}
                className={`group relative block w-full aspect-[16/10] lg:aspect-auto lg:h-full min-h-[260px] rounded-[var(--radius-md)] overflow-hidden border border-[var(--color-border-hairline)] hover:border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] cursor-pointer transition-colors duration-200 ${appTheme.controls.mediaButtonFocus}`}
              >
                {heroMediaContent}
              </button>
            ) : (
              <div className="group relative w-full aspect-[16/10] lg:aspect-auto lg:h-full min-h-[260px] rounded-[var(--radius-md)] overflow-hidden border border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)]">
                {heroMediaContent}
              </div>
            )}
          </div>
        </div>

        {/* フル幅のオペレーション情報ストリップ（単一の該当件数＋該当都道府県ごとの内訳） */}
        <div
          className={`mt-8 pt-6 ${appTheme.layout.dividerTop} grid grid-cols-1 lg:grid-cols-12 gap-6 items-start`}
        >
          <div className="lg:col-span-3">
            <p className={appTheme.typography.caption}>
              該当イベント件数（{activeConditionSummary}）
            </p>
            <p className={`mt-1 text-2xl sm:text-[1.75rem] font-semibold ${appTheme.typography.tabular}`}>
              {matchedCount}件
            </p>
          </div>

          <div className="lg:col-span-9 space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className={appTheme.typography.caption}>
                該当都道府県ごとの件数（
                <span className={appTheme.typography.tabular}>{activePrefectureCount}都道府県</span>
                ）
              </p>
              {selectedPrefecture !== 'all' && (
                <button
                  type="button"
                  onClick={() => onSelectPrefecture('all')}
                  className={`${appTheme.controls.textLink} ${appTheme.controls.focusRing}`}
                >
                  全国の件数を見る
                </button>
              )}
            </div>

            {prefectureCounts.length > 0 ? (
              <div
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label="該当都道府県ごとのイベント件数"
              >
                {prefectureCounts.map((entry) => {
                  const isActive = selectedPrefecture === entry.prefecture;
                  return (
                    <button
                      key={entry.prefecture}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() =>
                        onSelectPrefecture(isActive ? 'all' : entry.prefecture)
                      }
                      className={`${
                        isActive
                          ? appTheme.controls.prefectureCountItemActive
                          : appTheme.controls.prefectureCountItem
                      } ${appTheme.controls.focusRing}`}
                    >
                      <span>{entry.prefecture}</span>
                      <span className={appTheme.typography.tabular}>{entry.count}件</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className={appTheme.typography.caption}>該当する都道府県はありません</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
