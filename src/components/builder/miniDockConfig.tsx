import React from 'react';
import {
  Image as ImageIcon,
  Shapes,
  Table2,
  Spline,
  Palette,
  Type,
  Pipette,
  Blend,
  Sparkles,
  ALargeSmall,
} from 'lucide-react';

export type InsertMiniDockTool =
  | 'image'
  | 'icon'
  | 'data'
  | 'shape'
  | 'theme'
  | 'typography'
  | 'palette'
  | 'background'
  | 'transition'
  | 'scale'
  | null;

export interface DockToolMeta {
  id: Exclude<InsertMiniDockTool, null>;
  label: string;
  title: string;
  popoverTitle: string;
  icon: React.ReactNode;
}

export const INSERT_DOCK_ITEMS: DockToolMeta[] = [
  {
    id: 'image',
    label: '내 사진',
    title: '내 사진',
    popoverTitle: '내 사진 삽입',
    icon: <ImageIcon className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
  {
    id: 'icon',
    label: '아이콘',
    title: '아이콘',
    popoverTitle: '아이콘 삽입',
    icon: <Shapes className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
  {
    id: 'data',
    label: '표 · 차트',
    title: '표 · 차트',
    popoverTitle: '표 · 차트 삽입',
    icon: <Table2 className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
  {
    id: 'shape',
    label: '도형',
    title: '도형 · 화살표',
    popoverTitle: '도형 · 화살표 삽입',
    icon: <Spline className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
];

export const STYLE_DOCK_ITEMS: DockToolMeta[] = [
  {
    id: 'theme',
    label: '테마',
    title: '테마',
    popoverTitle: '슬라이드 테마',
    icon: <Palette className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
  {
    id: 'typography',
    label: '서체',
    title: '서체',
    popoverTitle: '슬라이드 서체',
    icon: <Type className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
  {
    id: 'palette',
    label: '강조색',
    title: '강조색',
    popoverTitle: '강조색 팔레트',
    icon: <Pipette className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
  {
    id: 'background',
    label: '배경',
    title: '배경',
    popoverTitle: '슬라이드 배경',
    icon: <Blend className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
  {
    id: 'transition',
    label: '전환 효과',
    title: '전환 효과',
    popoverTitle: '화면 전환 효과',
    icon: <Sparkles className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
  {
    id: 'scale',
    label: '글자 크기',
    title: '글자 크기',
    popoverTitle: '글자 크기 조절',
    icon: <ALargeSmall className="w-5 h-5 shrink-0" strokeWidth={1.85} />,
  },
];

export const ALL_DOCK_ITEMS: DockToolMeta[] = [...INSERT_DOCK_ITEMS, ...STYLE_DOCK_ITEMS];
