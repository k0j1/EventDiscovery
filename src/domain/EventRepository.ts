import { DateHelper } from './DateHelper';
import { EventItem } from './EventItem';
import { EventGenre, EventRecord } from './types';

// GitHub Pages 等のサブパス環境でもローカル画像が正しく参照されるよう BASE_URL を結合する
const assetBaseUrl = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
const resolveLocalAssetUrl = (relativePath: string): string =>
  `${assetBaseUrl}${relativePath.replace(/^\/+/, '')}`;

// Phase 1 で生成した高精細エディトリアル写真アセット（外部URLへの依存を完全排除）
export const EDITORIAL_MEDIA = {
  hero: resolveLocalAssetUrl('src/assets/images/hero_event_lantern_1795735674271.jpg'),
  [EventGenre.ART]: resolveLocalAssetUrl('src/assets/images/genre_art_exhibition_1795735675492.jpg'),
  [EventGenre.MUSIC]: resolveLocalAssetUrl('src/assets/images/genre_music_concert_1795735675654.jpg'),
  [EventGenre.GOURMET]: resolveLocalAssetUrl('src/assets/images/genre_gourmet_marche_1795735677646.jpg'),
  [EventGenre.TRADITION]: resolveLocalAssetUrl('src/assets/images/genre_tradition_festival_1795735678875.jpg'),
  [EventGenre.TECH]: resolveLocalAssetUrl('src/assets/images/genre_tech_outdoor_1795735679396.jpg'),
  [EventGenre.OUTDOOR]: resolveLocalAssetUrl('src/assets/images/genre_tech_outdoor_1795735679396.jpg'),
} as const;

/**
 * 全国のイベントデータを提供するリポジトリクラス（OOP設計）。
 * ユーザーの現在日付を基準に動的に「本日開催」「明日」「今週末」の開催日程を構築し、
 * 北海道から沖縄まで全国各地の多彩な催しを提供する。
 */
export class EventRepository {
  private readonly items: readonly EventItem[];
  private readonly todayIso: string;

  constructor(baseDate: Date = new Date()) {
    this.todayIso = DateHelper.getTodayIso(baseDate);
    this.items = this.buildCatalog(baseDate).map((record) => new EventItem(record));
  }

  public getTodayIso(): string {
    return this.todayIso;
  }

  public getAllEvents(): readonly EventItem[] {
    return this.items;
  }

  public findById(eventId: string): EventItem | undefined {
    return this.items.find((item) => item.id === eventId);
  }

