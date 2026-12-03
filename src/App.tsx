/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarX2, Loader2, RotateCcw, X } from 'lucide-react';
import { MotionConfig } from 'motion/react';
import { AppFooter } from './components/AppFooter';
import { EditorialHero } from './components/EditorialHero';
import { CompactEventRow, EventCard, FeaturedEventCard } from './components/EventCard';
import { EventDetailModal } from './components/EventDetailModal';
import { ActiveNavSection, HeaderBar } from './components/HeaderBar';
import { SearchFilterPanel } from './components/SearchFilterPanel';
import { SearchSettingsModal } from './components/SearchSettingsModal';
import {
  browserEventScraperService,
  ScrapePreferencesStore,
} from './domain/BrowserEventScraperService';
import { EventItem } from './domain/EventItem';
import { EventRepository, FavoritesStore } from './domain/EventRepository';
import { eventSearchEngine } from './domain/EventSearchEngine';
import { geoLocationService } from './domain/GeoLocationService';
import {
  DatePreset,
  EventDataSource,
  EventFilterCriteria,
  GeolocationOutcome,
  GeolocationStatus,
  ScrapeSourceReport,
  ScrapeStatus,
  SortOrder,
  ViewMode,
} from './domain/types';
import { appTheme } from './theme/theme';

/**
 * 日本全国の本日開催イベント一覧・絞り込み検索・現在地からの該当都道府県自動指定を統括する
 * メインアプリケーションコンポーネント。
 */
