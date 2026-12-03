import { BrowserEventPageParser } from './BrowserEventPageParser';
import { DateHelper } from './DateHelper';
import { EventItem } from './EventItem';
import { EventRecord, ScrapeSourceOption, ScrapeSourceReport } from './types';

type CuratedParserType =
  | 'walkerplus'
  | 'jalan'
  | 'tokyoartbeat'
  | 'fashionpress'
  | 'omatsurijapan'
  | 'connpass';

interface BrowserScrapeSourceDefinition extends ScrapeSourceOption {
  readonly parserType: CuratedParserType;
  readonly scrapeUrl: string;
}

interface RawPageDocument {
  readonly finalUrl: string;
  readonly contentType: string;
  readonly body: string;
}

interface BrowserCacheEntry {
  readonly expiresAt: number;
  readonly events: readonly EventRecord[];
}

export interface BrowserScrapeResult {
  readonly events: readonly EventItem[];
  readonly sourceReports: readonly ScrapeSourceReport[];
  readonly totalScrapedCount: number;
  readonly fetchedAt: string;
}

export interface ScrapePreferences {
  readonly selectedSourceIds: readonly string[];
  readonly customUrls: readonly string[];
}

/**
 * ユーザーのスクレイピング取得元設定（選択サイト・任意URL）をブラウザの localStorage に
 * 永続化するストアクラス（OOP設計）。
 */
export class ScrapePreferencesStore {
  private static readonly STORAGE_KEY = 'eventmeguri_scrape_prefs_v2';
  private static readonly LEGACY_STORAGE_KEY = 'eventmeguri_scrape_prefs_v1';

  public load(defaultSourceIds: readonly string[]): ScrapePreferences {
    try {
      const raw = window.localStorage.getItem(ScrapePreferencesStore.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ScrapePreferences>;
        const selectedSourceIds = Array.isArray(parsed.selectedSourceIds)
          ? parsed.selectedSourceIds.filter((id): id is string => typeof id === 'string')
          : [...defaultSourceIds];
        const customUrls = Array.isArray(parsed.customUrls)
          ? parsed.customUrls.filter((u): u is string => typeof u === 'string').slice(0, 3)
          : [];
        return { selectedSourceIds, customUrls };
      }

      // v1で登録された任意URLがあれば引き継ぎつつ、新しく追加された対応サイトをすべて有効化する
      const legacyRaw = window.localStorage.getItem(ScrapePreferencesStore.LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const legacyParsed = JSON.parse(legacyRaw) as Partial<ScrapePreferences>;
        const legacyCustomUrls = Array.isArray(legacyParsed.customUrls)
          ? legacyParsed.customUrls.filter((u): u is string => typeof u === 'string').slice(0, 3)
          : [];
        return { selectedSourceIds: [...defaultSourceIds], customUrls: legacyCustomUrls };
      }

      return { selectedSourceIds: [...defaultSourceIds], customUrls: [] };
    } catch {
      return { selectedSourceIds: [...defaultSourceIds], customUrls: [] };
    }
  }

  public save(prefs: ScrapePreferences): void {
    try {
      window.localStorage.setItem(ScrapePreferencesStore.STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // プライベートブラウジング等の容量制限時は処理継続
    }
  }
}

/**
 * ブラウザ側で外部イベントサイトのHTML/XMLを取得・DOM解析・正規化・キャッシュ・重複排除まで
 * 一貫して実行するWebスクレイピングサービスクラス（OOP設計）。
 * ブラウザの直接fetchを試行し、CORS制約がある外部サイトのみ最小限のCORS中継経路（/api/fetch-raw）
 * から生テキストを受信して、すべてのスクレイピング解析処理をブラウザ上で完結させる。
 */
export class BrowserEventScraperService {
  private static readonly CACHE_TTL_MS = 5 * 60 * 1000;
  private static readonly MAX_CUSTOM_URLS = 3;
  private static readonly DIRECT_FETCH_TIMEOUT_MS = 4500;
  private static readonly RELAY_FETCH_TIMEOUT_MS = 14000;

  private readonly parser: BrowserEventPageParser;
  private readonly cache = new Map<string, BrowserCacheEntry>();

