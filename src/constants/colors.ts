export const colors = {
  // Brand (cores oficiais do sukidoces-website)
  pink: '#e92290',
  pinkDark: '#c81378',
  pinkVibrant: '#ff2da0',
  pinkLight: '#f7b5cc',
  pinkSoft: '#fde8f1',
  pinkPale: '#fae6ea',
  pinkSurface: '#fff0f7',
  timelinePink: '#f178b6',

  // Marrom oficial do sukidoces-website (--t-color-3: #533931 e --color-6: #201613)
  brandBrown: '#533931',
  brandBrownDark: '#3d2923',
  brandBrownLight: '#6b4a40',
  brandBrownSoft: '#f2e8e4',
  brandBrownBorder: 'rgba(83, 57, 49, 0.24)',

  // Surfaces & Typography
  background: '#faf6f8',
  surface: '#ffffff',
  surfaceMuted: '#f3f1f3',
  brown: '#533931',
  brownDark: '#201613',
  text: '#524444',
  muted: '#7c7074',
  white: '#ffffff',
  border: '#e6dce1',
  borderPink: '#efe0e8',

  // Tactile Pill Tokens
  tactileLightTop: '#f7f7f8',
  tactileLightBottom: '#ebebee',
  tactileLightPressed: '#e1e1e5',
  tactileLightBorder: 'rgba(15, 15, 15, 0.09)',
  tactileLightText: '#141414',

  tactileDarkTop: '#363638',
  tactileDarkBottom: '#212123',
  tactileDarkPressed: '#171719',
  tactileDarkBorder: 'rgba(255, 255, 255, 0.14)',
  tactileDarkText: '#ffffff',

  tactilePinkTop: '#f6349e',
  tactilePinkBottom: '#db1683',
  tactilePinkPressed: '#bc106f',
  tactilePinkBorder: 'rgba(166, 12, 95, 0.22)',

  // Semantic
  green: '#68c393',
  greenDark: '#2d6a4f',
  greenBg: '#e8f7ee',
  orange: '#ff9015',
  orangeDark: '#e06d00',
  danger: '#dc2626',
  dangerBg: '#fee2e2',
  dangerBorder: 'rgba(220, 38, 38, 0.18)',

  // Skeleton
  skeleton: '#ede2e8',
  skeletonSoft: '#f5edf1',
};

export const gradients = {
  brandPink: ['#f6349e', '#e92290', '#c81378'] as const,
  tactilePrimary: ['#f6349e', '#db1683'] as const,
  tactileBrown: ['#68483e', '#533931'] as const,
  tactileSecondary: ['#fff4f9', '#fce3ef'] as const,
  tactileNeutral: ['#f7f7f8', '#ebebee'] as const,
  tactileDark: ['#363638', '#212123'] as const,
  tactileDanger: ['#fff2f2', '#fee2e2'] as const,
  tactileGlass: ['rgba(255, 255, 255, 0.28)', 'rgba(255, 255, 255, 0.14)'] as const,
  timelineBadge: ['#f178b6', '#e92290'] as const,
  softPinkSection: ['#fae6ea', '#faf6f8'] as const,
  catalogContainer: ['#fff2f8', '#ffffff'] as const,
  partnerSection: ['#fff0f7', '#fae6ea'] as const,
  contactCardsBox: ['rgba(247, 181, 204, 0.55)', 'rgba(250, 230, 234, 0.78)'] as const,
  glassCard: ['rgba(255, 255, 255, 0.96)', 'rgba(255, 246, 251, 0.92)'] as const,
  carouselCardBg: ['#eef0f5', '#d9dbe0'] as const,
  carouselOverlay: ['rgba(32, 22, 19, 0)', 'rgba(32, 22, 19, 0.18)', 'rgba(32, 22, 19, 0.88)'] as const,
  greenPromo: ['#81e8a8', '#67b992'] as const,
  orangePromo: ['#ffce92', '#ff7b00'] as const,
  footerDark: ['#2b1d19', '#18100e'] as const,
};
