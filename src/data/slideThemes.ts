import { ThemeId, SlideTheme } from '../types';

// 럭셔리 미니멀리즘 테마 정의 맵
export const SLIDE_THEMES: Record<ThemeId, SlideTheme> = {
  'studio-bw': {
    id: 'studio-bw',
    name: 'Black & White (모노크롬 에디션)',
    bg: 'bg-[#FFFFFF]',
    text: 'text-[#0A0A0A]',
    accent: 'text-[#0A0A0A]',
    muted: 'text-[#666666]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#F3F3F3]',
    accentBg: 'bg-[#0A0A0A]/6',
    accentBorder: 'border-[#0A0A0A]/18',
    categoryBadge: 'BLACK & WHITE',
    previewColors: {
      bg: '#FFFFFF',
      card: '#F3F3F3',
      text: '#0A0A0A',
      accent: '#0A0A0A'
    }
  },
  'studio-spring': {
    id: 'studio-spring',
    name: 'Spring (봄 · 알라바스터 포레스트)',
    bg: 'bg-[#F2F7F0]',
    text: 'text-[#14221A]',
    accent: 'text-[#3B6B4C]',
    muted: 'text-[#526B5B]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#E3ECE0]',
    accentBg: 'bg-[#3B6B4C]/10',
    accentBorder: 'border-[#3B6B4C]/22',
    categoryBadge: 'SPRING',
    previewColors: {
      bg: '#F2F7F0',
      card: '#E3ECE0',
      text: '#14221A',
      accent: '#3B6B4C'
    }
  },
  'studio-summer': {
    id: 'studio-summer',
    name: 'Summer (여름 · 라임스톤 코발트)',
    bg: 'bg-[#EDF4FB]',
    text: 'text-[#0E1B2A]',
    accent: 'text-[#1C5F8C]',
    muted: 'text-[#4E667D]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#DCE8F5]',
    accentBg: 'bg-[#1C5F8C]/10',
    accentBorder: 'border-[#1C5F8C]/22',
    categoryBadge: 'SUMMER',
    previewColors: {
      bg: '#EDF4FB',
      card: '#DCE8F5',
      text: '#0E1B2A',
      accent: '#1C5F8C'
    }
  },
  'studio-autumn': {
    id: 'studio-autumn',
    name: 'Autumn (가을 · 한지 테라코타)',
    bg: 'bg-[#F7EFE4]',
    text: 'text-[#221914]',
    accent: 'text-[#9E472A]',
    muted: 'text-[#6E5A4F]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#E9DBC8]',
    accentBg: 'bg-[#9E472A]/10',
    accentBorder: 'border-[#9E472A]/24',
    categoryBadge: 'AUTUMN',
    previewColors: {
      bg: '#F7EFE4',
      card: '#E9DBC8',
      text: '#221914',
      accent: '#9E472A'
    }
  },
  'studio-winter': {
    id: 'studio-winter',
    name: 'Winter (겨울 · 프로스트 피오르드)',
    bg: 'bg-[#EDF2F8]',
    text: 'text-[#111C28]',
    accent: 'text-[#1D5D8E]',
    muted: 'text-[#54697F]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#DCE5EF]',
    accentBg: 'bg-[#1D5D8E]/10',
    accentBorder: 'border-[#1D5D8E]/22',
    categoryBadge: 'WINTER',
    previewColors: {
      bg: '#EDF2F8',
      card: '#DCE5EF',
      text: '#111C28',
      accent: '#1D5D8E'
    }
  },
  'sejong-editorial': {
    id: 'sejong-editorial',
    name: '세종 에디토리얼 화이트 (Sejong Editorial)',
    bg: 'bg-[#FFFFFF]',
    text: 'text-[#111111]',
    accent: 'text-[#B81D24]',
    muted: 'text-[#666662]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#F5F4EF]',
    accentBg: 'bg-[#B81D24]/10',
    accentBorder: 'border-[#B81D24]/25',
    categoryBadge: 'EDITORIAL',
    previewColors: {
      bg: '#FFFFFF',
      card: '#F5F4EF',
      text: '#111111',
      accent: '#B81D24'
    }
  },
  'sumi-azure': {
    id: 'sumi-azure',
    name: '수미 블랙 & 럭셔리 블루 (Sumi Azure)',
    bg: 'bg-[#08090C]',
    text: 'text-[#F1F5F9]',
    accent: 'text-[#8EC5FC]',
    muted: 'text-[#8A99AD]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#10141D]',
    accentBg: 'bg-[#8EC5FC]/12',
    accentBorder: 'border-[#8EC5FC]/30',
    categoryBadge: 'SUMI AZURE',
    previewColors: {
      bg: '#08090C',
      card: '#10141D',
      text: '#F1F5F9',
      accent: '#8EC5FC'
    }
  },
  'sacred-ivory': {
    id: 'sacred-ivory',
    name: '아틀리에 아이보리 (Sacred Ivory)',
    bg: 'bg-[#faf7f0]',
    text: 'text-[#2a2723]',
    accent: 'text-[#b45309]',
    muted: 'text-[#78716c]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#ffffff]',
    accentBg: 'bg-[#b45309]/10',
    accentBorder: 'border-[#b45309]/30',
    categoryBadge: 'EDITORIAL',
    previewColors: {
      bg: '#FAF7F0',
      card: '#FFFFFF',
      text: '#2A2723',
      accent: '#B45309'
    }
  },
  'dawn-indigo': {
    id: 'dawn-indigo',
    name: '새벽 인디고 (Dawn Indigo)',
    bg: 'bg-[#0f172a]',
    text: 'text-[#f8fafc]',
    accent: 'text-[#38bdf8]',
    muted: 'text-[#94a3b8]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#1e293b]',
    accentBg: 'bg-[#38bdf8]/15',
    accentBorder: 'border-[#38bdf8]/40',
    categoryBadge: 'DAWN',
    previewColors: {
      bg: '#0F172A',
      card: '#1E293B',
      text: '#F8FAFC',
      accent: '#38BDF8'
    }
  },
  'calm-monochrome': {
    id: 'calm-monochrome',
    name: '세종 모노크롬 (Sejong Monochrome)',
    bg: 'bg-[#0C0C0E]',
    text: 'text-[#F2EFE9]',
    accent: 'text-[#DFD6C7]',
    muted: 'text-[#9E9A92]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#151518]',
    accentBg: 'bg-[#F2EFE9]/8',
    accentBorder: 'border-transparent',
    categoryBadge: 'MONOCHROME',
    previewColors: {
      bg: '#0C0C0E',
      card: '#151518',
      text: '#F2EFE9',
      accent: '#DFD6C7'
    }
  },
  'modern-contemporary': {
    id: 'modern-contemporary',
    name: '모던 컨템포러리 (Modern Contemporary)',
    bg: 'bg-[#fafaf9]',
    text: 'text-[#1c1917]',
    accent: 'text-[#0284c7]',
    muted: 'text-[#78716c]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#ffffff]',
    accentBg: 'bg-[#0284c7]/10',
    accentBorder: 'border-[#0284c7]/30',
    categoryBadge: 'CONTEMPORARY',
    previewColors: {
      bg: '#FAFAF9',
      card: '#FFFFFF',
      text: '#1C1917',
      accent: '#0284C7'
    }
  },
  'sacred-burgundy': {
    id: 'sacred-burgundy',
    name: '성스러운 버건디 (Sacred Burgundy)',
    bg: 'bg-[#2d0b17]',
    text: 'text-[#fef2f2]',
    accent: 'text-[#fbbf24]',
    muted: 'text-[#fca5a5]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#401221]',
    accentBg: 'bg-[#fbbf24]/15',
    accentBorder: 'border-[#fbbf24]/40',
    categoryBadge: 'SACRED',
    previewColors: {
      bg: '#2D0B17',
      card: '#401221',
      text: '#FEF2F2',
      accent: '#FBBF24'
    }
  },
  'forest-sage': {
    id: 'forest-sage',
    name: '포레스트 세이지 (Forest Sage)',
    bg: 'bg-[#0d1a14]',
    text: 'text-[#f0fdf4]',
    accent: 'text-[#34d399]',
    muted: 'text-[#86efac]/70',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#15271f]',
    accentBg: 'bg-[#34d399]/15',
    accentBorder: 'border-[#34d399]/40',
    categoryBadge: 'BOTANICAL',
    previewColors: {
      bg: '#0D1A14',
      card: '#15271F',
      text: '#F0FDF4',
      accent: '#34D399'
    }
  },
  'warm-terracotta': {
    id: 'warm-terracotta',
    name: '웜 테라코타 (Warm Terracotta)',
    bg: 'bg-[#fbf6f0]',
    text: 'text-[#2b1f1a]',
    accent: 'text-[#c2410c]',
    muted: 'text-[#8c6d62]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#ffffff]',
    accentBg: 'bg-[#c2410c]/10',
    accentBorder: 'border-[#c2410c]/30',
    categoryBadge: 'EARTHEN',
    previewColors: {
      bg: '#FBF6F0',
      card: '#FFFFFF',
      text: '#2B1F1A',
      accent: '#C2410C'
    }
  },
  'midnight-sapphire': {
    id: 'midnight-sapphire',
    name: '미드나잇 사파이어 (Midnight Sapphire)',
    bg: 'bg-[#070e24]',
    text: 'text-[#f1f5f9]',
    accent: 'text-[#60a5fa]',
    muted: 'text-[#94a3b8]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#101b42]',
    accentBg: 'bg-[#60a5fa]/15',
    accentBorder: 'border-[#60a5fa]/40',
    categoryBadge: 'SAPPHIRE',
    previewColors: {
      bg: '#070E24',
      card: '#101B42',
      text: '#F1F5F9',
      accent: '#60A5FA'
    }
  },
  'desert-sand': {
    id: 'desert-sand',
    name: '데저트 샌드 (Desert Sand)',
    bg: 'bg-[#f5efe6]',
    text: 'text-[#2e261f]',
    accent: 'text-[#a16207]',
    muted: 'text-[#7d6f61]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#ede3d3]',
    accentBg: 'bg-[#a16207]/15',
    accentBorder: 'border-[#a16207]/35',
    categoryBadge: 'DESERT',
    previewColors: {
      bg: '#F5EFE6',
      card: '#EDE3D3',
      text: '#2E261F',
      accent: '#A16207'
    }
  },
  'espresso-bronze': {
    id: 'espresso-bronze',
    name: '에스프레소 브론즈 (Espresso Bronze)',
    bg: 'bg-[#14100e]',
    text: 'text-[#f7f2ee]',
    accent: 'text-[#f59e0b]',
    muted: 'text-[#a89c94]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#251d1a]',
    accentBg: 'bg-[#f59e0b]/15',
    accentBorder: 'border-[#f59e0b]/40',
    categoryBadge: 'BRONZE',
    previewColors: {
      bg: '#14100E',
      card: '#251D1A',
      text: '#F7F2EE',
      accent: '#F59E0B'
    }
  },
  'nordic-frost': {
    id: 'nordic-frost',
    name: '노르딕 프로스트 (Nordic Frost)',
    bg: 'bg-[#f8fafc]',
    text: 'text-[#0f172a]',
    accent: 'text-[#0284c7]',
    muted: 'text-[#64748b]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#ffffff]',
    accentBg: 'bg-[#0284c7]/10',
    accentBorder: 'border-[#0284c7]/30',
    categoryBadge: 'NORDIC',
    previewColors: {
      bg: '#F8FAFC',
      card: '#FFFFFF',
      text: '#0F172A',
      accent: '#0284C7'
    }
  },
  'dark-obsidian': {
    id: 'dark-obsidian',
    name: '다크 옵시디언 (Dark Obsidian)',
    bg: 'bg-[#090b0d]',
    text: 'text-[#f8fafc]',
    accent: 'text-[#f5c75d]',
    muted: 'text-[#64748b]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#14181f]',
    accentBg: 'bg-[#f5c75d]/15',
    accentBorder: 'border-[#f5c75d]/40',
    categoryBadge: 'MINIMAL',
    previewColors: {
      bg: '#090B0D',
      card: '#14181F',
      text: '#F8FAFC',
      accent: '#F5C75D'
    }
  },
  'swiss-light': {
    id: 'swiss-light',
    name: '스위스 미니멀 (Swiss Light)',
    bg: 'bg-[#ffffff]',
    text: 'text-[#111111]',
    accent: 'text-[#e11d48]',
    muted: 'text-[#666666]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#f4f4f5]',
    accentBg: 'bg-[#e11d48]/10',
    accentBorder: 'border-[#e11d48]/40',
    categoryBadge: 'PRECISION',
    previewColors: {
      bg: '#FFFFFF',
      card: '#F4F4F5',
      text: '#111111',
      accent: '#E11D48'
    }
  },
  'modern-business': {
    id: 'modern-business',
    name: '모던 비즈니스 (Modern Business)',
    bg: 'bg-[#ffffff]',
    text: 'text-[#111827]',
    accent: 'text-[#1e3a8a]',
    muted: 'text-[#64748b]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#f8fafc]',
    accentBg: 'bg-[#dbeafe]/50',
    accentBorder: 'border-[#bfdbfe]',
    categoryBadge: 'ENTERPRISE',
    previewColors: {
      bg: '#FFFFFF',
      card: '#F8FAFC',
      text: '#111827',
      accent: '#1E3A8A'
    }
  },
  'cosmic-slate': {
    id: 'cosmic-slate',
    name: '우주적 슬레이트 (Cosmic Slate)',
    bg: 'bg-[#15191e]',
    text: 'text-[#f1f5f9]',
    accent: 'text-[#38bdf8]',
    muted: 'text-[#707e94]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#202730]',
    accentBg: 'bg-[#38bdf8]/15',
    accentBorder: 'border-[#38bdf8]/50',
    categoryBadge: 'COSMIC',
    previewColors: {
      bg: '#15191E',
      card: '#202730',
      text: '#F1F5F9',
      accent: '#38BDF8'
    }
  },
  'deep-mission': {
    id: 'deep-mission',
    name: '아카이브 버건디 (Deep Mission)',
    bg: 'bg-[#1b0d14]',
    text: 'text-[#F4EFEB]',
    accent: 'text-[#D4AF37]',
    muted: 'text-[#a2959d]',
    fontFamily: '',
    fontClass: '',
    cardBg: 'bg-[#28151f]',
    accentBg: 'bg-[#D4AF37]/10',
    accentBorder: 'border-[#D4AF37]/50',
    categoryBadge: 'CURATED',
    previewColors: {
      bg: '#1B0D14',
      card: '#28151F',
      text: '#F4EFEB',
      accent: '#D4AF37'
    }
  }
};
