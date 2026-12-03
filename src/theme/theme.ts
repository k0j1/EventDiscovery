import { EventGenre } from '../domain/types';

/**
 * アプリケーション全体の配色・フォント・余白・角丸・シャドウを一元管理する
 * グローバルテーマ定義クラス（OOP設計）。
 * すべてのUIコンポーネントは本モジュールのトークンを参照し、
 * コンポーネント内でのスタイル直書きを禁止する。
 */
export interface GenrePinPalette {
  readonly background: string;
  readonly borderColor: string;
  readonly glyphColor: string;
  readonly fallbackGradientClass: string;
}

export class GlobalThemeManager {
  // アプリケーションの公式バージョン（修正ごとに3桁目を更新する）
  public readonly appVersion = '1.0.10';

  // 基本カラーパレット（60-30-10の配分比率を厳格に維持）
  public readonly palette = {
    canvas: '#FBF9F5',
    surface: '#FFFFFF',
    surfaceSubtle: '#F3EFE8',
    surfaceHover: '#EAE4DA',
    borderHairline: '#E4DED4',
    borderStrong: '#C9C0B3',
    inkPrimary: '#1C1917',
    inkSecondary: '#57534E',
    inkMuted: '#5C5651',
    inkInverse: '#FAFAF9',
    accentPrimary: '#1E3A8A',
    accentHover: '#172E6E',
    accentSoft: '#EEF2FA',
    statusToday: '#B91C1C',
    statusSuccess: '#14532D',
  } as const;

  // レイアウトおよび余白クラス群
  public readonly layout = {
    pageCanvas: 'min-h-screen bg-[var(--color-canvas)] text-[var(--color-ink-primary)]',
    container: 'mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8',
    sectionSpacing: 'py-8 lg:py-12',
    dividerHairline: 'border-b border-[var(--color-border-hairline)]',
    dividerTop: 'border-t border-[var(--color-border-hairline)]',
    stackTight: 'space-y-2',
    stackBase: 'space-y-4',
    stackRelaxed: 'space-y-6',
    gridEvents: 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch',
    listEvents: 'space-y-4',
  } as const;

  // タイポグラフィ階層のトークン
  public readonly typography = {
    brandWordmark:
      'font-editorial text-xl font-bold tracking-tight text-[var(--color-ink-primary)] whitespace-nowrap shrink-0',
    heroTitle:
      'font-editorial text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold leading-[1.2] tracking-tight text-[var(--color-ink-primary)]',
    heroLead:
      'text-[15px] sm:text-base leading-[1.7] text-[var(--color-ink-secondary)] max-w-2xl',
    sectionHeading:
      'font-editorial text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-[var(--color-ink-primary)]',
    subHeading:
      'font-editorial text-lg font-semibold leading-snug text-[var(--color-ink-primary)]',
    featuredCardTitle:
      'font-editorial text-xl sm:text-2xl font-semibold leading-[1.35] text-[var(--color-ink-primary)] group-hover:text-[var(--color-accent-primary)] transition-colors duration-150',
    cardTitle:
      'font-editorial text-lg font-semibold leading-snug text-[var(--color-ink-primary)] group-hover:text-[var(--color-accent-primary)] transition-colors duration-150',
    body: 'text-sm sm:text-[15px] leading-[1.65] text-[var(--color-ink-secondary)]',
    metaLine:
      'flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--color-ink-muted)]',
    metaEmphasisToday: 'text-xs font-semibold text-[var(--color-status-today)]',
    metaEmphasisAccent: 'text-xs font-semibold text-[var(--color-accent-primary)]',
    metaEmphasisSuccess: 'text-xs font-semibold text-[var(--color-status-success)]',
    label: 'block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5',
    tabular: 'font-tabular',
    caption: 'text-xs text-[var(--color-ink-muted)] leading-relaxed',
  } as const;

