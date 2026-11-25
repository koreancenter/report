import { CuratedFontSetId } from '../types';
import { CURATED_FONT_SETS } from './typography';

/**
 * 16종 기본 큐레이티드 테마와 분위기에 가장 잘 어울리는 추천 폰트 세트 매핑
 */
export const THEME_RECOMMENDED_FONT_MAP: Record<string, { fontSetId: CuratedFontSetId; reason: string }> = {
  'studio-bw': {
    fontSetId: 'editorial-minimal',
    reason: '순수 흑백 갤러리 매거진 톤에 명쾌한 웨이트 대비와 여유로운 행간을 더하는 산세리프 서체입니다.'
  },
  'studio-spring': {
    fontSetId: 'editorial-minimal',
    reason: '따스한 미백 지면과 로즈 포인트 위에 경쾌하고 정갈하게 자리 잡는 에디토리얼 산세리프입니다.'
  },
  'studio-summer': {
    fontSetId: 'modernist',
    reason: '청량한 라임스톤과 코발트 잉크의 선명도를 살려주는 기하학적 모던 산세리프입니다.'
  },
  'studio-autumn': {
    fontSetId: 'precision-sans',
    reason: '차분한 리넨 질감과 테라코타 색조를 단정하게 정돈하는 고품격 산세리프입니다.'
  },
  'studio-winter': {
    fontSetId: 'modern-grotesque',
    reason: '깊은 밤의 슬레이트와 아이스 블루 위에서 탁월한 가독성을 유지하는 모던 그로테스크 산스입니다.'
  },
  'sejong-editorial': {
    fontSetId: 'editorial-minimal',
    reason: '갤러리 화이트 여백과 버밀리언 포인트에 세리프 헤드라인과 정제된 본문을 조화시킨 에디토리얼 서체입니다.'
  },
  'sumi-azure': {
    fontSetId: 'modern-grotesque',
    reason: '깊은 수미 블랙과 럭셔리 라이트 블루의 미니멀 테크 감성을 극대화하는 모던 그로테스크 산스 서체입니다.'
  },
  'sacred-ivory': {
    fontSetId: 'classic-serif',
    reason: '따뜻한 한지 양피지 감성과 가장 잘 어울리는 품격 있는 클래식 명조/세리프 서체입니다.'
  },
  'dawn-indigo': {
    fontSetId: 'modern-grotesque',
    reason: '새벽 인디고의 지적이고 냉철한 전략 보고 분위기에 최적화된 테크니컬 산스 서체입니다.'
  },
  'calm-monochrome': {
    fontSetId: 'precision-sans',
    reason: '절제된 흑백 모노크롬 미학과 선명한 가독성을 제공하는 현대적 모던 산세리프입니다.'
  },
  'modern-contemporary': {
    fontSetId: 'bold-editorial',
    reason: '현대적 공간감과 건축적 긴장감을 배가시키는 볼드 에디토리얼 서체입니다.'
  },
  'sacred-burgundy': {
    fontSetId: 'graceful-myeongjo',
    reason: '버건디와 골드의 성스러운 장중함을 극대화하는 정통 고전 비문 명조 서체입니다.'
  },
  'forest-sage': {
    fontSetId: 'delicate-batang',
    reason: '깊은 숲의 고요와 사색의 온기를 전하는 유려한 서정적 바탕 서체입니다.'
  },
  'warm-terracotta': {
    fontSetId: 'classic-serif',
    reason: '따스한 대지의 흙빛 테라코타와 어우러지는 단아하고 격조 높은 클래식 세리프입니다.'
  },
  'midnight-sapphire': {
    fontSetId: 'modernist',
    reason: '깊은 미드나잇 블루와 기하학적 산스가 조화를 이루는 세련된 모더니스트 서체입니다.'
  },
  'desert-sand': {
    fontSetId: 'solid-dodum',
    reason: '사막 모래의 따스함과 견고한 건축적 조형미를 잡아주는 단단한 돋움 서체입니다.'
  },
  'espresso-bronze': {
    fontSetId: 'graceful-myeongjo',
    reason: '묵직한 원두 브라운과 브론즈 골드에 깊은 울림을 더하는 품격 있는 명조 서체입니다.'
  },
  'nordic-frost': {
    fontSetId: 'editorial-minimal',
    reason: '북유럽 설원의 맑은 미니멀리즘과 하이엔드 세리프 헤드라인이 조화를 이룹니다.'
  },
  'deep-charcoal': {
    fontSetId: 'solid-dodum',
    reason: '깊은 흑연 톤에 단단한 신뢰감과 명료함을 실어주는 현대적 돋움 서체입니다.'
  },
  'warm-parchment': {
    fontSetId: 'delicate-batang',
    reason: '오래된 양피지 서책의 서정적 온기와 묵상 톤을 가장 깊이 있게 전달합니다.'
  },
  'royal-navy': {
    fontSetId: 'modern-grotesque',
    reason: '로열 네이비의 신뢰감과 글로벌 지표 분석에 걸맞은 테크니컬 산스 서체입니다.'
  },
  'minimal-alabaster': {
    fontSetId: 'editorial-minimal',
    reason: '군더더기 없는 순백 갤러리 공간에 섬세한 Garamond 헤드라인이 돋보입니다.'
  },
  'noble-sepia': {
    fontSetId: 'classic-serif',
    reason: '고풍스러운 세피아 톤과 완벽히 호흡하는 정통 클래식 명조/세리프 서체입니다.'
  }
};