  // ブラウザ側で管理する対応外部イベントサイト定義（全6サイト）
  private readonly curatedSources: readonly BrowserScrapeSourceDefinition[] = [
    {
      id: 'walkerplus-today',
      name: 'ウォーカープラス',
      description: '本日開催されている全国の注目おでかけ・体験・展示イベントを取得します。',
      siteUrl: 'https://www.walkerplus.com/event_list/today/',
      scrapeUrl: 'https://www.walkerplus.com/event_list/today/',
      categoryHint: '全国・本日開催',
      defaultEnabled: true,
      parserType: 'walkerplus',
    },
    {
      id: 'jalan-event',
      name: 'じゃらんnet',
      description: '日本全国の観光イベント・ライトアップ・季節の催し・地域大会を取得します。',
      siteUrl: 'https://www.jalan.net/event/',
      scrapeUrl: 'https://www.jalan.net/event/',
      categoryHint: '全国・観光イベント',
      defaultEnabled: true,
      parserType: 'jalan',
    },
    {
      id: 'tokyoartbeat',
      name: 'Tokyo Art Beat',
      description: '美術館・ギャラリーで開催中の展覧会やアートイベント情報を取得します。',
      siteUrl: 'https://www.tokyoartbeat.com/events',
      scrapeUrl: 'https://www.tokyoartbeat.com/events',
      categoryHint: 'アート・展覧会',
      defaultEnabled: true,
      parserType: 'tokyoartbeat',
    },
    {
      id: 'fashionpress-event',
      name: 'Fashion Press',
      description: '全国で開催される企画展・グルメ・イルミネーション・限定イベントを取得します。',
      siteUrl: 'https://www.fashion-press.net/news/search/event',
      scrapeUrl: 'https://www.fashion-press.net/news/search/event',
      categoryHint: '展示・グルメ・季節',
      defaultEnabled: true,
      parserType: 'fashionpress',
    },
    {
      id: 'omatsurijapan',
      name: 'オマツリジャパン',
      description: '全国各地のお祭り・花火大会・伝統行事・地域フェスの情報を取得します。',
      siteUrl: 'https://omatsurijapan.com/search/',
      scrapeUrl: 'https://omatsurijapan.com/search/',
      categoryHint: '伝統・お祭り・花火',
      defaultEnabled: true,
      parserType: 'omatsurijapan',
    },
    {
      id: 'connpass-explore',
      name: 'connpass',
      description: '全国およびオンラインのIT・デザイン・学びイベントを公式Atomフィードから取得します。',
      siteUrl: 'https://connpass.com/explore/',
      scrapeUrl: 'https://connpass.com/explore/ja.atom',
      categoryHint: 'デザイン・学び',
      defaultEnabled: true,
      parserType: 'connpass',
    },
  ];

  constructor(parser: BrowserEventPageParser = new BrowserEventPageParser()) {
    this.parser = parser;
  }

  /**
   * 検索設定ダイアログに表示する対応スクレイピング対象サイト一覧を返す。
   */
  public getAvailableSources(): readonly ScrapeSourceOption[] {
    return this.curatedSources.map((source) => ({
      id: source.id,
      name: source.name,
      description: source.description,
      siteUrl: source.siteUrl,
      categoryHint: source.categoryHint,
      defaultEnabled: source.defaultEnabled,
    }));
  }

  /**
   * デフォルトで有効な取得元サイトID配列を返す。
   */
  public getDefaultSourceIds(): readonly string[] {
    return this.curatedSources.filter((s) => s.defaultEnabled).map((s) => s.id);
  }

  /**
   * 選択された外部サイトおよび任意URLをブラウザ側で並行スクレイピングし、
   * 重複排除した EventItem 配列と取得元別レポートを返す。
   */
  public async scrape(params: {
    readonly sourceIds: readonly string[];
    readonly customUrls: readonly string[];
    readonly forceRefresh?: boolean;
  }): Promise<BrowserScrapeResult> {
    const todayIso = DateHelper.getTodayIso(new Date());
    const fetchedAt = new Date().toISOString();
    const forceRefresh = Boolean(params.forceRefresh);

    const selectedCurated = this.curatedSources.filter((src) =>
      params.sourceIds.includes(src.id)
    );
    const customUrls = params.customUrls
      .map((u) => u.trim())
      .filter(Boolean)
      .slice(0, BrowserEventScraperService.MAX_CUSTOM_URLS);

    if (selectedCurated.length === 0 && customUrls.length === 0) {
      return {
        events: [],
        sourceReports: [],
        totalScrapedCount: 0,
        fetchedAt,
      };
    }

    const tasks: Promise<{ events: EventRecord[]; report: ScrapeSourceReport }>[] = [
      ...selectedCurated.map((source) =>
        this.scrapeCuratedSource(source, todayIso, fetchedAt, forceRefresh)
      ),
      ...customUrls.map((url, idx) =>
        this.scrapeCustomUrl(url, idx, todayIso, fetchedAt, forceRefresh)
      ),
    ];

    const settled = await Promise.all(tasks);
    const mergedRecords: EventRecord[] = [];
    const sourceReports: ScrapeSourceReport[] = [];
    const seenKeys = new Set<string>();

    for (const outcome of settled) {
      sourceReports.push(outcome.report);
      for (const evt of outcome.events) {
        const dedupeKey = `${evt.title.toLowerCase()}::${evt.prefecture}::${evt.startDate}`;
        if (!seenKeys.has(dedupeKey)) {
          seenKeys.add(dedupeKey);
          mergedRecords.push(evt);
        }
      }
    }

    const events = mergedRecords.map(
      (record, index) =>
        new EventItem({
          ...record,
          accessionCode: `WEB-${String(index + 1).padStart(2, '0')}`,
          featuredRank: 100 + index,
        })
    );

    return {
      events,
      sourceReports,
      totalScrapedCount: events.length,
      fetchedAt,
    };
  }

