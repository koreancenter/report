import React from 'react';

export type IconCategory = 'faith' | 'mission' | 'strategy' | 'community' | 'media';

export interface SlideIconDefinition {
  id: string;
  name: string;
  category: IconCategory;
  categoryName: string;
  keywords: string[];
  pathD: string;
  fillD?: string; // 옵션: 내부 채움 효과 패스
  viewBox?: string;
}

export const ICON_CATEGORIES: { id: IconCategory; name: string; icon: string }[] = [
  { id: 'faith', name: '사역 · 영성', icon: '✝' },
  { id: 'mission', name: '선교 · 열방', icon: '🌐' },
  { id: 'strategy', name: '전략 · 지표', icon: '🎯' },
  { id: 'community', name: '사랑 · 공동체', icon: '♥' },
  { id: 'media', name: '미디어 · 소통', icon: '🎙' }
];

export const SLIDE_ICONS: Record<string, SlideIconDefinition> = {
  // ================= 1. 사역 & 영성 (faith) =================
  'cross': {
    id: 'cross',
    name: '성결 십자가',
    category: 'faith',
    categoryName: '사역 & 영성',
    keywords: ['십자가', '예수', '구원', '복음', '사역', 'cross', 'jesus', 'salvation', 'church'],
    pathD: 'M12 2v20M6 8h12M10 2h4M10 22h4M6 6v4M18 6v4'
  },
  'bible': {
    id: 'bible',
    name: '거룩한 성경',
    category: 'faith',
    categoryName: '사역 & 영성',
    keywords: ['성경', '말씀', '구절', '경전', 'bible', 'scripture', 'word', 'book'],
    pathD: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15zM12 6v6M10 8h4'
  },
  'dove': {
    id: 'dove',
    name: '성령의 비둘기',
    category: 'faith',
    categoryName: '사역 & 영성',
    keywords: ['비둘기', '성령', '평화', '은혜', 'dove', 'spirit', 'peace', 'grace'],
    pathD: 'M3 13c3.5-1 7 0 9 2.5 2-4 6-6.5 9-6.5-1 4-3.5 7-7.5 8.5 2 2 4.5 3 7.5 3-4 1.5-8.5.5-11-2.5L7 20l-1-4-3-3z'
  },
  'praying-hands': {
    id: 'praying-hands',
    name: '기도하는 손',
    category: 'faith',
    categoryName: '사역 & 영성',
    keywords: ['기도', '간구', '경건', '손', 'prayer', 'pray', 'hands', 'worship'],
    pathD: 'M12 3v12m-3-9.5c0 2 .5 4 1.5 6l1.5 6.5m3-12.5c0 2-.5 4-1.5 6L12 18m-4-7l-2 3.5c-.8 1.4-.4 3.2 1 4l3 2m8-9.5l2 3.5c.8 1.4.4 3.2-1 4l-3 2'
  },
  'church': {
    id: 'church',
    name: '교회 · 성전',
    category: 'faith',
    categoryName: '사역 & 영성',
    keywords: ['교회', '성전', '예배당', '사역지', 'church', 'temple', 'cathedral', 'chapel'],
    pathD: 'M12 2v4M10 4h4M4 22V12l8-5 8 5v10H4zM10 22v-5a2 2 0 0 1 4 0v5M9 13h6'
  },
  'flame': {
    id: 'flame',
    name: '부흥의 불꽃',
    category: 'faith',
    categoryName: '사역 & 영성',
    keywords: ['불꽃', '부흥', '성령', '열정', '뜨거움', 'flame', 'fire', 'revival', 'passion'],
    pathD: 'M12 2c1 3.5 4 6 4 9.5a6 6 0 1 1-12 0c0-3.5 3-6 4-9.5 0 0 1 2 1 4 1-1 3-3 3-4z'
  },
  'wheat': {
    id: 'wheat',
    name: '밀알과 추수',
    category: 'faith',
    categoryName: '사역 & 영성',
    keywords: ['밀알', '추수', '곡식', '결실', '열매', 'wheat', 'harvest', 'grain', 'fruit'],
    pathD: 'M12 22V8m-2 4c-2 0-3-1.5-3-3s2-2 3-1m4 4c2 0 3-1.5 3-3s-2-2-3-1m-4-3c-2 0-3-1.5-3-3s2-2 3-1m4 0c2 0 3-1.5 3-3s-2-2-3-1M12 2v4'
  },
  'chalice': {
    id: 'chalice',
    name: '성찬 잔',
    category: 'faith',
    categoryName: '사역 & 영성',
    keywords: ['성찬', '잔', '포도주', '보혈', '은혜', 'chalice', 'communion', 'cup', 'wine'],
    pathD: 'M6 4h12v4a6 6 0 0 1-5 5.92V18h3v3H8v-3h3v-4.08A6 6 0 0 1 6 8V4zm0 2h12'
  },
  'crown': {
    id: 'crown',
    name: '생명의 면류관',
    category: 'faith',
    categoryName: '사역 & 영성',
    keywords: ['면류관', '왕관', '승리', '영광', 'crown', 'king', 'glory', 'victory'],
    pathD: 'M3 18l2-11 5 4 2-6 2 6 5-4 2 11H3zm0 0v2h18v-2'
  },
  'beacon': {
    id: 'beacon',
    name: '등대와 빛',
    category: 'faith',
    categoryName: '사역 & 영성',
    keywords: ['등대', '빛', '인도', '소망', '안내', 'beacon', 'lighthouse', 'light', 'guide'],
    pathD: 'M9 22h6m-4-19l1-1 1 1v2h-2V3zm-1 2l-2 17h8L14 5H10zm-6 2l3 2m11-2l-3 2m-8 6h8'
  },

  // ================= 2. 선교 & 열방 (mission) =================
  'globe': {
    id: 'globe',
    name: '지구본 · 열방',
    category: 'mission',
    categoryName: '선교 & 열방',
    keywords: ['지구', '열방', '세계', '선교', '글로벌', 'globe', 'world', 'mission', 'nations'],
    pathD: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm-10-10h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z'
  },
  'compass': {
    id: 'compass',
    name: '사명 나침반',
    category: 'mission',
    categoryName: '선교 & 열방',
    keywords: ['나침반', '방향', '길', '목적', '비전', 'compass', 'direction', 'navigation', 'vision'],
    pathD: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm4.24-14.24l-2.83 7.07-7.07 2.83 2.83-7.07 7.07-2.83z'
  },
  'anchor': {
    id: 'anchor',
    name: '소망의 닻',
    category: 'mission',
    categoryName: '선교 & 열방',
    keywords: ['닻', '소망', '믿음', '견고함', '안식', 'anchor', 'hope', 'faith', 'steady'],
    pathD: 'M12 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 4v16m-7-5a7 7 0 0 0 14 0M5 13h2m10 0h2M7 9h10'
  },
  'rocket': {
    id: 'rocket',
    name: '도약 로켓',
    category: 'mission',
    categoryName: '선교 & 열방',
    keywords: ['로켓', '도약', '출항', '발사', '성장', 'rocket', 'launch', 'leap', 'startup'],
    pathD: 'M4.5 16.5c-1.5 1.5-2 4.5-2 4.5s3-.5 4.5-2l10-10c.8-.8 1-2.2.2-3s-2.2-.6-3 .2l-9.7 10.3zM15 5l4 4M9 15l-3 3M15 9l-6 6'
  },
  'mountain': {
    id: 'mountain',
    name: '개척의 산',
    category: 'mission',
    categoryName: '선교 & 열방',
    keywords: ['산', '정상', '개척', '도전', '돌파', 'mountain', 'summit', 'pioneer', 'peak'],
    pathD: 'M2 20L10 6l4 7 3-5 5 12H2zm6-4l2-3 2 3'
  },
  'flag': {
    id: 'flag',
    name: '승리의 깃발',
    category: 'mission',
    categoryName: '선교 & 열방',
    keywords: ['깃발', '선포', '승리', '사역', '표식', 'flag', 'banner', 'victory', 'proclaim'],
    pathD: 'M4 22V2m0 1c5-2 8 3 13 0v10c-5 3-8-2-13 0'
  },
  'megaphone': {
    id: 'megaphone',
    name: '복음 확성기',
    category: 'mission',
    categoryName: '선교 & 열방',
    keywords: ['확성기', '선포', '외침', '전파', '전도', 'megaphone', 'announce', 'shout', 'evangelism'],
    pathD: 'M3 11l13-5v12L3 13v-2zm13-1l5-2v8l-5-2M6 13v6a2 2 0 0 0 2 2h1v-8'
  },
  'handshake': {
    id: 'handshake',
    name: '연합과 동역',
    category: 'mission',
    categoryName: '선교 & 열방',
    keywords: ['악수', '동역', '연합', '협력', '화해', 'handshake', 'partnership', 'unity', 'alliance'],
    pathD: 'M2 13l4-4 4 4 4-4 8 8-4 4-4-4-4 4-8-8zm9-3l2-2m-5 9l2-2'
  },
  'footprints': {
    id: 'footprints',
    name: '선교의 발걸음',
    category: 'mission',
    categoryName: '선교 & 열방',
    keywords: ['발걸음', '발자취', '행진', '순종', 'footprints', 'walk', 'journey', 'steps'],
    pathD: 'M6 10c1.5 0 2.5 2 2.5 4.5S7.5 19 6 19s-2.5-2-2.5-4.5S4.5 10 6 10zm12-5c1.5 0 2.5 2 2.5 4.5S19.5 14 18 14s-2.5-2-2.5-4.5S16.5 5 18 5zm-12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm12-5a1 1 0 1 0 0 2 1 1 0 0 0 0-2z'
  },
  'ship': {
    id: 'ship',
    name: '은혜의 방주',
    category: 'mission',
    categoryName: '선교 & 열방',
    keywords: ['배', '항해', '방주', '바다', '선교선', 'ship', 'ark', 'voyage', 'boat'],
    pathD: 'M2 19c3 1.5 6 1.5 9 0 3 1.5 6 1.5 9 0 1 0 2-.5 2-.5l-2-7H4l-2 7.5zm10-7V3l6 5h-6zM8 8l4-3v6H8z'
  },

  // ================= 3. 전략 & 지표 (strategy) =================
  'target': {
    id: 'target',
    name: '목표 타겟',
    category: 'strategy',
    categoryName: '전략 & 지표',
    keywords: ['타겟', '목표', '과녁', '도달', '집중', 'target', 'goal', 'focus', 'objective'],
    pathD: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm0-4a6 6 0 1 0 0-12 6 6 0 0 0 0 12zm0-4a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'
  },
  'growth-chart': {
    id: 'growth-chart',
    name: '성장 그래프',
    category: 'strategy',
    categoryName: '전략 & 지표',
    keywords: ['차트', '그래프', '성장', '상승', '통계', 'chart', 'growth', 'trending', 'stats'],
    pathD: 'M3 21h18M3 17l6-6 4 4 8-8m-4 0h4v4'
  },
  'trophy': {
    id: 'trophy',
    name: '영광의 트로피',
    category: 'strategy',
    categoryName: '전략 & 지표',
    keywords: ['트로피', '승리', '상', '성취', '우승', 'trophy', 'winner', 'achievement', 'award'],
    pathD: 'M6 9V4h12v5a6 6 0 0 1-5 5.92V18h4v3H7v-3h4v-3.08A6 6 0 0 1 6 9zm-4-3h4v4H2zm16 0h4v4h-4z'
  },
  'lightbulb': {
    id: 'lightbulb',
    name: '영감과 지혜',
    category: 'strategy',
    categoryName: '전략 & 지표',
    keywords: ['전구', '영감', '아이디어', '지혜', '발견', 'lightbulb', 'idea', 'wisdom', 'insight'],
    pathD: 'M9 18h6m-5 3h4M12 2a7 7 0 0 0-5 11.9v2.1h10v-2.1A7 7 0 0 0 12 2z'
  },
  'shield-check': {
    id: 'shield-check',
    name: '믿음의 방패',
    category: 'strategy',
    categoryName: '전략 & 지표',
    keywords: ['방패', '보호', '확증', '안전', '진리', 'shield', 'protect', 'check', 'security'],
    pathD: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zm-3-10l2 2 4-4'
  },
  'key': {
    id: 'key',
    name: '핵심 열쇠',
    category: 'strategy',
    categoryName: '전략 & 지표',
    keywords: ['열쇠', '핵심', '해결', '열림', '비밀', 'key', 'solution', 'unlock', 'core'],
    pathD: 'M21 2l-9.5 9.5a5 5 0 1 0 2.5 2.5L16 12l2 2 3-3-2-2 2-2zM6.5 17.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z'
  },
  'gem': {
    id: 'gem',
    name: '존귀한 보석',
    category: 'strategy',
    categoryName: '전략 & 지표',
    keywords: ['보석', '다이아', '가치', '존귀', '보물', 'gem', 'diamond', 'treasure', 'value'],
    pathD: 'M6 3h12l4 6-10 12L2 9l4-6zm-4 6h20M7.5 3l4.5 18 4.5-18'
  },
  'clock': {
    id: 'clock',
    name: '카이로스 시계',
    category: 'strategy',
    categoryName: '전략 & 지표',
    keywords: ['시계', '시간', '때', '카이로스', '약속', 'clock', 'time', 'kairos', 'hour'],
    pathD: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm0-15v5l3 3'
  },
  'puzzle': {
    id: 'puzzle',
    name: '조화의 퍼즐',
    category: 'strategy',
    categoryName: '전략 & 지표',
    keywords: ['퍼즐', '조화', '맞물림', '해결', '연결', 'puzzle', 'cooperation', 'fit', 'solution'],
    pathD: 'M19 14v4a2 2 0 0 1-2 2h-4a1.5 1.5 0 0 1-3 0H6a2 2 0 0 1-2-2v-4a1.5 1.5 0 0 0 0-3V7a2 2 0 0 1 2-2h4a1.5 1.5 0 0 1 3 0h4a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 0 3z'
  },
  'scale': {
    id: 'scale',
    name: '공의의 저울',
    category: 'strategy',
    categoryName: '전략 & 지표',
    keywords: ['저울', '공의', '정의', '균형', '진리', 'scale', 'justice', 'balance', 'truth'],
    pathD: 'M12 3v18m-7 0h14M3 7l4 7h-8l4-7zm18 0l4 7h-8l4-7zM2 7h20'
  },

  // ================= 4. 사랑 & 공동체 (community) =================
  'heart': {
    id: 'heart',
    name: '아가페 사랑',
    category: 'community',
    categoryName: '사랑 & 공동체',
    keywords: ['하트', '사랑', '자비', '따뜻함', '아가페', 'heart', 'love', 'mercy', 'agape'],
    pathD: 'M19.5 13.572l-7.5 7.428-7.5-7.428A5 5 0 1 1 12 6.5a5 5 0 1 1 7.5 7.072z'
  },
  'sprout': {
    id: 'sprout',
    name: '새 생명 새싹',
    category: 'community',
    categoryName: '사랑 & 공동체',
    keywords: ['새싹', '새생명', '성장', '자람', '양육', 'sprout', 'seedling', 'growth', 'new life'],
    pathD: 'M2 22h20M12 22v-9m0 0a5 5 0 0 1-5-5c3 0 5 2 5 5zm0 0a5 5 0 0 0 5-5c-3 0-5 2-5 5z'
  },
  'tree': {
    id: 'tree',
    name: '생명나무',
    category: 'community',
    categoryName: '사랑 & 공동체',
    keywords: ['나무', '생명나무', '풍성', '그늘', '열매', 'tree', 'life', 'fruitful', 'shelter'],
    pathD: 'M12 22v-6m-4 6h8M12 3a7 7 0 0 0-6.8 5.5A5.5 5.5 0 0 0 7 19h10a5.5 5.5 0 0 0 1.8-10.5A7 7 0 0 0 12 3z'
  },
  'water-drop': {
    id: 'water-drop',
    name: '은혜의 생수',
    category: 'community',
    categoryName: '사랑 & 공동체',
    keywords: ['물방울', '생수', '단비', '은혜', '세례', 'water', 'drop', 'grace', 'baptism'],
    pathD: 'M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z'
  },
  'sun': {
    id: 'sun',
    name: '의의 태양',
    category: 'community',
    categoryName: '사랑 & 공동체',
    keywords: ['태양', '해', '빛', '아침', '새날', 'sun', 'morning', 'light', 'dawn'],
    pathD: 'M12 1v2m0 18v2M4.22 4.22l1.42 1.42m12.72 12.72l1.42 1.42M1 12h2m18 0h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z'
  },
  'star': {
    id: 'star',
    name: '인도하는 별',
    category: 'community',
    categoryName: '사랑 & 공동체',
    keywords: ['별', '인도', '동방박사', '빛', '희망', 'star', 'hope', 'guide', 'shine'],
    pathD: 'M12 2l2.4 7.2h7.6l-6.1 4.5 2.3 7.3-6.2-4.6-6.2 4.6 2.3-7.3-6.1-4.5h7.6z'
  },
  'gift': {
    id: 'gift',
    name: '축복의 선물',
    category: 'community',
    categoryName: '사랑 & 공동체',
    keywords: ['선물', '축복', '은혜', '나눔', '선사', 'gift', 'blessing', 'present', 'grace'],
    pathD: 'M20 12v10H4V12m18-4v4H2V8h20zM12 8v14M7.5 8a2.5 2.5 0 0 1 0-5c2 0 4.5 5 4.5 5s2.5-5 4.5-5a2.5 2.5 0 1 1 0 5'
  },
  'people': {
    id: 'people',
    name: '성도 공동체',
    category: 'community',
    categoryName: '사랑 & 공동체',
    keywords: ['사람들', '공동체', '성도', '무리', '연합', 'people', 'community', 'crowd', 'together'],
    pathD: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm14 10v-2a4 4 0 0 0-3-3.87m-4-12a4 4 0 0 1 0 7.75'
  },
  'candle': {
    id: 'candle',
    name: '세상의 빛 촛불',
    category: 'community',
    categoryName: '사랑 & 공동체',
    keywords: ['촛불', '양초', '빛', '헌신', '밝힘', 'candle', 'light', 'flame', 'devotion'],
    pathD: 'M9 21h6m-5-10h4v10h-4V11zm2-9c1 1.5 2 2.5 2 4s-1 2-2 2-2-.5-2-2 1-2.5 2-4z'
  },
  'umbrella': {
    id: 'umbrella',
    name: '피난처 우산',
    category: 'community',
    categoryName: '사랑 & 공동체',
    keywords: ['우산', '피난처', '안식처', '돌봄', '보호', 'umbrella', 'refuge', 'shelter', 'care'],
    pathD: 'M12 2v2m0 0a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9zm0 9v7a2 2 0 1 0 4 0'
  },

  // ================= 5. 미디어 & 소통 (media) =================
  'scroll': {
    id: 'scroll',
    name: '언약의 두루마리',
    category: 'media',
    categoryName: '미디어 & 소통',
    keywords: ['두루마리', '문서', '계약', '언약', '역사', 'scroll', 'parchment', 'covenant', 'document'],
    pathD: 'M19 17V5a2 2 0 0 0-2-2H4a2 2 0 0 0 0 4h1a2 2 0 0 1 2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2zm-14-12a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm4 4h8m-8 4h8m-8 4h5'
  },
  'quill': {
    id: 'quill',
    name: '기록의 펜',
    category: 'media',
    categoryName: '미디어 & 소통',
    keywords: ['깃펜', '펜', '기록', '서술', '문서', 'quill', 'pen', 'write', 'author'],
    pathD: 'M21 2c-3 1-8 4-11 9L4 21l3-1 7-7c5-3 8-8 7-11zm-8 8l3 3'
  },
  'microphone': {
    id: 'microphone',
    name: '선포 마이크',
    category: 'media',
    categoryName: '미디어 & 소통',
    keywords: ['마이크', '설교', '스피치', '선포', '음성', 'microphone', 'preach', 'speech', 'voice'],
    pathD: 'M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zm7 9a7 7 0 0 1-14 0M12 18v4m-4 0h8'
  },
  'broadcast': {
    id: 'broadcast',
    name: '온라인 방송',
    category: 'media',
    categoryName: '미디어 & 소통',
    keywords: ['방송', '송출', '라디오', '전파', '라이브', 'broadcast', 'radio', 'live', 'stream'],
    pathD: 'M4.93 4.93a10 10 0 0 1 14.14 0M7.76 7.76a6 6 0 0 1 8.48 0M12 12a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm0 0v8m-3 0h6'
  },
  'chat': {
    id: 'chat',
    name: '성도의 교제',
    category: 'media',
    categoryName: '미디어 & 소통',
    keywords: ['대화', '교제', '소통', '채팅', '나눔', 'chat', 'dialogue', 'fellowship', 'message'],
    pathD: 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z'
  },
  'video': {
    id: 'video',
    name: '영상 미디어',
    category: 'media',
    categoryName: '미디어 & 소통',
    keywords: ['영상', '비디오', '미디어', '영화', '콘텐츠', 'video', 'media', 'movie', 'content'],
    pathD: 'M15 10l5-3v10l-5-3v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v4z'
  },
  'bell': {
    id: 'bell',
    name: '사명의 종',
    category: 'media',
    categoryName: '미디어 & 소통',
    keywords: ['종', '알림', '경종', '소식', '전파', 'bell', 'alert', 'chime', 'news'],
    pathD: 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9zm-4.27 13a2 2 0 0 1-3.46 0'
  },
  'certificate': {
    id: 'certificate',
    name: '파송과 수료',
    category: 'media',
    categoryName: '미디어 & 소통',
    keywords: ['증서', '수료', '파송', '임직', '인증', 'certificate', 'commission', 'diploma'],
    pathD: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h4'
  }
};

