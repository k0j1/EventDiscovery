import React from 'react';
import { Compass, Loader2 } from 'lucide-react';
import { GeolocationStatus } from '../domain/types';
import { appTheme } from '../theme/theme';

export type ActiveNavSection = 'today' | 'weekend' | 'area' | 'favorites';

interface HeaderBarProps {
  readonly activeNav: ActiveNavSection;
  readonly geoStatus: GeolocationStatus;
  readonly onSelectToday: () => void;
  readonly onSelectWeekend: () => void;
  readonly onSelectArea: () => void;
  readonly onSelectFavorites: () => void;
  readonly onRequestCurrentLocation: () => void;
}

/**
 * 厳格な1行・3ゾーン構成のトップナビゲーションバー。
 * 左: ブランドワードマーク単体 / 中央: 4つの1行テキストナビ / 右: 1つの主要CTAボタン。
 */
export const HeaderBar: React.FC<HeaderBarProps> = ({
  activeNav,
  geoStatus,
  onSelectToday,
  onSelectWeekend,
  onSelectArea,
  onSelectFavorites,
  onRequestCurrentLocation,
}) => {
  const isLocating = geoStatus === GeolocationStatus.LOCATING;

  return (
    <header className={appTheme.surfaces.headerBar}>
      <div
        className={`${appTheme.layout.container} h-16 flex items-center justify-between gap-8`}
      >
        {/* Zone 1: ブランドワードマーク（装飾やサブテキストを添えない単一要素） */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectToday();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`${appTheme.typography.brandWordmark} ${appTheme.controls.focusRing}`}
        >
          イベントめぐり
        </a>

        {/* Zone 2: 4つの簡潔な1行テキストナビゲーション */}
        <nav
          aria-label="メインナビゲーション"
          className="hidden md:flex items-center gap-6"
        >
          <button
            type="button"
            onClick={onSelectToday}
            className={`${
              activeNav === 'today' ? appTheme.controls.navLinkActive : appTheme.controls.navLink
            } ${appTheme.controls.focusRing} cursor-pointer`}
          >
            本日のイベント
          </button>
          <button
            type="button"
            onClick={onSelectWeekend}
            className={`${
              activeNav === 'weekend' ? appTheme.controls.navLinkActive : appTheme.controls.navLink
            } ${appTheme.controls.focusRing} cursor-pointer`}
          >
            今週末
          </button>
          <button
            type="button"
            onClick={onSelectArea}
            className={`${
              activeNav === 'area' ? appTheme.controls.navLinkActive : appTheme.controls.navLink
            } ${appTheme.controls.focusRing} cursor-pointer`}
          >
            エリアから探す
          </button>
          <button
            type="button"
            onClick={onSelectFavorites}
            className={`${
              activeNav === 'favorites'
                ? appTheme.controls.navLinkActive
                : appTheme.controls.navLink
            } ${appTheme.controls.focusRing} cursor-pointer`}
          >
            お気に入り
          </button>
        </nav>

        {/* Zone 3: 単一のプライマリアクション（現在地から都道府県を指定） */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onRequestCurrentLocation}
            disabled={isLocating}
            className={`${appTheme.controls.primaryButton} ${appTheme.controls.focusRing}`}
          >
            {isLocating ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Compass className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{isLocating ? '都道府県を判定中' : '現在地から探す'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
