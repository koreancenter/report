export interface SlideRectBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SnapTargetBox extends SlideRectBox {
  id: string;
  isConnector?: boolean;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
}

export interface SnapAxisTarget {
  pos: number;
  kind: 'center' | 'object';
  targetEdge: 'start' | 'center' | 'end';
  targetRect?: SlideRectBox;
}

export interface SnapGuideLine {
  axis: 'x' | 'y';
  position: number;
  spanStart: number;
  spanEnd: number;
  kind: 'center' | 'object';
  sourceEdge: 'start' | 'center' | 'end';
  label: string;
  markers: Array<{ pos: number; role: 'source' | 'target' }>;
  targetRect?: SlideRectBox;
}

export interface SnapGuidesState {
  vertical: SnapGuideLine | null;
  horizontal: SnapGuideLine | null;
  activeRect?: SlideRectBox;
}

export interface CollectedSnapTargets {
  xTargets: SnapAxisTarget[];
  yTargets: SnapAxisTarget[];
}

export const SLIDE_CANVAS_WIDTH = 1920;
export const SLIDE_CANVAS_HEIGHT = 1080;
export const SLIDE_CENTER_X = 960;
export const SLIDE_CENTER_Y = 540;
export const DEFAULT_SNAP_THRESHOLD = 10;

export function getSlideCanvasScale(el: HTMLElement | null): {
  slideEl: HTMLElement | null;
  slideRect: DOMRect | null;
  scaleX: number;
  scaleY: number;
} {
  const slideEl = el?.closest('[data-slide-renderer]') as HTMLElement | null;
  if (!slideEl) {
    return { slideEl: null, slideRect: null, scaleX: 1, scaleY: 1 };
  }
  const slideRect = slideEl.getBoundingClientRect();
  return {
    slideEl,
    slideRect,
    scaleX: slideRect.width > 0 ? slideRect.width / SLIDE_CANVAS_WIDTH : 1,
    scaleY: slideRect.height > 0 ? slideRect.height / SLIDE_CANVAS_HEIGHT : 1,
  };
}

export function clientRectToSlideBox(rect: DOMRect, slideRect: DOMRect, scaleX: number, scaleY: number): SlideRectBox {
  return {
    x: (rect.left - slideRect.left) / scaleX,
    y: (rect.top - slideRect.top) / scaleY,
    width: rect.width / scaleX,
    height: rect.height / scaleY,
  };
}

/**
 * Collects alignment targets from the slide's center lines and all other
 * interactive objects (CanvasObjectsLayer elements + FreeTransformObjectWrapper objects).
 */
