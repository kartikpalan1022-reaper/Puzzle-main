import {CONFIG,LM,} from "./state.js";
import {isFist,isOpenPalm,isPinching,mirrorLandmarkX,toPixel,} from "./handTracking.js";

export function computeHandFrame(state,indexTipA,indexTipB) {
  const a = toPixel(state,indexTipA);
  const b = toPixel(state,indexTipB);

  const {canvas} = state.elements;
  const minX = Math.min(a.x,b.x) - CONFIG.FRAME_PADDING;
  const maxX = Math.max(a.x,b.x) + CONFIG.FRAME_PADDING;
  const minY = Math.min(a.y,b.y) - CONFIG.FRAME_PADDING;
  const maxY = Math.max(a.y,b.y) + CONFIG.FRAME_PADDING;

  const x =Math.max(0,minX);
  const y =Math.max(0,minY);
  const width =Math.min(canvas.width,maxX) - x;
  const height =Math.min(canvas.height,maxY) - y;
  return {x, y, width, height,};
}

export function updateFistState(state,handsLandmarks,onFist) {
  const anyFist = handsLandmarks.some(isFist);

  const draggingNow = state.drag.activeHand !== null && state.drag.piece !== null;

  if (anyFist && !draggingNow && state.appState !== "tracking"){
    state.fistHoldCounter++;
    if (state.fistHoldCounter >=CONFIG.FIST_HOLD_FRAMES){
      state.fistHoldCounter = 0;
      onFist();
      return true;
    }
  } else {
    state.fistHoldCounter = 0;
  }
  return false;
}

export function handleFrameCancel(state,handsLandmarks) {
  const anyOpenPalm = handsLandmarks.some(isOpenPalm);

  if ( anyOpenPalm && state.lastSeenFrame.box) {
    state.cancelGesture.frames++;
    state.cancelGesture.holding = true;

    if ( state.cancelGesture.frames >= CONFIG.OPEN_PALM_HOLD_FRAMES) {
      state.cancelGesture.frames = 0;
      state.cancelGesture.holding = false;

      state.freezeGate.holding = false;

      state.lastSeenFrame.box = null;
      state.lastSeenFrame.at = 0;

      return true;
    }
  } else {
    state.cancelGesture.frames = 0;
    state.cancelGesture.holding = false;
  }
  return false;
}

export function getHandDragData(state,lm) {
  return {
    pinching:isPinching(lm),
    indexPx:toPixel(state,mirrorLandmarkX(lm[LM.INDEX_TIP])),
  };
}