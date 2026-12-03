import { DateHelper } from './DateHelper';
import { GeoLocationService, geoLocationService } from './GeoLocationService';
import { EventGenre, EventRecord, GeoCoordinates } from './types';

// 主要都市名から都道府県を補完するための対応テーブル
const CITY_TO_PREFECTURE_HINTS: readonly { readonly keyword: string; readonly prefecture: string }[] = [
  { keyword: '札幌', prefecture: '北海道' },
  { keyword: '函館', prefecture: '北海道' },
  { keyword: '大倉山', prefecture: '北海道' },
  { keyword: '滝野', prefecture: '北海道' },
  { keyword: '男鹿', prefecture: '秋田県' },
  { keyword: '仙台', prefecture: '宮城県' },
  { keyword: 'さいたま', prefecture: '埼玉県' },
  { keyword: '大宮', prefecture: '埼玉県' },
  { keyword: '幕張', prefecture: '千葉県' },
  { keyword: '横浜', prefecture: '神奈川県' },
  { keyword: '川崎', prefecture: '神奈川県' },
  { keyword: '鎌倉', prefecture: '神奈川県' },
  { keyword: '丹沢', prefecture: '神奈川県' },
  { keyword: '渋谷', prefecture: '東京都' },
  { keyword: '新宿', prefecture: '東京都' },
  { keyword: '銀座', prefecture: '東京都' },
  { keyword: '六本木', prefecture: '東京都' },
  { keyword: '上野', prefecture: '東京都' },
  { keyword: '秋葉原', prefecture: '東京都' },
  { keyword: '品川', prefecture: '東京都' },
  { keyword: '丸の内', prefecture: '東京都' },
  { keyword: 'お台場', prefecture: '東京都' },
  { keyword: '江戸川', prefecture: '東京都' },
  { keyword: '葛飾', prefecture: '東京都' },
  { keyword: '亀有', prefecture: '東京都' },
  { keyword: '文京', prefecture: '東京都' },
  { keyword: '湯島', prefecture: '東京都' },
  { keyword: '金沢', prefecture: '石川県' },
  { keyword: '兼六園', prefecture: '石川県' },
  { keyword: '名古屋', prefecture: '愛知県' },
  { keyword: '栄', prefecture: '愛知県' },
  { keyword: '京都', prefecture: '京都府' },
  { keyword: '梅田', prefecture: '大阪府' },
  { keyword: '難波', prefecture: '大阪府' },
  { keyword: '心斎橋', prefecture: '大阪府' },
  { keyword: '中之島', prefecture: '大阪府' },
  { keyword: '大阪', prefecture: '大阪府' },
  { keyword: '神戸', prefecture: '兵庫県' },
  { keyword: '三宮', prefecture: '兵庫県' },
  { keyword: '広島', prefecture: '広島県' },
  { keyword: '讃岐', prefecture: '香川県' },
  { keyword: '博多', prefecture: '福岡県' },
  { keyword: '天神', prefecture: '福岡県' },
  { keyword: '福岡', prefecture: '福岡県' },
  { keyword: '与論', prefecture: '鹿児島県' },
  { keyword: '那覇', prefecture: '沖縄県' },
];

/**
 * ブラウザ標準の DOMParser を用いて外部サイトの HTML・JSON-LD・Next.js埋め込みJSON・
 * RSS/Atom フィードをクライアント側で解析し、EventRecord 配列へ安全に正規化するパーサークラス（OOP設計）。
 */
export class BrowserEventPageParser {
  private static readonly MAX_ITEMS_PER_SOURCE = 18;

  private createDomParser(): DOMParser {
    if (typeof DOMParser === 'undefined') {
      throw new Error('お使いのブラウザはDOMParserに対応していないため解析できません。');
    }
    return new DOMParser();
  }

  /**
   * ウォーカープラス（本日開催イベント一覧）のHTMLをブラウザ上で解析する。
   * Schema.org JSON-LD を優先し、取得できない場合は一覧DOM構造へフォールバックする。
   */
  public parseWalkerplus(
    html: string,
    pageUrl: string,
    sourceId: string,
    sourceName: string,
    todayIso: string,
    scrapedAt: string
  ): EventRecord[] {
    const doc = this.createDomParser().parseFromString(html, 'text/html');
    const jsonLdEvents = this.extractSchemaOrgEvents(
      doc,
      pageUrl,
      sourceId,
      sourceName,
      todayIso,
      scrapedAt
    );

    if (jsonLdEvents.length > 0) {
      return jsonLdEvents.slice(0, BrowserEventPageParser.MAX_ITEMS_PER_SOURCE);
    }

    // JSON-LDが無い場合のDOMフォールバック解析
    const records: EventRecord[] = [];
    const items = Array.from(doc.querySelectorAll('.m-mainlist-item'));

    for (let index = 0; index < items.length; index++) {
      if (records.length >= BrowserEventPageParser.MAX_ITEMS_PER_SOURCE) {
        break;
      }

      const item = items[index];
      const title = this.cleanText(
        item.querySelector('.m-mainlist-item__ttl')?.textContent ?? '',
        120
      );
      if (!title) {
        continue;
      }

      const href = item.querySelector('a[href*="/event/"]')?.getAttribute('href') ?? '';
      const detailUrl = this.sanitizeUrl(href, pageUrl) ?? pageUrl;
      const periodText = this.cleanText(
        item.querySelector('.m-mainlist-item-event__period')?.textContent ?? '',
        100
      );
      const summary = this.cleanText(
        item.querySelector('.m-mainlist-item__txt')?.textContent ?? '',
        260
      );
      const dates = this.parseDateRangeFromJapaneseText(periodText, todayIso);
      const combinedText = `${title} ${summary}`;
      const prefecture = this.detectPrefecture(combinedText) ?? '東京都';
      const prefInfo = geoLocationService.getPrefectureInfo(prefecture);
      const genre = this.classifyGenre(combinedText, EventGenre.TRADITION);
      const isFree = this.detectFreeAdmission(combinedText);
      const imageUrl = this.extractImageFromElement(item, pageUrl);

      records.push(
        this.buildEventRecord({
          sourceId,
          sourceName,
          sourceUrl: detailUrl,
          scrapedAt,
          index,
          title,
          subtitle: summary || `${sourceName}掲載の本日開催イベント`,
          genre,
          prefecture,
          city: '',
          venueName: `${prefecture} 開催会場`,
          address: prefecture,
          accessInfo: '詳細は元サイトの案内をご確認ください',
          coordinates: prefInfo?.center ?? { lat: 35.6812, lng: 139.7671 },
          startDate: dates.startDate,
          endDate: dates.endDate,
          timeRange: '開催時間は公式サイト参照',
          admissionText: isFree ? '入場無料（一部有料あり）' : '料金は公式サイト参照',
          isFree,
          organizer: sourceName,
          summary: summary || `${sourceName}より取得したイベント情報です。`,
          highlights: [
            `外部サイト（${sourceName}）よりブラウザ取得`,
            periodText ? `開催期間: ${periodText}` : `取得基準日: ${todayIso}`,
          ],
          imageUrl,
        })
      );
    }

    return this.clearSharedPlaceholderImages(records);
  }