export function collectSlideSnapTargets(
  slideEl: HTMLElement | null,
  exclude?: { elementId?: string; transformKey?: string }
): CollectedSnapTargets {
  const xTargets: SnapAxisTarget[] = [
    { pos: SLIDE_CENTER_X, kind: 'center', targetEdge: 'center' },
  ];
  const yTargets: SnapAxisTarget[] = [
    { pos: SLIDE_CENTER_Y, kind: 'center', targetEdge: 'center' },
  ];

  if (!slideEl) {
    return { xTargets, yTargets };
  }

  const slideRect = slideEl.getBoundingClientRect();
  if (slideRect.width <= 0 || slideRect.height <= 0) {
    return { xTargets, yTargets };
  }
  const scaleX = slideRect.width / SLIDE_CANVAS_WIDTH;
  const scaleY = slideRect.height / SLIDE_CANVAS_HEIGHT;

  // 1) Collect FreeTransformObjectWrapper objects (images, tables, charts)
  const transformNodes = slideEl.querySelectorAll<HTMLElement>('[data-transform-key]');
  transformNodes.forEach((node) => {
    const key = node.getAttribute('data-transform-key');
    if (!key || (exclude?.transformKey && key === exclude.transformKey)) return;
    const rect = node.getBoundingClientRect();
    if (rect.width <= 2 || rect.height <= 2) return;
    const box = clientRectToSlideBox(rect, slideRect, scaleX, scaleY);
    xTargets.push(
      { pos: box.x, kind: 'object', targetEdge: 'start', targetRect: box },
      { pos: box.x + box.width / 2, kind: 'object', targetEdge: 'center', targetRect: box },
      { pos: box.x + box.width, kind: 'object', targetEdge: 'end', targetRect: box }
    );
    yTargets.push(
      { pos: box.y, kind: 'object', targetEdge: 'start', targetRect: box },
      { pos: box.y + box.height / 2, kind: 'object', targetEdge: 'center', targetRect: box },
      { pos: box.y + box.height, kind: 'object', targetEdge: 'end', targetRect: box }
    );
  });

  // 2) Collect CanvasObjectsLayer shapes, text boxes, callouts, connectors
  const elementNodes = slideEl.querySelectorAll<HTMLElement>('[data-slide-object="element"][data-element-id]');
  elementNodes.forEach((node) => {
    const elId = node.getAttribute('data-element-id');
    if (!elId || (exclude?.elementId && elId === exclude.elementId)) return;

    const connectorBounds = node.getAttribute('data-connector-bounds');
    if (connectorBounds) {
      const parts = connectorBounds.split(',').map(Number);
      if (parts.length === 4 && parts.every((n) => Number.isFinite(n))) {
        const [x1, y1, x2, y2] = parts;
        const minX = Math.min(x1, x2);
        const minY = Math.min(y1, y2);
        const box: SlideRectBox = {
          x: minX,
          y: minY,
          width: Math.abs(x2 - x1),
          height: Math.abs(y2 - y1),
        };
        xTargets.push(
          { pos: x1, kind: 'object', targetEdge: 'start', targetRect: box },
          { pos: (x1 + x2) / 2, kind: 'object', targetEdge: 'center', targetRect: box },
          { pos: x2, kind: 'object', targetEdge: 'end', targetRect: box }
        );
        yTargets.push(
          { pos: y1, kind: 'object', targetEdge: 'start', targetRect: box },
          { pos: (y1 + y2) / 2, kind: 'object', targetEdge: 'center', targetRect: box },
          { pos: y2, kind: 'object', targetEdge: 'end', targetRect: box }
        );
        return;
      }
    }

    const rect = node.getBoundingClientRect();
    if (rect.width <= 1 || rect.height <= 1) return;
    const box = clientRectToSlideBox(rect, slideRect, scaleX, scaleY);
    xTargets.push(
      { pos: box.x, kind: 'object', targetEdge: 'start', targetRect: box },
      { pos: box.x + box.width / 2, kind: 'object', targetEdge: 'center', targetRect: box },
      { pos: box.x + box.width, kind: 'object', targetEdge: 'end', targetRect: box }
    );
    yTargets.push(
      { pos: box.y, kind: 'object', targetEdge: 'start', targetRect: box },
      { pos: box.y + box.height / 2, kind: 'object', targetEdge: 'center', targetRect: box },
      { pos: box.y + box.height, kind: 'object', targetEdge: 'end', targetRect: box }
    );
  });

  return { xTargets, yTargets };
}

function buildEdgeLabel(
  axis: 'x' | 'y',
  kind: 'center' | 'object',
  sourceEdge: 'start' | 'center' | 'end'
): string {
  if (kind === 'center') {
    return axis === 'x' ? '세로 중앙' : '가로 중앙';
  }
  if (sourceEdge === 'center') return '중앙 정렬';
  return '경계 맞춤';
}

