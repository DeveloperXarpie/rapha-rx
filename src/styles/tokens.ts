export const COLORS = {
  primaryBlue:   '#2A66B8',
  emeraldGreen:  '#3BB78F',   // success states
  alertRed:      '#E74C3C',   // errors (use ONLY as a last resort, never with buzz/flash)
  darkGrey:      '#333333',   // body text
  accentPurple:  '#9C5FA8',   // highlights, CTAs
  accentAmber:   '#C9BA2E',   // warnings
  appBg:         '#F4F5F7',
  cardBg:        '#FFFFFF',
  hoverState:    '#F0F3FF',
  bodyText:      '#222222',
  captionText:   '#757575',
} as const;

export const TYPOGRAPHY = {
  h1:      { size: '36px', weight: 700, lineHeight: '44px' },
  h2:      { size: '28px', weight: 600, lineHeight: '36px' },
  h3:      { size: '22px', weight: 500, lineHeight: '30px' },
  body:    { size: '16px', weight: 400, lineHeight: '24px' },
  button:  { size: '16px', weight: 600, lineHeight: '24px' },
  caption: { size: '14px', weight: 500, lineHeight: '20px' },
  small:   { size: '12px', weight: 400, lineHeight: '16px' },
} as const;

export const SPACING = {
  touchTargetMin:    '80px',
  gameCardMin:       '80px',
  gameCardLarge:    '120px',
  sequenceButton:   '120px',
  cardPad:           '24px',
  sectionGap:        '32px',
} as const;

export const FONT_FAMILY = "'Inter', 'Noto Sans Devanagari', 'Noto Sans Kannada', sans-serif";

export type Language = 'en' | 'hi' | 'kn';
export type TextSize = 'normal' | 'large' | 'xlarge';
export type DifficultyLevel = 'level_1' | 'level_2' | 'level_3' | 'level_4' | 'level_5';
export type GameCategory = 'memory' | 'attention' | 'executive';

/* ─── App flow redesign (2026-09) ──────────────────────────────────────────────
 * The chrome palette. Deliberately separate from COLORS above, which the game
 * boards use and which this redesign does not touch. Two palettes is the honest
 * shape here: chrome and board are two systems.
 * Source of truth: the design handoff README, "Design tokens".
 */
export const BRAND = {
  /** Radial screen background stops, outermost first. */
  screen:       ['#45CFEE', '#2A86DE', '#1B5AD0', '#0E2AA8'],
  navy:         '#10237E',
  /** Home / summary row surfaces. */
  surface:       'rgba(9,26,140,0.5)',
  surfaceStrong: 'rgba(9,26,140,0.55)',
  card:          'rgba(255,255,255,0.94)',
  wave:          'rgba(6,18,140,0.4)',
  /** Secondary text on blue. */
  cyan:          '#6FE8FF',
  /** Row headings on blue. */
  cyanBright:    '#57E7FF',
  /** Muted labels, e.g. the "another day" strip. */
  muted:         '#8FB8E8',
  /** Level and success figures. */
  lime:          '#C6F87A',
  /** Skill names on the game intro's blue panel. */
  skill:         '#FFF33B',
  /**
   * The category intro's full-width practice band. One blue for all three
   * categories, not the category colour the handoff's table asks for - see the
   * note on CATEGORY_BRAND.
   */
  introBand:     '#0E2AA8',
} as const;

/*
 * The scorecard and 10-minute summary, sampled off the owner's mockups of 2026-12-10
 * (assets-src/Station Master Memory Screen.png and Vibrant Blue Memory Performance
 * Dashboard.png). The wash behind them is .screen-score in brand.css.
 */
