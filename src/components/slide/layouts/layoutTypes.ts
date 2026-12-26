import React from 'react';
import {
  SlideChartType,
  SlideData,
  SlideObjectTransform,
  SlideTableData,
  SlideTheme,
} from '../../../types';
import { SelectedSlideObject, SlideTextFieldHint } from '../../../utils/slideUtils';
import { SnapGuidesState } from '../../../utils/snapGuideUtils';

export interface SlideLayoutRenderContext {
  slide: SlideData;
  currentTheme: SlideTheme;
  editable: boolean;
  alignClass: string;
  slideAlign: 'left' | 'center' | 'right';
  headingFontFamily: string;
  bodyFontFamily: string;
  accentColor: string;
  showBadge: boolean;
  hasIcon: boolean;
  selectedObject: SelectedSlideObject | null;
  getFontSize: (baseSize: number, scaleKey?: string) => string;
  renderBadge: (isCover?: boolean) => React.ReactNode;
  renderEditorialTable: (table: SlideTableData, compact?: boolean) => React.ReactNode;
  wrapEditable: (
    rawText: string,
    node: React.ReactNode,
    opts?: { fieldHint?: SlideTextFieldHint; singleLine?: boolean; className?: string; scaleKey?: string }
  ) => React.ReactNode;
  handleSelectObject: (obj: SelectedSlideObject, anchorEl: HTMLElement | null) => void;
  onUpdateObjectLayout?: (key: string, transform: SlideObjectTransform | null) => void;
  handleAnchorUpdated: (anchorEl: HTMLElement | null) => void;
  handleObjectInteractionEnd: () => void;
  setActiveSnapGuides: (guides: SnapGuidesState | null) => void;
  onChangeChartType?: (nextType: SlideChartType) => void;
  onNavigateToSlide?: (index: number) => void;
}
