import React from 'react';
import { appTheme } from '../theme/theme';

interface AppFooterProps {
  readonly onQuickSelectPrefecture: (prefecture: string) => void;
}

const FEATURED_PREFECTURES: readonly string[] = [
  '北海道',
  '宮城県',
  '東京都',
  '神奈川県',
  '石川県',
  '愛知県',
  '京都府',
  '大阪府',
  '広島県',
  '福岡県',
  '沖縄県',
];

/**
 * 静謐なエディトリアルフッター。都道府県ショートカットと著作権表記を簡潔に配置する。
 */
export const AppFooter: React.FC<AppFooterProps> = ({ onQuickSelectPrefecture }) => {
  return (
    <footer className={appTheme.surfaces.footer}>
      <div className={appTheme.layout.container}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-2">
            <p className={appTheme.typography.brandWordmark}>イベントめぐり</p>
            <p className={appTheme.typography.caption}>
              本日開催している日本全国の展覧会・音楽会・マルシェ・伝統行事を横断検索できるイベントガイド。
            </p>
            <p className={`${appTheme.typography.caption} ${appTheme.typography.tabular}`}>
              Version {appTheme.appVersion}
            </p>
          </div>

          <div className="lg:col-span-7 space-y-2">
            <p className="text-xs font-semibold text-[var(--color-ink-secondary)]">
              主要エリアから探す
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {FEATURED_PREFECTURES.map((pref) => (
                <button
                  key={pref}
                  type="button"
                  onClick={() => onQuickSelectPrefecture(pref)}
                  className={`${appTheme.controls.footerLink} ${appTheme.controls.focusRing}`}
                >
                  {pref}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div
          className={`mt-8 pt-6 ${appTheme.layout.dividerTop} flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[var(--color-ink-muted)]`}
        >
          <p>© {new Date().getFullYear()} イベントめぐり 全国イベントガイド</p>
          <p>位置情報は該当する都道府県の判定にのみ使用されます。</p>
        </div>
      </div>
    </footer>
  );
};
