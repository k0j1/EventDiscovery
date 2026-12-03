import { DateHelper } from './DateHelper';
import { geoLocationService } from './GeoLocationService';
import { EventGenre, EventRecord, GENRE_LABELS, GeoCoordinates } from './types';

/**
 * 個別の全国イベントを表現するドメインエンティティクラス（OOP設計）。
 * 開催日程判定・キーワード照合・距離算出・表示用テキスト生成をカプセル化する。
 */
export class EventItem {
  public readonly id: string;
  public readonly accessionCode: string;
  public readonly title: string;
  public readonly subtitle: string;
  public readonly genre: EventGenre;
  public readonly prefecture: string;
  public readonly city: string;
  public readonly venueName: string;
  public readonly address: string;
  public readonly accessInfo: string;
  public readonly coordinates: GeoCoordinates;
  public readonly startDate: string;
  public readonly endDate: string;
  public readonly timeRange: string;
  public readonly admissionText: string;
  public readonly isFree: boolean;
  public readonly organizer: string;
  public readonly summary: string;
  public readonly highlights: readonly string[];
  public readonly imageUrl: string;
  public readonly featuredRank: number;
  public readonly isScraped: boolean;
  public readonly sourceId: string | null;
  public readonly sourceName: string | null;
  public readonly sourceUrl: string | null;
  public readonly scrapedAt: string | null;

  constructor(record: EventRecord) {
    this.id = record.id;
    this.accessionCode = record.accessionCode;
    this.title = record.title;
    this.subtitle = record.subtitle;
    this.genre = record.genre;
    this.prefecture = record.prefecture;
    this.city = record.city;
    this.venueName = record.venueName;
    this.address = record.address;
    this.accessInfo = record.accessInfo;
    this.coordinates = record.coordinates;
    this.startDate = record.startDate;
    this.endDate = record.endDate;
    this.timeRange = record.timeRange;
    this.admissionText = record.admissionText;
    this.isFree = record.isFree;
    this.organizer = record.organizer;
    this.summary = record.summary;
    this.highlights = record.highlights;
    this.imageUrl = record.imageUrl;
    this.featuredRank = record.featuredRank;
    this.isScraped = Boolean(record.isScraped);
    this.sourceId = record.sourceId ?? null;
    this.sourceName = record.sourceName ?? null;
    this.sourceUrl = record.sourceUrl ?? null;
    this.scrapedAt = record.scrapedAt ?? null;
  }

  /**
   * 外部参照URLが安全な http/https スキームである場合のみ返す。
   */
  public getValidatedSourceUrl(): string | null {
    if (!this.sourceUrl) {
      return null;
    }
    try {
      const parsed = new URL(this.sourceUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.toString();
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * 有効なイベント画像URLを保持しているかを判定する。
   * 外部サイトから画像が取得できなかったイベントは空文字となり false を返す。
   */
  public hasImage(): boolean {
    const trimmed = this.imageUrl.trim();
    if (!trimmed) {
      return false;
    }
    if (trimmed.startsWith('/') || trimmed.startsWith('data:image/')) {
      return true;
    }
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }

  /**
   * ジャンルの日本語表示ラベルを取得する。
   */
  public getGenreLabel(): string {
    return GENRE_LABELS[this.genre];
  }

  /**
   * 指定された ISO 日付（YYYY-MM-DD）に開催されているかを判定する。
   */
  public isHeldOn(isoDate: string): boolean {
    if (!isoDate) {
      return false;
    }
    return this.startDate <= isoDate && isoDate <= this.endDate;
  }

  /**
   * 本日開催中であるかを判定する。
   */
  public isHeldToday(todayIso: string): boolean {
    return this.isHeldOn(todayIso);
  }

  /**
   * 指定された日付配列のいずれかに開催されるか判定する（今週末判定など）。
   */
  public isHeldOnAnyDate(isoDates: readonly string[]): boolean {
    return isoDates.some((date) => this.isHeldOn(date));
  }

  /**
   * 検索キーワードに一致するかを大文字小文字無視で判定する。
   */
  public matchesKeyword(rawKeyword: string): boolean {
    const normalized = rawKeyword.trim().toLowerCase();
    if (!normalized) {
      return true;
    }
    const tokens = normalized.split(/\s+/).filter(Boolean);
    const haystack = [
      this.title,
      this.subtitle,
      this.prefecture,
      this.city,
      this.venueName,
      this.address,
      this.summary,
      this.sourceName ?? '',
      this.getGenreLabel(),
      ...this.highlights,
    ]
      .join(' ')
      .toLowerCase();

    return tokens.every((token) => haystack.includes(token));
  }

  /**
   * 指定座標からの直線距離（km）を算出する。
   */
  public getDistanceKmFrom(origin: GeoCoordinates): number {
    return geoLocationService.calculateDistanceKm(origin, this.coordinates);
  }

  /**
   * 開催日程を読みやすい日本語表記に整形する。
   */
  public getFormattedSchedule(todayIso: string): string {
    if (this.startDate === this.endDate) {
      if (this.startDate === todayIso) {
        return `本日 ${DateHelper.formatShortDate(this.startDate)}`;
      }
      return DateHelper.formatShortDate(this.startDate);
    }
    return `${DateHelper.formatShortDate(this.startDate)} 〜 ${DateHelper.formatShortDate(this.endDate)}`;
  }
}
