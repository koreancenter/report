import { SlideData } from '../types';

export interface SlideLayoutDefinition {
  id: string;
  name: string;
  nameKo: string;
  badge: string;
  category: 'cover' | 'split' | 'quote' | 'two-column' | 'lookbook';
  description: string;
  layoutPreset: string;
  align?: 'left' | 'center' | 'right';
  iconType: 'title' | 'split' | 'quote' | 'two-column' | 'grid';
  defaultSample: string;
}

export const PREDEFINED_SLIDE_LAYOUTS: SlideLayoutDefinition[] = [
  {
    id: 'big-title-centered',
    name: 'Big Title Centered',
    nameKo: '대형 중앙 타이틀',
    badge: 'Title',
    category: 'cover',
    layoutPreset: 'cover',
    align: 'center',
    iconType: 'title',
    description: '중앙 정렬된 압도적인 헤드라인과 부제목 중심의 프리미엄 표지/간지 레이아웃',
    defaultSample: `<!-- layout: cover, align: center -->
# EDITORIAL TITLE
## 서브 타이틀 및 핵심 테마
- 2026 선교 전략 보고
- 현장 사역 프로젝트`
  },
  {
    id: 'split-image-text',
    name: 'Split Image/Text',
    nameKo: '분할 이미지/텍스트',
    badge: 'Split',
    category: 'split',
    layoutPreset: 'split',
    align: 'left',
    iconType: 'split',
    description: '좌측 핵심 내러티브 타이포와 우측 비주얼/이미지가 4:6으로 조화된 분할 레이아웃',
    defaultSample: `<!-- layout: split -->
# STRUCTURAL BALANCE
## 현장 사역과 사역자의 헌신

![현장 사역 아카이브](https://images.unsplash.com/photo-1544717305-2782549b5136?w=1200&auto=format&fit=crop&q=80)

### 01. 핵심 추진 과제
- 현지 개척 공동체와의 긴밀한 사역 연대 구축
- 청년 세대 제자 훈련 및 자립 모델 육성
- 다음 세대 언어 및 문화 복음화 프로젝트`
  },
  {
    id: 'quote-highlight',
    name: 'Quote Highlight',
    nameKo: '인용문 강조',
    badge: 'Quote',
    category: 'quote',
    layoutPreset: 'quote',
    align: 'left',
    iconType: 'quote',
    description: '선언문, 성경 구절, 핵심 사역 어록을 대형 이탤릭 서체와 인용 바로 부각',
    defaultSample: `<!-- layout: quote -->
# MANIFESTO & CALLING
## 사역의 중심 철학

> "우리가 주목하는 것은 보이는 것이 아니요 보이지 않는 것이니 보이는 것은 잠깐이요 보이지 않는 것은 영원함이라."
— 고린도후서 4:18

- 믿음으로 전진하는 2026 동남아시아 사역 선언`
  },
  {
    id: 'two-column-compare',
    name: 'Two-Column Compare',
    nameKo: '2열 비교/정리',
    badge: 'Columns',
    category: 'two-column',
    layoutPreset: 'two-column',
    align: 'left',
    iconType: 'two-column',
    description: '좌우 2열 대조 또는 병렬적 핵심 아젠다를 균형 있게 배치하는 레이아웃',
    defaultSample: `<!-- layout: two-column -->
# 2열 비교 및 추진 전략
## 현재 국면과 향후 확장 로드맵

### 01. 현황 및 당면 과제
- 현지 언어 장벽 및 거점 인프라 부족
- 사역자 재충전 및 지속 가능한 재정 자립 필요
- 디지털 미디어 선교 콘텐츠 부재

### 02. 확장 및 미래 전략
- 온·오프라인 하이브리드 제자 훈련 네트워크
- 로컬 청년 리더 양성을 통한 자립형 거점 교회
- 글로벌 기도 및 후원 파트너십 허브 연결`
  },
  {
    id: 'feature-grid',
    name: 'Editorial Spread',
    nameKo: '비대칭 매거진 그리드',
    badge: 'Editorial',
    category: 'lookbook',
    layoutPreset: 'lookbook',
    align: 'left',
    iconType: 'grid',
    description: '박스 경계 없이 넉넉한 여백과 비대칭 매거진 비율로 핵심 아젠다를 배치하는 스프레드',
    defaultSample: `<!-- layout: lookbook -->
# CORE STRATEGIC PILLARS
## 3대 핵심 사역 원칙

- SPIRITUAL DEPTH : 깊이 있는 말씀 중심의 제자 훈련과 복음 전파
- GRASSROOTS EMPOWERMENT : 현지인 리더십 중심의 자립적 사역 생태계 구축
- SUSTAINABLE IMPACT : 지속 가능한 교육 및 의료 돌봄 선교 인프라 확충`
  },
  {
    id: 'content-focus',
    name: 'Content Focus',
    nameKo: '본문 집중',
    badge: 'Reading',
    category: 'quote',
    layoutPreset: 'content-focus',
    align: 'left',
    iconType: 'quote',
    description: '긴 호흡의 글, 설교, 묵상, 칼럼 등을 읽기 편하게 배치하는 에디토리얼 가독성 중심 레이아웃',
    defaultSample: `<!-- layout: content-focus -->\n# 신앙과 사역의 본질에 대한 고찰\n## 긴 호흡의 글을 위한 에디토리얼 가독성 중심 레이아웃\n\n우리가 마주하는 수많은 사역의 현장 속에서 가장 중요한 것은 숫자가 아닌 본질입니다. 묵상과 설교, 심도 있는 간증 문단이 자연스럽게 눈에 들어오도록 설계되었습니다.\n\n줄 간격과 폰트 크기가 최적의 비례로 조절되어 장문의 글도 피로감 없이 편안하게 전달됩니다.`
  },
  {
    id: 'gallery',
    name: 'Image Gallery',
    nameKo: '비대칭 이미지 갤러리',
    badge: 'Gallery',
    category: 'lookbook',
    layoutPreset: 'gallery',
    align: 'left',
    iconType: 'grid',
    description: '여러 장의 시각 자료를 비대칭 전시 도록 비율로 배치하는 에디토리얼 갤러리',
    defaultSample: `<!-- layout: gallery -->\n# EDITORIAL GALLERY\n## 비대칭 전시 도록형 이미지 스프레드\n\n![컬렉션 01 - 미니멀 인테리어](https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=800&auto=format&fit=crop&q=80)\n![컬렉션 02 - 건축 조형미](https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80)`
  }
];

