import {
  CityHubPreset,
  GeoCoordinates,
  GeolocationOutcome,
  JapanRegion,
  PrefectureInfo,
  PrefectureResolutionResult,
} from './types';

interface PrefectureAnchorPoint {
  readonly prefectureName: string;
  readonly coordinates: GeoCoordinates;
}

/**
 * 位置情報取得（Geolocation API）、座標からの該当都道府県判定、ハバーサイン距離計算、
 * 全国47都道府県の地理座標管理を担当するサービスクラス（OOP設計）。
 */
export class GeoLocationService {
  private static readonly EARTH_RADIUS_KM = 6371.0;

  // 日本国内の緯度経度範囲（海外座標を誤って国内都道府県へ割り当てないための境界チェック）
  private static readonly JAPAN_BOUNDS = {
    minLat: 20.0,
    maxLat: 46.0,
    minLng: 122.0,
    maxLng: 154.0,
  } as const;

  // 全国47都道府県および代表座標マスター
  public static readonly PREFECTURES: readonly PrefectureInfo[] = [
    // 北海道・東北
    { name: '北海道', region: JapanRegion.HOKKAIDO_TOHOKU, center: { lat: 43.0642, lng: 141.3469 } },
    { name: '青森県', region: JapanRegion.HOKKAIDO_TOHOKU, center: { lat: 40.8246, lng: 140.74 } },
    { name: '岩手県', region: JapanRegion.HOKKAIDO_TOHOKU, center: { lat: 39.7036, lng: 141.1527 } },
    { name: '宮城県', region: JapanRegion.HOKKAIDO_TOHOKU, center: { lat: 38.2688, lng: 140.8721 } },
    { name: '秋田県', region: JapanRegion.HOKKAIDO_TOHOKU, center: { lat: 39.7186, lng: 140.1024 } },
    { name: '山形県', region: JapanRegion.HOKKAIDO_TOHOKU, center: { lat: 38.2404, lng: 140.3636 } },
    { name: '福島県', region: JapanRegion.HOKKAIDO_TOHOKU, center: { lat: 37.7503, lng: 140.4676 } },
    // 関東
    { name: '茨城県', region: JapanRegion.KANTO, center: { lat: 36.3418, lng: 140.4468 } },
    { name: '栃木県', region: JapanRegion.KANTO, center: { lat: 36.5657, lng: 139.8836 } },
    { name: '群馬県', region: JapanRegion.KANTO, center: { lat: 36.3912, lng: 139.0608 } },
    { name: '埼玉県', region: JapanRegion.KANTO, center: { lat: 35.857, lng: 139.6489 } },
    { name: '千葉県', region: JapanRegion.KANTO, center: { lat: 35.6051, lng: 140.1233 } },
    { name: '東京都', region: JapanRegion.KANTO, center: { lat: 35.6812, lng: 139.7671 } },
    { name: '神奈川県', region: JapanRegion.KANTO, center: { lat: 35.4478, lng: 139.6425 } },
    // 中部
    { name: '新潟県', region: JapanRegion.CHUBU, center: { lat: 37.9026, lng: 139.0236 } },
    { name: '富山県', region: JapanRegion.CHUBU, center: { lat: 36.6953, lng: 137.2113 } },
    { name: '石川県', region: JapanRegion.CHUBU, center: { lat: 36.5947, lng: 136.6256 } },
    { name: '福井県', region: JapanRegion.CHUBU, center: { lat: 36.0652, lng: 136.2216 } },
    { name: '山梨県', region: JapanRegion.CHUBU, center: { lat: 35.6642, lng: 138.5684 } },
    { name: '長野県', region: JapanRegion.CHUBU, center: { lat: 36.6513, lng: 138.181 } },
    { name: '岐阜県', region: JapanRegion.CHUBU, center: { lat: 35.3912, lng: 136.7223 } },
    { name: '静岡県', region: JapanRegion.CHUBU, center: { lat: 34.9769, lng: 138.3831 } },
    { name: '愛知県', region: JapanRegion.CHUBU, center: { lat: 35.1802, lng: 136.9066 } },
    // 関西
    { name: '三重県', region: JapanRegion.KANSAI, center: { lat: 34.7303, lng: 136.5086 } },
    { name: '滋賀県', region: JapanRegion.KANSAI, center: { lat: 35.0045, lng: 135.8686 } },
    { name: '京都府', region: JapanRegion.KANSAI, center: { lat: 35.0214, lng: 135.7556 } },
    { name: '大阪府', region: JapanRegion.KANSAI, center: { lat: 34.6863, lng: 135.52 } },
    { name: '兵庫県', region: JapanRegion.KANSAI, center: { lat: 34.6913, lng: 135.183 } },
    { name: '奈良県', region: JapanRegion.KANSAI, center: { lat: 34.6851, lng: 135.8327 } },
    { name: '和歌山県', region: JapanRegion.KANSAI, center: { lat: 34.226, lng: 135.1675 } },
    // 中国・四国
    { name: '鳥取県', region: JapanRegion.CHUGOKU_SHIKOKU, center: { lat: 35.5039, lng: 134.2377 } },
    { name: '島根県', region: JapanRegion.CHUGOKU_SHIKOKU, center: { lat: 35.4723, lng: 133.0505 } },
    { name: '岡山県', region: JapanRegion.CHUGOKU_SHIKOKU, center: { lat: 34.6618, lng: 133.9344 } },
    { name: '広島県', region: JapanRegion.CHUGOKU_SHIKOKU, center: { lat: 34.3966, lng: 132.4596 } },
    { name: '山口県', region: JapanRegion.CHUGOKU_SHIKOKU, center: { lat: 34.1861, lng: 131.4705 } },
    { name: '徳島県', region: JapanRegion.CHUGOKU_SHIKOKU, center: { lat: 34.0658, lng: 134.5593 } },
    { name: '香川県', region: JapanRegion.CHUGOKU_SHIKOKU, center: { lat: 34.3401, lng: 134.0434 } },
    { name: '愛媛県', region: JapanRegion.CHUGOKU_SHIKOKU, center: { lat: 33.8417, lng: 132.7657 } },
    { name: '高知県', region: JapanRegion.CHUGOKU_SHIKOKU, center: { lat: 33.5597, lng: 133.5311 } },
    // 九州・沖縄
    { name: '福岡県', region: JapanRegion.KYUSHU_OKINAWA, center: { lat: 33.6064, lng: 130.4183 } },
    { name: '佐賀県', region: JapanRegion.KYUSHU_OKINAWA, center: { lat: 33.2494, lng: 130.2988 } },
    { name: '長崎県', region: JapanRegion.KYUSHU_OKINAWA, center: { lat: 32.7448, lng: 129.8737 } },
    { name: '熊本県', region: JapanRegion.KYUSHU_OKINAWA, center: { lat: 32.7898, lng: 130.7417 } },
    { name: '大分県', region: JapanRegion.KYUSHU_OKINAWA, center: { lat: 33.2382, lng: 131.6126 } },
    { name: '宮崎県', region: JapanRegion.KYUSHU_OKINAWA, center: { lat: 31.9111, lng: 131.4239 } },
    { name: '鹿児島県', region: JapanRegion.KYUSHU_OKINAWA, center: { lat: 31.5602, lng: 130.5581 } },
    { name: '沖縄県', region: JapanRegion.KYUSHU_OKINAWA, center: { lat: 26.2124, lng: 127.6809 } },
  ];