export const SCORE_UI = {
  /** Glass panels: the scorecard's skill panel, the summary's ring cards and history panel. */
  panel:     'rgba(2, 38, 150, 0.72)',
  panelRim:  '#3FB8FF',
  panelGlow: '0 0 16px rgba(70, 190, 255, 0.55), inset 0 0 20px rgba(70, 170, 255, 0.22)',
  divider:   'rgba(110, 185, 255, 0.55)',
  /** A skill's icon tile on the scorecard. */
  tile:      'linear-gradient(160deg, #2A6EF2 0%, #0B3FB6 100%)',
  tileRim:   'rgba(120, 195, 255, 0.75)',
  /** The "1/5" pill and an unfilled bar segment. */
  fraction:    '#022587',
  fractionRim: '#2F7FF0',
  pillOff:     'rgba(120, 160, 230, 0.62)',
  /** Pill banners: the unlock line and the summary's headline. */
  banner:    'rgba(20, 108, 246, 0.6)',
  bannerRim: '#3FB8FF',
  /** The unlock banner's category and the summary's headline. */
  yellow:    '#F9F500',
  /** "Performance Today". */
  subtitle:    '#A7DCFD',
  subtitleInk: '#0329B3',
  ringTrack: '#FFFFFF',
  /** The History Metrics bar: pale face, blue rim, dark ink; the axis under each row. */
  historyFace: '#B3E3FE',
  historyRim:  '#1F6BFF',
  historyInk:  '#0B2A9E',
  axis:        'rgba(80, 170, 240, 0.85)',
  /** The round back button: blue face, glowing cyan rim. */
  backFace: '#0677F8',
  backRim:  '#9FFDFD',
  /** The word on the trophy's ribbon, the navy of the artist's own lettering. */
  trophyInk: '#031285',
} as const;

/*
 * The popup and its buttons, in Station Master's round-end card (QC 8). The values are
 * copied from src/games/memory/TrainYard/cardStyle.ts and RoundEndCard.tsx, not
 * imported: a game follows its own art (that game's spec 5.1), and the app's chrome must
 * not reach into a game's folder. If that card changes, change these with it.
 */
export const POPUP_UI = {
  /** The dim over the screen behind the card. */
  scrim:  'rgba(30, 40, 20, .32)',
  face:   '#FFF5E1',
  border: '#C99A62',
  /** The card's solid lower lip. */
  lip:    '#B58650',
  text:   '#4A2C12',
  buttonTop:    '#6CCB2E',
  buttonBottom: '#4DB51C',
  buttonDark:   '#2F8A0E',
  buttonRim:    '#E9F7C9',
} as const;

export interface CategoryBrand {
  /** Title word, progress fill, icon accent. */
  accent: string;
  /** Body copy on the pastel intro background. */
  label: string;
  /** The intro screen's vertical pastel wash. */
  gradient: string;
  icon: string;
}

/*
 * Keyed by the store's category ids. The handoff calls `executive` "Planning";
 * that name lives only in the i18n bundle, never as a key.
 *
 * No `band` here on purpose. The handoff's table gives the practice band the
 * category colour, but all three intros now carry the same blue (BRAND.introBand),
 * so a per-category field would be three copies of one value.
 */
export const CATEGORY_BRAND: Record<GameCategory, CategoryBrand> = {
  memory: {
    accent:   '#7E4A9D',
    label:    '#46345F',
    gradient: 'linear-gradient(180deg, #F8E7D6 0%, #EBDCF0 26%, #D5C2EC 52%, #BCA7E6 72%, #A895DE 100%)',
    icon:     '/category/ic-memory.png',
  },
  attention: {
    accent:   '#1668C4',
    label:    '#1B3A5E',
    gradient: 'linear-gradient(180deg, #FAF0DE 0%, #E4EEF9 26%, #C3DBF5 52%, #A2C6EF 72%, #8AB6EA 100%)',
    icon:     '/category/ic-attention.png',
  },
  executive: {
    accent:   '#2E7D4F',
    label:    '#1E4A32',
    gradient: 'linear-gradient(180deg, #FAF2DC 0%, #E8F3DE 26%, #CBE9CB 52%, #A9DCBB 72%, #92D2B2 100%)',
    icon:     '/category/ic-planning.png',
  },
};