export default function App() {
  // OOPリポジトリおよび永続化ストアのインスタンス化
  const repository = useMemo(() => new EventRepository(), []);
  const favoritesStore = useMemo(() => new FavoritesStore(), []);
  const scrapePreferencesStore = useMemo(() => new ScrapePreferencesStore(), []);
  const todayIso = repository.getTodayIso();
  const curatedEvents = repository.getAllEvents();
  const scrapeSources = useMemo(() => browserEventScraperService.getAvailableSources(), []);
  const initialScrapePrefs = useMemo(
    () => scrapePreferencesStore.load(browserEventScraperService.getDefaultSourceIds()),
    [scrapePreferencesStore]
  );

  // ブラウザ側Webスクレイピング関連の状態管理
  const [selectedSourceIds, setSelectedSourceIds] = useState<readonly string[]>(
    () => initialScrapePrefs.selectedSourceIds
  );
  const [customUrls, setCustomUrls] = useState<readonly string[]>(
    () => initialScrapePrefs.customUrls
  );
  const [scrapedEvents, setScrapedEvents] = useState<readonly EventItem[]>([]);
  const [scrapeStatus, setScrapeStatus] = useState<ScrapeStatus>(ScrapeStatus.IDLE);
  const [scrapeError, setScrapeError] = useState<string | null>(null);
  const [sourceReports, setSourceReports] = useState<readonly ScrapeSourceReport[]>([]);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(null);
  const [isSearchSettingsOpen, setIsSearchSettingsOpen] = useState(false);

  // 編集部掲載イベントとブラウザ側で外部サイトからスクレイピング取得したイベントを統合
  const allEvents = useMemo<readonly EventItem[]>(
    () => [...curatedEvents, ...scrapedEvents],
    [curatedEvents, scrapedEvents]
  );

  // 初回表示時に自動でブラウザ側Webスクレイピングを実行して外部イベントを一覧へ反映する
  useEffect(() => {
    let isMounted = true;
    if (
      initialScrapePrefs.selectedSourceIds.length === 0 &&
      initialScrapePrefs.customUrls.length === 0
    ) {
      return;
    }

    const runInitialBrowserScrape = async () => {
      setScrapeStatus(ScrapeStatus.LOADING);
      setScrapeError(null);
      try {
        const result = await browserEventScraperService.scrape({
          sourceIds: initialScrapePrefs.selectedSourceIds,
          customUrls: initialScrapePrefs.customUrls,
          forceRefresh: false,
        });
        if (!isMounted) {
          return;
        }
        setScrapedEvents(result.events);
        setSourceReports(result.sourceReports);
        setLastFetchedAt(result.fetchedAt);
        setScrapeStatus(ScrapeStatus.SUCCESS);

        const allFailed =
          result.sourceReports.length > 0 && result.sourceReports.every((r) => !r.succeeded);
        if (allFailed) {
          setScrapeError(
            '外部サイトからの取得に失敗しました。検索設定から取得元の状態をご確認ください。'
          );
        }
      } catch (error) {
        if (!isMounted) {
          return;
        }
        setScrapeError(
          error instanceof Error
            ? error.message
            : '外部サイトからのイベント取得に失敗しました。'
        );
        setScrapeStatus(ScrapeStatus.ERROR);
      }
    };

    void runInitialBrowserScrape();
    return () => {
      isMounted = false;
    };
  }, [initialScrapePrefs]);

  // 検索条件・レイアウト状態
  const [criteria, setCriteria] = useState<EventFilterCriteria>(() =>
    eventSearchEngine.createDefaultCriteria(todayIso)
  );
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.GRID);
  const [activeNav, setActiveNav] = useState<ActiveNavSection>('today');

  // 詳細モーダル・お気に入り状態
  const [detailEvent, setDetailEvent] = useState<EventItem | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<readonly string[]>(() => favoritesStore.load());

  // 現在地（Geolocation API）からの該当都道府県判定状態
  const [geoStatus, setGeoStatus] = useState<GeolocationStatus>(GeolocationStatus.IDLE);
  const [geoOutcome, setGeoOutcome] = useState<GeolocationOutcome | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);

  const favoriteIdSet = useMemo(() => new Set<string>(favoriteIds), [favoriteIds]);

  // 検索エンジンによるフィルタ・ソート・集計実行
  const searchSummary = useMemo(
    () =>
      eventSearchEngine.execute(
        allEvents,
        criteria,
        todayIso,
        favoriteIdSet,
        geoOutcome?.coordinates ?? null
      ),
    [allEvents, criteria, todayIso, favoriteIdSet, geoOutcome]
  );

  const hasActiveFilters = useMemo(() => {
    return (
      criteria.keyword.trim() !== '' ||
      criteria.genre !== 'all' ||
      criteria.prefecture !== 'all' ||
      criteria.datePreset !== DatePreset.TODAY ||
      criteria.freeOnly ||
      criteria.favoritesOnly ||
      criteria.dataSource !== EventDataSource.ALL
    );
  }, [criteria]);

  // 検索条件の部分更新
  const handleUpdateCriteria = useCallback((patch: Partial<EventFilterCriteria>) => {
    setCriteria((prev) => ({ ...prev, ...patch }));
    if (patch.prefecture === 'all') {
      setGeoOutcome(null);
      setGeoStatus(GeolocationStatus.IDLE);
    }
  }, []);

  // お気に入りの追加・解除
  const handleToggleFavorite = useCallback(
    (eventId: string) => {
      setFavoriteIds((prev) => {
        const exists = prev.includes(eventId);
        const next = exists ? prev.filter((id) => id !== eventId) : [...prev, eventId];
        favoritesStore.save(next);
        return next;
      });
    },
    [favoritesStore]
  );

  // 検索セクションへスムーズスクロール
  const scrollToWorkspace = useCallback(() => {
    const el = document.getElementById('search-workspace');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // GPS による現在地取得と該当都道府県の自動指定
  const handleRequestCurrentLocation = useCallback(async () => {
    setGeoStatus(GeolocationStatus.LOCATING);
    setGeoError(null);
    setActiveNav('area');

    try {
      const outcome = await geoLocationService.requestCurrentPrefecture();
      const prefectureName = outcome.resolvedPrefecture?.name ?? 'all';
      setGeoOutcome(outcome);
      setGeoStatus(GeolocationStatus.READY);
      setCriteria((prev) => ({
        ...prev,
        prefecture: prefectureName,
        sortOrder: SortOrder.DISTANCE_ASC,
      }));
      scrollToWorkspace();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : '現在地から都道府県を判定できませんでした。';
      setGeoError(message);
      setGeoStatus(GeolocationStatus.ERROR);
      scrollToWorkspace();
    }
  }, [scrollToWorkspace]);

  // 現在地および都道府県指定を解除して全国表示へ戻す
  const handleClearLocation = useCallback(() => {
    setGeoOutcome(null);
    setGeoStatus(GeolocationStatus.IDLE);
    setGeoError(null);
    setCriteria((prev) => ({
      ...prev,
      prefecture: 'all',
      sortOrder:
        prev.sortOrder === SortOrder.DISTANCE_ASC ? SortOrder.RECOMMENDED : prev.sortOrder,
    }));
  }, []);

  // すべての検索条件を初期状態（本日開催・全国）へ戻す
  const handleResetAll = useCallback(() => {
    setCriteria(eventSearchEngine.createDefaultCriteria(todayIso));
    setGeoOutcome(null);
    setGeoStatus(GeolocationStatus.IDLE);
    setGeoError(null);
    setActiveNav('today');
  }, [todayIso]);

  // スクレイピング対象サイトの選択トグル（設定をブラウザに保存）
  const handleToggleScrapeSource = useCallback(
    (sourceId: string) => {
      setSelectedSourceIds((prev) => {
        const next = prev.includes(sourceId)
          ? prev.filter((id) => id !== sourceId)
          : [...prev, sourceId];
        scrapePreferencesStore.save({ selectedSourceIds: next, customUrls });
        return next;
      });
    },
    [customUrls, scrapePreferencesStore]
  );

  // 任意公開URLの追加・削除（設定をブラウザに保存）
  const handleAddCustomUrl = useCallback(
    (url: string) => {
      setCustomUrls((prev) => {
        const next = prev.includes(url) ? prev : [...prev, url].slice(0, 3);
        scrapePreferencesStore.save({ selectedSourceIds, customUrls: next });
        return next;
      });
    },
    [selectedSourceIds, scrapePreferencesStore]
  );

  const handleRemoveCustomUrl = useCallback(
    (url: string) => {
      setCustomUrls((prev) => {
        const next = prev.filter((item) => item !== url);
        scrapePreferencesStore.save({ selectedSourceIds, customUrls: next });
        return next;
      });
    },
    [selectedSourceIds, scrapePreferencesStore]
  );

  // ブラウザ側での外部サイトWebスクレイピング手動再実行
  const handleExecuteScrape = useCallback(
    async (forceRefresh: boolean) => {
      if (selectedSourceIds.length === 0 && customUrls.length === 0) {
        setScrapeError('取得対象のサイトを1つ以上選択するか、公開イベントURLを追加してください。');
        return;
      }

      scrapePreferencesStore.save({ selectedSourceIds, customUrls });
      setScrapeStatus(ScrapeStatus.LOADING);
      setScrapeError(null);

      try {
        const result = await browserEventScraperService.scrape({
          sourceIds: selectedSourceIds,
          customUrls,
          forceRefresh,
        });
        setScrapedEvents(result.events);
        setSourceReports(result.sourceReports);
        setLastFetchedAt(result.fetchedAt);
        setScrapeStatus(ScrapeStatus.SUCCESS);

        const allFailed =
          result.sourceReports.length > 0 && result.sourceReports.every((r) => !r.succeeded);
        if (allFailed) {
          setScrapeError(
            'すべての取得元サイトからの取得に失敗しました。各サイトのエラー内容をご確認ください。'
          );
        }
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : '外部サイトからのイベント取得に失敗しました。';
        setScrapeError(message);
        setScrapeStatus(ScrapeStatus.ERROR);
      }
    },
    [selectedSourceIds, customUrls, scrapePreferencesStore]
  );

  // 外部スクレイピング取得済みデータをクリア
  const handleClearScrapedEvents = useCallback(() => {
    setScrapedEvents([]);
    setSourceReports([]);
    setLastFetchedAt(null);
    setScrapeStatus(ScrapeStatus.IDLE);
    setScrapeError(null);
    setCriteria((prev) =>
      prev.dataSource === EventDataSource.SCRAPED
        ? { ...prev, dataSource: EventDataSource.ALL }
        : prev
    );
  }, []);

  // ヘッダーナビゲーション操作ハンドラ
  const handleNavToday = useCallback(() => {
    setActiveNav('today');
    setCriteria((prev) => ({
      ...prev,
      datePreset: DatePreset.TODAY,
      favoritesOnly: false,
    }));
    scrollToWorkspace();
  }, [scrollToWorkspace]);

  const handleNavWeekend = useCallback(() => {
    setActiveNav('weekend');
    setCriteria((prev) => ({
      ...prev,
      datePreset: DatePreset.WEEKEND,
      favoritesOnly: false,
    }));
    scrollToWorkspace();
  }, [scrollToWorkspace]);

  const handleNavArea = useCallback(() => {
    setActiveNav('area');
    scrollToWorkspace();
    const selectEl = document.getElementById('prefecture-select');
    if (selectEl instanceof HTMLSelectElement) {
      selectEl.focus({ preventScroll: true });
    }
  }, [scrollToWorkspace]);

  const handleNavFavorites = useCallback(() => {
    setActiveNav('favorites');
    setCriteria((prev) => ({
      ...prev,
      datePreset: DatePreset.ALL,
      favoritesOnly: true,
    }));
    scrollToWorkspace();
  }, [scrollToWorkspace]);

  // フッターからの都道府県クイック絞り込み
  const handleQuickSelectPrefecture = useCallback(
    (prefecture: string) => {
      const prefInfo = geoLocationService.getPrefectureInfo(prefecture);
      setGeoError(null);
      if (prefInfo) {
        setGeoOutcome({
          coordinates: prefInfo.center,
          accuracyMeters: null,
          resolvedPrefecture: prefInfo,
          sourceLabel: prefInfo.name,
          isGps: false,
        });
        setGeoStatus(GeolocationStatus.READY);
      }
      setCriteria((prev) => ({
        ...prev,
        prefecture,
        favoritesOnly: false,
      }));
      setActiveNav('area');
      scrollToWorkspace();
    },
    [scrollToWorkspace]
  );

  // 詳細モーダル表示中のイベント距離を取得
  const detailEventDistanceKm = useMemo(() => {
    if (!detailEvent || !geoOutcome) {
      return null;
    }
    return detailEvent.getDistanceKmFrom(geoOutcome.coordinates);
  }, [detailEvent, geoOutcome]);

  // ヒーロー特集ビジュアルと連動する代表イベントを抽出
  const heroFeaturedEvent = useMemo<EventItem | null>(() => {
    const matched = curatedEvents.find((item) => item.title.includes('光と建築'));
    return matched ?? curatedEvents[0] ?? null;
  }, [curatedEvents]);

  // 有効な外部取得元サイト数（検索設定ボタンの補助表示用）
  const activeSourceCount = selectedSourceIds.length + customUrls.length;

  const activeConditionSummary = useMemo(() => {
    const parts: string[] = [];
    switch (criteria.datePreset) {
      case DatePreset.TODAY:
        parts.push('本日開催');
        break;
      case DatePreset.TOMORROW:
        parts.push('明日開催');
        break;
      case DatePreset.WEEKEND:
        parts.push('今週末開催');
        break;
      case DatePreset.CUSTOM:
        parts.push(`${criteria.customDate} 開催`);
        break;
      case DatePreset.ALL:
        parts.push('全日程');
        break;
    }
    if (criteria.prefecture !== 'all') {
      parts.push(criteria.prefecture);
    } else {
      parts.push('全国');
    }
    return parts.join(' · ');
  }, [criteria]);

  // グリッド表示時に先頭1件をエディトリアルリードカードとして分離
  const leadGridEntry = viewMode === ViewMode.GRID ? searchSummary.items[0] ?? null : null;
  const remainingGridEntries =
    viewMode === ViewMode.GRID ? searchSummary.items.slice(1) : [];

  return (
    <MotionConfig reducedMotion="user">
      <div className={appTheme.layout.pageCanvas}>
        {/* キーボード操作用メインコンテンツスキップリンク */}
        <a href="#main-content" className={appTheme.controls.skipLink}>
          メインコンテンツへ移動
        </a>

        {/* 3ゾーン構成トップバー */}
        <HeaderBar
          activeNav={activeNav}
          geoStatus={geoStatus}
          onSelectToday={handleNavToday}
          onSelectWeekend={handleNavWeekend}
          onSelectArea={handleNavArea}
          onSelectFavorites={handleNavFavorites}
          onRequestCurrentLocation={() => void handleRequestCurrentLocation()}
        />

        <main id="main-content">
          {/* モバイル端末専用クイックナビゲーション（非固定・ヘッダー3ゾーン契約を維持） */}
          <nav
            aria-label="モバイルクイックナビゲーション"
            className={appTheme.surfaces.mobileNavStrip}
          >
            <div className={`${appTheme.layout.container} flex items-center gap-1 overflow-x-auto no-scrollbar`}>
              <button
                type="button"
                onClick={handleNavToday}
                className={`${
                  activeNav === 'today'
                    ? appTheme.controls.mobileNavItemActive
                    : appTheme.controls.mobileNavItem
                } ${appTheme.controls.focusRing}`}
              >
                本日のイベント
              </button>
              <button
                type="button"
                onClick={handleNavWeekend}
                className={`${
                  activeNav === 'weekend'
                    ? appTheme.controls.mobileNavItemActive
                    : appTheme.controls.mobileNavItem
                } ${appTheme.controls.focusRing}`}
              >
                今週末
              </button>
              <button
                type="button"
                onClick={handleNavArea}
                className={`${
                  activeNav === 'area'
                    ? appTheme.controls.mobileNavItemActive
                    : appTheme.controls.mobileNavItem
                } ${appTheme.controls.focusRing}`}
              >
                エリアから探す
              </button>
              <button
                type="button"
                onClick={handleNavFavorites}
                className={`${
                  activeNav === 'favorites'
                    ? appTheme.controls.mobileNavItemActive
                    : appTheme.controls.mobileNavItem
                } ${appTheme.controls.focusRing}`}
              >
                お気に入り
              </button>
            </div>
          </nav>

          {/* タイトル・ヒーローセクション */}
          <EditorialHero
            todayIso={todayIso}
            activeConditionSummary={activeConditionSummary}
            matchedCount={searchSummary.matchedCount}
            activePrefectureCount={searchSummary.activePrefectureCount}
            prefectureCounts={searchSummary.prefectureCounts}
            selectedPrefecture={criteria.prefecture}
            featuredEvent={heroFeaturedEvent}
            onOpenFeaturedEvent={setDetailEvent}
            onSelectPrefecture={(prefecture) => {
              if (prefecture === 'all') {
                handleClearLocation();
              } else {
                handleQuickSelectPrefecture(prefecture);
              }
            }}
            onScrollToSearch={scrollToWorkspace}
            onRequestNearby={() => void handleRequestCurrentLocation()}
          />

          {/* 絞り込み検索パネル */}
          <SearchFilterPanel
            criteria={criteria}
            viewMode={viewMode}
            geoOutcome={geoOutcome}
            geoError={geoError}
            favoriteCount={favoriteIds.length}
            scrapeStatus={scrapeStatus}
            activeSourceCount={activeSourceCount}
            prefectureCountsWithoutAreaFilter={searchSummary.prefectureCountsWithoutAreaFilter}
            hasActiveFilters={hasActiveFilters}
            onOpenSearchSettings={() => setIsSearchSettingsOpen(true)}
            onUpdateCriteria={handleUpdateCriteria}
            onChangeViewMode={setViewMode}
            onClearLocation={handleClearLocation}
            onResetAll={handleResetAll}
          />

          {/* イベント一覧セクション */}
          <section className={appTheme.layout.sectionSpacing} aria-label="イベント検索結果">
            <div className={appTheme.layout.container}>
              {/* 検索結果サマリーヘッダー */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
                <div>
                  <p className={appTheme.typography.caption}>{activeConditionSummary}</p>
                  <h2 className={`mt-1 ${appTheme.typography.sectionHeading}`}>
                    開催イベント一覧{' '}
                    <span
                      className={`text-lg font-normal text-[var(--color-ink-muted)] ${appTheme.typography.tabular}`}
                    >
                      （{searchSummary.matchedCount}件）
                    </span>
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {geoOutcome?.resolvedPrefecture && (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <p className={appTheme.typography.metaEmphasisAccent}>
                        {geoOutcome.isGps
                          ? `現在地より ${geoOutcome.resolvedPrefecture.name} を指定中`
                          : `${geoOutcome.resolvedPrefecture.name} を指定中`}
                      </p>
                      <button
                        type="button"
                        onClick={handleClearLocation}
                        className={`${appTheme.controls.compactSecondaryButton} ${appTheme.controls.focusRing}`}
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>全国表示に戻す</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* 外部サイト取得中の静謐な進捗バー */}
              {scrapeStatus === ScrapeStatus.LOADING && (
                <div role="status" aria-live="polite" className={appTheme.surfaces.loadingStrip}>
                  <Loader2
                    className="w-4 h-4 text-[var(--color-accent-primary)] animate-spin shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    外部イベントサイト（{activeSourceCount}件）から最新の開催情報をブラウザ上で取得しています...
                  </span>
                </div>
              )}

              {/* 結果0件時のエンプティステート */}
              {searchSummary.items.length === 0 ? (
                <div className={`${appTheme.surfaces.panel} p-10 text-center space-y-4`}>
                  <CalendarX2
                    className="w-9 h-9 mx-auto text-[var(--color-ink-muted)]"
                    aria-hidden="true"
                  />
                  <div className="space-y-1.5">
                    <h3 className={appTheme.typography.subHeading}>
                      条件に一致するイベントが見つかりませんでした
                    </h3>
                    <p className={appTheme.typography.caption}>
                      日程を「全日程」に広げるか、都道府県を「全国」へ切り替えてお試しください。
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                    {criteria.prefecture !== 'all' && (
                      <button
                        type="button"
                        onClick={handleClearLocation}
                        className={`${appTheme.controls.secondaryButton} ${appTheme.controls.focusRing}`}
                      >
                        全国のイベントを表示
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleResetAll}
                      className={`${appTheme.controls.primaryButton} ${appTheme.controls.focusRing}`}
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      <span>条件をリセット</span>
                    </button>
                  </div>
                </div>
              ) : viewMode === ViewMode.GRID ? (
                /* カードグリッド表示（先頭1件をエディトリアルリードとして引き立て、2件目以降を3列整列） */
                <div className={appTheme.layout.stackRelaxed}>
                  {leadGridEntry && (
                    <FeaturedEventCard
                      key={leadGridEntry.event.id}
                      event={leadGridEntry.event}
                      todayIso={todayIso}
                      distanceKm={leadGridEntry.distanceKm}
                      isToday={leadGridEntry.isToday}
                      isFavorite={favoriteIdSet.has(leadGridEntry.event.id)}
                      onSelect={setDetailEvent}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  )}
                  {remainingGridEntries.length > 0 && (
                    <div className={appTheme.layout.gridEvents}>
                      {remainingGridEntries.map((entry) => (
                        <EventCard
                          key={entry.event.id}
                          event={entry.event}
                          todayIso={todayIso}
                          distanceKm={entry.distanceKm}
                          isToday={entry.isToday}
                          isFavorite={favoriteIdSet.has(entry.event.id)}
                          onSelect={setDetailEvent}
                          onToggleFavorite={handleToggleFavorite}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                /* 横長リスト表示 */
                <div className={appTheme.layout.listEvents}>
                  {searchSummary.items.map((entry) => (
                    <CompactEventRow
                      key={entry.event.id}
                      event={entry.event}
                      todayIso={todayIso}
                      distanceKm={entry.distanceKm}
                      isToday={entry.isToday}
                      isFavorite={favoriteIdSet.has(entry.event.id)}
                      onSelect={setDetailEvent}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        </main>

        {/* フッター */}
        <AppFooter onQuickSelectPrefecture={handleQuickSelectPrefecture} />

        {/* イベント詳細モーダル */}
        <EventDetailModal
          event={detailEvent}
          todayIso={todayIso}
          distanceKm={detailEventDistanceKm}
          isFavorite={detailEvent ? favoriteIdSet.has(detailEvent.id) : false}
          onClose={() => setDetailEvent(null)}
          onToggleFavorite={handleToggleFavorite}
        />

        {/* 検索設定・外部取得元モーダル */}
        <SearchSettingsModal
          isOpen={isSearchSettingsOpen}
          dataSource={criteria.dataSource}
          sources={scrapeSources}
          selectedSourceIds={selectedSourceIds}
          customUrls={customUrls}
          scrapeStatus={scrapeStatus}
          scrapeError={scrapeError}
          sourceReports={sourceReports}
          scrapedCount={scrapedEvents.length}
          lastFetchedAt={lastFetchedAt}
          onClose={() => setIsSearchSettingsOpen(false)}
          onChangeDataSource={(source) => handleUpdateCriteria({ dataSource: source })}
          onToggleSource={handleToggleScrapeSource}
          onAddCustomUrl={handleAddCustomUrl}
          onRemoveCustomUrl={handleRemoveCustomUrl}
          onExecuteScrape={(force) => void handleExecuteScrape(force)}
          onClearScrapedEvents={handleClearScrapedEvents}
        />
      </div>
    </MotionConfig>
  );
}
