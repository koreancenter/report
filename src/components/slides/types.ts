import React from 'react';
import { SlideData, SlideTheme } from '../../types';

export interface SlideLayoutProps {
  slide: SlideData;
  currentTheme: SlideTheme;
  headingFontFamily: string;
  bodyFontFamily: string;
  getFontSize: (baseSize: number) => string;
  alignClass: string;
  renderBadge: (isCover?: boolean) => React.ReactNode;
}
