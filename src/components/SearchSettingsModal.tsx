import React, { useEffect, useState } from 'react';
import {
  Check,
  ExternalLink,
  Globe,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  EventDataSource,
  ScrapeSourceOption,
  ScrapeSourceReport,
  ScrapeStatus,
} from '../domain/types';
import { appTheme } from '../theme/theme';

interface SearchSettingsModalProps {
  readonly isOpen: boolean;
  readonly dataSource: EventDataSource;
  readonly sources: readonly ScrapeSourceOption[];
  readonly selectedSourceIds: readonly string[];
  readonly customUrls: readonly string[];
  readonly scrapeStatus: ScrapeStatus;
  readonly scrapeError: string | null;
  readonly sourceReports: readonly ScrapeSourceReport[];
  readonly scrapedCount: number;
  readonly lastFetchedAt: string | null;
  readonly onClose: () => void;
  readonly onChangeDataSource: (source: EventDataSource) => void;
  readonly onToggleSource: (sourceId: string) => void;
  readonly onAddCustomUrl: (url: string) => void;
  readonly onRemoveCustomUrl: (url: string) => void;
  readonly onExecuteScrape: (forceRefresh: boolean) => void;
  readonly onClearScrapedEvents: () => void;
}

const MODAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * 外部サイトからのブラウザ側Webスクレイピング取得元・任意URL・表示データソースを
 * 必要なときだけ開いて変更できる検索設定モーダルコンポーネント。
 */