export const SLIDE_ICON_LIST: SlideIconDefinition[] = Object.values(SLIDE_ICONS);

/**
 * 고화질 SVG 아이콘을 React 컴포넌트로 렌더링
 */
export const SlideIconSvg: React.FC<{
  id: string;
  size?: number | string;
  className?: string;
  color?: string;
  strokeWidth?: number;
}> = ({
  id,
  size = 24,
  className = '',
  color = 'currentColor',
  strokeWidth = 1.8
}) => {
  const icon = SLIDE_ICONS[id];
  if (!icon) return null;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={icon.viewBox || "0 0 24 24"}
      width={size}
      height={size}
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`inline-block shrink-0 ${className}`}
      aria-label={icon.name}
    >
      <path d={icon.pathD} />
      {icon.fillD && <path d={icon.fillD} fill={color} fillOpacity="0.2" />}
    </svg>
  );
};

/**
 * 아이콘 ID를 유연하게 찾아주는 함수
 * 지원 형식:
 * 1) 기본 ID: 'cross', 'bible', 'globe'
 * 2) 접두사 형태: 'icon-cross', 'icon-bible', 'icon-globe'
 * 3) 한국어 별칭: '십자가' -> 'cross', '성경' -> 'bible', '불꽃' -> 'flame' 등
 */