  // サーフェス・カード・角丸・シャドウの統一クラス
  public readonly surfaces = {
    headerBar:
      'sticky top-0 z-40 bg-[var(--color-canvas)]/95 backdrop-blur-sm border-b border-[var(--color-border-hairline)]',
    mobileNavStrip:
      'md:hidden border-b border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)]/80',
    card: 'group flex flex-col h-full bg-[var(--color-surface)] border border-[var(--color-border-hairline)] rounded-[var(--radius-md)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)] hover:border-[var(--color-border-strong)] transition-[transform,box-shadow,border-color] duration-200 ease-[var(--ease-editorial)] overflow-hidden',
    featuredCard:
      'group bg-[var(--color-surface)] border border-[var(--color-border-hairline)] hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-card-hover)] rounded-[var(--radius-md)] transition-[box-shadow,border-color] duration-200 ease-[var(--ease-editorial)] overflow-hidden',
    listRow:
      'group bg-[var(--color-surface)] border border-[var(--color-border-hairline)] hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-card-hover)] rounded-[var(--radius-md)] transition-[box-shadow,border-color] duration-200 ease-[var(--ease-editorial)] overflow-hidden',
    cardActive:
      'group flex flex-col h-full bg-[var(--color-surface)] border border-[var(--color-accent-primary)] ring-1 ring-[var(--color-accent-primary)]/20 rounded-[var(--radius-md)] shadow-[var(--shadow-card-hover)] transition-[transform,box-shadow,border-color] duration-200 overflow-hidden',
    panel:
      'bg-[var(--color-surface)] border border-[var(--color-border-hairline)] rounded-[var(--radius-md)]',
    subtlePanel:
      'bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] rounded-[var(--radius-md)]',
    loadingStrip:
      'mb-5 flex items-center gap-2.5 px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] text-xs text-[var(--color-ink-secondary)]',
    footer: 'border-t border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] py-10',
    modalBackdrop:
      'fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6 overflow-y-auto',
    modalSheet:
      'relative w-full max-w-3xl bg-[var(--color-surface)] border border-[var(--color-border-hairline)] rounded-[var(--radius-lg)] shadow-[var(--shadow-modal)] overflow-hidden my-auto max-h-[90vh] flex flex-col',
    modalHeader:
      'flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[var(--color-border-hairline)] shrink-0',
    modalBody: 'overflow-y-auto p-5 sm:p-6 space-y-6',
    modalFooter:
      'px-5 sm:px-6 py-4 border-t border-[var(--color-border-hairline)] bg-[var(--color-surface-subtle)] flex flex-wrap items-center justify-between gap-3 shrink-0',
    mediaScrim:
      'bg-gradient-to-t from-stone-950/85 via-stone-950/40 to-transparent',
    noImagePlaceholder:
      'w-full h-full flex flex-col items-center justify-center p-5 text-center bg-[var(--color-surface-subtle)] text-[var(--color-ink-muted)]',
    errorAlert:
      'bg-[var(--color-status-today-soft)] border border-red-200 text-[var(--color-status-today)] rounded-[var(--radius-md)] px-4 py-3 text-sm',
    infoAlert:
      'bg-[var(--color-accent-soft)] border border-[var(--color-border-hairline)] text-[var(--color-ink-primary)] rounded-[var(--radius-md)] px-4 py-3 text-sm',
    sourceOptionActive:
      'text-left p-3.5 rounded-[var(--radius-md)] border border-[var(--color-accent-primary)] bg-[var(--color-surface)] ring-1 ring-[var(--color-accent-primary)]/15 transition-colors duration-150 cursor-pointer',
    sourceOptionInactive:
      'text-left p-3.5 rounded-[var(--radius-md)] border border-[var(--color-border-hairline)] bg-[var(--color-surface)]/70 hover:bg-[var(--color-surface)] hover:border-[var(--color-border-strong)] transition-colors duration-150 cursor-pointer',
  } as const;

