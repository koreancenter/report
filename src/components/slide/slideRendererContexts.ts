import { createContext } from 'react';
import { ActiveTextCursorTarget, SlideObjectTransform } from '../../types';
import { SelectedSlideObject } from '../../utils/slideUtils';
import { SnapGuidesState } from '../../utils/snapGuideUtils';

export interface SlideObjectInteractionContextValue {
  editable: boolean;
  selectedObject: SelectedSlideObject | null;
  onSelectObject: (obj: SelectedSlideObject, anchorEl: HTMLElement | null) => void;
  objectLayouts?: Record<string, SlideObjectTransform>;
  onUpdateObjectLayout?: (key: string, transform: SlideObjectTransform | null) => void;
  onAnchorUpdated?: (anchorEl: HTMLElement | null) => void;
  onInteractionEnd?: () => void;
  onSnapGuidesChange?: (guides: SnapGuidesState | null) => void;
}


export const SlideObjectInteractionContext = createContext<SlideObjectInteractionContextValue>({
  editable: false,
  selectedObject: null,
  onSelectObject: () => {},
});


export interface SlideCursorContextValue {
  slideIndex: number;
  onCursorTargetChange?: (target: ActiveTextCursorTarget | null) => void;
  textScales?: Record<string, number>;
  onUpdateTextScale?: (key: string, scale: number | null) => void;
}


export const SlideCursorContext = createContext<SlideCursorContextValue>({
  slideIndex: 0,
  onCursorTargetChange: undefined,
  textScales: undefined,
  onUpdateTextScale: undefined,
});

