import { DateHelper } from './DateHelper';
import { EventItem } from './EventItem';
import { GeoLocationService } from './GeoLocationService';
import {
  DatePreset,
  EventDataSource,
  EventFilterCriteria,
  GeoCoordinates,
  SortOrder,
} from './types';

export interface EventSearchResultItem {
  readonly event: EventItem;
  readonly distanceKm: number | null;
  readonly isToday: boolean;
}

export interface PrefectureEventCount {
  readonly prefecture: string;
  readonly count: number;
}

export interface EventSearchSummary {
  readonly items: readonly EventSearchResultItem[];
  readonly matchedCount: number;
  readonly activePrefectureCount: number;
  readonly prefectureCounts: readonly PrefectureEventCount[];
  readonly prefectureCountsWithoutAreaFilter: Readonly<Record<string, number>>;
}

/**
 * 複数条件（ジャンル・日付・都道府県・キーワード・現在地距離・無料・お気に入り）で
 * イベントを絞り込み、並べ替えと集計を行う検索エンジンクラス（OOP設計）。
 */
export class EventSearchEngine {
  private static readonly PREFECTURE_ORDER_INDEX: ReadonlyMap<string, number> = new Map(
    GeoLocationService.PREFECTURES.map((pref, index) => [pref.name, index])
  );

  /**
   * 検索条件および基準位置に基づいてイベントを抽出・ソートし、都道府県別件数を集計する。
   */
  public execute(
    allEvents: readonly EventItem[],
    criteria: EventFilterCriteria,
    todayIso: string,
    favoriteIds: ReadonlySet<string>,
    userCoordinates: GeoCoordinates | null
  ): EventSearchSummary {
    const tomorrowIso = DateHelper.getOffsetIsoDate(1);
    const weekendDates = DateHelper.getUpcomingWeekendIsoDates();

    const filtered: EventSearchResultItem[] = [];
    const matchedPrefectureMap = new Map<string, number>();
    const allAreaPrefectureCounts: Record<string, number> = {};

    for (const event of allEvents) {
      // 1. 日付フィルタ
      if (!this.matchesDateFilter(event, criteria, todayIso, tomorrowIso, weekendDates)) {
        continue;
      }

      // 2. ジャンルフィルタ
      if (criteria.genre !== 'all' && event.genre !== criteria.genre) {
        continue;
      }

      // 3. 無料イベントのみフィルタ
      if (criteria.freeOnly && !event.isFree) {
        continue;
      }

      // 4. お気に入りのみフィルタ
      if (criteria.favoritesOnly && !favoriteIds.has(event.id)) {
        continue;
      }

      // 5. データソースフィルタ（すべて / 編集部ピックアップ / 外部サイト取得）
      if (criteria.dataSource === EventDataSource.SCRAPED && !event.isScraped) {
        continue;
      }
      if (criteria.dataSource === EventDataSource.CURATED && event.isScraped) {
        continue;
      }

      // 6. キーワード検索
      if (!event.matchesKeyword(criteria.keyword)) {
        continue;
      }

      // 都道府県フィルタ適用前の件数を集計（プルダウン等で他県の件数を確認できるようにする）
      allAreaPrefectureCounts[event.prefecture] =
        (allAreaPrefectureCounts[event.prefecture] ?? 0) + 1;

      // 7. 都道府県フィルタ
      if (criteria.prefecture !== 'all' && event.prefecture !== criteria.prefecture) {
        continue;
      }

      // 8. 距離計算（現在地取得済みの場合に表示・並び替えに利用）
      const distanceKm = userCoordinates ? event.getDistanceKmFrom(userCoordinates) : null;

      matchedPrefectureMap.set(
        event.prefecture,
        (matchedPrefectureMap.get(event.prefecture) ?? 0) + 1
      );

      filtered.push({
        event,
        distanceKm,
        isToday: event.isHeldToday(todayIso),
      });
    }

    // 並べ替え処理
    filtered.sort((a, b) => this.compareResults(a, b, criteria.sortOrder));

    // 該当する都道府県ごとの件数を件数降順（同数は北から南の都道府県順）で整列
    const prefectureCounts: PrefectureEventCount[] = Array.from(matchedPrefectureMap.entries())
      .map(([prefecture, count]) => ({ prefecture, count }))
      .sort((a, b) => {
        if (b.count !== a.count) {
          return b.count - a.count;
        }
        const orderA = EventSearchEngine.PREFECTURE_ORDER_INDEX.get(a.prefecture) ?? 999;
        const orderB = EventSearchEngine.PREFECTURE_ORDER_INDEX.get(b.prefecture) ?? 999;
        return orderA - orderB;
      });

    return {
      items: filtered,
      matchedCount: filtered.length,
      activePrefectureCount: prefectureCounts.length,
      prefectureCounts,
      prefectureCountsWithoutAreaFilter: allAreaPrefectureCounts,
    };
  }

  /**
   * 初期状態のフィルタ条件を生成する。
   * ユーザー要求に従い、初期表示は「本日開催」をデフォルトとする。
   */
  public createDefaultCriteria(todayIso: string): EventFilterCriteria {
    return {
      keyword: '',
      genre: 'all',
      prefecture: 'all',
      datePreset: DatePreset.TODAY,
      customDate: todayIso,
      freeOnly: false,
      favoritesOnly: false,
      dataSource: EventDataSource.ALL,
      sortOrder: SortOrder.RECOMMENDED,
    };
  }

  private matchesDateFilter(
    event: EventItem,
    criteria: EventFilterCriteria,
    todayIso: string,
    tomorrowIso: string,
    weekendDates: readonly string[]
  ): boolean {
    switch (criteria.datePreset) {
      case DatePreset.TODAY:
        return event.isHeldOn(todayIso);
      case DatePreset.TOMORROW:
        return event.isHeldOn(tomorrowIso);
      case DatePreset.WEEKEND:
        return event.isHeldOnAnyDate(weekendDates);
      case DatePreset.CUSTOM:
        return criteria.customDate ? event.isHeldOn(criteria.customDate) : true;
      case DatePreset.ALL:
      default:
        return true;
    }
  }

  private compareResults(
    a: EventSearchResultItem,
    b: EventSearchResultItem,
    sortOrder: SortOrder
  ): number {
    if (sortOrder === SortOrder.DISTANCE_ASC) {
      const distA = a.distanceKm ?? Number.POSITIVE_INFINITY;
      const distB = b.distanceKm ?? Number.POSITIVE_INFINITY;
      if (distA !== distB) {
        return distA - distB;
      }
      return a.event.featuredRank - b.event.featuredRank;
    }

    if (sortOrder === SortOrder.DATE_ASC) {
      if (a.event.startDate !== b.event.startDate) {
        return a.event.startDate.localeCompare(b.event.startDate);
      }
      return a.event.featuredRank - b.event.featuredRank;
    }

    // おすすめ順（本日開催を優先し、次に特集ランク順）
    if (a.isToday !== b.isToday) {
      return a.isToday ? -1 : 1;
    }
    return a.event.featuredRank - b.event.featuredRank;
  }
}

export const eventSearchEngine = new EventSearchEngine();