  /**
   * 基準日付に連動した全国イベント一覧を構築する。
   */
  private buildCatalog(baseDate: Date): readonly EventRecord[] {
    const d = (offset: number): string => DateHelper.getOffsetIsoDate(offset, baseDate);

    return [
      {
        id: 'evt-tokyo-light-arch',
        accessionCode: 'EV-2026-01',
        title: '光と建築の夜間特別公開 — 和紙と陰翳の回廊',
        subtitle: '伝統木造建築と現代照明が織りなす静謐な夜の鑑賞体験',
        genre: EventGenre.ART,
        prefecture: '東京都',
        city: '港区',
        venueName: '青山文化パビリオン・中庭特設会場',
        address: '東京都港区南青山5丁目エリア',
        accessInfo: '地下鉄 表参道駅より徒歩6分',
        coordinates: { lat: 35.6646, lng: 139.7124 },
        startDate: d(-3),
        endDate: d(10),
        timeRange: '17:00 〜 21:00',
        admissionText: '一般 1,200円（学生無料）',
        isFree: false,
        organizer: '東京建築文化実行委員会',
        summary:
          '国内の若手建築家と和紙職人が協働し、夕暮れから夜にかけて光と水盤の反射を味わう体験型インスタレーション。会期中は毎晩19時より音響演出も実施します。',
        highlights: ['手漉き和紙による提灯回廊', '19:00より生演奏アンビエント演出', '当日券あり・最終入場20:30'],
        imageUrl: EDITORIAL_MEDIA.hero,
        featuredRank: 1,
      },
      {
        id: 'evt-kyoto-autumn-shrine',
        accessionCode: 'EV-2026-02',
        title: '古都の宵あかり — 庭園夜間拝観と雅楽奉納',
        subtitle: '石畳と紅葉を照らす行灯のもとで味わう伝統芸能の夕べ',
        genre: EventGenre.TRADITION,
        prefecture: '京都府',
        city: '左京区',
        venueName: '東山歴史庭園・特設能舞台',
        address: '京都府京都市左京区鹿ケ谷エリア',
        accessInfo: '市バス 東天王町停留所より徒歩5分',
        coordinates: { lat: 35.0165, lng: 135.7928 },
        startDate: d(-5),
        endDate: d(7),
        timeRange: '17:30 〜 20:30',
        admissionText: '拝観料 800円',
        isFree: false,
        organizer: '京都伝統文化保存会',
        summary:
          '歴史ある石畳と庭園を柔らかな行灯の明かりで照らし出す夜間特別公開。境内では雅楽と神楽の奉納演奏が行われ、季節の和菓子と抹茶席も設けられます。',
        highlights: ['庭園全域ライトアップ', '18:30・19:30 雅楽奉納演奏', '境内で限定抹茶席を実施'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.TRADITION],
        featuredRank: 2,
      },
      {
        id: 'evt-osaka-craft-marche',
        accessionCode: 'EV-2026-03',
        title: '中之島 季節の器と焙煎珈琲マルシェ',
        subtitle: '関西各地の陶芸工房と自家焙煎ロースター約45組が集う水辺の市',
        genre: EventGenre.GOURMET,
        prefecture: '大阪府',
        city: '北区',
        venueName: '中之島 水辺プロムナード広場',
        address: '大阪府大阪市北区中之島1丁目エリア',
        accessInfo: '京阪・地下鉄 淀屋橋駅より徒歩4分',
        coordinates: { lat: 34.6929, lng: 135.5042 },
        startDate: d(0),
        endDate: d(2),
        timeRange: '10:00 〜 16:30',
        admissionText: '入場無料',
        isFree: true,
        organizer: '中之島クラフト市事務局',
        summary:
          '信楽・丹波・備前の窯元による普段使いの器と、シングルオリジンのハンドドリップ珈琲、旬の焼き菓子や産直野菜が水辺の並木道に並びます。',
        highlights: ['45店舗のクラフト・珈琲ブース', '飲み比べチケット当日販売', '雨天決行（小雨対応テント設置）'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.GOURMET],
        featuredRank: 3,
      },
      {
        id: 'evt-sapporo-chamber-jazz',
        accessionCode: 'EV-2026-04',
        title: '北の響き — 木造室内楽ホール 夕暮れコンサート',
        subtitle: '道産エゾマツの豊かな残響で聴くピアノ五重奏と北欧室内楽',
        genre: EventGenre.MUSIC,
        prefecture: '北海道',
        city: '中央区',
        venueName: '札幌アコースティック・チェンバーホール',
        address: '北海道札幌市中央区大通西エリア',
        accessInfo: '地下鉄 大通駅 1番出口より徒歩5分',
        coordinates: { lat: 43.0604, lng: 141.3489 },
        startDate: d(0),
        endDate: d(0),
        timeRange: '18:30 〜 20:30',
        admissionText: '全席自由 3,500円',
        isFree: false,
        organizer: '北海道室内楽プロジェクト',
        summary:
          '音響設計にこだわった木質ホールで開催する1日限りの室内楽公演。クラシックの名曲から現代北欧アレンジまで、間近な距離感で生演奏を堪能できます。',
        highlights: ['開場17:45・ウェルカムドリンク付き', '演奏家による曲目解説トーク', '当日窓口にて残席販売あり'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.MUSIC],
        featuredRank: 4,
      },
      {
        id: 'evt-kanazawa-ceramic-modern',
        accessionCode: 'EV-2026-05',
        title: '現代工芸の輪郭 — 土・光・建築をめぐる企画展',
        subtitle: '北陸の気鋭作家18名による大型陶造形と空間展示',
        genre: EventGenre.ART,
        prefecture: '石川県',
        city: '金沢市',
        venueName: '金沢クリエイティブ・アートギャラリー',
        address: '石川県金沢市広坂1丁目エリア',
        accessInfo: '金沢駅より周遊バスで約15分',
        coordinates: { lat: 36.5608, lng: 136.6582 },
        startDate: d(-10),
        endDate: d(14),
        timeRange: '10:00 〜 18:00',
        admissionText: '一般 900円（高校生以下無料）',
        isFree: false,
        organizer: '北陸現代工芸アソシエーション',
        summary:
          '自然光が差し込むコンクリートと檜のギャラリー空間に、九谷や珠洲の系譜を現代的に再解釈した造形作品を展示。学芸員によるギャラリートークを毎日開催します。',
        highlights: ['自然光が移ろう常設・企画展示', '14:00より学芸員ギャラリートーク', '図録・限定工芸ショップ併設'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.ART],
        featuredRank: 5,
      },
      {
        id: 'evt-fukuoka-design-pavilion',
        accessionCode: 'EV-2026-06',
        title: '九州デザイン＆プロダクトオープンラボ',
        subtitle: '木工・デジタルファブリケーション・地域素材の展示と体験会',
        genre: EventGenre.TECH,
        prefecture: '福岡県',
        city: '中央区',
        venueName: '天神パークサイド・ガラスパビリオン',
        address: '福岡県福岡市中央区天神1丁目エリア',
        accessInfo: '地下鉄 天神駅より徒歩5分',
        coordinates: { lat: 33.5914, lng: 130.4017 },
        startDate: d(-1),
        endDate: d(3),
        timeRange: '11:00 〜 19:00',
        admissionText: '入場無料（一部体験は材料費実費）',
        isFree: true,
        organizer: '福岡デザインネットワーク',
        summary:
          '九州各地のデザイナーやエンジニアが開発するプロダクトの試作品を実際に触って体験できるオープン展示。レーザー加工や木製スツール製作のワークショップも開催中です。',
        highlights: ['最新プロトタイプ30点のハンズオン展示', '当日参加可能な木工ワークショップ', '16:00よりデザイナー登壇セッション'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.TECH],
        featuredRank: 6,
      },
      {
        id: 'evt-yokohama-harbor-jazz',
        accessionCode: 'EV-2026-07',
        title: 'みなとみらい 弦楽とジャズのクロスオーバーライブ',
        subtitle: '海辺のホールで楽しむアコースティックトリオ特別公演',
        genre: EventGenre.MUSIC,
        prefecture: '神奈川県',
        city: '横浜市西区',
        venueName: '横浜ベイサイド音楽堂',
        address: '神奈川県横浜市西区みなとみらい2丁目エリア',
        accessInfo: 'みなとみらい駅より徒歩3分',
        coordinates: { lat: 35.4567, lng: 139.6326 },
        startDate: d(0),
        endDate: d(1),
        timeRange: '17:00 〜 19:30',
        admissionText: '一般 4,200円',
        isFree: false,
        organizer: '横浜サウンドプロジェクト',
        summary:
          'ジャズピアノと弦楽四重奏が共演する横浜ならではのクロスオーバーコンサート。夕景から夜景へ移ろう港町の空気とともに上質なアコースティック音楽を届けます。',
        highlights: ['2部構成・休憩時間にホワイエ開放', '地元ブリュワリーのクラフト飲料提供', '小学生以上入場可'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.MUSIC],
        featuredRank: 7,
      },
      {
        id: 'evt-nagoya-morning-market',
        accessionCode: 'EV-2026-08',
        title: '久屋大通 ファーマーズ＆ベーカリー朝市',
        subtitle: '東海3県の生産者が直送する旬野菜と天然酵母パンの祭典',
        genre: EventGenre.GOURMET,
        prefecture: '愛知県',
        city: '名古屋市中区',
        venueName: '久屋大通パーク 並木テラス',
        address: '愛知県名古屋市中区丸の内3丁目エリア',
        accessInfo: '地下鉄 久屋大通駅より徒歩2分',
        coordinates: { lat: 35.1743, lng: 136.9083 },
        startDate: d(0),
        endDate: d(0),
        timeRange: '09:00 〜 15:00',
        admissionText: '入場無料',
        isFree: true,
        organizer: '東海ローカルフード協議会',
        summary:
          '愛知・岐阜・三重の有機農家や人気ベーカリー32店舗が集結。焼きたてパンと地元野菜のスープを木陰のベンチで味わえる週末・平日連動マーケットです。',
        highlights: ['焼きたてパンの数量限定セット', '生産者との試食・レシピ相談コーナー', 'マイバッグ持参で珈琲割引'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.GOURMET],
        featuredRank: 8,
      },
      {
        id: 'evt-sendai-zelkova-walk',
        accessionCode: 'EV-2026-09',
        title: '杜の都 けやき並木オープンエア・クラフト＆音楽祭',
        subtitle: '東北の手仕事とアコースティック演奏が響く公園フェスティバル',
        genre: EventGenre.OUTDOOR,
        prefecture: '宮城県',
        city: '仙台市青葉区',
        venueName: '定禅寺・西公園グリーンテラス',
        address: '宮城県仙台市青葉区桜ケ岡公園エリア',
        accessInfo: '地下鉄 大町西公園駅より徒歩3分',
        coordinates: { lat: 38.2608, lng: 140.8632 },
        startDate: d(0),
        endDate: d(2),
        timeRange: '10:30 〜 17:00',
        admissionText: '入場無料',
        isFree: true,
        organizer: '仙台クラフトカルチャー実行委員会',
        summary:
          '東北6県の木工・染織・漆器作家が集い、公園の芝生広場で実演販売と野外ミニライブを開催。親子で参加できる葉っぱの版画づくりコーナーも好評です。',
        highlights: ['東北6県のクラフト作家38組が出展', '芝生ステージでの無料生演奏', 'キッズ向け自然素材ワークショップ'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.OUTDOOR],
        featuredRank: 9,
      },
      {
        id: 'evt-hiroshima-peace-art',
        accessionCode: 'EV-2026-10',
        title: '瀬戸内写真と建築アーカイブ展 2026',
        subtitle: '海と島々の風景を記録した大型プリントと模型の特別展示',
        genre: EventGenre.ART,
        prefecture: '広島県',
        city: '広島市中区',
        venueName: '広島リバーサイド現代美術館アネックス',
        address: '広島県広島市中区基町エリア',
        accessInfo: 'アストラムライン 県庁前駅より徒歩5分',
        coordinates: { lat: 34.3977, lng: 132.4567 },
        startDate: d(-4),
        endDate: d(12),
        timeRange: '10:00 〜 17:30',
        admissionText: '一般 700円（大学生以下無料）',
        isFree: false,
        organizer: '瀬戸内文化アーカイブ財団',
        summary:
          '瀬戸内海沿岸の近代建築と島嶼部の暮らしを中判フィルムで捉えた写真作品約80点と建築模型を公開。週末には写真家によるポートフォリオレビューも実施します。',
        highlights: ['銀塩大型プリント80点を初公開', '建築模型の精密断面展示', '音声ガイド無料貸出'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.ART],
        featuredRank: 10,
      },
      {
        id: 'evt-kobe-night-marche',
        accessionCode: 'EV-2026-11',
        title: '神戸旧居留地 ワインとチーズのトワイライトマルシェ',
        subtitle: '歴史的石造建築の前で楽しむ兵庫テロワールと洋菓子',
        genre: EventGenre.GOURMET,
        prefecture: '兵庫県',
        city: '神戸市中央区',
        venueName: '旧居留地 ストーンプラザ特設会場',
        address: '兵庫県神戸市中央区明石町エリア',
        accessInfo: 'JR・阪神 元町駅より徒歩5分',
        coordinates: { lat: 34.6881, lng: 135.1912 },
        startDate: d(0),
        endDate: d(1),
        timeRange: '15:00 〜 20:30',
        admissionText: '入場無料（飲食チケット制）',
        isFree: true,
        organizer: '神戸旧居留地まちづくり協議会',
        summary:
          '兵庫県産ぶどうのクラフトワイン、六甲山麓の熟成チーズ、老舗ベーカリーのバゲットが揃う夕暮れからの大人向けマルシェ。アコーディオン生演奏が街並みを彩ります。',
        highlights: ['グラスワイン1杯から楽しめるテイスティング', 'ノンアルコール季節果実ドリンク完備', '雨天時は隣接アーケードで開催'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.GOURMET],
        featuredRank: 11,
      },
      {
        id: 'evt-naha-ryukyu-night',
        accessionCode: 'EV-2026-12',
        title: '首里の夜風 — 琉球古典音楽と紅型ライトアップ',
        subtitle: '石畳と琉球石灰岩の壁面を彩る伝統染織と三線の響き',
        genre: EventGenre.TRADITION,
        prefecture: '沖縄県',
        city: '那覇市',
        venueName: 'おもろまち・首里文化交流庭園',
        address: '沖縄県那覇市首里当蔵町エリア',
        accessInfo: 'ゆいレール 首里駅より徒歩12分',
        coordinates: { lat: 26.217, lng: 127.7195 },
        startDate: d(-2),
        endDate: d(5),
        timeRange: '18:00 〜 21:00',
        admissionText: '入場無料',
        isFree: true,
        organizer: '沖縄伝統芸能振興会',
        summary:
          '伝統的な琉球古典音楽・三線演奏と、紅型文様のプロジェクションおよび提灯灯りを組み合わせた夜間文化イベント。泡盛古酒と琉球菓子の試飲・販売も実施しています。',
        highlights: ['19:00・20:00 琉球舞踊・三線ライブ', '紅型染め体験コーナー（当日受付）', '入場無料でどなたでも観覧可能'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.TRADITION],
        featuredRank: 12,
      },
      {
        id: 'evt-tokyo-civic-tech',
        accessionCode: 'EV-2026-13',
        title: '都市と暮らしのオープンデザイン・シンポジウム',
        subtitle: '建築・モビリティ・地域データの実践者が語る公開フォーラム',
        genre: EventGenre.TECH,
        prefecture: '東京都',
        city: '千代田区',
        venueName: '丸の内デザインフォーラム・ガラスホール',
        address: '東京都千代田区丸の内2丁目エリア',
        accessInfo: 'JR 東京駅 丸の内南口より徒歩4分',
        coordinates: { lat: 35.6795, lng: 139.7634 },
        startDate: d(0),
        endDate: d(0),
        timeRange: '13:00 〜 18:30',
        admissionText: '参加無料（当日先着受付）',
        isFree: true,
        organizer: '東京シビックデザイン機構',
        summary:
          '公共交通、歩行者空間、オープンデータ活用をテーマに全国の実践者が事例を共有する公開カンファレンス。ホワイエでは都市模型とインタラクティブ地図の展示も行われます。',
        highlights: ['全4セッション・入退場自由', '都市計画アーカイブ模型の一般公開', '登壇者とのネットワーキング時間あり'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.TECH],
        featuredRank: 13,
      },
      {
        id: 'evt-kamakura-temple-sound',
        accessionCode: 'EV-2026-14',
        title: '鎌倉 谷戸の古建築と秋の静寂サウンドウォーク',
        subtitle: '歴史的庭園を巡りながら自然音と邦楽を聴く少人数ツアー',
        genre: EventGenre.OUTDOOR,
        prefecture: '神奈川県',
        city: '鎌倉市',
        venueName: '北鎌倉 歴史庭園・木造茶寮',
        address: '神奈川県鎌倉市山ノ内エリア',
        accessInfo: 'JR 北鎌倉駅より徒歩7分',
        coordinates: { lat: 35.3372, lng: 139.5453 },
        startDate: d(0),
        endDate: d(3),
        timeRange: '10:00 〜 16:00',
        admissionText: '参加費 1,500円（お茶菓子付き）',
        isFree: false,
        organizer: '鎌倉サウンドスケープ研究会',
        summary:
          '谷戸の自然環境と古建築の静けさに耳を澄ますガイド付き散策プログラム。終点の茶寮では尺八と箏のミニ演奏を聴きながら季節の煎茶を楽しめます。',
        highlights: ['1日3回ガイド出発（10:30 / 13:00 / 14:30）', '茶寮での和菓子・煎茶提供', '歩きやすい靴での参加を推奨'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.OUTDOOR],
        featuredRank: 14,
      },
      {
        id: 'evt-nagano-botanical-craft',
        accessionCode: 'EV-2026-15',
        title: '信州・森のクラフト＆薪火焙煎フェス',
        subtitle: '高原の木漏れ日の中で出会う白樺細工と地元リンゴの焼き菓子',
        genre: EventGenre.OUTDOOR,
        prefecture: '長野県',
        city: '松本市',
        venueName: '松本あがたの森 パークテラス',
        address: '長野県松本市県3丁目エリア',
        accessInfo: 'JR 松本駅より徒歩15分',
        coordinates: { lat: 36.2335, lng: 137.9822 },
        startDate: d(0),
        endDate: d(2),
        timeRange: '10:00 〜 16:00',
        admissionText: '入場無料',
        isFree: true,
        organizer: '信州クラフトフェスタ実行委員会',
        summary:
          '歴史あるヒマラヤ杉並木のもとで、松本民芸の精神を受け継ぐ木工・ガラス作家と地元農園が出店。薪火で淹れるスペシャリティコーヒーや焼きリンゴも味わえます。',
        highlights: ['木工・ガラス・布作家30組の出展', '信州産リンゴの窯焼きパイ実演', 'ペット同伴可能エリアあり'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.GOURMET],
        featuredRank: 15,
      },
      {
        id: 'evt-nara-lantern-evening',
        accessionCode: 'EV-2026-16',
        title: 'ならまち 古民家ギャラリー巡りと和蝋燭の夜',
        subtitle: '格子戸の町家15軒を巡る夜間アート公開と職人実演',
        genre: EventGenre.TRADITION,
        prefecture: '奈良県',
        city: '奈良市',
        venueName: 'ならまち格子之家周辺エリア',
        address: '奈良県奈良市元興寺町エリア',
        accessInfo: '近鉄奈良駅より徒歩12分',
        coordinates: { lat: 34.6778, lng: 135.8315 },
        startDate: d(0),
        endDate: d(4),
        timeRange: '16:00 〜 20:00',
        admissionText: '散策無料（一部施設は入館料別途）',
        isFree: true,
        organizer: 'ならまち文化回廊プロジェクト',
        summary:
          '江戸末期から明治期の町家が連なるならまち一帯で、和蝋燭の柔らかな灯りを軒先に灯し、現代美術や漆芸の小品展を同時開催する回遊型イベントです。',
        highlights: ['15軒の町家ギャラリーを自由回遊', '和蝋燭絵付けの当日ワークショップ', '案内マップを各拠点で無料配布'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.TRADITION],
        featuredRank: 16,
      },
      {
        id: 'evt-takamatsu-island-music',
        accessionCode: 'EV-2026-17',
        title: '高松サンポート 海辺のクラシック＆チェロ無伴奏夜会',
        subtitle: '瀬戸内の夕陽を望むホールで聴く無伴奏チェロ組曲全曲演奏',
        genre: EventGenre.MUSIC,
        prefecture: '香川県',
        city: '高松市',
        venueName: '高松ハーバー・アートホール',
        address: '香川県高松市サンポートエリア',
        accessInfo: 'JR 高松駅より徒歩3分',
        coordinates: { lat: 34.3526, lng: 134.0468 },
        startDate: d(1),
        endDate: d(2),
        timeRange: '17:30 〜 19:45',
        admissionText: '一般 3,000円（学生 1,500円）',
        isFree: false,
        organizer: '讃岐音楽芸術協会',
        summary:
          '瀬戸内海を一望するガラスホワイエを持つ音楽ホールでの特別演奏会。国際コンクール入賞チェリストによる繊細で力強い無伴奏プログラムをお届けします。',
        highlights: ['開演前に海辺テラスでのプレトーク', '当日券は16:30より会場窓口で販売', '高松駅直結でアクセス良好'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.MUSIC],
        featuredRank: 17,
      },
      {
        id: 'evt-saitama-bonsai-design',
        accessionCode: 'EV-2026-18',
        title: '大宮 盆栽と現代建築空間の対話展',
        subtitle: '樹齢100年を超える名木とミニマル建築が共鳴する特別企画',
        genre: EventGenre.ART,
        prefecture: '埼玉県',
        city: 'さいたま市北区',
        venueName: '大宮ボタニカル＆アートパビリオン',
        address: '埼玉県さいたま市北区土呂町エリア',
        accessInfo: 'JR 宇都宮線 土呂駅より徒歩5分',
        coordinates: { lat: 35.9317, lng: 139.6324 },
        startDate: d(1),
        endDate: d(6),
        timeRange: '09:30 〜 16:30',
        admissionText: '一般 500円',
        isFree: false,
        organizer: '埼玉伝統園芸文化振興会',
        summary:
          '国内外から注目を集める盆栽文化を、現代建築の展示什器と自然光の演出で再発見する企画展。週末には初心者向けのミニ盆栽仕立て体験会も開催します。',
        highlights: ['名品盆栽25鉢の空間インスタレーション', '職人による手入れ実演解説', '庭園カフェで季節の和紅茶を提供'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.ART],
        featuredRank: 18,
      },
      {
        id: 'evt-nagasaki-lantern-music',
        accessionCode: 'EV-2026-19',
        title: '長崎 出島・異国情緒と弦楽ナイトマーケット',
        subtitle: '石畳の史跡空間で味わうご当地グルメと夜間室内楽',
        genre: EventGenre.GOURMET,
        prefecture: '長崎県',
        city: '長崎市',
        venueName: '出島ウォーターフロント広場',
        address: '長崎県長崎市出島町エリア',
        accessInfo: '路面電車 出島電停より徒歩2分',
        coordinates: { lat: 32.7435, lng: 129.8732 },
        startDate: d(1),
        endDate: d(3),
        timeRange: '16:00 〜 21:00',
        admissionText: '入場無料',
        isFree: true,
        organizer: '長崎ナイトカルチャー推進協議会',
        summary:
          '歴史的建築がライトアップされる海辺の広場で、長崎県産の海産物タパスやクラフトビール、波佐見焼の器市と弦楽アンサンブルを同時に楽しめます。',
        highlights: ['波佐見焼の限定マルシェ併設', '18:00・19:30 海辺のアコースティック演奏', '路面電車電停から徒歩2分'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.GOURMET],
        featuredRank: 19,
      },
      {
        id: 'evt-chiba-seaside-tech',
        accessionCode: 'EV-2026-20',
        title: '幕張ベイ・サステナブルモビリティ＆防災テック体験会',
        subtitle: '次世代電動モビリティ試乗と屋外エネルギー展示フェア',
        genre: EventGenre.TECH,
        prefecture: '千葉県',
        city: '千葉市美浜区',
        venueName: '海浜幕張 オープンテラスパーク',
        address: '千葉県千葉市美浜区ひび野エリア',
        accessInfo: 'JR 京葉線 海浜幕張駅より徒歩6分',
        coordinates: { lat: 35.6484, lng: 140.0419 },
        startDate: d(2),
        endDate: d(4),
        timeRange: '10:00 〜 17:00',
        admissionText: '入場無料',
        isFree: true,
        organizer: 'ベイエリア次世代都市ラボ',
        summary:
          '小型電動モビリティの試乗コースや、太陽光発電・蓄電池を活用した災害時アウトドア拠点のデモンストレーションを家族で体験できる公開フェアです。',
        highlights: ['専門スタッフ同行のモビリティ試乗', '親子で学べる防災テクノロジー体験', 'キッチンカー12台が出店'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.TECH],
        featuredRank: 20,
      },
      {
        id: 'evt-kumamoto-castle-tradition',
        accessionCode: 'EV-2026-21',
        title: '熊本城下 竹あかりと肥後伝統工芸の夕べ',
        subtitle: '数千本の竹灯籠が石垣前を照らす一夜限りの幻想祭',
        genre: EventGenre.TRADITION,
        prefecture: '熊本県',
        city: '熊本市中央区',
        venueName: '熊本城 二の丸広場特設エリア',
        address: '熊本県熊本市中央区二の丸エリア',
        accessInfo: '市電 熊本城・市役所前電停より徒歩8分',
        coordinates: { lat: 32.8058, lng: 130.7016 },
        startDate: d(2),
        endDate: d(3),
        timeRange: '17:30 〜 21:00',
        admissionText: '入場無料',
        isFree: true,
        organizer: '肥後竹あかり実行委員会',
        summary:
          '熊本の放置竹林を資源活用して制作した竹灯籠が二の丸広場を幻想的に照らし出します。肥後象嵌や小代焼の展示販売、太鼓演奏も同時開催されます。',
        highlights: ['約3,000本の竹灯籠インスタレーション', '19:00 創作和太鼓ステージ', '県産食材の温かい郷土汁ブース'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.TRADITION],
        featuredRank: 21,
      },
      {
        id: 'evt-shizuoka-tea-architecture',
        accessionCode: 'EV-2026-22',
        title: '静岡・茶畑を望む移動茶室と現代工芸展',
        subtitle: '建築家が設計した仮設木造茶室で味わう単一農園の煎茶',
        genre: EventGenre.OUTDOOR,
        prefecture: '静岡県',
        city: '静岡市駿河区',
        venueName: '日本平・丘の上パークパビリオン',
        address: '静岡県静岡市駿河区草薙エリア',
        accessInfo: 'JR 静岡駅よりシャトルバス約25分',
        coordinates: { lat: 34.9742, lng: 138.4648 },
        startDate: d(0),
        endDate: d(5),
        timeRange: '10:00 〜 16:30',
        admissionText: '見学無料（呈茶体験 600円）',
        isFree: true,
        organizer: '駿河茶文化デザインプロジェクト',
        summary:
          '富士山と駿河湾を遠望する丘の上に、地元杉材で組み上げた3棟の現代茶室を設置。シングルオリジン日本茶の淹れ比べと茶器の展示を楽しめます。',
        highlights: ['3棟の現代木造茶室を自由見学', '茶師による単一品種テイスティング', '晴天時は富士山のパノラマ眺望'],
        imageUrl: EDITORIAL_MEDIA[EventGenre.OUTDOOR],
        featuredRank: 22,
      },
    ];
  }
}

/**
 * ユーザーのお気に入りイベントIDをローカルストレージへ安全に永続化するストア（OOP設計）。
 */
export class FavoritesStore {
  private readonly storageKey = 'kyomeguri_favorite_event_ids_v1';

  public load(): readonly string[] {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return [];
      }
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) {
        return [];
      }
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed.filter((entry): entry is string => typeof entry === 'string');
    } catch (error) {
      console.warn('お気に入り情報の読み込みに失敗しました:', error);
      return [];
    }
  }

  public save(ids: readonly string[]): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return;
      }
      window.localStorage.setItem(this.storageKey, JSON.stringify(ids));
    } catch (error) {
      console.warn('お気に入り情報の保存に失敗しました:', error);
    }
  }
}
