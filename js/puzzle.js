import {CONFIG,} from "./state.js";
import {applyPhotoboothEffect,} from "./rendering.js";

export function createPuzzleFromCapture(state,box) {
  const {canvas,videoEl} =
    state.elements;

  const puzzle =
    state.puzzle;

  // Create mirrored camera frame.
  const mirroredFrame =
    document.createElement(
      "canvas"
    );

  mirroredFrame.width =
    canvas.width;

  mirroredFrame.height =
    canvas.height;

  const mirroredCtx =
    mirroredFrame.getContext(
      "2d"
    );

  mirroredCtx.save();

  mirroredCtx.translate(
    mirroredFrame.width,
    0
  );

  mirroredCtx.scale(
    -1,
    1
  );

  mirroredCtx.drawImage(
    videoEl,
    0,
    0,
    mirroredFrame.width,
    mirroredFrame.height
  );

  mirroredCtx.restore();


  // Create cropped image.
  const cropCanvas =
    document.createElement(
      "canvas"
    );

  cropCanvas.width =
    Math.max(
      1,
      Math.round(box.width)
    );

  cropCanvas.height =
    Math.max(
      1,
      Math.round(box.height)
    );

  const cropCtx =
    cropCanvas.getContext(
      "2d"
    );

  cropCtx.drawImage(
    mirroredFrame,

    box.x,
    box.y,
    box.width,
    box.height,

    0,
    0,
    cropCanvas.width,
    cropCanvas.height
  );


  // Apply black & white photobooth effect.
  const imageData =
    cropCtx.getImageData(
      0,
      0,
      cropCanvas.width,
      cropCanvas.height
    );

  applyPhotoboothEffect(
    imageData
  );

  cropCtx.putImageData(
    imageData,
    0,
    0
  );


  puzzle.fullPhotoboothCanvas =
    cropCanvas;


  // ----------------------------------------------------------
  // CREATE 3 × 3 PIECES
  // ----------------------------------------------------------

  const tileW =
    Math.floor(
      cropCanvas.width /
      CONFIG.GRID
    );

  const tileH =
    Math.floor(
      cropCanvas.height /
      CONFIG.GRID
    );

  const pieces = [];


  for (
    let row = 0;
    row < CONFIG.GRID;
    row++
  ) {

    for (
      let col = 0;
      col < CONFIG.GRID;
      col++
    ) {

      const sx =
        col * tileW;

      const sy =
        row * tileH;


      const w =
        col === CONFIG.GRID - 1
          ? cropCanvas.width - sx
          : tileW;

      const h =
        row === CONFIG.GRID - 1
          ? cropCanvas.height - sy
          : tileH;


      const pieceCanvas =
        document.createElement(
          "canvas"
        );

      pieceCanvas.width =
        w;

      pieceCanvas.height =
        h;


      const pieceCtx =
        pieceCanvas.getContext(
          "2d"
        );

      pieceCtx.drawImage(
        cropCanvas,

        sx,
        sy,
        w,
        h,

        0,
        0,
        w,
        h
      );


      pieces.push({
        row,
        col,

        canvas:
          pieceCanvas,

        w,
        h,

        x:0,
        y:0,

        currentRow:0,
        currentCol:0,

        placed:false,
        dragging:false,
        displacing:false,
      });
    }
  }


  // ----------------------------------------------------------
  // SHUFFLE PIECES
  // ----------------------------------------------------------

  const slots = [];


  for (
    let row = 0;
    row < CONFIG.GRID;
    row++
  ) {

    for (
      let col = 0;
      col < CONFIG.GRID;
      col++
    ) {

      slots.push({
        row,
        col,

        x:
          box.x +
          col * tileW,

        y:
          box.y +
          row * tileH,
      });
    }
  }


  shuffle(slots);


  // Put shuffled pieces into grid slots.
  pieces.forEach(
    (piece,i) => {

      const slot =
        slots[i];

      piece.currentRow =
        slot.row;

      piece.currentCol =
        slot.col;

      piece.x =
        slot.x;

      piece.y =
        slot.y;

      piece.placed =
        slot.row ===
          piece.row &&
        slot.col ===
          piece.col;
    }
  );


  // ----------------------------------------------------------
  // SAVE PUZZLE STATE
  // ----------------------------------------------------------

  puzzle.boardBox =
    {
      ...box,
    };

  puzzle.pieces =
    pieces;

  puzzle.tileW =
    tileW;

  puzzle.tileH =
    tileH;

  puzzle.solved =
    pieces.every(
      (piece) =>
        piece.placed
    );


  state.appState =
    "puzzle";

  state.fistHoldCounter =
    0;
}


