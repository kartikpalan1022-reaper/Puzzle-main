import {CONFIG,} from "./state.js";

export function applyPhotoboothEffect(imageData) {
  const d = imageData.data;

  for (let i = 0; i < d.length; i += 4) {
    const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    let v =gray * CONFIG.PHOTOBOOTH_CONTRAST_ALPHA + CONFIG.PHOTOBOOTH_BRIGHTNESS_BETA;

    const u1 = Math.random() || 1e-6;
    const u2 = Math.random();
    const z0 = Math.sqrt( -2 * Math.log(u1)) *Math.cos(2 * Math.PI * u2);
    v += z0 * CONFIG.PHOTOBOOTH_NOISE_STD;
    v = Math.max(0,Math.min(255,v));
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  return imageData;
}

export function drawCancelMark(state,x,y,size = 22) {
  const {ctx} =
    state.elements;

  ctx.save();

  ctx.fillStyle =
    "rgba(10,10,8,0.78)";

  ctx.beginPath();

  ctx.arc(
    x,
    y,
    size * 0.72,
    0,
    Math.PI * 2
  );

  ctx.fill();

  ctx.strokeStyle =
    "#f5c518";

  ctx.lineWidth = 3;
  ctx.lineCap = "round";

  ctx.beginPath();

  ctx.moveTo(
    x - size * 0.35,
    y - size * 0.35
  );

  ctx.lineTo(
    x + size * 0.35,
    y + size * 0.35
  );

  ctx.moveTo(
    x + size * 0.35,
    y - size * 0.35
  );

  ctx.lineTo(
    x - size * 0.35,
    y + size * 0.35
  );

  ctx.stroke();

  ctx.restore();
}

export function drawLiveFrameOverlay(state,box) {
  const {ctx} =
    state.elements;

  ctx.save();

  ctx.strokeStyle =
    "#f5c518";

  ctx.lineWidth = 3;

  ctx.strokeRect(
    box.x,
    box.y,
    box.width,
    box.height
  );

  const cornerLen = 18;

  ctx.lineWidth = 4;

  const corners = [
    [
      box.x,
      box.y,
      1,
      1,
    ],

    [
      box.x + box.width,
      box.y,
      -1,
      1,
    ],

    [
      box.x,
      box.y + box.height,
      1,
      -1,
    ],

    [
      box.x + box.width,
      box.y + box.height,
      -1,
      -1,
    ],
  ];

  for (
    const [
      cx,
      cy,
      dx,
      dy,
    ] of corners
  ) {
    ctx.beginPath();

    ctx.moveTo(
      cx,
      cy +
        cornerLen *
        dy
    );

    ctx.lineTo(
      cx,
      cy
    );

    ctx.lineTo(
      cx +
        cornerLen *
        dx,
      cy
    );

    ctx.stroke();
  }

  ctx.restore();

  // Gesture-controlled cancel marker.
  drawCancelMark(
    state,
    box.x + 28,
    box.y + 28,
    22
  );
}

export function drawCountdownOverlay(state,box) {
  const elapsed =
    (performance.now() -
      state.countdown.startedAt) /
    1000;

  const remaining =
    CONFIG.COUNTDOWN_SECONDS -
    elapsed;

  if (remaining <= 0) {
    return false;
  }

  const {ctx} =
    state.elements;

  ctx.save();

  ctx.strokeStyle =
    "#f5c518";

  ctx.lineWidth = 3;

  ctx.strokeRect(
    box.x,
    box.y,
    box.width,
    box.height
  );

  ctx.fillStyle =
    "rgba(10,10,8,0.45)";

  ctx.fillRect(
    box.x,
    box.y,
    box.width,
    box.height
  );

  const n =
    Math.ceil(remaining);

  const cx =
    box.x +
    box.width / 2;

  const cy =
    box.y +
    box.height / 2;

  ctx.font =
    `${Math.max(
      48,
      Math.min(
        box.width,
        box.height
      ) * 0.4
    )}px 'IBM Plex Mono', monospace`;

  ctx.fillStyle =
    "#f5c518";

  ctx.textAlign =
    "center";

  ctx.textBaseline =
    "middle";

  ctx.fillText(
    String(n),
    cx,
    cy
  );

  ctx.restore();

  return true;
}

export function drawBoardAndPieces(state) {
  const {puzzle} =
    state;

  const {ctx} =
    state.elements;

  const box =
    puzzle.boardBox;

  if (!box) {
    return;
  }

  ctx.fillStyle = "#000";

  ctx.fillRect(
    box.x,
    box.y,
    box.width,
    box.height
  );

  // Draw grid lines.
  ctx.save();

  ctx.strokeStyle =
    "rgba(245,197,24,0.18)";

  ctx.lineWidth = 1;

  for (
    let i = 1;
    i < CONFIG.GRID;
    i++
  ) {
    ctx.beginPath();

    ctx.moveTo(
      box.x +
        i * puzzle.tileW,
      box.y
    );

    ctx.lineTo(
      box.x +
        i * puzzle.tileW,
      box.y +
        box.height
    );

    ctx.stroke();

    ctx.beginPath();

    ctx.moveTo(
      box.x,
      box.y +
        i * puzzle.tileH
    );

    ctx.lineTo(
      box.x +
        box.width,
      box.y +
        i * puzzle.tileH
    );

    ctx.stroke();
  }

  ctx.restore();

  // Draw pieces.
  const sorted =
    [...puzzle.pieces].sort(
      (a,b) =>
        Number(a.dragging) -
        Number(b.dragging)
    );

  for (
    const piece of sorted
  ) {
    ctx.save();

    if (piece.dragging) {
      ctx.shadowColor =
        "rgba(245,197,24,0.9)";

      ctx.shadowBlur = 14;
    }

    ctx.drawImage(
      piece.canvas,
      piece.x,
      piece.y,
      piece.w,
      piece.h
    );

    ctx.strokeStyle =
      piece.placed
        ? "#5fae6e"
        : "rgba(234,229,214,0.5)";

    ctx.lineWidth =
      piece.dragging
        ? 3
        : 1.5;

    ctx.strokeRect(
      piece.x,
      piece.y,
      piece.w,
      piece.h
    );

    ctx.restore();
  }

  // Outer puzzle border.
  ctx.save();

  ctx.strokeStyle =
    puzzle.solved
      ? "#5fae6e"
      : "#f5c518";

  ctx.lineWidth = 3;

  ctx.strokeRect(
    box.x,
    box.y,
    box.width,
    box.height
  );

  ctx.restore();

  // Cancel X marker.
  drawCancelMark(
    state,
    box.x + 28,
    box.y + 28,
    22
  );

  // Completed puzzle message.
  if (puzzle.solved) {
    ctx.save();

    ctx.fillStyle =
      "rgba(95,174,110,0.15)";

    ctx.fillRect(
      box.x,
      box.y,
      box.width,
      box.height
    );

    ctx.font =
      `${Math.max(
        20,
        box.width * 0.07
      )}px 'IBM Plex Mono', monospace`;

    ctx.fillStyle =
      "#5fae6e";

    ctx.textAlign =
      "center";

    ctx.textBaseline =
      "middle";

    ctx.fillText(
      "COMPLETE! — fist to save it",
      box.x +
        box.width / 2,
      box.y +
        box.height / 2
    );

    ctx.restore();
  }
}

export function drawHandSkeletonsOverBoard(
  state,
  handsLandmarks,
  box
) {
  if (
    !box ||
    !handsLandmarks?.length
  ) {
    return;
  }

  const connections = [
    [0,1],
    [1,2],
    [2,3],
    [3,4],

    [0,5],
    [5,6],
    [6,7],
    [7,8],

    [5,9],
    [9,10],
    [10,11],
    [11,12],

    [9,13],
    [13,14],
    [14,15],
    [15,16],

    [13,17],
    [17,18],
    [18,19],
    [19,20],

    [0,17],
  ];

  const {ctx} =
    state.elements;

  for (
    const lm of handsLandmarks
  ) {
    const points =
      lm.map((pt) => ({
        x:
          (1 - pt.x) *
          state.elements.canvas.width,

        y:
          pt.y *
          state.elements.canvas.height,
      }));

    const overBoard =
      points.some(
        (p) =>
          p.x >= box.x &&
          p.x <=
            box.x +
            box.width &&
          p.y >= box.y &&
          p.y <=
            box.y +
            box.height
      );

    if (!overBoard) {
      continue;
    }

    ctx.save();

    ctx.strokeStyle =
      "white";

    ctx.lineWidth = 3;
    ctx.lineCap = "round";

    for (
      const [a,b]
      of connections
    ) {
      ctx.beginPath();

      ctx.moveTo(
        points[a].x,
        points[a].y
      );

      ctx.lineTo(
        points[b].x,
        points[b].y
      );

      ctx.stroke();
    }

    ctx.fillStyle =
      "white";

    for (
      const p of points
    ) {
      ctx.beginPath();

      ctx.arc(
        p.x,
        p.y,
        3.2,
        0,
        Math.PI * 2
      );

      ctx.fill();
    }

    ctx.restore();
  }
}

export function updateProgressBadge(state) {
  const {
    progressBadge,
    progressText,
  } = state.elements;

  if (
    state.appState !==
    "puzzle"
  ) {
    progressBadge.classList.remove(
      "visible",
      "solved"
    );

    return;
  }

  const placedCount =
    state.puzzle.pieces.filter(
      (p) => p.placed
    ).length;

  progressText.textContent =
    `${placedCount} / ${state.puzzle.pieces.length} pieces placed`;

  progressBadge.classList.add(
    "visible"
  );

  progressBadge.classList.toggle(
    "solved",
    state.puzzle.solved
  );
}

