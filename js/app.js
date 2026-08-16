import { CONFIG, createState } from "./state.js";
import {fitCanvasToWindow,initWebcam,drawVideoFrame,} from "./camera.js";
import {initHandLandmarker,detectHands,isPinching,mirrorLandmarkX,} from "./handTracking.js";
import {computeHandFrame,updateFistState,handleFrameCancel,getHandDragData,} from "./gestures.js";
import {drawLiveFrameOverlay,drawCountdownOverlay,drawBoardAndPieces,drawHandSkeletonsOverBoard,updateProgressBadge,} from "./rendering.js";
import {createPuzzleFromCapture,handleDragForHand,reconcilePlacedState,resetPuzzleOnly,} from "./puzzle.js";
import {isStripFull,downloadPhotoStrip,resetEverything,} from "./gallery.js";
import {startShatter,updateAndDrawShatter,} from "./shatter.js";

// DOM ELEMENTS
const elements = {
  videoEl: document.getElementById("webcam"),
  canvas: document.getElementById("sceneCanvas"),
  statusDot: document.getElementById("statusDot"),
  statusText: document.getElementById("statusText"),
  loadingOverlay: document.getElementById("loadingOverlay"),
  loaderText: document.getElementById("loaderText"),
  loaderRetry: document.getElementById("loaderRetry"),
  errorBanner: document.getElementById("errorBanner"),
  progressBadge: document.getElementById("progressBadge"),
  progressText: document.getElementById("progressText"),
  galleryStrip: document.getElementById("galleryStrip"),
  galleryEmpty: document.getElementById("galleryEmpty"),
  galleryCount: document.getElementById("galleryCount"),
  downloadStripBtn: document.getElementById("downloadStripBtn"),
  resetAllBtn: document.getElementById("resetAllBtn"),
  stripCompleteMsg: document.getElementById("stripCompleteMsg"),
};

// Canvas context
elements.ctx = elements.canvas.getContext("2d", {
  willReadFrequently: true,
});

// GLOBAL APPLICATION STATE
const state = createState(elements);

// COUNTDOWN
function startCountdown(box) {
  state.puzzle.boardBox = { ...box };
  state.appState = "countdown";
  state.countdown.active = true;
  state.countdown.startedAt = performance.now();
}

function finishCountdownAndCapture(box) {
  state.countdown.active = false;
  createPuzzleFromCapture(state, box);
  updateProgressBadge(state);
}

// FIST ACTION
function handleFist() {
  // If we are not currently solving a puzzle,
  // fist simply resets the current state.
  if (state.appState !== "puzzle") {
    resetPuzzleOnly(state);
    elements.statusText.textContent = "reset (fist)";
    return;
  }

  // Check whether the puzzle is actually solved.
  const solved = reconcilePlacedState(state);

  // Puzzle solved → start shatter animation.
  if (solved && state.puzzle.fullPhotoboothCanvas){
    state.shatter.pendingCanvas = state.puzzle.fullPhotoboothCanvas;
    startShatter(state,state.puzzle.fullPhotoboothCanvas,state.puzzle.boardBox);
  } else {
    // Puzzle not solved → reset.
    resetPuzzleOnly(state);
    elements.statusText.textContent ="reset (fist)";
  }
}