  // 県境付近での都道府県判定精度を高めるための主要都市補助アンカー座標
  private static readonly EXTRA_CITY_ANCHORS: readonly PrefectureAnchorPoint[] = [
    { prefectureName: '北海道', coordinates: { lat: 41.7687, lng: 140.7288 } }, // 函館
    { prefectureName: '北海道', coordinates: { lat: 43.7706, lng: 142.3648 } }, // 旭川
    { prefectureName: '北海道', coordinates: { lat: 42.9849, lng: 144.3814 } }, // 釧路
    { prefectureName: '東京都', coordinates: { lat: 35.6664, lng: 139.3158 } }, // 八王子
    { prefectureName: '東京都', coordinates: { lat: 35.6987, lng: 139.4138 } }, // 立川
    { prefectureName: '神奈川県', coordinates: { lat: 35.5308, lng: 139.7029 } }, // 川崎
    { prefectureName: '神奈川県', coordinates: { lat: 35.3192, lng: 139.5467 } }, // 鎌倉
    { prefectureName: '神奈川県', coordinates: { lat: 35.2562, lng: 139.1549 } }, // 小田原
    { prefectureName: '埼玉県', coordinates: { lat: 35.9135, lng: 139.4858 } }, // 川越
    { prefectureName: '千葉県', coordinates: { lat: 35.8676, lng: 139.9756 } }, // 柏
    { prefectureName: '千葉県', coordinates: { lat: 35.7767, lng: 140.3188 } }, // 成田
    { prefectureName: '長野県', coordinates: { lat: 36.238, lng: 137.972 } }, // 松本
    { prefectureName: '静岡県', coordinates: { lat: 34.7108, lng: 137.7261 } }, // 浜松
    { prefectureName: '愛知県', coordinates: { lat: 34.7692, lng: 137.3915 } }, // 豊橋
    { prefectureName: '大阪府', coordinates: { lat: 34.5733, lng: 135.483 } }, // 堺
    { prefectureName: '兵庫県', coordinates: { lat: 34.8151, lng: 134.6853 } }, // 姫路
    { prefectureName: '広島県', coordinates: { lat: 34.4859, lng: 133.3623 } }, // 福山
    { prefectureName: '福岡県', coordinates: { lat: 33.8834, lng: 130.8752 } }, // 北九州
    { prefectureName: '沖縄県', coordinates: { lat: 24.3407, lng: 124.1556 } }, // 石垣
  ];

