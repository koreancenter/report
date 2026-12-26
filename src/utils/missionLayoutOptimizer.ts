import { SlideData } from '../types';

export type MinistryGenre = 
  | 'cover'
  | 'scripture'
  | 'prayer'
  | 'field-report'
  | 'stats'
  | 'general';

export interface MinistryGenreInfo {
  genre: MinistryGenre;
  label: string;
  badge: string;
  recommendedLayout: 'cover' | 'split' | 'gallery' | 'lookbook' | 'quote' | 'stats';
  description: string;
}

export interface MissionOptimizationResult {
  genre: MinistryGenre;
  genreLabel: string;
  recommendedLayout: 'cover' | 'split' | 'gallery' | 'lookbook' | 'quote' | 'stats';
  badge: string;
  explanation: string;
  updatedBlockMarkdown: string;
}

// 성경 66권 및 복음/말씀 키워드
const SCRIPTURE_KEYWORDS = [
  '성경', '말씀', '구절', '복음', '묵상', '성구', '주제성구', '주제 성구', '아멘',
  '창세기', '출애굽기', '레위기', '민수기', '신명기', '여호수아', '사사기', '룻기',
  '사무엘', '열왕기', '역대', '에스라', '느헤미야', '에스더', '욥기', '시편', '잠언',
  '전도서', '아가', '이사야', '예레미야', '에스겔', '다니엘', '호세아', '요엘',
  '아모스', '오바댜', '요나', '미가', '나훔', '하박국', '스바냐', '학개', '스가랴',
  '말라기', '마태복음', '마가복음', '누가복음', '요한복음', '사도행전', '로마서',
  '고린도전서', '고린도후서', '갈라디아서', '에베소서', '빌립보서', '골로새서',
  '데살로니가', '디모데', '디도서', '빌레몬서', '히브리서', '야고보서', '베드로전서',
  '베드로후서', '요한일서', '요한이서', '요한삼서', '유다서', '요한계시록',
  '요한', '마태', '누가', '마가', '바울', '다윗', '예수', '그리스도', '하나님'
];

// 기도 및 중보 사역 키워드
const PRAYER_KEYWORDS = [
  '기도', '기도제목', '기도 제목', '중보', '중보기도', '간구', '합심기도',
  '동역', '후원', '기도해주세요', '기도 요청', '기도부탁', '함께 기도', '선교 동역'
];

// 선교 현장 사역 키워드
const FIELD_KEYWORDS = [
  '사역', '현장', '선교지', '원주민', '마을', '선교사', '단기선교', '의료선교',
  '전도', '세례', '예배', '찬양', '교회', '개척', '학교', '방문', '장학', '구호',
  '급식', '건축', '간증', '현지', '어린이', '사역자', '메콩강', '동남아', '센터',
  '스토리', '현장 보고', '활동'
];

// 사역 통계 및 열매 지표 키워드
const STATS_KEYWORDS = [
  '통계', '지표', '결실', '열매', '현황', '성도 수', '개국', '개처', '명', '가정',
  '개교', '배', '증가', '달성', '수치', '현황 보고'
];

/**
 * 슬라이드의 텍스트 내용과 구조를 분석하여 선교 사역 성격을 정밀 진단합니다.
 */