// MEDIA PIPE RESULTS
function processResults(result) {

  // SHATTER ANIMATION
  if (state.appState === "shattering") {
    updateAndDrawShatter(state);
    elements.statusText.textContent = "saving…";
    return;
  }

  const handsLandmarks = result?.landmarks || [];
  const noHands = handsLandmarks.length === 0;

  // NO HANDS DETECTED
  if (noHands) {
    elements.statusDot.className = state.puzzle.solved ? "status-dot solved" : "status-dot";
    state.fistHoldCounter = 0;
    state.freezeGate.holding = false;

    // If user was dragging and hand disappears,
    // release the puzzle piece.
    if (state.drag.activeHand &&state.drag.piece){
      handleDragForHand(state,state.drag.activeHand,false,{x: state.drag.piece.x,y: state.drag.piece.y,});
    }
  
    // TRACKING STATE
    if (state.appState === "tracking") {
      const since =performance.now() -state.lastSeenFrame.at;
      if (state.lastSeenFrame.box && since < 450){
        drawLiveFrameOverlay(state,state.lastSeenFrame.box);
      }
      elements.statusText.textContent =isStripFull(state) ? "strip complete — download or restart" : "looking for hands…";
      return;
    }

    // COUNTDOWN STATE
    if (state.appState === "countdown") {
      const stillCounting = drawCountdownOverlay( state, state.puzzle.boardBox);
      if (!stillCounting) {
        finishCountdownAndCapture(state.puzzle.boardBox);
      }
      return;
    }
  
    // PUZZLE STATE
    if (state.appState === "puzzle") {
      state.puzzle.solved =reconcilePlacedState(state);
      updateProgressBadge(state);
      drawBoardAndPieces(state);
      elements.statusText.textContent = state.puzzle.solved ? "puzzle complete! make a fist to save it" : "solve the puzzle with pinch";
      return;
    }
    return;
  }

  // HANDS DETECTED
  elements.statusDot.className = state.puzzle.solved ? "status-dot solved": "status-dot live";

  // FIST DETECTION
  const fistTriggered =updateFistState(state,handsLandmarks,handleFist);

  if (fistTriggered) {
    return;
  }


  // OPEN PALM → CANCEL FRAME
  if (state.appState === "tracking" && handleFrameCancel(state,handsLandmarks)){
    elements.statusText.textContent ="capture frame cancelled — show your hands again";
    return;
  }


  // TRACKING STATE
  if (state.appState === "tracking") {

    // If photo strip already contains 3 photos,
    // don't allow another capture.
    if (isStripFull(state)) {
      elements.statusText.textContent ="strip complete — download or restart";
      return;
    }
  
    // BOTH HANDS
    if (handsLandmarks.length === 2) {
      const [handA, handB] = handsLandmarks;

      // Get both index fingertips.
      const indexA =
        mirrorLandmarkX(handA[8]);

      const indexB = mirrorLandmarkX( handB[8]);

      // Create capture frame.
      const frameBox = computeHandFrame(state,indexA,indexB);

      // Only draw valid frames.
      if (frameBox.width > 4 &&frameBox.height > 4) {
        drawLiveFrameOverlay(state,frameBox);

        state.lastSeenFrame.box = frameBox;
        state.lastSeenFrame.at = performance.now();
      }

    
      // BOTH HANDS PINCHING
      const bothPinching = isPinching(handA) && isPinching(handB);

      if (bothPinching &&frameBox.width > 40 &&frameBox.height > 40
      ) {

        // Start pinch hold timer.
        if (
          !state.freezeGate.holding
        ) {
          state.freezeGate.holding = true;
          state.freezeGate.since = performance.now();
        }

        elements.statusDot.className = "status-dot armed";
        elements.statusText.textContent = "hold the pinch…";

        // After the required hold duration,
        // start countdown.
        if (performance.now() - state.freezeGate.since > CONFIG.FREEZE_HOLD_MS) {
          state.freezeGate.holding = false;
          startCountdown(frameBox);
        }
      } else {
        state.freezeGate.holding = false;
        elements.statusText.textContent = "hands tracking";
      }
    } else {

      state.freezeGate.holding = false;
      elements.statusText.textContent = "hands tracking";
    }
    return;
  }


  // COUNTDOWN STATE
  if (state.appState === "countdown") {

    const stillCounting =drawCountdownOverlay(state,state.puzzle.boardBox);

    if (!stillCounting) {
      finishCountdownAndCapture(state.puzzle.boardBox);
    }
    return;
  }
  // PUZZLE STATE
  if (state.appState === "puzzle") {
    const labelsPresent =
      new Set();

  
    // PROCESS EACH HAND
    handsLandmarks.forEach((lm, i) => {
        const label =i === 0 ? "A" : "B";
        labelsPresent.add(label);
        const {pinching,indexPx,} = getHandDragData(state,lm);
        handleDragForHand(state,label,pinching,indexPx);
      }
    );

  
    // HAND DISAPPEARED WHILE DRAGGING
    if (state.drag.activeHand &&!labelsPresent.has(state.drag.activeHand) && state.drag.piece){
      handleDragForHand(state,state.drag.activeHand,false,{x: state.drag.piece.x,y: state.drag.piece.y,});
    }

  
    // UPDATE SOLVED STATE
    if (!state.drag.piece) {
      state.puzzle.solved = reconcilePlacedState(state);
      updateProgressBadge(state);
    }

  
    // DRAW PUZZLE
    drawBoardAndPieces(state);

    // Draw hand skeleton only
    // when hand overlaps puzzle.
    drawHandSkeletonsOverBoard(state,handsLandmarks,state.puzzle.boardBox);

  
    // STATUS
    elements.statusText.textContent =state.puzzle.solved ? "puzzle complete! make a fist to save it" : "solve the puzzle with pinch";
  }
}