/**
 * Reformat an existing slide's content into a targeted predefined layout without losing text.
 */
export function reformatSlideMarkdown(
  slide: SlideData | undefined,
  layoutId: string,
  rawMarkdownBlock?: string
): string {
  const layoutDef = PREDEFINED_SLIDE_LAYOUTS.find(l => l.id === layoutId) || PREDEFINED_SLIDE_LAYOUTS[0];

  // If no existing content at all, use default sample
  if (!slide && (!rawMarkdownBlock || !rawMarkdownBlock.trim())) {
    return layoutDef.defaultSample.trim();
  }

  // 1. Gather all existing elements from SlideData
  const title = (slide?.title || 'EDITORIAL SLIDE').trim();
  let subtitle = (slide?.subtitle || '').trim();
  const category = slide?.category;
  const items = slide?.items ? [...slide.items] : [];
  const content = slide?.content ? [...slide.content] : [];
  const images = slide?.images ? [...slide.images] : [];
  const speakerNotes = slide?.speakerNotes;

  // Extract quotes and subheadings from content if available
  const existingQuotes: string[] = [];
  const regularParagraphs: string[] = [];
  const subheadings: { title: string; lines: string[] }[] = [];
  let currentSubheading: { title: string; lines: string[] } | null = null;

  for (const line of content) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (trimmed.startsWith('> ')) {
      existingQuotes.push(trimmed.replace(/^>\s*/, ''));
    } else if (trimmed.startsWith('### ')) {
      if (currentSubheading) subheadings.push(currentSubheading);
      currentSubheading = { title: trimmed.replace(/^###\s+/, ''), lines: [] };
    } else if (trimmed.startsWith('![')) {
      // Inline image already recorded or keep track
    } else {
      if (currentSubheading) {
        currentSubheading.lines.push(trimmed);
      } else {
        regularParagraphs.push(trimmed);
      }
    }
  }
  if (currentSubheading) subheadings.push(currentSubheading);

  // If subtitle is empty, but we have a paragraph or an item, promote first one if beneficial
  if (!subtitle && regularParagraphs.length > 0 && layoutId === 'big-title-centered') {
    subtitle = regularParagraphs.shift()!;
  }

  // 2. Build comment tag
  const commentParts = [`layout: ${layoutDef.layoutPreset}`];
  if (layoutDef.align && layoutDef.align !== 'left') {
    commentParts.push(`align: ${layoutDef.align}`);
  }
  if (category) {
    commentParts.push(`category: ${category}`);
  }
  const commentTag = `<!-- ${commentParts.join(', ')} -->`;

  const sections: string[] = [commentTag];

  // 3. Title & Subtitle
  sections.push(`# ${title}`);
  if (subtitle) {
    sections.push(`## ${subtitle}`);
  }

  // 4. Layout-specific formatting
  switch (layoutDef.id) {
    case 'big-title-centered': {
      // Big Title Centered: Dramatic, clean typography
      if (images.length > 0) {
        images.forEach(img => {
          sections.push(`\n![${img.alt || title}](${img.url})`);
        });
      }
      if (items.length > 0) {
        const bulletLines = items.map(it => `- ${it}`).join('\n');
        sections.push(`\n${bulletLines}`);
      }
      if (regularParagraphs.length > 0) {
        sections.push(`\n${regularParagraphs.join('\n\n')}`);
      }
      break;
    }

    case 'split-image-text': {
      // Split Image/Text: Needs an image on one side (preserve existing or insert curated editorial visual)
      let imageMarkdown = '';
      if (images.length > 0) {
        imageMarkdown = `![${images[0].alt || title}](${images[0].url})`;
      } else {
        imageMarkdown = `![사역 현장 비주얼](https://images.unsplash.com/photo-1544717305-2782549b5136?w=1200&auto=format&fit=crop&q=80)`;
      }
      sections.push(`\n${imageMarkdown}`);

      if (regularParagraphs.length > 0) {
        sections.push(`\n${regularParagraphs.join('\n\n')}`);
      }

      if (subheadings.length > 0) {
        subheadings.forEach(sub => {
          sections.push(`\n### ${sub.title}`);
          if (sub.lines.length > 0) {
            sections.push(sub.lines.map(l => (l.startsWith('-') ? l : `- ${l}`)).join('\n'));
          }
        });
      } else if (items.length > 0) {
        sections.push(`\n### 핵심 아젠다 및 전략`);
        sections.push(items.map(it => `- ${it}`).join('\n'));
      }
      break;
    }

    case 'quote-highlight': {
      // Quote Highlight: Features a blockquote and attribution
      let quoteText = '';
      let author = '';

      if (existingQuotes.length > 0) {
        quoteText = existingQuotes[0];
      } else if (items.length > 0) {
        quoteText = items[0];
      } else if (regularParagraphs.length > 0) {
        quoteText = regularParagraphs[0];
      } else {
        quoteText = subtitle || title;
      }

      // Check if quote text contains author attribution like "quote" — Author
      const dashMatch = quoteText.match(/^(.*?)\s*[—\-]\s*(.*?)$/);
      if (dashMatch) {
        quoteText = dashMatch[1].trim();
        author = dashMatch[2].trim();
      } else {
        author = category ? `${category} 선언` : '현장 사역 보고';
      }

      // Strip existing wrapping quotes
      quoteText = quoteText.replace(/^["'“](.*?)["'”]$/, '$1');

      sections.push(`\n> "${quoteText}"\n— ${author}`);

      // Remaining items or paragraphs as contextual details
      const remainingItems = existingQuotes.length > 0 ? items : items.slice(1);
      if (remainingItems.length > 0) {
        sections.push(`\n${remainingItems.map(it => `- ${it}`).join('\n')}`);
      }
      const remainingParagraphs = (existingQuotes.length === 0 && regularParagraphs.length > 0)
        ? regularParagraphs.slice(1)
        : regularParagraphs;
      if (remainingParagraphs.length > 0) {
        sections.push(`\n${remainingParagraphs.join('\n\n')}`);
      }
      break;
    }

    case 'two-column-compare': {
      // Two-Column Compare: Splits items into 2 columns
      if (subheadings.length >= 2) {
        // Already structured as multiple subheadings
        subheadings.forEach(sub => {
          sections.push(`\n### ${sub.title}`);
          if (sub.lines.length > 0) {
            sections.push(sub.lines.map(l => (l.startsWith('-') ? l : `- ${l}`)).join('\n'));
          }
        });
      } else {
        const combined = [
          ...items,
          ...regularParagraphs.map(p => p.startsWith('-') ? p.slice(1).trim() : p)
        ];

        if (combined.length === 0) {
          sections.push(`\n### 01. 현황 및 당면 과제\n- 현장 사역 환경 및 초기 인프라\n- 긴밀한 협력 네트워크 필요성\n\n### 02. 전략 및 비전\n- 지속 가능한 공동체 모델 육성\n- 2026 다음 세대 리더십 활성화`);
        } else if (combined.length === 1) {
          sections.push(`\n### 01. 핵심 분석\n- ${combined[0]}\n\n### 02. 실행 전략\n- 적극적인 파트너십 구축 및 확장`);
        } else {
          const half = Math.ceil(combined.length / 2);
          const col1 = combined.slice(0, half);
          const col2 = combined.slice(half);

          sections.push(`\n### 01. 현황 및 핵심 분석\n${col1.map(c => `- ${c}`).join('\n')}`);
          sections.push(`\n### 02. 실행 방안 및 비전\n${col2.map(c => `- ${c}`).join('\n')}`);
        }
      }
      break;
    }

    case 'feature-grid': {
      // Feature Grid: Cards formatted as items with title : desc or ### headers
      if (items.length > 0) {
        sections.push(`\n${items.map(it => `- ${it}`).join('\n')}`);
      } else if (regularParagraphs.length > 0) {
        sections.push(`\n${regularParagraphs.map((p, idx) => `- POINT 0${idx + 1} : ${p}`).join('\n')}`);
      } else {
        sections.push(`\n- STRATEGIC PILLAR 01 : 핵심 가치 및 비전\n- STRATEGIC PILLAR 02 : 현장 제자 훈련\n- STRATEGIC PILLAR 03 : 자립형 공동체 육성`);
      }
      break;
    }

    case 'content-focus': {
      if (images.length > 0) {
        images.forEach(img => {
          sections.push(`\n![${img.alt || title}](${img.url})`);
        });
      }
      if (existingQuotes.length > 0) {
        sections.push(`\n> "${existingQuotes[0]}"`);
      }
      if (regularParagraphs.length > 0) {
        sections.push(`\n${regularParagraphs.join('\n\n')}`);
      }
      if (items.length > 0) {
        sections.push(`\n${items.map(it => `- ${it}`).join('\n')}`);
      }
      break;
    }

    case 'gallery': {
      if (images.length > 0) {
        images.forEach(img => {
          sections.push(`\n![${img.alt || title}](${img.url})`);
        });
      } else {
        sections.push(`\n![컬렉션 01](https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=800&auto=format&fit=crop&q=80)`);
        sections.push(`![컬렉션 02](https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80)`);
      }
      if (regularParagraphs.length > 0) {
        sections.push(`\n${regularParagraphs.join('\n\n')}`);
      }
      if (items.length > 0) {
        sections.push(`\n${items.map(it => `- ${it}`).join('\n')}`);
      }
      break;
    }

    default:
      if (items.length > 0) {
        sections.push(`\n${items.map(it => `- ${it}`).join('\n')}`);
      }
      break;
  }

  // 5. Append speaker notes if any
  if (speakerNotes) {
    sections.push(`\n<!-- notes: ${speakerNotes} -->`);
  }

  return sections.join('\n');
}