  /**
   * Tokyo Art Beat のイベント一覧HTMLから埋め込みJSON（__NEXT_DATA__）をブラウザ上で解析する。
   */
  public parseTokyoArtBeat(
    html: string,
    pageUrl: string,
    sourceId: string,
    sourceName: string,
    todayIso: string,
    scrapedAt: string
  ): EventRecord[] {
    const doc = this.createDomParser().parseFromString(html, 'text/html');
    const rawNextData = doc.getElementById('__NEXT_DATA__')?.textContent ?? '';
    if (!rawNextData) {
      return this.parseGenericPage(
        html,
        'text/html',
        pageUrl,
        sourceId,
        sourceName,
        todayIso,
        scrapedAt
      );
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawNextData) as Record<string, unknown>;
    } catch {
      return [];
    }

    const pageProps = (parsed.props as Record<string, unknown> | undefined)?.pageProps as
      | Record<string, unknown>
      | undefined;
    const fallback = pageProps?.fallback as Record<string, unknown> | undefined;
    if (!fallback || typeof fallback !== 'object') {
      return [];
    }

    const searchKey = Object.keys(fallback).find((key) => key.includes('EventSearch'));
    if (!searchKey) {
      return [];
    }

    const payload = fallback[searchKey] as { data?: unknown[] } | undefined;
    const rawItems = Array.isArray(payload?.data) ? payload.data : [];
    const records: EventRecord[] = [];

    for (let index = 0; index < rawItems.length; index++) {
      if (records.length >= BrowserEventPageParser.MAX_ITEMS_PER_SOURCE) {
        break;
      }

      const item = rawItems[index] as Record<string, unknown>;
      const title = this.cleanText(String(item.eventName ?? ''), 120);
      if (!title) {
        continue;
      }

      const startDate = this.normalizeIsoDate(String(item.scheduleStartsOn ?? ''), todayIso);
      const endDate = this.normalizeIsoDate(String(item.scheduleEndsOn ?? ''), startDate);

      // 本日開催中または今後の展覧会を優先採用する
      if (endDate < todayIso) {
        continue;
      }

      const venueFields = (item.venue as { fields?: Record<string, unknown> } | undefined)?.fields;
      const venueName = this.cleanText(String(venueFields?.fullName ?? ''), 80) || 'アート会場';
      const localAreaName = this.cleanText(
        String(
          (venueFields?.localArea as { fields?: { name?: string } } | undefined)?.fields?.name ?? ''
        ),
        60
      );

      const geoInfo = venueFields?.geoInfo as { lat?: number; lon?: number } | undefined;
      let coords: GeoCoordinates = { lat: 35.6812, lng: 139.7671 };
      let prefecture = '東京都';

      if (
        geoInfo &&
        typeof geoInfo.lat === 'number' &&
        typeof geoInfo.lon === 'number' &&
        Number.isFinite(geoInfo.lat) &&
        Number.isFinite(geoInfo.lon)
      ) {
        coords = { lat: geoInfo.lat, lng: geoInfo.lon };
        const resolved = geoLocationService.resolvePrefectureFromCoordinates(coords);
        if (resolved.matched && resolved.prefecture) {
          prefecture = resolved.prefecture.name;
        }
      } else {
        prefecture = this.detectPrefecture(`${title} ${venueName} ${localAreaName}`) ?? '東京都';
        coords = geoLocationService.getPrefectureInfo(prefecture)?.center ?? coords;
      }

      const slug = typeof item.slug === 'string' ? item.slug : '';
      const eventUrl = slug
        ? this.sanitizeUrl(`https://www.tokyoartbeat.com/events/-/${slug}`, pageUrl) ?? pageUrl
        : pageUrl;

      const categories = Array.isArray(item.categories)
        ? (item.categories as { fields?: { name?: string } }[])
            .map((cat) => this.cleanText(String(cat?.fields?.name ?? ''), 30))
            .filter(Boolean)
        : [];

      const genre = this.classifyGenre(`${title} ${categories.join(' ')}`, EventGenre.ART);
      const areaLabel = localAreaName ? `${localAreaName}エリア` : prefecture;
      const imageUrl = this.extractImageFromObject(
        [item.eyecatch, item.coverImage, item.mainImage, item.image, item.images, item.thumbnail],
        pageUrl
      );

      records.push(
        this.buildEventRecord({
          sourceId,
          sourceName,
          sourceUrl: eventUrl,
          scrapedAt,
          index,
          title,
          subtitle: `${venueName}（${areaLabel}）で開催の展覧会・アートイベント`,
          genre,
          prefecture,
          city: localAreaName,
          venueName,
          address: localAreaName ? `${prefecture} ${localAreaName}` : prefecture,
          accessInfo: `${venueName}（詳細はTokyo Art Beat公式ページ参照）`,
          coordinates: coords,
          startDate,
          endDate: endDate >= startDate ? endDate : startDate,
          timeRange: '開館時間は会場により異なる',
          admissionText: '会場規定に準ずる',
          isFree: false,
          organizer: venueName,
          summary: `${venueName}で開催されるアート・展覧会情報です。${
            categories.length > 0 ? `分野: ${categories.slice(0, 3).join('・')}。` : ''
          }`,
          highlights: [
            `外部サイト（${sourceName}）よりブラウザ取得`,
            categories.length > 0
              ? `カテゴリー: ${categories.slice(0, 3).join(' / ')}`
              : '現代美術・ギャラリー展示',
            `開催会場: ${venueName}`,
          ],
          imageUrl,
        })
      );
    }