  // インタラクティブ要素（ボタン・タブ・入力欄）の統一トークン
  public readonly controls = {
    focusRing:
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-canvas)]',
    mediaButtonFocus:
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-accent-primary)]',
    skipLink:
      'sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:bg-[var(--color-ink-primary)] focus:text-[var(--color-ink-inverse)] focus:rounded-[var(--radius-md)] focus:shadow-[var(--shadow-modal)]',
    navLink:
      'text-sm font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-ink-primary)] underline-offset-8 hover:underline transition-colors duration-150 whitespace-nowrap shrink-0 py-1',
    navLinkActive:
      'text-sm font-semibold text-[var(--color-ink-primary)] underline underline-offset-8 decoration-[var(--color-accent-primary)] whitespace-nowrap shrink-0 py-1',
    mobileNavItem:
      'inline-flex items-center min-h-[42px] px-3 text-xs font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-ink-primary)] border-b-2 border-transparent whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer',
    mobileNavItemActive:
      'inline-flex items-center min-h-[42px] px-3 text-xs font-semibold text-[var(--color-ink-primary)] border-b-2 border-[var(--color-accent-primary)] whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer',
    textLink:
      'text-xs font-medium text-[var(--color-accent-primary)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap',
    footerLink:
      'inline-flex items-center min-h-[36px] py-1 text-xs text-[var(--color-ink-secondary)] hover:text-[var(--color-ink-primary)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap',
    primaryButton:
      'inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2.5 text-sm font-medium text-[var(--color-ink-inverse)] bg-[var(--color-accent-primary)] hover:bg-[var(--color-accent-hover)] active:scale-[0.98] rounded-[var(--radius-md)] transition-[background-color,transform] duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
    secondaryButton:
      'inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 text-sm font-medium text-[var(--color-ink-primary)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] hover:border-[var(--color-border-strong)] active:scale-[0.98] rounded-[var(--radius-md)] transition-[background-color,border-color,transform] duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
    compactSecondaryButton:
      'inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-1.5 text-xs font-medium text-[var(--color-ink-primary)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] hover:border-[var(--color-border-strong)] active:scale-[0.98] rounded-[var(--radius-md)] transition-[background-color,border-color,transform] duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
    ghostButton:
      'inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-subtle)] rounded-[var(--radius-sm)] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer',
    compactGhostButton:
      'inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-subtle)] rounded-[var(--radius-sm)] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer',
    iconButton:
      'inline-flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] border border-[var(--color-border-hairline)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-subtle)] active:scale-[0.96] transition-[background-color,color,transform] duration-150 cursor-pointer shrink-0',
    segmentedTrack:
      'inline-flex items-center gap-1 p-1 bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] rounded-[var(--radius-md)]',
    segmentedItemActive:
      'min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-[var(--color-ink-primary)] bg-[var(--color-surface)] rounded-[var(--radius-sm)] shadow-[var(--shadow-card)] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer',
    segmentedItemInactive:
      'min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-ink-primary)] rounded-[var(--radius-sm)] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer',
    segmentedIconActive:
      'inline-flex items-center justify-center w-10 h-10 text-[var(--color-ink-primary)] bg-[var(--color-surface)] rounded-[var(--radius-sm)] shadow-[var(--shadow-card)] transition-colors duration-150 shrink-0 cursor-pointer',
    segmentedIconInactive:
      'inline-flex items-center justify-center w-10 h-10 text-[var(--color-ink-secondary)] hover:text-[var(--color-ink-primary)] rounded-[var(--radius-sm)] transition-colors duration-150 shrink-0 cursor-pointer',
    filterTabActive:
      'inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold text-[var(--color-ink-inverse)] bg-[var(--color-ink-primary)] rounded-[var(--radius-md)] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer',
    filterTabInactive:
      'inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium text-[var(--color-ink-secondary)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-subtle)] border border-[var(--color-border-hairline)] hover:border-[var(--color-border-strong)] rounded-[var(--radius-md)] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer',
    prefectureCountItem:
      'inline-flex items-baseline gap-1.5 min-h-[38px] px-3 py-1.5 text-xs text-[var(--color-ink-secondary)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-ink-primary)] border border-[var(--color-border-hairline)] hover:border-[var(--color-border-strong)] active:scale-[0.98] rounded-[var(--radius-sm)] transition-[background-color,border-color,color,transform] duration-150 whitespace-nowrap cursor-pointer',
    prefectureCountItemActive:
      'inline-flex items-baseline gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[var(--color-ink-inverse)] bg-[var(--color-accent-primary)] border border-[var(--color-accent-primary)] active:scale-[0.98] rounded-[var(--radius-sm)] transition-[background-color,transform] duration-150 whitespace-nowrap cursor-pointer',
    input:
      'w-full min-h-[44px] px-3.5 py-2 text-sm text-[var(--color-ink-primary)] bg-[var(--color-surface)] border border-[var(--color-border-hairline)] rounded-[var(--radius-md)] placeholder:text-[var(--color-ink-muted)] hover:border-[var(--color-border-strong)] transition-colors duration-150',
    select:
      'w-full min-h-[44px] px-3.5 py-2 text-sm text-[var(--color-ink-primary)] bg-[var(--color-surface)] border border-[var(--color-border-hairline)] rounded-[var(--radius-md)] hover:border-[var(--color-border-strong)] transition-colors duration-150 cursor-pointer',
  } as const;

  // ジャンル別のマップピン配色と画像フォールバックグラデーション
  private readonly genrePinMap: Record<EventGenre, GenrePinPalette> = {
    [EventGenre.ART]: {
      background: '#1E3A8A',
      borderColor: '#172554',
      glyphColor: '#FFFFFF',
      fallbackGradientClass: 'from-stone-200 via-stone-100 to-slate-200',
    },
    [EventGenre.MUSIC]: {
      background: '#78350F',
      borderColor: '#451A03',
      glyphColor: '#FFFFFF',
      fallbackGradientClass: 'from-amber-100 via-stone-100 to-orange-100',
    },
    [EventGenre.GOURMET]: {
      background: '#9A3412',
      borderColor: '#7C2D12',
      glyphColor: '#FFFFFF',
      fallbackGradientClass: 'from-orange-100 via-stone-100 to-amber-100',
    },
    [EventGenre.TRADITION]: {
      background: '#991B1B',
      borderColor: '#7F1D1D',
      glyphColor: '#FFFFFF',
      fallbackGradientClass: 'from-red-100 via-stone-100 to-orange-100',
    },
    [EventGenre.TECH]: {
      background: '#1E293B',
      borderColor: '#0F172A',
      glyphColor: '#FFFFFF',
      fallbackGradientClass: 'from-slate-200 via-stone-100 to-zinc-200',
    },
    [EventGenre.OUTDOOR]: {
      background: '#14532D',
      borderColor: '#052E16',
      glyphColor: '#FFFFFF',
      fallbackGradientClass: 'from-emerald-100 via-stone-100 to-teal-100',
    },
  };

  /**
   * ジャンルに対応したマップピン配色・フォールバック背景を取得する。
   */
  public getGenrePinPalette(genre: EventGenre): GenrePinPalette {
    return this.genrePinMap[genre] ?? this.genrePinMap[EventGenre.ART];
  }
}

export const appTheme = new GlobalThemeManager();