  private async scrapeCuratedSource(
    source: BrowserScrapeSourceDefinition,
    todayIso: string,
    scrapedAt: string,
    forceRefresh: boolean
  ): Promise<{ events: EventRecord[]; report: ScrapeSourceReport }> {
    const cacheKey = `curated:${source.id}`;
    if (!forceRefresh) {
      const cached = this.readCache(cacheKey);
      if (cached) {
        return {
          events: [...cached],
          report: {
            sourceId: source.id,
            sourceName: source.name,
            targetUrl: source.siteUrl,
            succeeded: true,
            count: cached.length,
            fromCache: true,
            errorMessage: null,
          },
        };
      }
    }

    try {
      const doc = await this.fetchRawDocumentInBrowser(source.scrapeUrl);
      let parsedEvents: EventRecord[] = [];

      switch (source.parserType) {
        case 'walkerplus':
          parsedEvents = this.parser.parseWalkerplus(
            doc.body,
            doc.finalUrl,
            source.id,
            source.name,
            todayIso,
            scrapedAt
          );
          break;
        case 'jalan':
          parsedEvents = this.parser.parseJalanEvents(
            doc.body,
            doc.finalUrl,
            source.id,
            source.name,
            todayIso,
            scrapedAt
          );
          break;
        case 'tokyoartbeat':
          parsedEvents = this.parser.parseTokyoArtBeat(
            doc.body,
            doc.finalUrl,
            source.id,
            source.name,
            todayIso,
            scrapedAt
          );
          break;
        case 'fashionpress':
          parsedEvents = this.parser.parseFashionPress(
            doc.body,
            doc.finalUrl,
            source.id,
            source.name,
            todayIso,
            scrapedAt
          );
          break;
        case 'omatsurijapan':
          parsedEvents = this.parser.parseOmatsuriJapan(
            doc.body,
            doc.finalUrl,
            source.id,
            source.name,
            todayIso,
            scrapedAt
          );
          break;
        case 'connpass':
          parsedEvents = this.parser.parseConnpassAtom(
            doc.body,
            doc.finalUrl,
            source.id,
            source.name,
            todayIso,
            scrapedAt
          );
          break;
      }

      this.writeCache(cacheKey, parsedEvents);

      return {
        events: parsedEvents,
        report: {
          sourceId: source.id,
          sourceName: source.name,
          targetUrl: source.siteUrl,
          succeeded: true,
          count: parsedEvents.length,
          fromCache: false,
          errorMessage:
            parsedEvents.length === 0
              ? 'ページ構造からイベント情報を抽出できませんでした。'
              : null,
        },
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : '外部サイトからの取得中にエラーが発生しました。';
      return {
        events: [],
        report: {
          sourceId: source.id,
          sourceName: source.name,
          targetUrl: source.siteUrl,
          succeeded: false,
          count: 0,
          fromCache: false,
          errorMessage: message,
        },
      };
    }
  }

  private async scrapeCustomUrl(
    rawUrl: string,
    index: number,
    todayIso: string,
    scrapedAt: string,
    forceRefresh: boolean
  ): Promise<{ events: EventRecord[]; report: ScrapeSourceReport }> {
    const sourceId = `custom-${index + 1}`;
    let displayHost = rawUrl;
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('http:// または https:// のURLを指定してください。');
      }
      displayHost = parsed.hostname;
    } catch (error) {
      return {
        events: [],
        report: {
          sourceId,
          sourceName: displayHost,
          targetUrl: rawUrl,
          succeeded: false,
          count: 0,
          fromCache: false,
          errorMessage:
            error instanceof Error ? error.message : 'URLの形式が正しくありません。',
        },
      };
    }