function matchBestAxisSnap(
  candidates: Array<{ pos: number; edge: 'start' | 'center' | 'end' }>,
  targets: SnapAxisTarget[],
  threshold: number
): {
  delta: number;
  snappedPos: number;
  sourceEdge: 'start' | 'center' | 'end';
  target: SnapAxisTarget;
} | null {
  let bestScore = Number.POSITIVE_INFINITY;
  let bestMatch: {
    delta: number;
    snappedPos: number;
    sourceEdge: 'start' | 'center' | 'end';
    target: SnapAxisTarget;
  } | null = null;

  for (const cand of candidates) {
    for (const target of targets) {
      const dist = Math.abs(target.pos - cand.pos);
      if (dist > threshold) continue;
      // Subtle preference for slide center or center-to-center snaps when distances tie
      const tieBias =
        (target.kind === 'center' ? -0.4 : 0) +
        (cand.edge === 'center' ? -0.2 : 0) +
        (target.targetEdge === 'center' ? -0.1 : 0);
      const score = dist + tieBias;
      if (score < bestScore) {
        bestScore = score;
        bestMatch = {
          delta: target.pos - cand.pos,
          snappedPos: target.pos,
          sourceEdge: cand.edge,
          target,
        };
      }
    }
  }

  return bestMatch;
}

export function solveBoxMoveSnap(
  box: SlideRectBox,
  targets: CollectedSnapTargets,
  threshold = DEFAULT_SNAP_THRESHOLD
): {
  dx: number;
  dy: number;
  guides: SnapGuidesState;
} {
  const xMatch = matchBestAxisSnap(
    [
      { pos: box.x, edge: 'start' },
      { pos: box.x + box.width / 2, edge: 'center' },
      { pos: box.x + box.width, edge: 'end' },
    ],
    targets.xTargets,
    threshold
  );

  const yMatch = matchBestAxisSnap(
    [
      { pos: box.y, edge: 'start' },
      { pos: box.y + box.height / 2, edge: 'center' },
      { pos: box.y + box.height, edge: 'end' },
    ],
    targets.yTargets,
    threshold
  );

  const dx = xMatch ? xMatch.delta : 0;
  const dy = yMatch ? yMatch.delta : 0;
  const snappedRect: SlideRectBox = {
    x: box.x + dx,
    y: box.y + dy,
    width: box.width,
    height: box.height,
  };

  let vertical: SnapGuideLine | null = null;
  if (xMatch) {
    const srcMarkers: Array<{ pos: number; role: 'source' | 'target' }> = [
      { pos: snappedRect.y, role: 'source' },
      { pos: snappedRect.y + snappedRect.height, role: 'source' },
    ];
    let spanStart = snappedRect.y;
    let spanEnd = snappedRect.y + snappedRect.height;

    if (xMatch.target.kind === 'center') {
      spanStart = 0;
      spanEnd = SLIDE_CANVAS_HEIGHT;
    } else if (xMatch.target.targetRect) {
      const tr = xMatch.target.targetRect;
      spanStart = Math.min(snappedRect.y, tr.y) - 24;
      spanEnd = Math.max(snappedRect.y + snappedRect.height, tr.y + tr.height) + 24;
      srcMarkers.push(
        { pos: tr.y, role: 'target' },
        { pos: tr.y + tr.height, role: 'target' }
      );
    }

    vertical = {
      axis: 'x',
      position: xMatch.snappedPos,
      spanStart,
      spanEnd,
      kind: xMatch.target.kind,
      sourceEdge: xMatch.sourceEdge,
      label: buildEdgeLabel('x', xMatch.target.kind, xMatch.sourceEdge),
      markers: srcMarkers,
      targetRect: xMatch.target.targetRect,
    };
  }

  let horizontal: SnapGuideLine | null = null;
  if (yMatch) {
    const srcMarkers: Array<{ pos: number; role: 'source' | 'target' }> = [
      { pos: snappedRect.x, role: 'source' },
      { pos: snappedRect.x + snappedRect.width, role: 'source' },
    ];
    let spanStart = snappedRect.x;
    let spanEnd = snappedRect.x + snappedRect.width;

    if (yMatch.target.kind === 'center') {
      spanStart = 0;
      spanEnd = SLIDE_CANVAS_WIDTH;
    } else if (yMatch.target.targetRect) {
      const tr = yMatch.target.targetRect;
      spanStart = Math.min(snappedRect.x, tr.x) - 24;
      spanEnd = Math.max(snappedRect.x + snappedRect.width, tr.x + tr.width) + 24;
      srcMarkers.push(
        { pos: tr.x, role: 'target' },
        { pos: tr.x + tr.width, role: 'target' }
      );
    }

    horizontal = {
      axis: 'y',
      position: yMatch.snappedPos,
      spanStart,
      spanEnd,
      kind: yMatch.target.kind,
      sourceEdge: yMatch.sourceEdge,
      label: buildEdgeLabel('y', yMatch.target.kind, yMatch.sourceEdge),
      markers: srcMarkers,
      targetRect: yMatch.target.targetRect,
    };
  }

  return {
    dx,
    dy,
    guides: {
      vertical,
      horizontal,
      activeRect: vertical || horizontal ? snappedRect : undefined,
    },
  };
}