  // GPS非対応環境・権限拒否時や任意エリア指定に利用できる主要都道府県ショートカット
  public static readonly CITY_HUB_PRESETS: readonly CityHubPreset[] = [
    { id: 'tokyo', label: '東京都', prefecture: '東京都', coordinates: { lat: 35.6812, lng: 139.7671 } },
    { id: 'kanagawa', label: '神奈川県', prefecture: '神奈川県', coordinates: { lat: 35.4478, lng: 139.6425 } },
    { id: 'osaka', label: '大阪府', prefecture: '大阪府', coordinates: { lat: 34.6863, lng: 135.52 } },
    { id: 'kyoto', label: '京都府', prefecture: '京都府', coordinates: { lat: 35.0214, lng: 135.7556 } },
    { id: 'aichi', label: '愛知県', prefecture: '愛知県', coordinates: { lat: 35.1802, lng: 136.9066 } },
    { id: 'hokkaido', label: '北海道', prefecture: '北海道', coordinates: { lat: 43.0642, lng: 141.3469 } },
    { id: 'miyagi', label: '宮城県', prefecture: '宮城県', coordinates: { lat: 38.2688, lng: 140.8721 } },
    { id: 'fukuoka', label: '福岡県', prefecture: '福岡県', coordinates: { lat: 33.6064, lng: 130.4183 } },
    { id: 'okinawa', label: '沖縄県', prefecture: '沖縄県', coordinates: { lat: 26.2124, lng: 127.6809 } },
  ];

  /**
   * 地域別にグループ化された47都道府県リストを返す。
   */
  public getPrefecturesByRegion(): readonly { region: JapanRegion; items: readonly PrefectureInfo[] }[] {
    const regionOrder: readonly JapanRegion[] = [
      JapanRegion.HOKKAIDO_TOHOKU,
      JapanRegion.KANTO,
      JapanRegion.CHUBU,
      JapanRegion.KANSAI,
      JapanRegion.CHUGOKU_SHIKOKU,
      JapanRegion.KYUSHU_OKINAWA,
    ];

    return regionOrder.map((region) => ({
      region,
      items: GeoLocationService.PREFECTURES.filter((pref) => pref.region === region),
    }));
  }

  /**
   * 指定した都道府県名から都道府県情報を取得する。
   */
  public getPrefectureInfo(prefectureName: string): PrefectureInfo | null {
    return GeoLocationService.PREFECTURES.find((p) => p.name === prefectureName) ?? null;
  }

  /**
   * 緯度・経度から日本国内の該当都道府県を判定する（外部マップAPI不要）。
   * 47都道府県庁所在地＋主要都市補助アンカーとのハバーサイン距離で最も近い都道府県を特定する。
   */
  public resolvePrefectureFromCoordinates(coords: GeoCoordinates): PrefectureResolutionResult {
    if (!Number.isFinite(coords.lat) || !Number.isFinite(coords.lng)) {
      return {
        matched: false,
        prefecture: null,
        distanceToAnchorKm: null,
        message: '有効な位置座標を取得できなかったため、都道府県を判定できませんでした。',
      };
    }

    const { minLat, maxLat, minLng, maxLng } = GeoLocationService.JAPAN_BOUNDS;
    const isInsideJapan =
      coords.lat >= minLat &&
      coords.lat <= maxLat &&
      coords.lng >= minLng &&
      coords.lng <= maxLng;

    if (!isInsideJapan) {
      return {
        matched: false,
        prefecture: null,
        distanceToAnchorKm: null,
        message:
          '取得した現在地は日本国内の範囲外です。都道府県プルダウンまたは下の主要エリアから地域を選択してください。',
      };
    }

    const anchors: PrefectureAnchorPoint[] = [
      ...GeoLocationService.PREFECTURES.map((pref) => ({
        prefectureName: pref.name,
        coordinates: pref.center,
      })),
      ...GeoLocationService.EXTRA_CITY_ANCHORS,
    ];

    let closestPrefName: string | null = null;
    let closestDistance = Number.POSITIVE_INFINITY;

    for (const anchor of anchors) {
      const dist = this.calculateDistanceKm(coords, anchor.coordinates);
      if (dist < closestDistance) {
        closestDistance = dist;
        closestPrefName = anchor.prefectureName;
      }
    }

    const resolved = closestPrefName ? this.getPrefectureInfo(closestPrefName) : null;
    if (!resolved) {
      return {
        matched: false,
        prefecture: null,
        distanceToAnchorKm: null,
        message: '現在地から該当する都道府県を特定できませんでした。手動で都道府県を選択してください。',
      };
    }

    return {
      matched: true,
      prefecture: resolved,
      distanceToAnchorKm: closestDistance,
      message: null,
    };
  }