export function detectMinistryGenre(slide: SlideData): MinistryGenreInfo {
  // 1. 표지 슬라이드 감지 (1번 슬라이드 또는 타이틀 키워드)
  if (slide.id === 1 || slide.type === 'cover') {
    return {
      genre: 'cover',
      label: '선교 보고 표지',
      badge: '표지 히어로',
      recommendedLayout: 'cover',
      description: '선교 보고서의 첫인상을 극대화하는 웅장한 히어로 표지 레이아웃'
    };
  }

  const allText = [
    slide.title,
    slide.subtitle || '',
    ...slide.content,
    ...slide.items
  ].join(' ').toLowerCase();

  // 2. 말씀 / 성구 슬라이드 감지
  const hasQuoteBlock = slide.content.some(c => c.startsWith('> '));
  const hasScriptureMatch = SCRIPTURE_KEYWORDS.some(k => allText.includes(k.toLowerCase()));
  if (hasQuoteBlock || (hasScriptureMatch && (allText.includes('말씀') || allText.includes('성구') || allText.includes('장') || allText.includes('절')))) {
    return {
      genre: 'scripture',
      label: '말씀 · 주제 성구',
      badge: '성구 2열 분할',
      recommendedLayout: 'split',
      description: '은혜로운 말씀 구절과 선교 현장 비주얼이 균형을 이루는 에디토리얼 분할 레이아웃'
    };
  }

  // 3. 기도 제목 / 중보기도 슬라이드 감지
  const hasPrayerMatch = PRAYER_KEYWORDS.some(k => allText.includes(k.toLowerCase()));
  if (hasPrayerMatch || (slide.items.length >= 2 && allText.includes('기도'))) {
    return {
      genre: 'prayer',
      label: '중보기도 · 선교 동역',
      badge: '기도제목 분할',
      recommendedLayout: 'split',
      description: '현장 사진을 보며 성도들이 생생하게 집중 기도할 수 있는 2열 분할 레이아웃'
    };
  }

  // 4. 사역 결실 / 통계 슬라이드 감지
  const hasStatsMatch = STATS_KEYWORDS.some(k => allText.includes(k.toLowerCase()));
  const numberCount = (allText.match(/\d+(?:\.\d+)?%|\b\d+\s*(?:위|개국|명|배|개교|개처|가정)\b/gi) || []).length;
  if (slide.type === 'stats' || (hasStatsMatch && numberCount >= 2)) {
    return {
      genre: 'stats',
      label: '사역 결실 · 지표',
      badge: '지표 사진 분할',
      recommendedLayout: 'split',
      description: '사역 열매 통계와 현장 증거 사진을 한눈에 조망하는 레이아웃'
    };
  }

  // 5. 사역 현장 르포 / 스토리 슬라이드 감지
  const hasFieldMatch = FIELD_KEYWORDS.some(k => allText.includes(k.toLowerCase()));
  if (hasFieldMatch || slide.content.length >= 2) {
    return {
      genre: 'field-report',
      label: '사역 현장 르포',
      badge: '사역 분할',
      recommendedLayout: 'split',
      description: '현장의 생생한 이야기와 고해상도 사진을 전면에 배치하는 내러티브 레이아웃'
    };
  }

  // 6. 기본 에디토리얼
  return {
    genre: 'general',
    label: '선교 에디토리얼',
    badge: '에디토리얼 분할',
    recommendedLayout: 'split',
    description: '텍스트와 선교 사진이 조화를 이루는 고품격 에디토리얼 레이아웃'
  };
}

/**
 * 업로드된 이미지를 현재 슬라이드의 사역 내용에 맞게 지능적으로 분석하여
 * 최적의 레이아웃(Split, Lookbook, Cover, Quote)과 이미지 배치를 자동 생성합니다.
 */