export function solvePointSnap(
  px: number,
  py: number,
  targets: CollectedSnapTargets,
  threshold = DEFAULT_SNAP_THRESHOLD
): {
  x: number;
  y: number;
  guides: SnapGuidesState;
} {
  const xMatch = matchBestAxisSnap(
    [{ pos: px, edge: 'center' }],
    targets.xTargets,
    threshold
  );
  const yMatch = matchBestAxisSnap(
    [{ pos: py, edge: 'center' }],
    targets.yTargets,
    threshold
  );

  const x = xMatch ? xMatch.snappedPos : px;
  const y = yMatch ? yMatch.snappedPos : py;

  let vertical: SnapGuideLine | null = null;
  if (xMatch) {
    const tr = xMatch.target.targetRect;
    const spanStart = xMatch.target.kind === 'center' ? 0 : Math.min(y, tr ? tr.y : y) - 24;
    const spanEnd = xMatch.target.kind === 'center' ? SLIDE_CANVAS_HEIGHT : Math.max(y, tr ? tr.y + tr.height : y) + 24;
    vertical = {
      axis: 'x',
      position: xMatch.snappedPos,
      spanStart,
      spanEnd,
      kind: xMatch.target.kind,
      sourceEdge: 'center',
      label: xMatch.target.kind === 'center' ? '세로 중앙' : '점 맞춤',
      markers: [{ pos: y, role: 'source' }],
      targetRect: tr,
    };
  }

  let horizontal: SnapGuideLine | null = null;
  if (yMatch) {
    const tr = yMatch.target.targetRect;
    const spanStart = yMatch.target.kind === 'center' ? 0 : Math.min(x, tr ? tr.x : x) - 24;
    const spanEnd = yMatch.target.kind === 'center' ? SLIDE_CANVAS_WIDTH : Math.max(x, tr ? tr.x + tr.width : x) + 24;
    horizontal = {
      axis: 'y',
      position: yMatch.snappedPos,
      spanStart,
      spanEnd,
      kind: yMatch.target.kind,
      sourceEdge: 'center',
      label: yMatch.target.kind === 'center' ? '가로 중앙' : '점 맞춤',
      markers: [{ pos: x, role: 'source' }],
      targetRect: tr,
    };
  }

  return {
    x,
    y,
    guides: {
      vertical,
      horizontal,
    },
  };
}

