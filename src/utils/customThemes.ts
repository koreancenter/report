import { SlideTheme, CuratedFontSetId } from '../types';
import { SLIDE_THEMES } from '../exporter';
import { getAccessibleTextColor } from './themePalettes';

export interface CustomThemeData {
  id: string;
  name: string;
  bgHex: string;
  cardHex: string;
  textHex: string;
  accentHex: string;
  recommendedFontSetId?: CuratedFontSetId;
  createdAt: number;
}

const STORAGE_KEY = 'atelier_custom_themes';

/**
 * 로컬 스토리지에서 사용자가 저장한 커스텀 테마 목록을 로드합니다.
 */
export function loadCustomThemes(): CustomThemeData[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return [];
  } catch (err) {
    console.error('Failed to load custom themes from localStorage:', err);
    return [];
  }
}

/**
 * 커스텀 테마를 로컬 스토리지에 신규 저장하거나 기존 테마를 수정합니다.
 */
export function saveCustomTheme(
  data: {
    name: string;
    bgHex: string;
    cardHex: string;
    textHex: string;
    accentHex: string;
    recommendedFontSetId?: CuratedFontSetId;
  },
  existingId?: string
): CustomThemeData {
  const currentList = loadCustomThemes();
  const themeId = existingId || `custom-${Date.now()}`;
  
  const rawBgHex = data.bgHex.startsWith('#') ? data.bgHex : `#${data.bgHex}`;
  const rawCardHex = data.cardHex.startsWith('#') ? data.cardHex : `#${data.cardHex}`;
  const rawTextHex = data.textHex.startsWith('#') ? data.textHex : `#${data.textHex}`;
  const rawAccentHex = data.accentHex.startsWith('#') ? data.accentHex : `#${data.accentHex}`;

  const newTheme: CustomThemeData = {
    id: themeId,
    name: data.name.trim() || '나만의 에디토리얼 테마',
    bgHex: rawBgHex,
    cardHex: rawCardHex,
    textHex: getAccessibleTextColor(rawBgHex, rawTextHex),
    accentHex: rawAccentHex,
    recommendedFontSetId: data.recommendedFontSetId,
    createdAt: Date.now()
  };

  const existingIdx = currentList.findIndex(t => t.id === themeId);
  let updatedList: CustomThemeData[];
  if (existingIdx >= 0) {
    updatedList = [...currentList];
    updatedList[existingIdx] = {
      ...newTheme,
      createdAt: currentList[existingIdx].createdAt
    };
  } else {
    updatedList = [newTheme, ...currentList];
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
  } catch (err) {
    console.error('Failed to save custom theme to localStorage:', err);
  }

  return newTheme;
}

/**
 * 커스텀 테마를 삭제합니다.
 */
export function deleteCustomTheme(id: string): void {
  const currentList = loadCustomThemes();
  const filtered = currentList.filter(t => t.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch (err) {
    console.error('Failed to delete custom theme from localStorage:', err);
  }
}

/**
 * CustomThemeData 객체를 애플리케이션의 렌더링 규격인 SlideTheme 객체로 변환합니다.
 */
export function customThemeToSlideTheme(custom: CustomThemeData): SlideTheme {
  const bg = custom.bgHex;
  const text = getAccessibleTextColor(bg, custom.textHex);
  const card = custom.cardHex;
  const accent = custom.accentHex;

  return {
    id: custom.id,
    name: `${custom.name} (커스텀)`,
    bg: `bg-[${bg}]`,
    text: `text-[${text}]`,
    accent: 'text-custom-accent',
    muted: `text-[${text}]/60`,
    fontFamily: '',
    fontClass: '',
    cardBg: `bg-[${card}]`,
    accentBg: 'bg-custom-accent-subtle',
    accentBorder: 'border-custom-accent-subtle',
    categoryBadge: 'CUSTOM',
    previewColors: {
      bg,
      card,
      text,
      accent
    },
    accentHex: accent,
    isCustom: true
  };
}

/**
 * 테마 ID를 기반으로 프리셋 또는 커스텀 테마를 안전하게 조회합니다.
 */
export function getThemeById(themeId: string): SlideTheme {
  if (SLIDE_THEMES[themeId as keyof typeof SLIDE_THEMES]) {
    return SLIDE_THEMES[themeId as keyof typeof SLIDE_THEMES];
  }
  const customList = loadCustomThemes();
  const found = customList.find(t => t.id === themeId);
  if (found) {
    return customThemeToSlideTheme(found);
  }
  return SLIDE_THEMES['sejong-editorial'];
}

/**
 * 커스텀 테마 모달에서 1클릭으로 적용할 수 있는 디자이너 영감 추천 팔레트
 */
export interface ThemeStarterPreset {
  name: string;
  desc: string;
  bgHex: string;
  cardHex: string;
  textHex: string;
  accentHex: string;
  recommendedFontSetId: CuratedFontSetId;
}

export const THEME_STARTER_PRESETS: ThemeStarterPreset[] = [
  {
    name: '수미 블랙 & 럭셔리 블루',
    desc: '깊은 수미 먹색과 럭셔리 라이트 블루 악센트',
    bgHex: '#08090C',
    cardHex: '#10141D',
    textHex: '#F1F5F9',
    accentHex: '#8EC5FC',
    recommendedFontSetId: 'modern-grotesque'
  },
  {
    name: '미드나잇 오닉스',
    desc: '세련된 다크 블랙과 골드 포인트',
    bgHex: '#0B0D12',
    cardHex: '#141822',
    textHex: '#F8FAFC',
    accentHex: '#E2B714',
    recommendedFontSetId: 'bold-editorial'
  },
  {
    name: '성서 양피지 베이지',
    desc: '고서의 온기가 담긴 아이보리 톤',
    bgHex: '#F5EEDC',
    cardHex: '#FFFFFF',
    textHex: '#231D15',
    accentHex: '#9B5A23',
    recommendedFontSetId: 'classic-serif'
  },
  {
    name: '딥 모스 에메랄드',
    desc: '차분한 숲속 올리브 그린',
    bgHex: '#0E1914',
    cardHex: '#182C22',
    textHex: '#ECFDF5',
    accentHex: '#10B981',
    recommendedFontSetId: 'delicate-batang'
  },
  {
    name: '로열 벨벳 플럼',
    desc: '깊은 보랏빛 품격과 골드 악센트',
    bgHex: '#1A0E1D',
    cardHex: '#28172D',
    textHex: '#FAF5FF',
    accentHex: '#FBBF24',
    recommendedFontSetId: 'graceful-myeongjo'
  },
  {
    name: '세라믹 스카이 블루',
    desc: '모던 갤러리 화이트와 블루',
    bgHex: '#F4F6F9',
    cardHex: '#FFFFFF',
    textHex: '#111827',
    accentHex: '#2563EB',
    recommendedFontSetId: 'precision-sans'
  },
  {
    name: '다크 에스프레소',
    desc: '묵직한 원두 브라운과 앰버',
    bgHex: '#15110E',
    cardHex: '#261E1A',
    textHex: '#FEF7EE',
    accentHex: '#F59E0B',
    recommendedFontSetId: 'solid-dodum'
  }
];
