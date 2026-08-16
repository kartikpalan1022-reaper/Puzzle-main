export const LM = {WRIST: 0,THUMB_TIP: 4,INDEX_MCP: 5,INDEX_TIP: 8,MIDDLE_TIP: 12,RING_TIP: 16,PINKY_TIP: 20,MIDDLE_MCP: 9,RING_MCP: 13,PINKY_MCP: 17,};

export const CONFIG = {PINCH_THRESHOLD: 0.055,FRAME_PADDING: 28,FREEZE_HOLD_MS: 250,COUNTDOWN_SECONDS: 3,FIST_HOLD_FRAMES: 12,GRID: 3,LOAD_TIMEOUT_MS: 20000,

  // Performance
  HAND_TRACKING_FPS: 30,
  HAND_TRACKING_INTERVAL_MS: 1000 / 30,

  // Open palm → cancel capture
  OPEN_PALM_HOLD_FRAMES: 10,
  OPEN_PALM_MIN_FINGER_EXTENSIONS: 4,

  // Puzzle
  SNAP_DISTANCE_RATIO: 0.45,

  // Gallery
  PHOTOS_MAX: 3,

  // Photobooth effect
  PHOTOBOOTH_CONTRAST_ALPHA: 1.3,
  PHOTOBOOTH_BRIGHTNESS_BETA: 10,
  PHOTOBOOTH_NOISE_STD: 15,

  // Shatter animation
  SHATTER_COLS: 6,
  SHATTER_ROWS: 6,
  SHATTER_DURATION_MS: 850,
};

export function createState(elements) {
  return {
    appState: "tracking",
    handLandmarker: null,
    fistHoldCounter: 0,
    lastHandDetectionAt: 0,
    freezeGate: {holding: false,since: 0},
    cancelGesture: {holding: false,frames: 0},
    countdown: {active: false,startedAt: 0},
    lastSeenFrame: {box: null,at: 0},
    drag: {activeHand: null,piece: null,offsetX: 0,offsetY: 0,startRow: null,startCol: null},
    puzzle: {boardBox: null,pieces: [],solved: false,tileW: 0,tileH: 0,fullPhotoboothCanvas: null},
    shatter: {active: false,startedAt: 0,fragments: [],pendingCanvas: null},
    galleryEntries: [],
    elements,
  };
}