export function resolveIconId(input: string): string | null {
  if (!input) return null;
  const raw = input.toLowerCase().trim().replace(/^:|:$/g, '');
  
  // 1. 직접 ID 일치
  if (SLIDE_ICONS[raw]) return raw;

  // 2. 'icon-' 접두사 제거 매칭 (예: icon-cross -> cross, icon-bible -> bible)
  if (raw.startsWith('icon-')) {
    const stripped = raw.substring(5);
    if (SLIDE_ICONS[stripped]) return stripped;
  }

  // 3. 한국어 별칭 / 키워드 매칭
  const koreanMap: Record<string, string> = {
    '십자가': 'cross',
    '성경': 'bible',
    '말씀': 'bible',
    '비둘기': 'dove',
    '기도': 'praying-hands',
    '교회': 'church',
    '불꽃': 'flame',
    '추수': 'wheat',
    '밀알': 'wheat',
    '성찬': 'chalice',
    '면류관': 'crown',
    '등대': 'beacon',
    '지구': 'globe',
    '열방': 'globe',
    '나침반': 'compass',
    '닻': 'anchor',
    '로켓': 'rocket',
    '산': 'mountain',
    '깃발': 'flag',
    '확성기': 'megaphone',
    '동역': 'handshake',
    '발걸음': 'footprints',
    '방주': 'ship',
    '타겟': 'target',
    '목표': 'target',
    '차트': 'growth-chart',
    '트로피': 'trophy',
    '전구': 'lightbulb',
    '지혜': 'lightbulb',
    '방패': 'shield-check',
    '열쇠': 'key',
    '보석': 'gem',
    '시계': 'clock',
    '퍼즐': 'puzzle',
    '저울': 'scale',
    '하트': 'heart',
    '사랑': 'heart',
    '새싹': 'sprout',
    '나무': 'tree',
    '물방울': 'water-drop',
    '생수': 'water-drop',
    '태양': 'sun',
    '별': 'star',
    '선물': 'gift',
    '성도': 'people',
    '촛불': 'candle',
    '우산': 'umbrella',
    '두루마리': 'scroll',
    '펜': 'quill',
    '마이크': 'microphone',
    '방송': 'broadcast',
    '채팅': 'chat',
    '대화': 'chat',
    '비디오': 'video',
    '영상': 'video',
    '종': 'bell',
    '증서': 'certificate'
  };

  if (koreanMap[raw]) {
    return koreanMap[raw];
  }

  return null;
}

