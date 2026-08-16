export function fitCanvasToWindow(state) {
  const stageEl = document.getElementById("stage");
  const canvas = state.elements.canvas;

  const vw = stageEl.clientWidth;
  const vh = stageEl.clientHeight;

  if (!canvas.width || !canvas.height) return;

  const videoAspect = canvas.width / canvas.height;
  const containerAspect = vw / vh;

  let cssWidth;
  let cssHeight;

  if (containerAspect > videoAspect) {
    cssWidth = vw;
    cssHeight = vw / videoAspect;
  } else {
    cssHeight = vh;
    cssWidth = vh * videoAspect;
  }

  canvas.style.width = `${cssWidth}px`;
  canvas.style.height = `${cssHeight}px`;
}

export async function initWebcam(state) {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("This browser does not support getUserMedia.");
  }

  const { videoEl, canvas } = state.elements;

  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      width: { ideal: 1280 },
      height: { ideal: 720 },
      facingMode: "user",
    },
    audio: false,
  });

  videoEl.srcObject = stream;

  await new Promise((resolve) => {
    videoEl.onloadedmetadata = () => {
      videoEl.play();
      resolve();
    };
  });

  canvas.width = videoEl.videoWidth;
  canvas.height = videoEl.videoHeight;

  fitCanvasToWindow(state);
}

export function drawVideoFrame(state) {
  const { videoEl, canvas, ctx } = state.elements;

  ctx.save();

  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);

  ctx.drawImage(
    videoEl,
    0,
    0,
    canvas.width,
    canvas.height
  );

  ctx.restore();
}