  /**
   * 2地点間の直線距離をハバーサイン公式で算出する（単位: km）。
   */
  public calculateDistanceKm(origin: GeoCoordinates, destination: GeoCoordinates): number {
    if (
      !Number.isFinite(origin.lat) ||
      !Number.isFinite(origin.lng) ||
      !Number.isFinite(destination.lat) ||
      !Number.isFinite(destination.lng)
    ) {
      return Number.POSITIVE_INFINITY;
    }

    const toRad = (deg: number): number => (deg * Math.PI) / 180;
    const dLat = toRad(destination.lat - origin.lat);
    const dLng = toRad(destination.lng - origin.lng);
    const lat1 = toRad(origin.lat);
    const lat2 = toRad(destination.lat);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return Math.round(GeoLocationService.EARTH_RADIUS_KM * c * 10) / 10;
  }

  /**
   * 距離を読みやすい日本語フォーマット（m または km）に整形する。
   */
  public formatDistance(distanceKm: number): string {
    if (!Number.isFinite(distanceKm)) {
      return '計測不可';
    }
    if (distanceKm < 1) {
      return `${Math.max(50, Math.round(distanceKm * 1000))}m`;
    }
    if (distanceKm < 10) {
      return `${distanceKm.toFixed(1)}km`;
    }
    return `${Math.round(distanceKm)}km`;
  }

  /**
   * ブラウザの Geolocation API から現在地を取得し、該当する都道府県までを特定する。
   * 権限拒否・タイムアウト・非対応環境・国外座標に対して適切な日本語エラーをスローする。
   */
  public requestCurrentPrefecture(): Promise<GeolocationOutcome> {
    return new Promise((resolve, reject) => {
      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        reject(
          new Error(
            'お使いのブラウザは現在地取得（Geolocation API）に対応していません。都道府県一覧または主要エリアから選択してください。'
          )
        );
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
            reject(new Error('有効な位置座標を取得できませんでした。'));
            return;
          }

          const coordinates: GeoCoordinates = { lat: latitude, lng: longitude };
          const resolution = this.resolvePrefectureFromCoordinates(coordinates);

          if (!resolution.matched || !resolution.prefecture) {
            reject(
              new Error(
                resolution.message ??
                  '現在地から該当する都道府県を特定できませんでした。手動で都道府県を選択してください。'
              )
            );
            return;
          }

          resolve({
            coordinates,
            accuracyMeters: Number.isFinite(accuracy) ? Math.round(accuracy) : null,
            resolvedPrefecture: resolution.prefecture,
            sourceLabel: `現在地（${resolution.prefecture.name}）`,
            isGps: true,
          });
        },
        (error) => {
          switch (error.code) {
            case error.PERMISSION_DENIED:
              reject(
                new Error(
                  '現在地の利用が許可されませんでした。ブラウザの位置情報設定をご確認いただくか、主要エリアから都道府県を選択してください。'
                )
              );
              break;
            case error.POSITION_UNAVAILABLE:
              reject(
                new Error(
                  '現在地を特定できませんでした。電波状況を確認するか、主要エリアから都道府県を選択してください。'
                )
              );
              break;
            case error.TIMEOUT:
              reject(
                new Error(
                  '現在地の取得がタイムアウトしました。再度お試しいただくか、主要エリアから都道府県を選択してください。'
                )
              );
              break;
            default:
              reject(
                new Error(
                  '現在地の取得中に予期しないエラーが発生しました。主要エリアから都道府県を選択してください。'
                )
              );
              break;
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        }
      );
    });
  }
}

export const geoLocationService = new GeoLocationService();