// MAIN RENDER LOOP
function renderLoop(nowMs = performance.now()) {

  if (
    elements.videoEl.readyState >= 2 &&
    state.handLandmarker
  ) {

    // Always keep the webcam live in the background.
    drawVideoFrame(state);

    // Draw puzzle on top of the live webcam.
    if (
      state.appState === "puzzle"
    ) {
      drawBoardAndPieces(state);
    }

    const result =
      detectHands(
        state,
        nowMs
      );

    if (result) {
      processResults(result);
    }
  }

  requestAnimationFrame(
    renderLoop
  );
}
 

// LOADER ERROR
function showLoaderError(message){
  elements.loaderText.textContent = message;
  elements.loaderText.style.color ="#e0533d";
  elements.loaderRetry.classList.remove("hidden");
}

// RESET LOADER
function resetLoaderUI() {
  elements.loadingOverlay.classList.remove("hidden");
  elements.loaderText.style.color ="";
  elements.loaderText.textContent ="loading HandLandmarker model…";
  elements.loaderRetry.classList.add("hidden");
  elements.errorBanner.style.display ="none";
}

// APPLICATION BOOT
async function boot() {
  resetLoaderUI();

  try {
    // Start webcam.
    if (!elements.videoEl.srcObject){
      await initWebcam(state);
    }

    // Load MediaPipe.
    state.handLandmarker =
      await initHandLandmarker();

    // Hide loader.
    elements.loadingOverlay.classList.add("hidden");

    elements.statusText.textContent ="ready";

    // Start render loop.
    requestAnimationFrame(renderLoop);

  } catch (err) {
    if (err?.name ==="NotAllowedError"){
      showLoaderError("Camera permission denied. Enable it in browser settings and click retry.");
    } else if (err?.name ==="NotFoundError"){
      showLoaderError("No webcam was found.");
    } else {
      showLoaderError(err?.message ||"Error starting the app.");
    }
  }
}

// EVENT LISTENERS

// Retry MediaPipe/camera.
elements.loaderRetry.addEventListener("click",boot);


// Download photo strip.
elements.downloadStripBtn?.addEventListener("click",() => {
    downloadPhotoStrip(state);
  });

// Reset everything.
elements.resetAllBtn?.addEventListener("click",() => {
    const confirmed =window.confirm("Are you sure you want to delete the whole photo strip and start over?");
    if (confirmed) {
      resetEverything(state);
    }
  });

// Keep canvas responsive.
window.addEventListener("resize",() => {
    fitCanvasToWindow(state);
  });

// START APP
boot();