    return this.clearSharedPlaceholderImages(records);
  }

  /**
   * connpass の公式Atomフィード（XML）をブラウザ上の DOMParser で解析する。
   */
  public parseConnpassAtom(
    xml: string,
    feedUrl: string,
    sourceId: string,
    sourceName: string,
    todayIso: string,
    scrapedAt: string
  ): EventRecord[] {
    const doc = this.createDomParser().parseFromString(xml, 'application/xml');
    const entries = Array.from(doc.getElementsByTagName('entry'));
    const records: EventRecord[] = [];

    for (let index = 0; index < entries.length; index++) {
      if (records.length >= BrowserEventPageParser.MAX_ITEMS_PER_SOURCE) {
        break;
      }

      const entry = entries[index];
      const title = this.cleanText(
        entry.getElementsByTagName('title')[0]?.textContent ?? '',
        120
      );
      if (!title) {
        continue;
      }

      const rawLink = entry.getElementsByTagName('link')[0]?.getAttribute('href') ?? '';
      const eventUrl = this.sanitizeUrl(rawLink, feedUrl) ?? feedUrl;
      const rawSummaryHtml = entry.getElementsByTagName('summary')[0]?.textContent ?? '';
      const summaryText = this.stripHtmlToText(rawSummaryHtml);

      // 開催日時行の抽出（例: 開催日時: 2026/12/08 16:00 ～ 18:00）
      const dateMatch = summaryText.match(
        /開催日時[:：]\s*(\d{4})[/-](\d{1,2})[/-](\d{1,2})\s*(\d{1,2}:\d{2})?\s*[～〜\-~]?\s*(\d{1,2}:\d{2})?/
      );
      const startDate = dateMatch
        ? this.formatIsoParts(dateMatch[1], dateMatch[2], dateMatch[3])
        : todayIso;
      const timeRange =
        dateMatch && dateMatch[4]
          ? dateMatch[5]
            ? `${dateMatch[4]} - ${dateMatch[5]}`
            : `${dateMatch[4]} 開始`
          : '開催時間は詳細ページ参照';

      // 開催場所行の抽出
      const placeMatch = summaryText.match(/開催場所[:：]\s*([^\n\r]+?)(?:\s{2,}|概要|$)/);
      const rawPlace = placeMatch ? this.cleanText(placeMatch[1], 100) : '';
      const isOnline = /オンライン|online|zoom|youtube|discord|web配信/i.test(
        `${title} ${rawPlace}`
      );

      const detectedPref = this.detectPrefecture(`${rawPlace} ${title} ${summaryText}`);
      const prefecture = detectedPref ?? '東京都';
      const prefInfo = geoLocationService.getPrefectureInfo(prefecture);
      const venueName =
        rawPlace || (isOnline ? 'オンライン開催（全国参加可）' : `${prefecture} 開催会場`);
      const genre = this.classifyGenre(`${title} ${summaryText}`, EventGenre.TECH);
      const isFree =
        this.detectFreeAdmission(`${title} ${summaryText}`) || !/有料|円/.test(summaryText);

      const cleanedDesc = this.cleanText(
        summaryText
          .replace(/開催日時[:：][^\n]+/g, '')
          .replace(/開催場所[:：][^\n]+/g, ''),
        240
      );
      const imageUrl = this.extractImageFromFeedEntry(entry, rawSummaryHtml, feedUrl);

      records.push(
        this.buildEventRecord({
          sourceId,
          sourceName,
          sourceUrl: eventUrl,
          scrapedAt,
          index,
          title,
          subtitle: isOnline
            ? '全国から参加できるオンライン勉強会・コミュニティイベント'
            : `${venueName}で開催されるコミュニティイベント`,
          genre,
          prefecture,
          city: isOnline ? 'オンライン' : '',
          venueName,
          address: rawPlace || prefecture,
          accessInfo: isOnline
            ? 'オンライン配信（connpassページより参加）'
            : '会場アクセスはconnpass詳細参照',
          coordinates: prefInfo?.center ?? { lat: 35.6812, lng: 139.7671 },
          startDate,
          endDate: startDate,
          timeRange,
          admissionText: isFree ? '参加無料（要事前申込）' : '参加費は詳細ページ参照',
          isFree,
          organizer: sourceName,
          summary: cleanedDesc || `${sourceName}に掲載されているIT・技術・デザイン関連イベントです。`,
          highlights: [
            `外部サイト（${sourceName}）よりブラウザ取得`,
            `開催日時: ${startDate} ${timeRange}`,
            isOnline ? 'オンライン参加対応' : `開催場所: ${venueName}`,
          ],
          imageUrl,
        })
      );
    }

    return this.clearSharedPlaceholderImages(records);
  }

  /**
   * じゃらんnet（全国イベントガイド）のHTMLから Schema.org Event JSON-LD をブラウザ上で解析する。
   */
  public parseJalanEvents(
    html: string,
    pageUrl: string,
    sourceId: string,
    sourceName: string,
    todayIso: string,
    scrapedAt: string
  ): EventRecord[] {
    const doc = this.createDomParser().parseFromString(html, 'text/html');
    const jsonLdEvents = this.extractSchemaOrgEvents(
      doc,
      pageUrl,
      sourceId,
      sourceName,
      todayIso,
      scrapedAt
    );

    if (jsonLdEvents.length > 0) {
      return jsonLdEvents.slice(0, BrowserEventPageParser.MAX_ITEMS_PER_SOURCE);
    }

    return this.parseGenericPage(
      html,
      'text/html',
      pageUrl,
      sourceId,
      sourceName,
      todayIso,
      scrapedAt
    );
  }

  /**
   * Fashion Press のイベント一覧ページから展示・グルメ・季節イベントカードをブラウザ上で解析する。
   */
  public parseFashionPress(
    html: string,
    pageUrl: string,
    sourceId: string,
    sourceName: string,
    todayIso: string,
    scrapedAt: string
  ): EventRecord[] {
    const doc = this.createDomParser().parseFromString(html, 'text/html');
    const tiles = Array.from(doc.querySelectorAll('.fp_media_tile'));
    const records: EventRecord[] = [];
    const seenUrls = new Set<string>();

    for (let index = 0; index < tiles.length; index++) {
      if (records.length >= BrowserEventPageParser.MAX_ITEMS_PER_SOURCE) {
        break;
      }

      const tile = tiles[index];
      const link = tile.querySelector('a[href^="/news/"]');
      if (!link) {
        continue;
      }

      const href = link.getAttribute('href') ?? '';
      const eventUrl = this.sanitizeUrl(href, pageUrl);
      if (!eventUrl || seenUrls.has(eventUrl)) {
        continue;
      }
      seenUrls.add(eventUrl);

      const rawTitle =
        link.getAttribute('title') ||
        link.querySelector('div')?.textContent ||
        link.textContent ||
        '';
      const title = this.cleanText(rawTitle, 120);
      if (!title) {
        continue;
      }

      const fullTileText = this.cleanText(tile.textContent ?? '', 260);
      const hashtags = [...fullTileText.matchAll(/#([^\s#]+)/g)]
        .map((m) => m[1])
        .slice(0, 4);
      const prefecture = this.detectPrefecture(`${title} ${fullTileText}`) ?? '東京都';
      const prefInfo = geoLocationService.getPrefectureInfo(prefecture);
      const genre = this.classifyGenre(`${title} ${hashtags.join(' ')}`, EventGenre.ART);
      const isFree = this.detectFreeAdmission(`${title} ${fullTileText}`);
      const imageUrl = this.extractImageFromElement(tile, pageUrl);

      records.push(
        this.buildEventRecord({
          sourceId,
          sourceName,
          sourceUrl: eventUrl,
          scrapedAt,
          index,
          title,
          subtitle:
            hashtags.length > 0
              ? `${hashtags.slice(0, 3).join('・')}の注目イベント情報`
              : `${sourceName}掲載の注目イベント・展覧会`,
          genre,
          prefecture,
          city: '',
          venueName: `${prefecture} 開催会場（詳細ページ参照）`,
          address: prefecture,
          accessInfo: '開催会場・アクセスはFashion Press記事ページをご参照ください',
          coordinates: prefInfo?.center ?? { lat: 35.6812, lng: 139.7671 },
          startDate: todayIso,
          endDate: DateHelper.getOffsetIsoDate(7),
          timeRange: '開催時間は詳細記事参照',
          admissionText: isFree ? '入場無料' : '料金は詳細記事参照',
          isFree,
          organizer: sourceName,
          summary: `${title}（${sourceName}掲載の最新イベント情報）。`,
          highlights: [
            `外部サイト（${sourceName}）よりブラウザ取得`,
            hashtags.length > 0 ? `キーワード: ${hashtags.join(' / ')}` : '展示・グルメ・カルチャー特集',
          ],
          imageUrl,
        })
      );
    }

    return this.clearSharedPlaceholderImages(records);
  }

  /**
   * オマツリジャパンのお祭り・花火・伝統行事一覧ページをブラウザ上で解析する。
   */
  public parseOmatsuriJapan(
    html: string,
    pageUrl: string,
    sourceId: string,
    sourceName: string,
    todayIso: string,
    scrapedAt: string
  ): EventRecord[] {
    const doc = this.createDomParser().parseFromString(html, 'text/html');
    const links = Array.from(doc.querySelectorAll('a.c-parallel__link[href*="/search/m/"]'));
    const records: EventRecord[] = [];
    const seenUrls = new Set<string>();

    for (let index = 0; index < links.length; index++) {
      if (records.length >= BrowserEventPageParser.MAX_ITEMS_PER_SOURCE) {
        break;
      }

      const link = links[index];
      const href = link.getAttribute('href') ?? '';
      const eventUrl = this.sanitizeUrl(href, pageUrl);
      if (!eventUrl || seenUrls.has(eventUrl)) {
        continue;
      }
      seenUrls.add(eventUrl);

      const title = this.cleanText(
        link.querySelector('.c-parallel__title')?.textContent ?? '',
        120
      );
      if (!title) {
        continue;
      }

      const lead = this.cleanText(
        link.querySelector('.c-parallel__lead')?.textContent ?? '',
        280
      );
      const combined = `${title} ${lead}`;
      const dates = this.parseDateRangeFromJapaneseText(combined, todayIso);
      const prefecture = this.detectPrefecture(combined) ?? '東京都';
      const prefInfo = geoLocationService.getPrefectureInfo(prefecture);
      const genre = this.classifyGenre(combined, EventGenre.TRADITION);
      const isFree = this.detectFreeAdmission(combined) || !/有料|円/.test(combined);
      const imageUrl = this.extractImageFromElement(link, pageUrl);

      records.push(
        this.buildEventRecord({
          sourceId,
          sourceName,
          sourceUrl: eventUrl,
          scrapedAt,
          index,
          title,
          subtitle: this.cleanText(lead.split(/[。！？]/)[0] || lead, 90) || `${prefecture}のお祭り・伝統行事`,
          genre,
          prefecture,
          city: '',
          venueName: `${prefecture} お祭り開催エリア`,
          address: prefecture,
          accessInfo: '詳細な開催場所・交通規制はオマツリジャパン参照',
          coordinates: prefInfo?.center ?? { lat: 35.6812, lng: 139.7671 },
          startDate: dates.startDate,
          endDate: dates.endDate,
          timeRange: '開催時間は公式案内参照',
          admissionText: isFree ? '観覧無料（一部有料席あり）' : '料金は詳細ページ参照',
          isFree,
          organizer: sourceName,
          summary: lead || `${sourceName}掲載の全国お祭り・地域イベントです。`,
          highlights: [
            `外部サイト（${sourceName}）よりブラウザ取得`,
            `開催地域: ${prefecture}`,
          ],
          imageUrl,
        })
      );
    }

    return this.clearSharedPlaceholderImages(records);
  }

  /**
   * ユーザー指定の任意公開イベントURL向けの汎用ブラウザパーサー。
   * 1) RSS/Atom XML → 2) Schema.org JSON-LD → 3) セマンティックHTML / OpenGraph の順で抽出する。
   */
  public parseGenericPage(
    content: string,
    contentType: string,
    pageUrl: string,
    sourceId: string,
    sourceName: string,
    todayIso: string,
    scrapedAt: string
  ): EventRecord[] {
    const looksLikeXml =
      contentType.includes('xml') ||
      content.trimStart().startsWith('<?xml') ||
      /<(rss|feed)\b/i.test(content.slice(0, 500));

    if (looksLikeXml) {
      const feedRecords = this.extractGenericFeedItems(
        content,
        pageUrl,
        sourceId,
        sourceName,
        todayIso,
        scrapedAt
      );
      if (feedRecords.length > 0) {
        return feedRecords;
      }
    }

    const doc = this.createDomParser().parseFromString(content, 'text/html');

    // 1. Schema.org Event (JSON-LD) を最優先で解析
    const schemaEvents = this.extractSchemaOrgEvents(
      doc,
      pageUrl,
      sourceId,
      sourceName,
      todayIso,
      scrapedAt
    );
    if (schemaEvents.length > 0) {
      return schemaEvents.slice(0, BrowserEventPageParser.MAX_ITEMS_PER_SOURCE);
    }

    // 2. セマンティックな記事・カード見出しからイベント候補を抽出
    const records: EventRecord[] = [];
    const seenTitles = new Set<string>();
    const candidateNodes = Array.from(
      doc.querySelectorAll('article, [class*="event"], [class*="Event"], li')
    )
      .filter((el) => {
        const textLen = (el.textContent ?? '').trim().length;
        return textLen >= 12 && textLen <= 1200 && el.querySelector('a[href]') !== null;
      })
      .slice(0, 60);

    for (let index = 0; index < candidateNodes.length; index++) {
      if (records.length >= 10) {
        break;
      }
      const el = candidateNodes[index];
      const heading =
        el.querySelector('h1, h2, h3, h4, [class*="title"], [class*="ttl"]')?.textContent ||
        el.querySelector('a[href]')?.textContent ||
        '';
      const title = this.cleanText(heading, 110);
      if (!title || title.length < 6 || seenTitles.has(title)) {
        continue;
      }
      seenTitles.add(title);

      const href = el.querySelector('a[href]')?.getAttribute('href') ?? '';
      const detailUrl = this.sanitizeUrl(href, pageUrl) ?? pageUrl;
      const bodyText = this.cleanText(el.textContent ?? '', 280);
      const dates = this.parseDateRangeFromJapaneseText(bodyText, todayIso);
      const prefecture = this.detectPrefecture(`${title} ${bodyText}`) ?? '東京都';
      const prefInfo = geoLocationService.getPrefectureInfo(prefecture);
      const genre = this.classifyGenre(`${title} ${bodyText}`, EventGenre.ART);
      const isFree = this.detectFreeAdmission(bodyText);
      const imageUrl = this.extractImageFromElement(el, pageUrl);

      records.push(
        this.buildEventRecord({
          sourceId,
          sourceName,
          sourceUrl: detailUrl,
          scrapedAt,
          index,
          title,
          subtitle: `${sourceName} から抽出されたイベント情報`,
          genre,
          prefecture,
          city: '',
          venueName: `${prefecture} 開催会場（元サイト参照）`,
          address: prefecture,
          accessInfo: '詳細は元サイトのページをご確認ください',
          coordinates: prefInfo?.center ?? { lat: 35.6812, lng: 139.7671 },
          startDate: dates.startDate,
          endDate: dates.endDate,
          timeRange: '開催時間は元サイト参照',
          admissionText: isFree ? '入場無料' : '料金は元サイト参照',
          isFree,
          organizer: sourceName,
          summary: bodyText || `${sourceName} より取得したイベント情報です。`,
          highlights: [`指定URL（${sourceName}）よりブラウザ自動抽出`],
          imageUrl,
        })
      );
    }

    if (records.length > 0) {
      return this.clearSharedPlaceholderImages(records);
    }

    // 3. 単一イベントページとして OpenGraph / title から1件構築
    const ogTitle =
      this.cleanText(
        doc.querySelector('meta[property="og:title"]')?.getAttribute('content') ?? '',
        120
      ) || this.cleanText(doc.querySelector('title')?.textContent ?? '', 120);
    const ogDesc =
      this.cleanText(
        doc.querySelector('meta[property="og:description"]')?.getAttribute('content') ?? '',
        260
      ) ||
      this.cleanText(
        doc.querySelector('meta[name="description"]')?.getAttribute('content') ?? '',
        260
      );
    const ogImageRaw =
      doc.querySelector('meta[property="og:image"]')?.getAttribute('content') ??
      doc.querySelector('meta[name="twitter:image"]')?.getAttribute('content') ??
      '';
    const ogImageUrl = this.sanitizeImageUrl(ogImageRaw, pageUrl);

    if (!ogTitle) {
      return [];
    }

    const fullText = `${ogTitle} ${ogDesc}`;
    const dates = this.parseDateRangeFromJapaneseText(fullText, todayIso);
    const prefecture = this.detectPrefecture(fullText) ?? '東京都';
    const prefInfo = geoLocationService.getPrefectureInfo(prefecture);
    const genre = this.classifyGenre(fullText, EventGenre.ART);
    const isFree = this.detectFreeAdmission(fullText);

    return [
      this.buildEventRecord({
        sourceId,
        sourceName,
        sourceUrl: pageUrl,
        scrapedAt,
        index: 0,
        title: ogTitle,
        subtitle: ogDesc || `${sourceName} の公開イベントページ`,
        genre,
        prefecture,
        city: '',
        venueName: `${sourceName} 掲載会場`,
        address: prefecture,
        accessInfo: '詳細は元サイトをご確認ください',
        coordinates: prefInfo?.center ?? { lat: 35.6812, lng: 139.7671 },
        startDate: dates.startDate,
        endDate: dates.endDate,
        timeRange: '開催時間は元サイト参照',
        admissionText: isFree ? '入場無料' : '料金は元サイト参照',
        isFree,
        organizer: sourceName,
        summary: ogDesc || `${sourceName} より取得したイベントページです。`,
        highlights: [`指定URL（${sourceName}）のメタ情報より抽出`],
        imageUrl: ogImageUrl,
      }),
    ];
  }

  /**
   * HTML内のすべての <script type="application/ld+json"> から Schema.org Event を安全に抽出する。
   */
  private extractSchemaOrgEvents(
    doc: Document,
    pageUrl: string,
    sourceId: string,
    sourceName: string,
    todayIso: string,
    scrapedAt: string
  ): EventRecord[] {
    const rawObjects: Record<string, unknown>[] = [];
    const scripts = Array.from(doc.querySelectorAll('script[type="application/ld+json"]'));

    for (const script of scripts) {
      const jsonText = (script.textContent ?? '').trim();
      if (!jsonText) {
        continue;
      }
      try {
        const parsed = JSON.parse(jsonText) as unknown;
        this.collectEventJsonLdNodes(parsed, rawObjects);
      } catch {
        // 不正なJSON-LDブロックは無視して後続を処理する
      }
    }

    const records: EventRecord[] = [];
    for (let index = 0; index < rawObjects.length; index++) {
      if (records.length >= BrowserEventPageParser.MAX_ITEMS_PER_SOURCE) {
        break;
      }
      const node = rawObjects[index];
      const title = this.cleanText(String(node.name ?? ''), 120);
      if (!title) {
        continue;
      }

      const description = this.stripHtmlToText(String(node.description ?? ''));
      const startDate = this.normalizeIsoDate(String(node.startDate ?? ''), todayIso);
      const endDate = this.normalizeIsoDate(String(node.endDate ?? ''), startDate);
      const location = (node.location ?? {}) as Record<string, unknown>;
      const venueName = this.cleanText(String(location.name ?? ''), 90) || `${sourceName} 掲載会場`;
      const addressObj = (location.address ?? {}) as Record<string, unknown>;
      const region = this.cleanText(String(addressObj.addressRegion ?? ''), 20);
      const locality = this.cleanText(String(addressObj.addressLocality ?? ''), 40);
      const street = this.cleanText(String(addressObj.streetAddress ?? ''), 80);

      const addressText =
        typeof location.address === 'string'
          ? this.cleanText(location.address, 120)
          : [region, locality, street].filter(Boolean).join('');

      const prefecture =
        this.detectPrefecture(`${region} ${addressText} ${venueName} ${title}`) ?? '東京都';
      const prefInfo = geoLocationService.getPrefectureInfo(prefecture);

      const geo = location.geo as { latitude?: number | string; longitude?: number | string } | undefined;
      let coords: GeoCoordinates = prefInfo?.center ?? { lat: 35.6812, lng: 139.7671 };
      if (geo) {
        const lat = Number(geo.latitude);
        const lng = Number(geo.longitude);
        if (
          Number.isFinite(lat) &&
          Number.isFinite(lng) &&
          lat >= 20 &&
          lat <= 46 &&
          lng >= 122 &&
          lng <= 154
        ) {
          coords = { lat, lng };
        }
      }

      const rawUrl = typeof node.url === 'string' ? node.url : '';
      const eventUrl = this.sanitizeUrl(rawUrl, pageUrl) ?? pageUrl;
      const genre = this.classifyGenre(`${title} ${description}`, EventGenre.TRADITION);
      const isFree =
        node.isAccessibleForFree === true || this.detectFreeAdmission(`${title} ${description}`);

      const offers = node.offers as { price?: string | number } | undefined;
      let admissionText = isFree ? '入場無料' : '料金は公式サイト参照';
      if (offers && offers.price !== undefined && offers.price !== '') {
        const numericPrice = Number(offers.price);
        if (numericPrice === 0) {
          admissionText = '入場無料';
        } else if (Number.isFinite(numericPrice)) {
          admissionText = `${numericPrice.toLocaleString('ja-JP')}円〜`;
        }
      }

      const subtitle =
        description.length > 0
          ? this.cleanText(description.split(/[。！？]/)[0] || description, 90)
          : `${venueName}で開催される注目イベント`;
      const imageUrl = this.extractImageFromObject([node.image, node.thumbnailUrl], pageUrl);

      records.push(
        this.buildEventRecord({
          sourceId,
          sourceName,
          sourceUrl: eventUrl,
          scrapedAt,
          index,
          title,
          subtitle,
          genre,
          prefecture,
          city: locality,
          venueName,
          address: addressText || prefecture,
          accessInfo: 'アクセス詳細は元サイトの案内をご確認ください',
          coordinates: coords,
          startDate,
          endDate: endDate >= startDate ? endDate : startDate,
          timeRange: this.extractTimeRangeFromIso(
            String(node.startDate ?? ''),
            String(node.endDate ?? '')
          ),
          admissionText,
          isFree: isFree || admissionText === '入場無料',
          organizer:
            this.cleanText(
              String((node.organizer as { name?: string } | undefined)?.name ?? ''),
              60
            ) || sourceName,
          summary:
            this.cleanText(description, 320) || `${sourceName}よりブラウザ上で取得したイベント情報です。`,
          highlights: [
            `外部サイト（${sourceName}）より構造化データをブラウザ取得`,
            `会場: ${venueName}`,
            addressText ? `所在地: ${addressText}` : `開催エリア: ${prefecture}`,
          ],
          imageUrl,
        })
      );
    }

    return this.clearSharedPlaceholderImages(records);
  }

  /**
   * 汎用 RSS / Atom フィードからイベント項目をブラウザ上で抽出する。
   */
  private extractGenericFeedItems(
    xml: string,
    feedUrl: string,
    sourceId: string,
    sourceName: string,
    todayIso: string,
    scrapedAt: string
  ): EventRecord[] {
    const doc = this.createDomParser().parseFromString(xml, 'application/xml');
    const atomEntries = Array.from(doc.getElementsByTagName('entry'));
    const nodes =
      atomEntries.length > 0 ? atomEntries : Array.from(doc.getElementsByTagName('item'));
    const records: EventRecord[] = [];

    for (let index = 0; index < nodes.length; index++) {
      if (records.length >= BrowserEventPageParser.MAX_ITEMS_PER_SOURCE) {
        break;
      }
      const node = nodes[index];
      const title = this.cleanText(
        node.getElementsByTagName('title')[0]?.textContent ?? '',
        120
      );
      if (!title) {
        continue;
      }

      const linkEl = node.getElementsByTagName('link')[0];
      const linkAttr = linkEl?.getAttribute('href') ?? '';
      const linkText = (linkEl?.textContent ?? '').trim();
      const eventUrl = this.sanitizeUrl(linkAttr || linkText, feedUrl) ?? feedUrl;

      const rawDesc =
        node.getElementsByTagName('summary')[0]?.textContent ||
        node.getElementsByTagName('description')[0]?.textContent ||
        node.getElementsByTagName('content')[0]?.textContent ||
        '';
      const summary = this.stripHtmlToText(rawDesc);

      const pubDate =
        node.getElementsByTagName('published')[0]?.textContent ||
        node.getElementsByTagName('updated')[0]?.textContent ||
        node.getElementsByTagName('pubDate')[0]?.textContent ||
        '';

      const dates = this.parseDateRangeFromJapaneseText(
        `${title} ${summary}`,
        this.normalizeIsoDate(pubDate, todayIso)
      );
      const prefecture = this.detectPrefecture(`${title} ${summary}`) ?? '東京都';
      const prefInfo = geoLocationService.getPrefectureInfo(prefecture);
      const genre = this.classifyGenre(`${title} ${summary}`, EventGenre.TECH);
      const isFree = this.detectFreeAdmission(`${title} ${summary}`);
      const imageUrl = this.extractImageFromFeedEntry(node, rawDesc, feedUrl);

      records.push(
        this.buildEventRecord({
          sourceId,
          sourceName,
          sourceUrl: eventUrl,
          scrapedAt,
          index,
          title,
          subtitle: this.cleanText(summary, 90) || `${sourceName}フィード掲載イベント`,
          genre,
          prefecture,
          city: '',
          venueName: `${prefecture} 開催会場（元サイト参照）`,
          address: prefecture,
          accessInfo: '詳細は元サイトのページをご確認ください',
          coordinates: prefInfo?.center ?? { lat: 35.6812, lng: 139.7671 },
          startDate: dates.startDate,
          endDate: dates.endDate,
          timeRange: '開催時間は元サイト参照',
          admissionText: isFree ? '参加無料' : '料金は元サイト参照',
          isFree,
          organizer: sourceName,
          summary: this.cleanText(summary, 280) || `${sourceName}よりブラウザ取得した情報です。`,
          highlights: [`外部フィード（${sourceName}）よりブラウザ取得`],
          imageUrl,
        })
      );
    }

    return this.clearSharedPlaceholderImages(records);
  }

  private collectEventJsonLdNodes(value: unknown, target: Record<string, unknown>[]): void {
    if (!value) {
      return;
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        this.collectEventJsonLdNodes(item, target);
      }
      return;
    }
    if (typeof value !== 'object') {
      return;
    }

    const obj = value as Record<string, unknown>;
    const rawType = obj['@type'];
    const types = Array.isArray(rawType) ? rawType : [rawType];
    const isEventType = types.some((t) => typeof t === 'string' && /Event$/i.test(t));

    if (isEventType) {
      target.push(obj);
      return;
    }

    if (Array.isArray(obj['@graph'])) {
      this.collectEventJsonLdNodes(obj['@graph'], target);
    }
    if (Array.isArray(obj.itemListElement)) {
      for (const listItem of obj.itemListElement) {
        if (listItem && typeof listItem === 'object' && 'item' in listItem) {
          this.collectEventJsonLdNodes((listItem as { item?: unknown }).item, target);
        }
      }
    }
  }

  private buildEventRecord(input: {
    sourceId: string;
    sourceName: string;
    sourceUrl: string;
    scrapedAt: string;
    index: number;
    title: string;
    subtitle: string;
    genre: EventGenre;
    prefecture: string;
    city: string;
    venueName: string;
    address: string;
    accessInfo: string;
    coordinates: GeoCoordinates;
    startDate: string;
    endDate: string;
    timeRange: string;
    admissionText: string;
    isFree: boolean;
    organizer: string;
    summary: string;
    highlights: readonly string[];
    imageUrl?: string;
  }): EventRecord {
    const safeIdSuffix = this.createDeterministicHash(
      `${input.sourceId}:${input.title}:${input.startDate}`
    );
    return {
      id: `scraped-${input.sourceId}-${safeIdSuffix}`,
      accessionCode: `WEB-${String(input.index + 1).padStart(2, '0')}`,
      title: input.title,
      subtitle: input.subtitle,
      genre: input.genre,
      prefecture: input.prefecture,
      city: input.city,
      venueName: input.venueName,
      address: input.address,
      accessInfo: input.accessInfo,
      coordinates: input.coordinates,
      startDate: input.startDate,
      endDate: input.endDate,
      timeRange: input.timeRange,
      admissionText: input.admissionText,
      isFree: input.isFree,
      organizer: input.organizer,
      summary: input.summary,
      highlights: input.highlights,
      // 外部イベントに画像が無い場合は他イベントの画像を流用せず空文字を保持する
      imageUrl: input.imageUrl ?? '',
      featuredRank: 100 + input.index,
      isScraped: true,
      sourceId: input.sourceId,
      sourceName: input.sourceName,
      sourceUrl: input.sourceUrl,
      scrapedAt: input.scrapedAt,
    };
  }

  /**
   * 外部ページのイベント個別要素内から正当な画像URLのみを抽出する。
   * プレースホルダーや1x1データURIは除外し、画像が無い場合は空文字を返す。
   */
  private extractImageFromElement(container: Element, baseUrl: string): string {
    const images = Array.from(container.querySelectorAll('img'));
    for (const img of images) {
      const candidates = [
        img.getAttribute('data-src'),
        img.getAttribute('data-original'),
        img.getAttribute('data-lazy-src'),
        img.getAttribute('data-echo'),
        img.getAttribute('data-url'),
        img.getAttribute('data-image'),
        this.firstSrcFromSrcset(img.getAttribute('data-srcset') ?? ''),
        this.firstSrcFromSrcset(img.getAttribute('srcset') ?? ''),
        img.getAttribute('src'),
      ];
      for (const candidate of candidates) {
        const sanitized = this.sanitizeImageUrl(candidate ?? '', baseUrl);
        if (sanitized) {
          return sanitized;
        }
      }
    }

    const sources = Array.from(container.querySelectorAll('picture source[srcset], picture source[data-srcset]'));
    for (const source of sources) {
      const candidate =
        this.firstSrcFromSrcset(source.getAttribute('data-srcset') ?? '') ||
        this.firstSrcFromSrcset(source.getAttribute('srcset') ?? '');
      const sanitized = this.sanitizeImageUrl(candidate, baseUrl);
      if (sanitized) {
        return sanitized;
      }
    }

    return '';
  }

  /**
   * JSON-LD や埋め込みJSON（Next.js / Contentful 等）からイベント固有の画像URLを抽出する。
   */
  private extractImageFromObject(candidates: readonly unknown[], baseUrl: string): string {
    for (const candidate of candidates) {
      const extracted = this.resolveImageValue(candidate, baseUrl);
      if (extracted) {
        return extracted;
      }
    }
    return '';
  }

  private resolveImageValue(value: unknown, baseUrl: string): string {
    if (!value) {
      return '';
    }
    if (typeof value === 'string') {
      return this.sanitizeImageUrl(value, baseUrl);
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        const found = this.resolveImageValue(item, baseUrl);
        if (found) {
          return found;
        }
      }
      return '';
    }
    if (typeof value === 'object') {
      const obj = value as Record<string, unknown>;
      const directKeys = ['url', 'contentUrl', 'src', 'imageUrl', 'thumbnailUrl'];
      for (const key of directKeys) {
        if (typeof obj[key] === 'string') {
          const sanitized = this.sanitizeImageUrl(obj[key] as string, baseUrl);
          if (sanitized) {
            return sanitized;
          }
        }
      }
      // Contentful等のネスト構造（fields.file.url / file.url / fields.url）に対応
      const nestedKeys = ['fields', 'file', 'image', 'thumbnail'];
      for (const key of nestedKeys) {
        if (obj[key] && typeof obj[key] === 'object') {
          const found = this.resolveImageValue(obj[key], baseUrl);
          if (found) {
            return found;
          }
        }
      }
    }
    return '';
  }

  /**
   * RSS / Atom エントリ内のメディア要素または本文HTMLからイベント固有の画像URLを抽出する。
   */
  private extractImageFromFeedEntry(entry: Element, rawSummaryHtml: string, baseUrl: string): string {
    const mediaTags = ['media:thumbnail', 'media:content', 'enclosure'];
    for (const tag of mediaTags) {
      const elements = Array.from(entry.getElementsByTagName(tag));
      for (const el of elements) {
        const mimeType = (el.getAttribute('type') ?? '').toLowerCase();
        if (tag === 'enclosure' && mimeType && !mimeType.startsWith('image/')) {
          continue;
        }
        const url = el.getAttribute('url') ?? el.getAttribute('href') ?? '';
        const sanitized = this.sanitizeImageUrl(url, baseUrl);
        if (sanitized) {
          return sanitized;
        }
      }
    }

    if (rawSummaryHtml && /<img\b/i.test(rawSummaryHtml)) {
      const htmlDoc = this.createDomParser().parseFromString(rawSummaryHtml, 'text/html');
      const fromHtml = this.extractImageFromElement(htmlDoc.body, baseUrl);
      if (fromHtml) {
        return fromHtml;
      }
    }

    return '';
  }

  private firstSrcFromSrcset(srcset: string): string {
    const trimmed = srcset.trim();
    if (!trimmed) {
      return '';
    }
    const firstPart = trimmed.split(',')[0]?.trim() ?? '';
    return firstPart.split(/\s+/)[0] ?? '';
  }

  /**
   * 外部サイト側の共通ロゴや「NO IMAGE」代替画像が複数イベントへ重複割当されている場合、
   * 誤って他イベントや共通ダミー画像を表示しないよう空文字へ正規化する。
   */
  private clearSharedPlaceholderImages(records: EventRecord[]): EventRecord[] {
    if (records.length < 2) {
      return records;
    }
    const imageFrequency = new Map<string, number>();
    for (const record of records) {
      if (record.imageUrl) {
        imageFrequency.set(record.imageUrl, (imageFrequency.get(record.imageUrl) ?? 0) + 1);
      }
    }
    return records.map((record) => {
      if (record.imageUrl && (imageFrequency.get(record.imageUrl) ?? 0) >= 2) {
        return { ...record, imageUrl: '' };
      }
      return record;
    });
  }

  /**
   * 画像URLが安全な http/https であり、明らかなプレースホルダー・ダミー画像でないことを検証する。
   */
  public sanitizeImageUrl(rawUrl: string, baseUrl: string): string {
    const trimmed = rawUrl.trim();
    if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('javascript:')) {
      return '';
    }
    const safeUrl = this.sanitizeUrl(trimmed, baseUrl);
    if (!safeUrl) {
      return '';
    }
    try {
      const parsed = new URL(safeUrl);
      const pathAndQuery = `${parsed.pathname}${parsed.search}`.toLowerCase();
      if (
        /no[-_]?img|no[-_]?image|no[-_]?photo|not[-_]?found|dummy|spacer|blank\.|1x1|transparent|placeholder|loading|favicon|\.svg(\?|$)/i.test(
          pathAndQuery
        )
      ) {
        return '';
      }
      return safeUrl;
    } catch {
      return '';
    }
  }

  /**
   * テキスト内の都道府県名または主要都市名から日本の47都道府県を判定する。
   */
  public detectPrefecture(text: string): string | null {
    if (!text) {
      return null;
    }

    for (const pref of GeoLocationService.PREFECTURES) {
      if (text.includes(pref.name)) {
        return pref.name;
      }
    }

    for (const pref of GeoLocationService.PREFECTURES) {
      const shortName = pref.name.replace(/[都府県]$/, '');
      if (shortName.length >= 2 && text.includes(shortName)) {
        return pref.name;
      }
    }

    for (const hint of CITY_TO_PREFECTURE_HINTS) {
      if (text.includes(hint.keyword)) {
        return hint.prefecture;
      }
    }

    return null;
  }

  /**
   * イベント名・説明文から適切な EventGenre を自動分類する。
   */
  public classifyGenre(text: string, fallbackGenre: EventGenre): EventGenre {
    const lower = text.toLowerCase();

    if (/美術館|展覧会|美術展|アート|絵画|写真展|ギャラリー|現代美術|彫刻|工芸|museum|exhibition|art/i.test(lower)) {
      return EventGenre.ART;
    }
    if (/コンサート|ライブ|音楽|オーケストラ|ジャズ|演奏|フェス|交響曲|ピアノ|music|live|concert/i.test(lower)) {
      return EventGenre.MUSIC;
    }
    if (/グルメ|マルシェ|食フェス|ワイン|日本酒|ビール|スイーツ|ラーメン|キッチンカー|朝市|市場|フード|cafe/i.test(lower)) {
      return EventGenre.GOURMET;
    }
    if (/祭り|まつり|イルミネーション|ライトアップ|花火|神社|寺院|盆踊り|伝統|茶会|和太鼓|紅葉|桜/i.test(lower)) {
      return EventGenre.TRADITION;
    }
    if (/it|エンジニア|プログラミング|ai|デザイン|勉強会|ハッカソン|テック|カンファレンス|lt会|開発|ros|web|tech|workshop/i.test(lower)) {
      return EventGenre.TECH;
    }
    if (/アウトドア|キャンプ|ハイキング|登山|自然|公園|散策|動物|植物園|ウォーク|サイクリング/i.test(lower)) {
      return EventGenre.OUTDOOR;
    }

    return fallbackGenre;
  }

  /**
   * 外部リンクURLが安全な http/https のみであることを検証し、相対パスを絶対URLへ変換する。
   */
  public sanitizeUrl(rawUrl: string, baseUrl: string): string | null {
    const trimmed = rawUrl.trim();
    if (!trimmed) {
      return null;
    }
    try {
      const resolved = new URL(trimmed, baseUrl);
      if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
        return resolved.toString();
      }
      return null;
    } catch {
      return null;
    }
  }

  private detectFreeAdmission(text: string): boolean {
    return /入場無料|参加無料|観覧無料|無料開催|無料開放|free/i.test(text) && !/有料のみ/.test(text);
  }

  private normalizeIsoDate(rawDate: string, fallbackIso: string): string {
    const trimmed = rawDate.trim();
    if (!trimmed) {
      return fallbackIso;
    }

    const isoMatch = trimmed.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (isoMatch) {
      return this.formatIsoParts(isoMatch[1], isoMatch[2], isoMatch[3]);
    }

    const jpMatch = trimmed.match(/(\d{4})年\s*(\d{1,2})月\s*(\d{1,2})日/);
    if (jpMatch) {
      return this.formatIsoParts(jpMatch[1], jpMatch[2], jpMatch[3]);
    }

    const parsedDate = new Date(trimmed);
    if (!Number.isNaN(parsedDate.getTime())) {
      return DateHelper.getTodayIso(parsedDate);
    }

    return fallbackIso;
  }

  private parseDateRangeFromJapaneseText(
    text: string,
    fallbackIso: string
  ): { readonly startDate: string; readonly endDate: string } {
    const fullMatches = [...text.matchAll(/(\d{4})\s*[年/-]\s*(\d{1,2})\s*[月/-]\s*(\d{1,2})/g)];
    if (fullMatches.length >= 2) {
      const start = this.formatIsoParts(fullMatches[0][1], fullMatches[0][2], fullMatches[0][3]);
      const end = this.formatIsoParts(fullMatches[1][1], fullMatches[1][2], fullMatches[1][3]);
      return { startDate: start, endDate: end >= start ? end : start };
    }
    if (fullMatches.length === 1) {
      const year = fullMatches[0][1];
      const start = this.formatIsoParts(year, fullMatches[0][2], fullMatches[0][3]);
      const afterStart = text.slice((fullMatches[0].index ?? 0) + fullMatches[0][0].length);
      const shortEnd = afterStart.match(/[～〜\-~]\s*(\d{1,2})\s*[月/]\s*(\d{1,2})/);
      if (shortEnd) {
        const end = this.formatIsoParts(year, shortEnd[1], shortEnd[2]);
        return { startDate: start, endDate: end >= start ? end : start };
      }
      return { startDate: start, endDate: start };
    }
    return { startDate: fallbackIso, endDate: fallbackIso };
  }

  private extractTimeRangeFromIso(rawStart: string, rawEnd: string): string {
    const startMatch = rawStart.match(/T(\d{2}:\d{2})/);
    const endMatch = rawEnd.match(/T(\d{2}:\d{2})/);
    if (startMatch && endMatch) {
      return `${startMatch[1]} - ${endMatch[1]}`;
    }
    if (startMatch) {
      return `${startMatch[1]} 開始`;
    }
    return '開催時間は公式サイト参照';
  }

  private formatIsoParts(year: string, month: string, day: string): string {
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  private stripHtmlToText(rawHtml: string): string {
    if (!rawHtml) {
      return '';
    }
    const doc = this.createDomParser().parseFromString(rawHtml, 'text/html');
    return this.cleanText(doc.body.textContent ?? '', 600);
  }

  private cleanText(raw: string, maxLength: number): string {
    const collapsed = raw.replace(/\s+/g, ' ').trim();
    if (collapsed.length <= maxLength) {
      return collapsed;
    }
    return `${collapsed.slice(0, maxLength - 1)}…`;
  }

  private createDeterministicHash(input: string): string {
    let hash = 2166136261;
    for (let i = 0; i < input.length; i++) {
      hash ^= input.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
  }
}