export function optimizeSlideForMissionImage(
  slide: SlideData,
  image: { url: string; alt: string; name?: string }
): MissionOptimizationResult {
  const genreInfo = detectMinistryGenre(slide);
  const existingImages = slide.images || [];
  
  // 이미지 캡션 정제: 너무 긴 파일 확장자나 특수문자 정돈
  let cleanAlt = image.alt || image.name || '사역 현장 사진';
  cleanAlt = cleanAlt.replace(/\.[a-zA-Z0-9]+$/, '').trim();

  // 기존 블록 텍스트 분해
  const lines = slide.rawText.split(/\r?\n/);
  
  // 1. 다중 이미지 감지: 이미지가 이미 1장 이상 존재할 경우 -> 'gallery' (비대칭 이미지 갤러리)로 자동 승격
  if (existingImages.length >= 1) {
    const newImageToken = `![${cleanAlt}](${image.url})`;

    // 기존 주석에서 layout을 gallery로 교체 또는 추가 (text-only lookbook 대신 실제 이미지 갤러리 사용)
    let hasComment = false;
    const filteredLines: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const cm = line.match(/<!--([\s\S]*?)-->/);
      if (cm && !/^\s*(?:notes?|대본|스크립트|메모|canvas-objects|object-layouts|text-scales)\s*:/i.test(cm[1])) {
        hasComment = true;
        const updated = line.replace(/<!--([\s\S]*?)-->/, (_, inner) => {
          if (/layout:\s*[^,>]+/i.test(inner)) {
            return `<!--${inner.replace(/layout:\s*[^,>]+/i, 'layout: gallery')}-->`;
          }
          return `<!--${inner.trim()}, layout: gallery-->`;
        });
        filteredLines.push(updated);
      } else {
        filteredLines.push(line);
      }
    }

    if (!hasComment) {
      filteredLines.unshift(`<!-- layout: gallery -->`);
    }

    filteredLines.push(`\n${newImageToken}`);

    return {
      genre: genreInfo.genre,
      genreLabel: genreInfo.label,
      recommendedLayout: 'gallery',
      badge: '에디토리얼 갤러리 (Gallery)',
      explanation: `현장 사진이 2장 이상 추가되어 모든 사진과 본문이 함께 보이는 갤러리 레이아웃으로 자동 재구성되었습니다.`,
      updatedBlockMarkdown: filteredLines.join('\n').trim()
    };
  }

  // 2. 단일 이미지 삽입 최적화
  let targetLayout: 'cover' | 'split' | 'gallery' | 'lookbook' | 'quote' | 'stats' = genreInfo.recommendedLayout;
  let explanation = '';

  switch (genreInfo.genre) {
    case 'cover':
      targetLayout = 'cover';
      explanation = `선교 보고 표지 슬라이드로 인식되어, 좌측 타이포그래피와 우측 히어로 비주얼 프레임으로 자동 배치되었습니다.`;
      break;
    case 'scripture':
      targetLayout = 'split';
      explanation = `성구 및 말씀 슬라이드로 분석되어, 경건한 서체와 현장 사진이 조화를 이루는 2열 분할 레이아웃으로 자동 최적화되었습니다.`;
      break;
    case 'prayer':
      targetLayout = 'split';
      explanation = `중보기도 제목 슬라이드로 분석되어, 성도들이 기도하며 현장을 바라볼 수 있는 기도목록 2열 분할 레이아웃으로 배치되었습니다.`;
      break;
    case 'stats':
      targetLayout = 'split';
      explanation = `사역 열매 통계 슬라이드로 분석되어, 핵심 수치와 현장 증빙 사진이 돋보이는 2열 레이아웃으로 자동 최적화되었습니다.`;
      break;
    case 'field-report':
    default:
      targetLayout = 'split';
      explanation = `사역 현장 르포 스토리로 분석되어, 현장 보고 본문과 고해상도 사진이 결합된 4:6 에디토리얼 분할 레이아웃으로 배치되었습니다.`;
      break;
  }

  // 마크다운 블록 재구성
  let commentFound = false;
  const newLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // 기존 이미지 태그가 있다면 새 이미지로 깔끔히 교체
    if (/!\[(.*?)\]\((.*?)\)/.test(line)) {
      continue;
    }

    const cm = line.match(/<!--([\s\S]*?)-->/);
    if (cm && !/^\s*(?:notes?|대본|스크립트|메모|canvas-objects|object-layouts|text-scales)\s*:/i.test(cm[1])) {
      commentFound = true;
      const updated = line.replace(/<!--([\s\S]*?)-->/, (_, inner) => {
        if (/layout:\s*[^,>]+/i.test(inner)) {
          return `<!--${inner.replace(/layout:\s*[^,>]+/i, `layout: ${targetLayout}`)}-->`;
        }
        return `<!--${inner.trim()}, layout: ${targetLayout}-->`;
      });
      newLines.push(updated);
    } else {
      newLines.push(line);
    }
  }

  if (!commentFound) {
    newLines.unshift(`<!-- layout: ${targetLayout} -->`);
  }

  // 깔끔한 이미지 토큰 추가
  newLines.push(`\n![${cleanAlt}](${image.url})\n`);

  return {
    genre: genreInfo.genre,
    genreLabel: genreInfo.label,
    recommendedLayout: targetLayout,
    badge: genreInfo.badge,
    explanation,
    updatedBlockMarkdown: newLines.join('\n').trim()
  };
}
