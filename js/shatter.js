import {CONFIG,} from "./state.js";
import {addToGallery,} from "./gallery.js";
import {resetPuzzleOnly,} from "./puzzle.js";

export function startShatter(
  state,
  sourceCanvas,
  box
) {
  const cols =
    CONFIG.SHATTER_COLS;

  const rows =
    CONFIG.SHATTER_ROWS;

  const fragW =
    sourceCanvas.width /
    cols;

  const fragH =
    sourceCanvas.height /
    rows;

  const fragments = [];


  // ----------------------------------------------------------
  // CREATE FRAGMENTS
  // ----------------------------------------------------------

  for (
    let row = 0;
    row < rows;
    row++
  ) {

    for (
      let col = 0;
      col < cols;
      col++
    ) {

      const sx =
        col * fragW;

      const sy =
        row * fragH;


      const fragCanvas =
        document.createElement(
          "canvas"
        );


      fragCanvas.width =
        Math.ceil(fragW);

      fragCanvas.height =
        Math.ceil(fragH);


      const fragCtx =
        fragCanvas.getContext(
          "2d"
        );


      // Cut small fragment
      // from completed puzzle.
      fragCtx.drawImage(
        sourceCanvas,

        sx,
        sy,
        fragW,
        fragH,

        0,
        0,
        fragCanvas.width,
        fragCanvas.height
      );


      // ------------------------------------------------------
      // FRAGMENT START POSITION
      // ------------------------------------------------------

      const cx =
        box.x +
        sx +
        fragW / 2;

      const cy =
        box.y +
        sy +
        fragH / 2;


      // Center of puzzle.
      const boardCx =
        box.x +
        box.width / 2;

      const boardCy =
        box.y +
        box.height / 2;


      // Direction away from center.
      const dirX =
        cx -
        boardCx;

      const dirY =
        cy -
        boardCy;


      const dirLen =
        Math.max(
          1,
          Math.hypot(
            dirX,
            dirY
          )
        );


      const speed =
        90 +
        Math.random() * 160;


      // ------------------------------------------------------
      // SAVE FRAGMENT DATA
      // ------------------------------------------------------

      fragments.push({
        canvas:
          fragCanvas,

        x:
          cx,

        y:
          cy,

        w:
          fragW,

        h:
          fragH,

        vx:
          (dirX / dirLen) *
            speed +
          (Math.random() - 0.5) *
            40,

        vy:
          (dirY / dirLen) *
            speed +
          (Math.random() - 0.5) *
            40 -
          60,

        rotation:
          0,

        rotationSpeed:
          (Math.random() - 0.5) *
          6,

        gravity:
          220 +
          Math.random() *
          80,
      });
    }
  }


  // ----------------------------------------------------------
  // START ANIMATION
  // ----------------------------------------------------------

  state.shatter.fragments =
    fragments;

  state.shatter.active =
    true;

  state.shatter.startedAt =
    performance.now();

  state.appState =
    "shattering";
}


// ============================================================
// UPDATE + DRAW SHATTER
// ============================================================

export function updateAndDrawShatter(
  state
) {

  const elapsedMs =
    performance.now() -
    state.shatter.startedAt;


  const t =
    Math.min(
      1,
      elapsedMs /
        CONFIG.SHATTER_DURATION_MS
    );


  // Animation finished.
  if (t >= 1) {

    finishShatter(
      state
    );

    return;
  }


  const dt =
    1 / 60;

  const fadeStart =
    0.45;


  const {ctx} =
    state.elements;


  ctx.save();


  // ----------------------------------------------------------
  // DRAW EVERY FRAGMENT
  // ----------------------------------------------------------

  for (
    const frag
    of state.shatter.fragments
  ) {

    // Position.
    frag.x +=
      frag.vx *
      dt;

    frag.y +=
      frag.vy *
      dt;


    // Gravity.
    frag.vy +=
      frag.gravity *
      dt;


    // Rotation.
    frag.rotation +=
      frag.rotationSpeed *
      dt;


    // --------------------------------------------------------
    // FADE OUT
    // --------------------------------------------------------

    const alpha =
      t < fadeStart
        ? 1
        : Math.max(
            0,
            1 -
              (
                t -
                fadeStart
              ) /
              (
                1 -
                fadeStart
              )
          );


    // Slightly shrink pieces.
    const scale =
      1 -
      t * 0.25;


    ctx.save();

    ctx.globalAlpha =
      alpha;


    ctx.translate(
      frag.x,
      frag.y
    );


    ctx.rotate(
      frag.rotation
    );


    ctx.scale(
      scale,
      scale
    );


    // Draw fragment.
    ctx.drawImage(
      frag.canvas,

      -frag.w / 2,
      -frag.h / 2,

      frag.w,
      frag.h
    );


    ctx.restore();
  }


  ctx.restore();
}


// ============================================================
// FINISH SHATTER
// ============================================================

function finishShatter(
  state
) {

  state.shatter.active =
    false;

  state.shatter.fragments =
    [];


  // Save completed puzzle.
  if (
    state.shatter.pendingCanvas
  ) {

    addToGallery(
      state,
      state.shatter.pendingCanvas
    );


    state.elements.statusText.textContent =
      "saved to strip!";


    state.shatter.pendingCanvas =
      null;
  }


  // Return to capture mode.
  resetPuzzleOnly(
    state
  );
}