/**
 * HTML 내보내기용 Raw SVG 문자열 생성
 */
export function getSlideIconSvgString(
  id: string,
  options?: { size?: number; color?: string; className?: string; strokeWidth?: number }
): string {
  const resolvedId = resolveIconId(id);
  if (!resolvedId) return '';
  const icon = SLIDE_ICONS[resolvedId];
  if (!icon) return '';

  const size = options?.size ?? 24;
  const color = options?.color ?? 'currentColor';
  const className = options?.className ? ` class="${options.className}"` : '';
  const strokeWidth = options?.strokeWidth ?? 1.8;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${icon.viewBox || '0 0 24 24'}" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${className} style="vertical-align: middle; display: inline-block;"><path d="${icon.pathD}" />${icon.fillD ? `<path d="${icon.fillD}" fill="${color}" fill-opacity="0.2" />` : ''}</svg>`;
}

const EXPLICIT_LINE_BREAK_REGEX = /[ \t]*(?:<br\s*\/?>|\\\\|\\n|\r?\n)[ \t]*/gi;

export function convertExplicitLineBreaksToHtml(text: string): string {
  if (!text) return text;
  if (/^!\[(.*?)\]\s*\((.*?)\)$/.test(text.trim())) return text;
  return text.replace(EXPLICIT_LINE_BREAK_REGEX, '<br />');
}

