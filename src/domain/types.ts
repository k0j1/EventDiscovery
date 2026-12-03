/**
 * アプリケーション全体で使用するドメイン型定義および列挙型。
 */

export enum EventGenre {
  ART = 'art',
  MUSIC = 'music',
  GOURMET = 'gourmet',
  TRADITION = 'tradition',
  TECH = 'tech',
  OUTDOOR = 'outdoor',
}

export enum JapanRegion {
  HOKKAIDO_TOHOKU = '北海道・東北',
  KANTO = '関東',
  CHUBU = '中部',
  KANSAI = '関西',
  CHUGOKU_SHIKOKU = '中国・四国',
  KYUSHU_OKINAWA = '九州・沖縄',
}

export enum DatePreset {
  TODAY = 'today',
  TOMORROW = 'tomorrow',
  WEEKEND = 'weekend',
  CUSTOM = 'custom',
  ALL = 'all',
}

export enum SortOrder {
  RECOMMENDED = 'recommended',
  DATE_ASC = 'date_asc',
  DISTANCE_ASC = 'distance_asc',
}

export enum ViewMode {
  GRID = 'grid',
  LIST = 'list',
}

export enum GeolocationStatus {
  IDLE = 'idle',
  LOCATING = 'locating',
  READY = 'ready',
  ERROR = 'error',
}

export enum EventDataSource {
  ALL = 'all',
  CURATED = 'curated',
  SCRAPED = 'scraped',
}

export enum ScrapeStatus {
  IDLE = 'idle',
  LOADING = 'loading',
  SUCCESS = 'success',
  ERROR = 'error',
}

export interface GeoCoordinates {
  readonly lat: number;
  readonly lng: number;
}

export interface PrefectureInfo {
  readonly name: string;
  readonly region: JapanRegion;
  readonly center: GeoCoordinates;
}

export interface CityHubPreset {
  readonly id: string;
  readonly label: string;
  readonly prefecture: string;
  readonly coordinates: GeoCoordinates;
}

export interface EventRecord {
  readonly id: string;
  readonly accessionCode: string;
  readonly title: string;
  readonly subtitle: string;
  readonly genre: EventGenre;
  readonly prefecture: string;
  readonly city: string;
  readonly venueName: string;
  readonly address: string;
  readonly accessInfo: string;
  readonly coordinates: GeoCoordinates;
  readonly startDate: string; // YYYY-MM-DD
  readonly endDate: string; // YYYY-MM-DD
  readonly timeRange: string;
  readonly admissionText: string;
  readonly isFree: boolean;
  readonly organizer: string;
  readonly summary: string;
  readonly highlights: readonly string[];
  readonly imageUrl: string;
  readonly featuredRank: number;
  // 外部サイトからのWebスクレイピング取得情報（任意）
  readonly isScraped?: boolean;
  readonly sourceId?: string;
  readonly sourceName?: string;
  readonly sourceUrl?: string;
  readonly scrapedAt?: string;
}

export interface EventFilterCriteria {
  readonly keyword: string;
  readonly genre: EventGenre | 'all';
  readonly prefecture: string; // 'all' または都道府県名
  readonly datePreset: DatePreset;
  readonly customDate: string; // YYYY-MM-DD
  readonly freeOnly: boolean;
  readonly favoritesOnly: boolean;
  readonly dataSource: EventDataSource;
  readonly sortOrder: SortOrder;
}

export interface ScrapeSourceOption {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly siteUrl: string;
  readonly categoryHint: string;
  readonly defaultEnabled: boolean;
}

export interface ScrapeSourceReport {
  readonly sourceId: string;
  readonly sourceName: string;
  readonly targetUrl: string;
  readonly succeeded: boolean;
  readonly count: number;
  readonly fromCache: boolean;
  readonly errorMessage: string | null;
}

export interface ScrapeEventsResponse {
  readonly events: readonly EventRecord[];
  readonly sourceReports: readonly ScrapeSourceReport[];
  readonly totalScrapedCount: number;
  readonly fetchedAt: string;
}

export interface PrefectureResolutionResult {
  readonly matched: boolean;
  readonly prefecture: PrefectureInfo | null;
  readonly distanceToAnchorKm: number | null;
  readonly message: string | null;
}

export interface GeolocationOutcome {
  readonly coordinates: GeoCoordinates;
  readonly accuracyMeters: number | null;
  readonly resolvedPrefecture: PrefectureInfo | null;
  readonly sourceLabel: string;
  readonly isGps: boolean;
}

export const GENRE_LABELS: Readonly<Record<EventGenre, string>> = {
  [EventGenre.ART]: 'アート・展示',
  [EventGenre.MUSIC]: '音楽・ライブ',
  [EventGenre.GOURMET]: 'グルメ・マルシェ',
  [EventGenre.TRADITION]: '伝統・祭り',
  [EventGenre.TECH]: 'デザイン・学び',
  [EventGenre.OUTDOOR]: '自然・アウトドア',
};

export const GENRE_ORDER: readonly EventGenre[] = [
  EventGenre.ART,
  EventGenre.MUSIC,
  EventGenre.GOURMET,
  EventGenre.TRADITION,
  EventGenre.TECH,
  EventGenre.OUTDOOR,
];