// ============================================================
// SHUFFLE
// ============================================================

function shuffle(array) {

  for (
    let i =
      array.length - 1;
    i > 0;
    i--
  ) {

    const j =
      Math.floor(
        Math.random() *
        (i + 1)
      );

    [
      array[i],
      array[j],
    ] = [
      array[j],
      array[i],
    ];
  }

  return array;
}


// ============================================================
// CHECK PUZZLE STATE
// ============================================================

export function reconcilePlacedState(state) {

  const puzzle =
    state.puzzle;


  if (
    !puzzle.boardBox ||
    !puzzle.pieces.length
  ) {
    return false;
  }


  for (
    const piece
    of puzzle.pieces
  ) {

    if (
      piece.displacing ||
      piece.dragging
    ) {
      continue;
    }


    piece.placed =
      piece.currentRow ===
        piece.row &&
      piece.currentCol ===
        piece.col;
  }


  puzzle.solved =
    puzzle.pieces.every(
      (piece) =>
        piece.placed
    );


  return puzzle.solved;
}


// ============================================================
// GET GRID CELL FROM POSITION
// ============================================================

function getCellFromPoint(
  px,
  py,
  box,
  tileW,
  tileH
) {

  const col =
    Math.min(
      CONFIG.GRID - 1,
      Math.max(
        0,
        Math.floor(
          (px - box.x) /
          tileW
        )
      )
    );


  const row =
    Math.min(
      CONFIG.GRID - 1,
      Math.max(
        0,
        Math.floor(
          (py - box.y) /
          tileH
        )
      )
    );


  return {
    row,
    col,
  };
}


// ============================================================
// FIND PIECE IN CELL
// ============================================================

function getPieceAtCell(
  state,
  row,
  col,
  exceptPiece = null
) {

  return (
    state.puzzle.pieces.find(
      (piece) => {

        if (
          piece ===
          exceptPiece
        ) {
          return false;
        }

        if (
          piece.displacing
        ) {
          return false;
        }

        return (
          piece.currentRow ===
            row &&
          piece.currentCol ===
            col
        );
      }
    ) || null
  );
}


// ============================================================
// SET PIECE TO EXACT GRID CELL
// ============================================================

function setPieceCell(
  state,
  piece,
  row,
  col
) {

  const {
    boardBox,
    tileW,
    tileH,
  } = state.puzzle;


  piece.currentRow =
    row;

  piece.currentCol =
    col;


  piece.x =
    boardBox.x +
    col * tileW;

  piece.y =
    boardBox.y +
    row * tileH;


  piece.placed =
    row === piece.row &&
    col === piece.col;
}


// ============================================================
// SNAP PIECE TO GRID
// ============================================================

function snapPieceToCell(
  state,
  piece,
  row,
  col
) {

  const occupant =
    getPieceAtCell(
      state,
      row,
      col,
      piece
    );


  // If another piece is already
  // there, swap them.
  if (occupant) {

    const oldRow =
      piece.currentRow;

    const oldCol =
      piece.currentCol;


    setPieceCell(
      state,
      occupant,
      oldRow,
      oldCol
    );
  }


  setPieceCell(
    state,
    piece,
    row,
    col
  );
}


// ============================================================
// FIND NEAREST PUZZLE PIECE
// ============================================================