function renderIconTokensInSingleSegment(
  text: string,
  iconSize: number,
  iconClassName: string,
  keyPrefix: string
): React.ReactNode {
  if (!text) return text;
  const tokenRegex = /:([a-zA-Z0-9가-힣_-]+):/g;
  if (!tokenRegex.test(text)) {
    return text;
  }

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  tokenRegex.lastIndex = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    const rawToken = match[1];
    if (match.index > lastIndex) {
      parts.push(text.substring(lastIndex, match.index));
    }

    const resolvedId = resolveIconId(rawToken);
    if (resolvedId && SLIDE_ICONS[resolvedId]) {
      parts.push(
        <span key={`${keyPrefix}-icon-${match.index}`} className="inline-flex items-center align-middle mx-1">
          <SlideIconSvg
            id={resolvedId}
            size={iconSize}
            className={iconClassName}
          />
        </span>
      );
    } else {
      parts.push(match[0]);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }

  return <>{parts}</>;
}

function renderIconTokensOnly(
  text: string,
  iconSize: number,
  iconClassName: string,
  keyPrefix: string
): React.ReactNode {
  if (!text) return text;

  EXPLICIT_LINE_BREAK_REGEX.lastIndex = 0;
  if (!EXPLICIT_LINE_BREAK_REGEX.test(text)) {
    return renderIconTokensInSingleSegment(text, iconSize, iconClassName, keyPrefix);
  }

  EXPLICIT_LINE_BREAK_REGEX.lastIndex = 0;
  const segments = text.split(EXPLICIT_LINE_BREAK_REGEX);
  const nodes: React.ReactNode[] = [];

  segments.forEach((seg, idx) => {
    if (idx > 0) {
      nodes.push(<br key={`${keyPrefix}-br-${idx}`} />);
    }
    if (seg) {
      nodes.push(
        <React.Fragment key={`${keyPrefix}-seg-${idx}`}>
          {renderIconTokensInSingleSegment(seg, iconSize, iconClassName, `${keyPrefix}-s${idx}`)}
        </React.Fragment>
      );
    }
  });

  return <>{nodes}</>;
}

