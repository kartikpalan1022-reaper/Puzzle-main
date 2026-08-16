import {CONFIG,} from "./state.js";
import {resetPuzzleOnly,} from "./puzzle.js";

export function addToGallery(state,snapshotCanvas) {
  if (
    state.galleryEntries.length >=
    CONFIG.PHOTOS_MAX
  ) {
    return;
  }

  state.galleryEntries.push({
    canvas:snapshotCanvas,
    time:Date.now(),
  });

  renderGalleryThumb(
    state,
    snapshotCanvas,
    state.galleryEntries.length
  );

  state.elements.galleryCount.textContent =
    `${state.galleryEntries.length} / ${CONFIG.PHOTOS_MAX}`;

  if (state.elements.galleryEmpty) {
    state.elements.galleryEmpty.style.display =
      "none";
  }

  if (
    state.galleryEntries.length >=
    CONFIG.PHOTOS_MAX
  ) {
    showStripComplete(state);
  }
}

export function isStripFull(state) {
  return (
    state.galleryEntries.length >=
    CONFIG.PHOTOS_MAX
  );
}

function showStripComplete(state) {
  state.elements.stripCompleteMsg?.classList.add(
    "visible"
  );

  updateStripDownloadAvailability(
    state
  );
}

function hideStripComplete(state) {
  state.elements.stripCompleteMsg?.classList.remove(
    "visible"
  );
}

function updateStripDownloadAvailability(state) {
  const btn =
    state.elements.downloadStripBtn;

  if (btn) {
    btn.disabled =
      state.galleryEntries.length === 0;
  }
}

function renderGalleryThumb(
  state,
  snapshotCanvas,
  index
) {
  const print =
    document.createElement("div");

  print.className =
    "print";


  const thumbCanvas =
    document.createElement("canvas");

  const thumbWidth =
    220;

  const scale =
    thumbWidth /
    snapshotCanvas.width;


  thumbCanvas.width =
    thumbWidth;

  thumbCanvas.height =
    Math.round(
      snapshotCanvas.height *
      scale
    );


  const thumbCtx =
    thumbCanvas.getContext("2d");

  thumbCtx.drawImage(
    snapshotCanvas,
    0,
    0,
    thumbCanvas.width,
    thumbCanvas.height
  );


  const label =
    document.createElement("div");

  label.className =
    "print-label";

  label.textContent =
    `#${String(index).padStart(2,"0")}`;


  print.appendChild(
    thumbCanvas
  );

  print.appendChild(
    label
  );


  state.elements.galleryStrip.insertBefore(
    print,
    state.elements.galleryStrip.firstChild
  );
}

export function downloadPhotoStrip(state) {
  if (
    state.galleryEntries.length === 0
  ) {
    return;
  }


  const border =
    24;

  const gap =
    16;

  const entries =
    state.galleryEntries;


  const targetW =
    entries[0].canvas.width;


  const scaledHeights =
    entries.map(
      (entry) =>
        Math.round(
          entry.canvas.height *
          (
            targetW /
            entry.canvas.width
          )
        )
    );


  const totalH =
    border * 2 +
    scaledHeights.reduce(
      (sum,height) =>
        sum + height,
      0
    ) +
    gap *
    (entries.length - 1);


  const totalW =
    targetW +
    border * 2;


  const stripCanvas =
    document.createElement(
      "canvas"
    );

  stripCanvas.width =
    totalW;

  stripCanvas.height =
    totalH;


  const stripCtx =
    stripCanvas.getContext(
      "2d"
    );


  // White photo-strip background.
  stripCtx.fillStyle =
    "#ffffff";

  stripCtx.fillRect(
    0,
    0,
    totalW,
    totalH
  );


  let cursorY =
    border;


  entries.forEach(
    (entry,i) => {

      const height =
        scaledHeights[i];


      stripCtx.drawImage(
        entry.canvas,

        border,
        cursorY,

        targetW,
        height
      );


      cursorY +=
        height +
        gap;
    }
  );


  // Download as PNG.
  stripCanvas.toBlob(
    (blob) => {

      if (!blob) {
        return;
      }


      const url =
        URL.createObjectURL(
          blob
        );


      const link =
        document.createElement(
          "a"
        );


      link.href =
        url;

      link.download =
        `puzzlecam_strip_${Date.now()}.png`;


      document.body.appendChild(
        link
      );

      link.click();

      document.body.removeChild(
        link
      );


      setTimeout(
        () => {
          URL.revokeObjectURL(
            url
          );
        },
        4000
      );
    },
    "image/png"
  );
}

export function resetEverything(state) {

  // Clear saved photos.
  state.galleryEntries.length =
    0;


  // Clear gallery UI.
  state.elements.galleryStrip.innerHTML =
    "";


  state.elements.galleryCount.textContent =
    `0 / ${CONFIG.PHOTOS_MAX}`;


  // Restore empty gallery message.
  if (
    state.elements.galleryEmpty
  ) {

    state.elements.galleryEmpty.style.display =
      "block";

    state.elements.galleryStrip.appendChild(
      state.elements.galleryEmpty
    );
  }


  hideStripComplete(
    state
  );


  updateStripDownloadAvailability(
    state
  );


  // Reset current puzzle.
  resetPuzzleOnly(
    state
  );


  state.elements.statusText.textContent =
    "everything reset";
}