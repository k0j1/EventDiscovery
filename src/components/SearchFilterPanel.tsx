import React from 'react';
import {
  LayoutGrid,
  List,
  Loader2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { geoLocationService } from '../domain/GeoLocationService';
import {
  DatePreset,
  EventFilterCriteria,
  GENRE_LABELS,
  GENRE_ORDER,
  GeolocationOutcome,
  ScrapeStatus,
  SortOrder,
  ViewMode,
} from '../domain/types';
import { appTheme } from '../theme/theme';

interface SearchFilterPanelProps {
  readonly criteria: EventFilterCriteria;
  readonly viewMode: ViewMode;
  readonly geoOutcome: GeolocationOutcome | null;
  readonly geoError: string | null;
  readonly favoriteCount: number;
  readonly scrapeStatus: ScrapeStatus;
  readonly activeSourceCount: number;
  readonly prefectureCountsWithoutAreaFilter: Readonly<Record<string, number>>;
  readonly hasActiveFilters: boolean;
  readonly onOpenSearchSettings: () => void;
  readonly onUpdateCriteria: (patch: Partial<EventFilterCriteria>) => void;
  readonly onChangeViewMode: (mode: ViewMode) => void;
  readonly onClearLocation: () => void;
  readonly onResetAll: () => void;
}

/**
 * ジャンル・日付・都道府県・キーワードの絞り込みと表示切替を統合管理する検索コントロールパネル。
 */
export const SearchFilterPanel: React.FC<SearchFilterPanelProps> = ({
  criteria,
  viewMode,
  geoOutcome,
  geoError,
  favoriteCount,
  scrapeStatus,
  activeSourceCount,
  prefectureCountsWithoutAreaFilter,
  hasActiveFilters,
  onOpenSearchSettings,
  onUpdateCriteria,
  onChangeViewMode,
  onClearLocation,
  onResetAll,
}) => {
  const prefecturesByRegion = geoLocationService.getPrefecturesByRegion();
  const isScraping = scrapeStatus === ScrapeStatus.LOADING;

  return (
    <section
      id="search-workspace"
      aria-label="イベント検索条件"
      className={`py-6 lg:py-8 ${appTheme.layout.dividerHairline}`}
    >
      <div className={appTheme.layout.container}>
        <div className={appTheme.layout.stackRelaxed}>
          {/* 1段目: キーワード検索・都道府県選択・日付指定・並び替え */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            {/* キーワード入力 */}
            <div className="md:col-span-4">
              <label htmlFor="event-keyword-input" className={appTheme.typography.label}>
                キーワード検索
              </label>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="event-keyword-input"
                  type="text"
                  value={criteria.keyword}
                  onChange={(e) => onUpdateCriteria({ keyword: e.target.value })}
                  placeholder="イベント名・会場・駅名・キーワード"
                  className={`${appTheme.controls.input} ${appTheme.controls.focusRing} pl-10 pr-10`}
                />
                {criteria.keyword && (
                  <button
                    type="button"
                    aria-label="キーワードをクリア"
                    onClick={() => onUpdateCriteria({ keyword: '' })}
                    className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-[var(--radius-sm)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink-primary)] cursor-pointer ${appTheme.controls.focusRing}`}
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* 都道府県セレクト（47都道府県・地域別グループ） */}
            <div className="md:col-span-3">
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  htmlFor="prefecture-select"
                  className="block text-xs font-medium text-[var(--color-ink-secondary)]"
                >
                  都道府県
                </label>
                {geoOutcome && (
                  <button
                    type="button"
                    onClick={onClearLocation}
                    className={`${appTheme.controls.textLink} ${appTheme.controls.focusRing}`}
                  >
                    全国表示に戻す
                  </button>
                )}
              </div>
              <select
                id="prefecture-select"
                value={criteria.prefecture}
                onChange={(e) => onUpdateCriteria({ prefecture: e.target.value })}
                className={`${appTheme.controls.select} ${appTheme.controls.focusRing}`}
              >
                <option value="all">全国（47都道府県）</option>
                {prefecturesByRegion.map((group) => (
                  <optgroup key={group.region} label={group.region}>
                    {group.items.map((pref) => {
                      const count = prefectureCountsWithoutAreaFilter[pref.name] ?? 0;
                      return (
                        <option key={pref.name} value={pref.name}>
                          {count > 0 ? `${pref.name}（${count}件）` : pref.name}
                        </option>
                      );
                    })}
                  </optgroup>
                ))}
              </select>
            </div>

            {/* 日付指定カレンダー */}
            <div className="md:col-span-3">
              <label htmlFor="custom-date-input" className={appTheme.typography.label}>
                開催日を指定
              </label>
              <input
                id="custom-date-input"
                type="date"
                value={criteria.customDate}
                onChange={(e) => {
                  const nextDate = e.target.value;
                  onUpdateCriteria({
                    customDate: nextDate,
                    datePreset: nextDate ? DatePreset.CUSTOM : DatePreset.ALL,
                  });
                }}
                className={`${appTheme.controls.input} ${appTheme.controls.focusRing} ${appTheme.typography.tabular}`}
              />
            </div>

            {/* 並び替え */}
            <div className="md:col-span-2">
              <label htmlFor="sort-order-select" className={appTheme.typography.label}>
                並び順
              </label>
              <select
                id="sort-order-select"
                value={criteria.sortOrder}
                onChange={(e) =>
                  onUpdateCriteria({ sortOrder: e.target.value as SortOrder })
                }
                className={`${appTheme.controls.select} ${appTheme.controls.focusRing}`}
              >
                <option value={SortOrder.RECOMMENDED}>おすすめ順</option>
                <option value={SortOrder.DATE_ASC}>開催日順</option>
                <option value={SortOrder.DISTANCE_ASC} disabled={!geoOutcome}>
                  {geoOutcome ? '現在地から近い順' : '近い順（位置取得後）'}
                </option>
              </select>
            </div>
          </div>

          {/* 2段目: 日付クイック切替・条件トグル・検索設定・表示モード切替 */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              {/* 日付プリセットセグメント */}
              <div
                role="group"
                aria-label="開催日程クイック選択"
                className={appTheme.controls.segmentedTrack}
              >
                {[
                  { preset: DatePreset.TODAY, label: '本日開催' },
                  { preset: DatePreset.TOMORROW, label: '明日' },
                  { preset: DatePreset.WEEKEND, label: '今週末' },
                  { preset: DatePreset.ALL, label: '全日程' },
                ].map((item) => {
                  const isActive = criteria.datePreset === item.preset;
                  return (
                    <button
                      key={item.preset}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onUpdateCriteria({ datePreset: item.preset })}
                      className={`${
                        isActive
                          ? appTheme.controls.segmentedItemActive
                          : appTheme.controls.segmentedItemInactive
                      } ${appTheme.controls.focusRing}`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {/* 無料のみ・お気に入りのみ */}
              <button
                type="button"
                aria-pressed={criteria.freeOnly}
                onClick={() => onUpdateCriteria({ freeOnly: !criteria.freeOnly })}
                className={`${
                  criteria.freeOnly
                    ? appTheme.controls.filterTabActive
                    : appTheme.controls.filterTabInactive
                } ${appTheme.controls.focusRing}`}
              >
                入場無料のみ
              </button>

              <button
                type="button"
                aria-pressed={criteria.favoritesOnly}
                onClick={() => onUpdateCriteria({ favoritesOnly: !criteria.favoritesOnly })}
                className={`${
                  criteria.favoritesOnly
                    ? appTheme.controls.filterTabActive
                    : appTheme.controls.filterTabInactive
                } ${appTheme.controls.focusRing}`}
              >
                <span>お気に入り</span>
                <span className={appTheme.typography.tabular}>({favoriteCount})</span>
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetAll}
                  className={`${appTheme.controls.ghostButton} ${appTheme.controls.focusRing}`}
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>条件をリセット</span>
                </button>
              )}
            </div>

            {/* 検索設定ボタンおよび表示レイアウト切替（アイコンのみ） */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenSearchSettings}
                className={`${appTheme.controls.secondaryButton} ${appTheme.controls.focusRing}`}
              >
                {isScraping ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                )}
                <span>検索設定</span>
                {activeSourceCount > 0 && (
                  <span
                    className={`text-xs text-[var(--color-ink-muted)] ${appTheme.typography.tabular}`}
                  >
                    ({activeSourceCount})
                  </span>
                )}
              </button>

              <div
                role="group"
                aria-label="表示レイアウト切替"
                className={appTheme.controls.segmentedTrack}
              >
                <button
                  type="button"
                  aria-label="カード表示"
                  aria-pressed={viewMode === ViewMode.GRID}
                  title="カード表示"
                  onClick={() => onChangeViewMode(ViewMode.GRID)}
                  className={`${
                    viewMode === ViewMode.GRID
                      ? appTheme.controls.segmentedIconActive
                      : appTheme.controls.segmentedIconInactive
                  } ${appTheme.controls.focusRing}`}
                >
                  <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="リスト表示"
                  aria-pressed={viewMode === ViewMode.LIST}
                  title="リスト表示"
                  onClick={() => onChangeViewMode(ViewMode.LIST)}
                  className={`${
                    viewMode === ViewMode.LIST
                      ? appTheme.controls.segmentedIconActive
                      : appTheme.controls.segmentedIconInactive
                  } ${appTheme.controls.focusRing}`}
                >
                  <List className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* 3段目: ジャンル選択バー */}
          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
            role="group"
            aria-label="ジャンル絞り込み"
          >
            <button
              type="button"
              aria-pressed={criteria.genre === 'all'}
              onClick={() => onUpdateCriteria({ genre: 'all' })}
              className={`${
                criteria.genre === 'all'
                  ? appTheme.controls.filterTabActive
                  : appTheme.controls.filterTabInactive
              } ${appTheme.controls.focusRing}`}
            >
              すべてのジャンル
            </button>
            {GENRE_ORDER.map((genre) => {
              const isSelected = criteria.genre === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onUpdateCriteria({ genre })}
                  className={`${
                    isSelected
                      ? appTheme.controls.filterTabActive
                      : appTheme.controls.filterTabInactive
                  } ${appTheme.controls.focusRing}`}
                >
                  {GENRE_LABELS[genre]}
                </button>
              );
            })}
          </div>

          {/* 現在地取得エラー発生時のみ簡潔に通知 */}
          {geoError && (
            <div role="alert" className={appTheme.surfaces.errorAlert}>
              {geoError}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