/**
 * 텍스트 문자열 내의 인라인 마크다운(**굵게**, *기울임*, ~~취소선~~, `코드`),
 * 명시적 줄바꿈(<br>, \\, \n), 및 아이콘 숏코드(:icon-cross:, :십자가: 등)를 감지하여 React 요소로 안전하게 분할 렌더링
 */
export function renderTextWithIcons(
  text: string,
  iconSize: number = 28,
  iconClassName: string = 'mr-1.5 align-middle text-[#8EC5FC]'
): React.ReactNode {
  if (!text || typeof text !== 'string') return text;

  const inlineMdRegex =
    /`([^`\n]+)`|\*\*\*((?:(?!\*\*\*)[\s\S])+?)\*\*\*|\*\*((?:(?!\*\*)[\s\S])+?)\*\*|~~((?:(?!~~)[\s\S])+?)~~|\*\*|\*([^*]+?)\*/g;
  if (!inlineMdRegex.test(text)) {
    return renderIconTokensOnly(text, iconSize, iconClassName, 'root');
  }

  inlineMdRegex.lastIndex = 0;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = inlineMdRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(
        <React.Fragment key={`txt-${lastIndex}`}>
          {renderIconTokensOnly(text.substring(lastIndex, match.index), iconSize, iconClassName, `t${lastIndex}`)}
        </React.Fragment>
      );
    }

    if (match[1] !== undefined) {
      nodes.push(
        <code key={`c-${match.index}`} className="font-mono text-[0.86em] px-1.5 py-0.5 rounded-[2px] bg-current/[0.08] border border-current/15">
          {match[1]}
        </code>
      );
    } else if (match[2] !== undefined) {
      nodes.push(
        <strong key={`bi-${match.index}`} className="font-extrabold">
          <em className="italic">
            {renderTextWithIcons(match[2], iconSize, iconClassName)}
          </em>
        </strong>
      );
    } else if (match[3] !== undefined) {
      nodes.push(
        <strong key={`b-${match.index}`} className="font-extrabold">
          {renderTextWithIcons(match[3], iconSize, iconClassName)}
        </strong>
      );
    } else if (match[4] !== undefined) {
      nodes.push(
        <del key={`s-${match.index}`} className="line-through opacity-70">
          {renderTextWithIcons(match[4], iconSize, iconClassName)}
        </del>
      );
    } else if (match[5] !== undefined) {
      nodes.push(
        <em key={`i-${match.index}`} className="italic">
          {renderTextWithIcons(match[5], iconSize, iconClassName)}
        </em>
      );
    }
    // Note: when all groups are undefined, an unmatched `**` was consumed and intentionally stripped.

    lastIndex = inlineMdRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(
      <React.Fragment key={`tail-${lastIndex}`}>
        {renderIconTokensOnly(text.substring(lastIndex), iconSize, iconClassName, `tail${lastIndex}`)}
      </React.Fragment>
    );
  }

  return <>{nodes}</>;
}

/**
 * HTML 내보내기용: 인라인 마크다운(**굵게**, *기울임*, ~~취소선~~, `코드`)을 HTML 태그로 변환
 */
export function convertInlineMarkdownToHtml(text: string): string {
  if (!text || typeof text !== 'string') return text;
  if (/^!\[(.*?)\]\s*\((.*?)\)$/.test(text.trim())) return text;

  const inlineMdRegex =
    /`([^`\n]+)`|\*\*\*((?:(?!\*\*\*)[\s\S])+?)\*\*\*|\*\*((?:(?!\*\*)[\s\S])+?)\*\*|~~((?:(?!~~)[\s\S])+?)~~|\*\*|\*([^*]+?)\*/g;

  return text.replace(inlineMdRegex, (_full, codeText, biText, bText, sText, iText) => {
    if (codeText !== undefined) {
      return `<code style="font-family: monospace; font-size: 0.86em; padding: 2px 6px; border-radius: 2px; background: rgba(128,128,128,0.12);">${codeText}</code>`;
    }
    if (biText !== undefined) {
      return `<strong style="font-weight: 800;"><em style="font-style: italic;">${convertInlineMarkdownToHtml(biText)}</em></strong>`;
    }
    if (bText !== undefined) {
      return `<strong style="font-weight: 800;">${convertInlineMarkdownToHtml(bText)}</strong>`;
    }
    if (sText !== undefined) {
      return `<del style="text-decoration: line-through; opacity: 0.7;">${convertInlineMarkdownToHtml(sText)}</del>`;
    }
    if (iText !== undefined) {
      return `<em style="font-style: italic;">${convertInlineMarkdownToHtml(iText)}</em>`;
    }
    return '';
  });
}

/**
 * HTML 내보내기용: 텍스트 내의 아이콘 숏코드(:icon-cross:, :cross: 등)를 인라인 SVG 코드로 일괄 변환
 */
export function replaceIconTokensWithSvg(
  text: string,
  size: number = 24,
  color: string = 'currentColor'
): string {
  if (!text) return text;
  return text.replace(/:([a-zA-Z0-9가-힣_-]+):/g, (match, rawToken) => {
    const resolvedId = resolveIconId(rawToken);
    if (resolvedId && SLIDE_ICONS[resolvedId]) {
      return getSlideIconSvgString(resolvedId, { size, color });
    }
    return match;
  });
}

function buildRenderedCharMap(rawText: string): Array<{ start: number; end: number }> {
  const charMap: Array<{ start: number; end: number }> = [];

  const pushPlainTextWithBreaksAndIcons = (segment: string, baseOffset: number) => {
    const breakRegex = /[ \t]*(?:<br\s*\/?>|\\\\|\\n|\r?\n)[ \t]*/gi;
    let last = 0;
    let m: RegExpExecArray | null;

    const pushSegmentWithoutBreaks = (sub: string, subOffset: number) => {
      const iconRegex = /:([a-zA-Z0-9가-힣_-]+):/g;
      let iLast = 0;
      let im: RegExpExecArray | null;
      while ((im = iconRegex.exec(sub)) !== null) {
        for (let k = iLast; k < im.index; k++) {
          charMap.push({ start: subOffset + k, end: subOffset + k + 1 });
        }
        const resolved = resolveIconId(im[1]);
        if (!(resolved && SLIDE_ICONS[resolved])) {
          for (let k = im.index; k < iconRegex.lastIndex; k++) {
            charMap.push({ start: subOffset + k, end: subOffset + k + 1 });
          }
        }
        iLast = iconRegex.lastIndex;
      }
      for (let k = iLast; k < sub.length; k++) {
        charMap.push({ start: subOffset + k, end: subOffset + k + 1 });
      }
    };

    while ((m = breakRegex.exec(segment)) !== null) {
      if (m.index > last) {
        pushSegmentWithoutBreaks(segment.slice(last, m.index), baseOffset + last);
      }
      last = breakRegex.lastIndex;
    }
    if (last < segment.length) {
      pushSegmentWithoutBreaks(segment.slice(last), baseOffset + last);
    }
  };

  const walkInlineMarkdown = (segment: string, baseOffset: number) => {
    const inlineMdRegex =
      /`([^`\n]+)`|\*\*\*((?:(?!\*\*\*)[\s\S])+?)\*\*\*|\*\*((?:(?!\*\*)[\s\S])+?)\*\*|~~((?:(?!~~)[\s\S])+?)~~|\*\*|\*([^*]+?)\*/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = inlineMdRegex.exec(segment)) !== null) {
      if (m.index > last) {
        pushPlainTextWithBreaksAndIcons(segment.slice(last, m.index), baseOffset + last);
      }
      if (m[1] !== undefined) {
        // `code`
        const innerOffset = baseOffset + m.index + 1;
        for (let k = 0; k < m[1].length; k++) {
          charMap.push({ start: innerOffset + k, end: innerOffset + k + 1 });
        }
      } else if (m[2] !== undefined) {
        walkInlineMarkdown(m[2], baseOffset + m.index + 3);
      } else if (m[3] !== undefined) {
        walkInlineMarkdown(m[3], baseOffset + m.index + 2);
      } else if (m[4] !== undefined) {
        walkInlineMarkdown(m[4], baseOffset + m.index + 2);
      } else if (m[5] !== undefined) {
        walkInlineMarkdown(m[5], baseOffset + m.index + 1);
      }
      last = inlineMdRegex.lastIndex;
    }
    if (last < segment.length) {
      pushPlainTextWithBreaksAndIcons(segment.slice(last), baseOffset + last);
    }
  };

  const linkRegex = /\[([^\]]+)\]\((#[^)]+|https?:\/\/[^\s)]+)\)/g;
  let lastLink = 0;
  let lm: RegExpExecArray | null;
  while ((lm = linkRegex.exec(rawText)) !== null) {
    if (lm.index > lastLink) {
      walkInlineMarkdown(rawText.slice(lastLink, lm.index), lastLink);
    }
    walkInlineMarkdown(lm[1], lm.index + 1);
    lastLink = linkRegex.lastIndex;
  }
  if (lastLink < rawText.length) {
    walkInlineMarkdown(rawText.slice(lastLink), lastLink);
  }

  return charMap;
}

/**
 * 캔버스 DOM 선택 범위(plainStart, plainEnd)를 원본 마크다운 문자열 인덱스(start, end)로 정밀 역매핑합니다.
 */
export function mapRenderedRangeToRawRange(
  rawText: string,
  plainStart: number,
  plainEnd: number
): { start: number; end: number } | null {
  if (!rawText || plainStart < 0 || plainEnd <= plainStart) return null;
  const charMap = buildRenderedCharMap(rawText);
  if (charMap.length === 0 || plainStart >= charMap.length) {
    return null;
  }

  const clampedStart = Math.max(0, Math.min(plainStart, charMap.length - 1));
  const clampedLast = Math.max(clampedStart, Math.min(plainEnd - 1, charMap.length - 1));

  return {
    start: charMap[clampedStart].start,
    end: charMap[clampedLast].end,
  };
}

/**
 * 캔버스 DOM 단일 커서 위치(plainOffset)를 원본 마크다운 문자열 인덱스로 정밀 역매핑합니다.
 */
export function mapRenderedOffsetToRawOffset(rawText: string, plainOffset: number): number {
  if (!rawText) return 0;
  const charMap = buildRenderedCharMap(rawText);
  if (charMap.length === 0) return rawText.length;
  if (plainOffset <= 0) return charMap[0].start;
  if (plainOffset >= charMap.length) return charMap[charMap.length - 1].end;
  return charMap[plainOffset].start;
}