export function solveResizeEdgeSnap(
  box: SlideRectBox,
  dir: 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w',
  targets: CollectedSnapTargets,
  threshold = DEFAULT_SNAP_THRESHOLD
): {
  snapLeftDelta: number;
  snapRightDelta: number;
  snapTopDelta: number;
  snapBottomDelta: number;
  guides: SnapGuidesState;
} {
  let snapLeftDelta = 0;
  let snapRightDelta = 0;
  let snapTopDelta = 0;
  let snapBottomDelta = 0;
  let vertical: SnapGuideLine | null = null;
  let horizontal: SnapGuideLine | null = null;

  if (dir.includes('w')) {
    const m = matchBestAxisSnap([{ pos: box.x, edge: 'start' }], targets.xTargets, threshold);
    if (m) {
      snapLeftDelta = m.delta;
      const tr = m.target.targetRect;
      vertical = {
        axis: 'x',
        position: m.snappedPos,
        spanStart: m.target.kind === 'center' ? 0 : Math.min(box.y, tr ? tr.y : box.y) - 24,
        spanEnd: m.target.kind === 'center' ? SLIDE_CANVAS_HEIGHT : Math.max(box.y + box.height, tr ? tr.y + tr.height : box.y + box.height) + 24,
        kind: m.target.kind,
        sourceEdge: 'start',
        label: m.target.kind === 'center' ? '세로 중앙' : '경계 맞춤',
        markers: [
          { pos: box.y, role: 'source' },
          { pos: box.y + box.height, role: 'source' },
        ],
        targetRect: tr,
      };
    }
  } else if (dir.includes('e')) {
    const m = matchBestAxisSnap([{ pos: box.x + box.width, edge: 'end' }], targets.xTargets, threshold);
    if (m) {
      snapRightDelta = m.delta;
      const tr = m.target.targetRect;
      vertical = {
        axis: 'x',
        position: m.snappedPos,
        spanStart: m.target.kind === 'center' ? 0 : Math.min(box.y, tr ? tr.y : box.y) - 24,
        spanEnd: m.target.kind === 'center' ? SLIDE_CANVAS_HEIGHT : Math.max(box.y + box.height, tr ? tr.y + tr.height : box.y + box.height) + 24,
        kind: m.target.kind,
        sourceEdge: 'end',
        label: m.target.kind === 'center' ? '세로 중앙' : '경계 맞춤',
        markers: [
          { pos: box.y, role: 'source' },
          { pos: box.y + box.height, role: 'source' },
        ],
        targetRect: tr,
      };
    }
  }

  if (dir.includes('n')) {
    const m = matchBestAxisSnap([{ pos: box.y, edge: 'start' }], targets.yTargets, threshold);
    if (m) {
      snapTopDelta = m.delta;
      const tr = m.target.targetRect;
      horizontal = {
        axis: 'y',
        position: m.snappedPos,
        spanStart: m.target.kind === 'center' ? 0 : Math.min(box.x, tr ? tr.x : box.x) - 24,
        spanEnd: m.target.kind === 'center' ? SLIDE_CANVAS_WIDTH : Math.max(box.x + box.width, tr ? tr.x + tr.width : box.x + box.width) + 24,
        kind: m.target.kind,
        sourceEdge: 'start',
        label: m.target.kind === 'center' ? '가로 중앙' : '경계 맞춤',
        markers: [
          { pos: box.x, role: 'source' },
          { pos: box.x + box.width, role: 'source' },
        ],
        targetRect: tr,
      };
    }
  } else if (dir.includes('s')) {
    const m = matchBestAxisSnap([{ pos: box.y + box.height, edge: 'end' }], targets.yTargets, threshold);
    if (m) {
      snapBottomDelta = m.delta;
      const tr = m.target.targetRect;
      horizontal = {
        axis: 'y',
        position: m.snappedPos,
        spanStart: m.target.kind === 'center' ? 0 : Math.min(box.x, tr ? tr.x : box.x) - 24,
        spanEnd: m.target.kind === 'center' ? SLIDE_CANVAS_WIDTH : Math.max(box.x + box.width, tr ? tr.x + tr.width : box.x + box.width) + 24,
        kind: m.target.kind,
        sourceEdge: 'end',
        label: m.target.kind === 'center' ? '가로 중앙' : '경계 맞춤',
        markers: [
          { pos: box.x, role: 'source' },
          { pos: box.x + box.width, role: 'source' },
        ],
        targetRect: tr,
      };
    }
  }

  return {
    snapLeftDelta,
    snapRightDelta,
    snapTopDelta,
    snapBottomDelta,
    guides: {
      vertical,
      horizontal,
    },
  };
}