function findNearestPiece(
  state,
  px,
  py
) {

  let best =
    null;

  let bestDist =
    Infinity;


  for (
    const piece
    of state.puzzle.pieces
  ) {

    if (
      piece.displacing
    ) {
      continue;
    }


    const cx =
      piece.x +
      piece.w / 2;

    const cy =
      piece.y +
      piece.h / 2;


    const distance =
      Math.hypot(
        px - cx,
        py - cy
      );


    if (
      distance <
        Math.max(
          piece.w,
          piece.h
        ) * 0.75 &&
      distance <
        bestDist
    ) {

      best =
        piece;

      bestDist =
        distance;
    }
  }


  return best;
}


// ============================================================
// HANDLE PINCH DRAG
// ============================================================

export function handleDragForHand(
  state,
  handLabel,
  pinching,
  indexPx
) {

  const drag =
    state.drag;

  const puzzle =
    state.puzzle;


  // ----------------------------------------------------------
  // PINCH START / CONTINUE
  // ----------------------------------------------------------

  if (pinching) {

    // No piece currently selected.
    if (
      drag.activeHand ===
      null
    ) {

      const candidate =
        findNearestPiece(
          state,
          indexPx.x,
          indexPx.y
        );


      if (!candidate) {
        return;
      }


      drag.activeHand =
        handLabel;

      drag.piece =
        candidate;


      // Keep the relative position
      // between finger and piece.
      drag.offsetX =
        indexPx.x -
        candidate.x;

      drag.offsetY =
        indexPx.y -
        candidate.y;


      drag.startRow =
        candidate.currentRow;

      drag.startCol =
        candidate.currentCol;


      candidate.dragging =
        true;

      candidate.placed =
        false;

    }

    // Continue dragging.
    else if (
      drag.activeHand ===
        handLabel &&
      drag.piece
    ) {

      drag.piece.x =
        indexPx.x -
        drag.offsetX;

      drag.piece.y =
        indexPx.y -
        drag.offsetY;
    }


    return;
  }


  // ----------------------------------------------------------
  // PINCH RELEASE
  // ----------------------------------------------------------

  if (
    drag.activeHand !==
      handLabel ||
    !drag.piece
  ) {
    return;
  }


  const piece =
    drag.piece;


  piece.dragging =
    false;


  // Piece center determines
  // which grid cell it belongs to.
  const centerX =
    piece.x +
    piece.w / 2;

  const centerY =
    piece.y +
    piece.h / 2;


  const target =
    getCellFromPoint(
      centerX,
      centerY,
      puzzle.boardBox,
      puzzle.tileW,
      puzzle.tileH
    );


  // IMPORTANT:
  // Piece automatically snaps
  // to exact grid cell.
  snapPieceToCell(
    state,
    piece,
    target.row,
    target.col
  );


  // Reset drag state.
  drag.activeHand =
    null;

  drag.piece =
    null;

  drag.startRow =
    null;

  drag.startCol =
    null;


  // Check whether puzzle is solved.
  reconcilePlacedState(
    state
  );
}


// ============================================================
// RESET PUZZLE
// ============================================================

export function resetPuzzleOnly(
  state
) {

  const puzzle =
    state.puzzle;


  puzzle.boardBox =
    null;

  puzzle.pieces =
    [];

  puzzle.solved =
    false;

  puzzle.tileW =
    0;

  puzzle.tileH =
    0;

  puzzle.fullPhotoboothCanvas =
    null;


  state.appState =
    "tracking";


  state.countdown.active =
    false;


  state.drag.activeHand =
    null;

  state.drag.piece =
    null;

  state.drag.startRow =
    null;

  state.drag.startCol =
    null;


  state.fistHoldCounter =
    0;


  state.cancelGesture.frames =
    0;

  state.cancelGesture.holding =
    false;


  state.lastSeenFrame.box =
    null;

  state.lastSeenFrame.at =
    0;
}