export const SearchSettingsModal: React.FC<SearchSettingsModalProps> = ({
  isOpen,
  dataSource,
  sources,
  selectedSourceIds,
  customUrls,
  scrapeStatus,
  scrapeError,
  sourceReports,
  scrapedCount,
  lastFetchedAt,
  onClose,
  onChangeDataSource,
  onToggleSource,
  onAddCustomUrl,
  onRemoveCustomUrl,
  onExecuteScrape,
  onClearScrapedEvents,
}) => {
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [inputValidationError, setInputValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const isLoading = scrapeStatus === ScrapeStatus.LOADING;
  const canExecute = (selectedSourceIds.length > 0 || customUrls.length > 0) && !isLoading;

  const formattedLastFetched = lastFetchedAt
    ? new Date(lastFetchedAt).toLocaleTimeString('ja-JP', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  const handleSubmitCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customUrlInput.trim();
    if (!trimmed) {
      setInputValidationError('公開イベントページのURLを入力してください。');
      return;
    }
    if (customUrls.length >= 3) {
      setInputValidationError('任意URLは最大3件まで同時指定できます。');
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setInputValidationError('http:// または https:// で始まるURLを入力してください。');
        return;
      }
      if (customUrls.includes(parsed.toString())) {
        setInputValidationError('このURLは既に追加されています。');
        return;
      }
      setInputValidationError(null);
      onAddCustomUrl(parsed.toString());
      setCustomUrlInput('');
    } catch {
      setInputValidationError('正しいURL形式で入力してください（例: https://example.com/events）。');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="search-settings-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: MODAL_EASE }}
          className={appTheme.surfaces.modalBackdrop}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.985 }}
            transition={{ duration: 0.18, ease: MODAL_EASE }}
            className={appTheme.surfaces.modalSheet}
            onClick={(e) => e.stopPropagation()}
          >
            {/* モーダル上部ヘッダー */}
            <div className={appTheme.surfaces.modalHeader}>
              <div className="flex items-center gap-2.5 min-w-0">
                <Globe className="w-4 h-4 text-[var(--color-accent-primary)] shrink-0" aria-hidden="true" />
                <h2 id="search-settings-title" className={appTheme.typography.subHeading}>
                  検索設定・外部取得元の管理
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="検索設定を閉じる"
                className={`${appTheme.controls.iconButton} ${appTheme.controls.focusRing}`}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* スクロール可能な設定本文 */}
            <div className={appTheme.surfaces.modalBody}>
              {/* 現在の取得ステータス概要 */}
              <div className={appTheme.typography.metaLine}>
                <span>取得方式: ブラウザ側Webスクレイピング</span>
                <span aria-hidden="true">·</span>
                <span className={`${appTheme.typography.metaEmphasisAccent} ${appTheme.typography.tabular}`}>
                  外部取得済み {scrapedCount}件
                </span>
                {formattedLastFetched && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className={appTheme.typography.tabular}>最終更新 {formattedLastFetched}</span>
                  </>
                )}
              </div>

              {/* 1. 検索対象のデータソース切替 */}
              <div className="space-y-2.5">
                <p className={appTheme.typography.label}>表示するイベント情報の範囲</p>
                <div
                  role="group"
                  aria-label="表示するイベント情報の範囲"
                  className={`${appTheme.controls.segmentedTrack} flex-wrap`}
                >
                  {[
                    { value: EventDataSource.ALL, label: 'すべて表示' },
                    { value: EventDataSource.SCRAPED, label: `外部サイトのみ (${scrapedCount})` },
                    { value: EventDataSource.CURATED, label: '編集部掲載のみ' },
                  ].map((option) => {
                    const isActive = dataSource === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onChangeDataSource(option.value)}
                        className={`${
                          isActive
                            ? appTheme.controls.segmentedItemActive
                            : appTheme.controls.segmentedItemInactive
                        } ${appTheme.controls.focusRing} ${appTheme.typography.tabular}`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. 取得対象の外部イベントサイト選択 */}
              <div className="space-y-3 pt-4 border-t border-[var(--color-border-hairline)]">
                <div>
                  <p className="text-sm font-semibold text-[var(--color-ink-primary)]">
                    外部イベントサイト選択
                  </p>
                  <p className={`${appTheme.typography.caption} mt-0.5`}>
                    チェックを入れたサイトからブラウザ上でイベント情報を取得し、検索結果に反映します。
                  </p>
                </div>

                <div
                  className="grid grid-cols-1 md:grid-cols-3 gap-3"
                  role="group"
                  aria-label="スクレイピング対象サイト選択"
                >
                  {sources.map((source) => {
                    const isSelected = selectedSourceIds.includes(source.id);
                    const report = sourceReports.find((r) => r.sourceId === source.id);

                    return (
                      <button
                        key={source.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onToggleSource(source.id)}
                        className={`${
                          isSelected
                            ? appTheme.surfaces.sourceOptionActive
                            : appTheme.surfaces.sourceOptionInactive
                        } ${appTheme.controls.focusRing}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[var(--color-ink-primary)] truncate">
                              {source.name}
                            </p>
                            <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                              {source.categoryHint}
                            </p>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-[var(--radius-sm)] border flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-[var(--color-accent-primary)] border-[var(--color-accent-primary)] text-[var(--color-ink-inverse)]'
                                : 'border-[var(--color-border-strong)] bg-[var(--color-surface)]'
                            }`}
                            aria-hidden="true"
                          >
                            {isSelected && <Check className="w-3.5 h-3.5" />}
                          </span>
                        </div>

                        <p className="mt-2 text-xs text-[var(--color-ink-secondary)] leading-relaxed">
                          {source.description}
                        </p>

                        {report && (
                          <p className="mt-2 pt-2 border-t border-[var(--color-border-hairline)] text-xs">
                            {report.succeeded ? (
                              <span
                                className={`${appTheme.typography.metaEmphasisSuccess} ${appTheme.typography.tabular}`}
                              >
                                取得成功: {report.count}件{report.fromCache ? '（キャッシュ）' : ''}
                              </span>
                            ) : (
                              <span className={appTheme.typography.metaEmphasisToday}>
                                取得失敗: {report.errorMessage ?? '接続エラー'}
                              </span>
                            )}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. 任意の公開イベントURL入力フォーム */}
              <div className="pt-4 border-t border-[var(--color-border-hairline)] space-y-2.5">
                <form
                  onSubmit={handleSubmitCustomUrl}
                  className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5"
                >
                  <div className="flex-1">
                    <label htmlFor="custom-scrape-url" className={appTheme.typography.label}>
                      任意の公開イベントURLを追加（任意・最大3件まで）
                    </label>
                    <input
                      id="custom-scrape-url"
                      type="url"
                      value={customUrlInput}
                      onChange={(e) => {
                        setCustomUrlInput(e.target.value);
                        if (inputValidationError) {
                          setInputValidationError(null);
                        }
                      }}
                      placeholder="https://example.com/events または RSS/Atom フィードURL"
                      className={`${appTheme.controls.input} ${appTheme.controls.focusRing}`}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isLoading || customUrls.length >= 3}
                    className={`${appTheme.controls.secondaryButton} ${appTheme.controls.focusRing}`}
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>URLを追加</span>
                  </button>
                </form>

                {inputValidationError && (
                  <p role="alert" className={appTheme.typography.metaEmphasisToday}>
                    {inputValidationError}
                  </p>
                )}

                {customUrls.length > 0 && (
                  <ul className="space-y-1.5">
                    {customUrls.map((url) => {
                      const report = sourceReports.find((r) => r.targetUrl === url);
                      return (
                        <li
                          key={url}
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <ExternalLink
                              className="w-3.5 h-3.5 text-[var(--color-ink-muted)] shrink-0"
                              aria-hidden="true"
                            />
                            <span className="truncate text-[var(--color-ink-primary)]" title={url}>
                              {url}
                            </span>
                            {report && (
                              <span
                                className={
                                  report.succeeded
                                    ? `${appTheme.typography.metaEmphasisSuccess} ${appTheme.typography.tabular} shrink-0`
                                    : `${appTheme.typography.metaEmphasisToday} shrink-0`
                                }
                              >
                                {report.succeeded
                                  ? `${report.count}件取得`
                                  : report.errorMessage ?? '取得失敗'}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            aria-label={`${url} を削除`}
                            onClick={() => onRemoveCustomUrl(url)}
                            className={`p-1.5 rounded-[var(--radius-sm)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink-primary)] cursor-pointer ${appTheme.controls.focusRing}`}
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* 全体エラー表示 */}
              {scrapeError && (
                <div role="alert" className={appTheme.surfaces.errorAlert}>
                  {scrapeError}
                </div>
              )}
            </div>

            {/* フッターアクション */}
            <div className={appTheme.surfaces.modalFooter}>
              <div>
                {scrapedCount > 0 && !isLoading && (
                  <button
                    type="button"
                    onClick={onClearScrapedEvents}
                    className={`${appTheme.controls.ghostButton} ${appTheme.controls.focusRing}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>外部取得データをクリア</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className={`${appTheme.controls.secondaryButton} ${appTheme.controls.focusRing}`}
                >
                  閉じる
                </button>
                <button
                  type="button"
                  disabled={!canExecute}
                  onClick={() => onExecuteScrape(true)}
                  className={`${appTheme.controls.primaryButton} ${appTheme.controls.focusRing}`}
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{isLoading ? 'ブラウザで取得中...' : '設定を適用して再取得'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
