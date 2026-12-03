/**
 * 日本標準の和暦・西暦日付表記および日程計算を担当するユーティリティクラス（OOP設計）。
 */
export class DateHelper {
  private static readonly WEEKDAY_JA: readonly string[] = [
    '日',
    '月',
    '火',
    '水',
    '木',
    '金',
    '土',
  ];

  /**
   * 基準日時から指定日数オフセットした YYYY-MM-DD 形式のローカル日付文字列を生成する。
   */
  public static getOffsetIsoDate(offsetDays: number, baseDate: Date = new Date()): string {
    const target = new Date(
      baseDate.getFullYear(),
      baseDate.getMonth(),
      baseDate.getDate() + offsetDays
    );
    const year = target.getFullYear();
    const month = String(target.getMonth() + 1).padStart(2, '0');
    const day = String(target.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * 本日の YYYY-MM-DD 文字列を返す。
   */
  public static getTodayIso(baseDate: Date = new Date()): string {
    return DateHelper.getOffsetIsoDate(0, baseDate);
  }

  /**
   * YYYY-MM-DD 文字列を安全にローカル Date オブジェクトへ変換する。
   */
  public static parseIsoDate(isoDate: string): Date | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
    if (!match) {
      return null;
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const parsed = new Date(year, month - 1, day);
    if (
      parsed.getFullYear() !== year ||
      parsed.getMonth() !== month - 1 ||
      parsed.getDate() !== day
    ) {
      return null;
    }
    return parsed;
  }

  /**
   * YYYY-MM-DD 文字列を「2026年11月26日（木）」形式で整形する。
   */
  public static formatJapaneseFullDate(isoDate: string): string {
    const date = DateHelper.parseIsoDate(isoDate);
    if (!date) {
      return isoDate;
    }
    const weekday = DateHelper.WEEKDAY_JA[date.getDay()];
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日（${weekday}）`;
  }

  /**
   * YYYY-MM-DD 文字列を「11/26（木）」の短縮形式で整形する。
   */
  public static formatShortDate(isoDate: string): string {
    const date = DateHelper.parseIsoDate(isoDate);
    if (!date) {
      return isoDate;
    }
    const weekday = DateHelper.WEEKDAY_JA[date.getDay()];
    return `${date.getMonth() + 1}/${date.getDate()}（${weekday}）`;
  }

  /**
   * 基準日から直近の土曜日・日曜日の ISO 日付配列を返す。
   * 基準日が土曜・日曜の場合はその週末を含む。
   */
  public static getUpcomingWeekendIsoDates(baseDate: Date = new Date()): readonly string[] {
    const dayOfWeek = baseDate.getDay(); // 0=日, 6=土
    if (dayOfWeek === 6) {
      return [
        DateHelper.getOffsetIsoDate(0, baseDate),
        DateHelper.getOffsetIsoDate(1, baseDate),
      ];
    }
    if (dayOfWeek === 0) {
      return [DateHelper.getOffsetIsoDate(0, baseDate)];
    }
    const daysUntilSaturday = 6 - dayOfWeek;
    return [
      DateHelper.getOffsetIsoDate(daysUntilSaturday, baseDate),
      DateHelper.getOffsetIsoDate(daysUntilSaturday + 1, baseDate),
    ];
  }
}