/**
 * 16진수 색상 코드를 RGB로 파싱합니다.
 */
function parseHexColor(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0] + clean[0], 16) || 0,
      g: parseInt(clean[1] + clean[1], 16) || 0,
      b: parseInt(clean[2] + clean[2], 16) || 0
    };
  }
  return {
    r: parseInt(clean.substring(0, 2), 16) || 0,
    g: parseInt(clean.substring(2, 4), 16) || 0,
    b: parseInt(clean.substring(4, 6), 16) || 0
  };
}

/**
 * 색상의 상대 밝기(Relative Luminance)를 계산합니다 (0 ~ 1).
 */
function getLuminance(hex: string): number {
  const { r, g, b } = parseHexColor(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/**
 * 테마 ID 또는 색상 정보를 기반으로 가장 잘 어울리는 폰트 세트와 추천 사유를 반환합니다.
 */
export function getRecommendedFontForTheme(
  themeId?: string,
  colors?: { bgHex: string; cardHex?: string; textHex?: string; accentHex?: string }
): { fontSetId: CuratedFontSetId; reason: string; fontName: string } {
  // 1. 등록된 큐레이티드 테마 매핑 확인
  if (themeId && THEME_RECOMMENDED_FONT_MAP[themeId]) {
    const match = THEME_RECOMMENDED_FONT_MAP[themeId];
    const fontInfo = CURATED_FONT_SETS[match.fontSetId];
    return {
      fontSetId: match.fontSetId,
      reason: match.reason,
      fontName: fontInfo?.name || match.fontSetId
    };
  }

  // 2. 색상 분석 기반 지능형 추천
  if (colors?.bgHex) {
    const bgLum = getLuminance(colors.bgHex);
    const { r: bgR, g: bgG, b: bgB } = parseHexColor(colors.bgHex);
    const { r: accR, g: accG, b: accB } = parseHexColor(colors.accentHex || '#8EC5FC');

    // 라이트 계열 배경 (밝기 > 0.6)
    if (bgLum > 0.6) {
      // 웜톤 (아이보리, 베이지, 크림): R과 G가 B보다 높음
      if (bgR > bgB + 10 && bgG > bgB + 5) {
        return {
          fontSetId: 'classic-serif',
          reason: '따뜻한 아이보리/베이지 계열 종이 질감과 우아하게 어우러지는 클래식 세리프 서체입니다.',
          fontName: CURATED_FONT_SETS['classic-serif'].name
        };
      }
      // 쿨/미니멀 화이트 (알라바스터, 세라믹 화이트)
      return {
        fontSetId: 'editorial-minimal',
        reason: '정갈하고 모던한 백색 갤러리 배경에 하이엔드 감각을 부여하는 에디토리얼 미니멀 서체입니다.',
        fontName: CURATED_FONT_SETS['editorial-minimal'].name
      };
    }

    // 다크 계열 배경 (밝기 <= 0.6)
    // 악센트가 골드/앰버/오렌지 (R > 180, B < 120)
    if (accR > 180 && accB < 120) {
      return {
        fontSetId: 'bold-editorial',
        reason: '깊은 어둠 속 골드 악센트의 품격을 극대화하는 볼드 에디토리얼 서체입니다.',
        fontName: CURATED_FONT_SETS['bold-editorial'].name
      };
    }

    // 다크 쿨톤 (인디고, 블루, 시안, 청록)
    if (accB > accR + 20 || bgB > bgR + 15) {
      return {
        fontSetId: 'modern-grotesque',
        reason: '냉철하고 지적인 딥 블루 계열 테마에 신뢰감을 더하는 테크니컬 산스 서체입니다.',
        fontName: CURATED_FONT_SETS['modern-grotesque'].name
      };
    }

    // 다크 그린/에메랄드 (G > R, G > B)
    if (bgG > bgR + 10 || accG > accR + 20) {
      return {
        fontSetId: 'delicate-batang',
        reason: '자연과 숲의 고요한 사색에 어울리는 서정적이고 단아한 바탕 서체입니다.',
        fontName: CURATED_FONT_SETS['delicate-batang'].name
      };
    }

    // 버건디 / 플럼 (R > B + 15, G 낮음)
    if (bgR > bgG + 15 && bgR > 30) {
      return {
        fontSetId: 'graceful-myeongjo',
        reason: '장중한 버건디 톤에 성스러운 울림과 고전미를 전하는 정통 명조 서체입니다.',
        fontName: CURATED_FONT_SETS['graceful-myeongjo'].name
      };
    }

    // 기본 다크 모노크롬 (뉴트럴 흑백)
    return {
      fontSetId: 'precision-sans',
      reason: '모던한 다크 모노크롬과 완벽한 가독성을 이루는 정밀 산세리프 서체입니다.',
      fontName: CURATED_FONT_SETS['precision-sans'].name
    };
  }

  // 3. 폴백 기본값
  return {
    fontSetId: 'classic-serif',
    reason: '아틀리에 에디토리얼 프리젠테이션에 가장 기본이 되는 품격 있는 명조 서체입니다.',
    fontName: CURATED_FONT_SETS['classic-serif'].name
  };
}
