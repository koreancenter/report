export type BiblicalCategory = 'worship' | 'missions' | 'nextgen' | 'prayer';

export interface BiblicalImageItem {
  id: string;
  title: string;
  scripture: string;
  category: BiblicalCategory;
  categoryLabel: string;
  url: string;
  thumbUrl: string;
  aspectRatio: '16:9';
  tags?: string[];
}

export const BIBLICAL_CATEGORIES = [
  { id: 'all', label: '전체' },
  { id: 'worship', label: '예배 · 말씀' },
  { id: 'missions', label: '선교 · 현장' },
  { id: 'nextgen', label: '다음세대' },
  { id: 'prayer', label: '기도 · 교제' }
] as const;

export const BIBLICAL_IMAGES: BiblicalImageItem[] = [
  // 1. 예배 · 말씀 (worship)
  {
    id: 'scripture-open-bible-light',
    title: '주의 말씀은 내 발의 등이요',
    scripture: '시편 119:105',
    category: 'worship',
    categoryLabel: '예배 · 말씀',
    url: 'https://images.unsplash.com/photo-1504052434569-70ad5836ab65?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1504052434569-70ad5836ab65?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['성경', '말씀', '빛', '촛불', '시편']
  },
  {
    id: 'prayer-raised-hands',
    title: '영과 진리로 드리는 거룩한 예배',
    scripture: '요한복음 4:24',
    category: 'worship',
    categoryLabel: '예배 · 말씀',
    url: 'https://images.unsplash.com/photo-1519834785169-98be25ec3f84?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1519834785169-98be25ec3f84?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['예배', '찬양', '경배', '요한복음', '은혜']
  },
  {
    id: 'scripture-ancient-parchment',
    title: '풀은 마르고 주의 말씀은 영원하리라',
    scripture: '이사야 40:8',
    category: 'worship',
    categoryLabel: '예배 · 말씀',
    url: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['양피지', '고대', '기록', '이사야', '언약']
  },
  {
    id: 'cross-hill-sunset',
    title: '갈보리 언덕의 십자가 은혜',
    scripture: '갈라디아서 2:20',
    category: 'worship',
    categoryLabel: '예배 · 말씀',
    url: 'https://images.unsplash.com/photo-1508672019048-805c876b67e2?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1508672019048-805c876b67e2?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['십자가', '갈보리', '구원', '갈라디아서', '희생']
  },
  {
    id: 'cross-resurrection-dawn',
    title: '부활과 첫 열매의 새벽 영광',
    scripture: '고린도전서 15:20',
    category: 'worship',
    categoryLabel: '예배 · 말씀',
    url: 'https://images.unsplash.com/photo-1509114397022-ed747cca3f65?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1509114397022-ed747cca3f65?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['부활', '새벽빛', '영광', '승리', '소망']
  },
  {
    id: 'nature-starry-heavens',
    title: '하늘이 하나님의 영광을 선포하고',
    scripture: '시편 19:1',
    category: 'worship',
    categoryLabel: '예배 · 말씀',
    url: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['밤하늘', '별', '은하수', '영광', '창조']
  },

  // 2. 선교 · 현장 (missions)
  {
    id: 'mission-mountains-feet',
    title: '열방을 향한 아름다운 발걸음',
    scripture: '로마서 10:15',
    category: 'missions',
    categoryLabel: '선교 · 현장',
    url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['선교', '열방', '산상', '발걸음', '새벽', '복음']
  },
  {
    id: 'mission-compass-map',
    title: '땅끝까지 이르러 내 증인이 되리라',
    scripture: '사도행전 1:8',
    category: 'missions',
    categoryLabel: '선교 · 현장',
    url: 'https://images.unsplash.com/photo-1524654458049-e36be0721fa2?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1524654458049-e36be0721fa2?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['나침반', '지도', '세계', '선교', '사도행전']
  },
  {
    id: 'mission-harvest-wheat',
    title: '추수할 것은 많되 일꾼이 적으니',
    scripture: '마태복음 9:37',
    category: 'missions',
    categoryLabel: '선교 · 현장',
    url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['추수', '들판', '황금', '사명', '선교사']
  },
  {
    id: 'mission-sunrise-road',
    title: '광야에 길을 사막에 강을 내시는 주',
    scripture: '이사야 43:19',
    category: 'missions',
    categoryLabel: '선교 · 현장',
    url: 'https://images.unsplash.com/photo-1470240731273-7821a6eeb6bd?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1470240731273-7821a6eeb6bd?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['새길', '일출', '선교지', '이사야', '소망']
  },
  {
    id: 'nature-sea-of-galilee',
    title: '메콩과 갈릴리 선교 현장의 평온',
    scripture: '마태복음 8:26',
    category: 'missions',
    categoryLabel: '선교 · 현장',
    url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['갈릴리', '바다', '평온', '메콩', '호수']
  },

  // 3. 다음세대 (nextgen)
  {
    id: 'nextgen-children-smile',
    title: '어린 아이들이 내게 오는 것을 용납하라',
    scripture: '마가복음 10:14',
    category: 'nextgen',
    categoryLabel: '다음세대',
    url: 'https://images.unsplash.com/photo-1485546246426-74dc88dec4d9?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1485546246426-74dc88dec4d9?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['어린이', '다음세대', '순수', '미소', '사랑']
  },
  {
    id: 'nextgen-youth-study',
    title: '청년의 때에 너의 창조주를 기억하라',
    scripture: '전도서 12:1',
    category: 'nextgen',
    categoryLabel: '다음세대',
    url: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['청년', '대학생', '양육', '제자훈련', '전도서']
  },
  {
    id: 'nextgen-classroom-hope',
    title: '지혜와 키가 자라가며 사랑스러워 가시니',
    scripture: '누가복음 2:52',
    category: 'nextgen',
    categoryLabel: '다음세대',
    url: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['학교', '교육', '배움', '성장', '누가복음']
  },
  {
    id: 'nextgen-kids-running',
    title: '주의 청년들이 새벽이슬 같이 나오도다',
    scripture: '시편 110:3',
    category: 'nextgen',
    categoryLabel: '다음세대',
    url: 'https://images.unsplash.com/photo-1516627145497-ae6968895b74?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1516627145497-ae6968895b74?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['새벽이슬', '달리기', '희망', '미래', '시편']
  },
  {
    id: 'nature-ancient-olive-tree',
    title: '푸른 감람나무처럼 견고히 자라는 세대',
    scripture: '시편 52:8',
    category: 'nextgen',
    categoryLabel: '다음세대',
    url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['감람나무', '나무', '양육', '생명', '인자하심']
  },

  // 4. 기도 · 교제 (prayer)
  {
    id: 'prayer-clasped-hands',
    title: '의인의 간구는 역사하는 힘이 큼이니라',
    scripture: '야고보서 5:16',
    category: 'prayer',
    categoryLabel: '기도 · 교제',
    url: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['기도', '손', '간구', '중보', '야고보서']
  },
  {
    id: 'mission-community-hands',
    title: '말과 혀가 아닌 행함과 진실함으로',
    scripture: '요한일서 3:18',
    category: 'prayer',
    categoryLabel: '기도 · 교제',
    url: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['공동체', '사랑', '섬김', '동행', '요한일서']
  },
  {
    id: 'prayer-fellowship-circle',
    title: '두 세 사람이 내 이름으로 모인 곳에',
    scripture: '마태복음 18:20',
    category: 'prayer',
    categoryLabel: '기도 · 교제',
    url: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['모임', '교제', '나눔', '마태복음', '연합']
  },
  {
    id: 'scripture-dawn-reading',
    title: '새벽을 깨우는 묵상과 기도',
    scripture: '시편 119:147',
    category: 'prayer',
    categoryLabel: '기도 · 교제',
    url: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['새벽', '책', '묵상', '말씀', '시편']
  },
  {
    id: 'prayer-candle-sanctuary',
    title: '평강의 성소와 촛불',
    scripture: '시편 27:4',
    category: 'prayer',
    categoryLabel: '기도 · 교제',
    url: 'https://images.unsplash.com/photo-1507692049790-de58290a4334?auto=format&fit=crop&w=1600&q=80',
    thumbUrl: 'https://images.unsplash.com/photo-1507692049790-de58290a4334?auto=format&fit=crop&w=480&q=75',
    aspectRatio: '16:9',
    tags: ['성소', '촛불', '평강', '경건', '시편']
  }
];
