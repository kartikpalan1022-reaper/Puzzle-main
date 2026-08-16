import {FilesetResolver,HandLandmarker,} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
import {CONFIG,LM,} from "./state.js";

function withTimeout(promise,ms,timeoutMessage) {
  let timer;

  const timeout = new Promise((_,reject) => {
    timer = setTimeout(() => {
      reject(new Error(timeoutMessage));
    },ms);
  });

  return Promise.race([promise,timeout]).finally(() => {
    clearTimeout(timer);
  });
}

export async function initHandLandmarker() {
  const vision = await withTimeout(
    FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    ),
    CONFIG.LOAD_TIMEOUT_MS,
    "MediaPipe runtime timed out. Check your internet connection."
  );

  const options = (delegate) =>
    HandLandmarker.createFromOptions(vision,{
      baseOptions:{
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
        delegate,
      },
      runningMode:"video",
      numHands:2,
      minHandDetectionConfidence:0.6,
      minHandPresenceConfidence:0.6,
      minTrackingConfidence:0.6,
    });

  try {
    return await withTimeout(
      options("GPU"),
      CONFIG.LOAD_TIMEOUT_MS,
      "HandLandmarker GPU loading timed out."
    );
  } catch (gpuError) {
    console.warn(
      "[PuzzleCam] GPU failed, retrying with CPU.",
      gpuError
    );

    return await withTimeout(
      options("CPU"),
      CONFIG.LOAD_TIMEOUT_MS,
      "HandLandmarker CPU loading timed out."
    );
  }
}

export function detectHands(state,nowMs) {
  if (!state.handLandmarker) return null;

  if (nowMs - state.lastHandDetectionAt <CONFIG.HAND_TRACKING_INTERVAL_MS) {
    return null;
  }

  state.lastHandDetectionAt = nowMs;

  return state.handLandmarker.detectForVideo(state.elements.videoEl,nowMs);
}
export function dist2D(a,b) {
  return Math.hypot(
    a.x - b.x,
    a.y - b.y
  );
}
export function isPinching(landmarks) {
  return (dist2D(landmarks[LM.THUMB_TIP],landmarks[LM.INDEX_TIP]) < CONFIG.PINCH_THRESHOLD);
}

export function isFist(landmarks) {
  const wrist = landmarks[LM.WRIST];

  const pairs = [
    [LM.INDEX_TIP,LM.INDEX_MCP],
    [LM.MIDDLE_TIP,LM.MIDDLE_MCP],
    [LM.RING_TIP,LM.RING_MCP],
    [LM.PINKY_TIP,LM.PINKY_MCP],
  ];

  let curled = 0;

  for (const [tip,mcp] of pairs) {
    if (dist2D(landmarks[tip],wrist) <dist2D(landmarks[mcp],wrist)){
      curled++;
    }
  }
  return curled >= 4;
}

export function isOpenPalm(landmarks) {
  const wrist = landmarks[LM.WRIST];

  const pairs = [
    [LM.INDEX_TIP,LM.INDEX_MCP],
    [LM.MIDDLE_TIP,LM.MIDDLE_MCP],
    [LM.RING_TIP,LM.RING_MCP],
    [LM.PINKY_TIP,LM.PINKY_MCP],
  ];

  let extended = 0;

  for (const [tip,mcp] of pairs) {
    if (dist2D(landmarks[tip],wrist) >dist2D(landmarks[mcp],wrist) * 1.15){
      extended++;
    }
  }
  return (extended >=CONFIG.OPEN_PALM_MIN_FINGER_EXTENSIONS);
}

export function toPixel(state,landmark) {
  return {
    x:landmark.x *state.elements.canvas.width,
    y:landmark.y *state.elements.canvas.height,
  };
}

export function mirrorLandmarkX(landmark) {
  return {
    x:1 - landmark.x,
    y:landmark.y,
  };
}