    const cacheKey = `custom:${rawUrl}`;
    if (!forceRefresh) {
      const cached = this.readCache(cacheKey);
      if (cached) {
        return {
          events: [...cached],
          report: {
            sourceId,
            sourceName: displayHost,
            targetUrl: rawUrl,
            succeeded: true,
            count: cached.length,
            fromCache: true,
            errorMessage: null,
          },
        };
      }
    }

    try {
      const doc = await this.fetchRawDocumentInBrowser(rawUrl);
      const parsedEvents = this.parser.parseGenericPage(
        doc.body,
        doc.contentType,
        doc.finalUrl,
        sourceId,
        displayHost,
        todayIso,
        scrapedAt
      );

      this.writeCache(cacheKey, parsedEvents);

      return {
        events: parsedEvents,
        report: {
          sourceId,
          sourceName: displayHost,
          targetUrl: doc.finalUrl,
          succeeded: true,
          count: parsedEvents.length,
          fromCache: false,
          errorMessage:
            parsedEvents.length === 0
              ? '指定ページからイベント構造（JSON-LD・RSS/Atom・記事要素）を検出できませんでした。'
              : null,
        },
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : '指定URLからの取得に失敗しました。';
      return {
        events: [],
        report: {
          sourceId,
          sourceName: displayHost,
          targetUrl: rawUrl,
          succeeded: false,
          count: 0,
          fromCache: false,
          errorMessage: message,
        },
      };
    }
  }

  /**
   * ブラウザから対象ページの生HTML/XMLを取得する。
   * まず直接ブラウザfetchを試行し、CORS制約でブロックされた場合のみ最小限のCORS中継（/api/fetch-raw）へフォールバックする。
   */
  private async fetchRawDocumentInBrowser(targetUrl: string): Promise<RawPageDocument> {
    // 1. CORS許可サイト向けのブラウザ直接fetch
    const directController = new AbortController();
    const directTimer = window.setTimeout(
      () => directController.abort(),
      BrowserEventScraperService.DIRECT_FETCH_TIMEOUT_MS
    );

    try {
      const directRes = await fetch(targetUrl, {
        method: 'GET',
        mode: 'cors',
        credentials: 'omit',
        signal: directController.signal,
      });

      if (directRes.ok) {
        const body = await directRes.text();
        return {
          finalUrl: directRes.url || targetUrl,
          contentType: directRes.headers.get('content-type') ?? 'text/html',
          body,
        };
      }
    } catch {
      // CORS制約やネットワーク差異時はCORS中継フォールバックへ進む
    } finally {
      window.clearTimeout(directTimer);
    }

    // 2. CORS制約回避のための生ドキュメント取得中継（解析・スクレイピング自体はブラウザで実行）
    const relayController = new AbortController();
    const relayTimer = window.setTimeout(
      () => relayController.abort(),
      BrowserEventScraperService.RELAY_FETCH_TIMEOUT_MS
    );

    try {
      const relayRes = await fetch('/api/fetch-raw', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ url: targetUrl }),
        signal: relayController.signal,
      });

      let payload: (Partial<RawPageDocument> & { error?: string }) | null = null;
      try {
        payload = (await relayRes.json()) as Partial<RawPageDocument> & { error?: string };
      } catch {
        payload = null;
      }

      if (!relayRes.ok) {
        if (relayRes.status === 404 && !payload?.error) {
          throw new Error(
            '静的公開環境（GitHub Pages等）のため、CORS制限サイトの中継取得は利用できません。'
          );
        }
        throw new Error(
          payload?.error ?? `外部ページの取得に失敗しました（HTTP ${relayRes.status}）。`
        );
      }

      if (typeof payload?.body !== 'string') {
        throw new Error('外部ページから有効な本文を取得できませんでした。');
      }

      return {
        finalUrl: typeof payload.finalUrl === 'string' ? payload.finalUrl : targetUrl,
        contentType: typeof payload.contentType === 'string' ? payload.contentType : 'text/html',
        body: payload.body,
      };
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('外部サイトからの取得がタイムアウトしました。');
      }
      throw error instanceof Error
        ? error
        : new Error('外部ページの取得中に予期しないエラーが発生しました。');
    } finally {
      window.clearTimeout(relayTimer);
    }
  }

  private readCache(key: string): readonly EventRecord[] | null {
    const entry = this.cache.get(key);
    if (!entry) {
      return null;
    }
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    return entry.events;
  }

  private writeCache(key: string, events: readonly EventRecord[]): void {
    if (this.cache.size >= 30) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) {
        this.cache.delete(oldestKey);
      }
    }
    this.cache.set(key, {
      expiresAt: Date.now() + BrowserEventScraperService.CACHE_TTL_MS,
      events,
    });
  }
}

export const browserEventScraperService = new BrowserEventScraperService();
