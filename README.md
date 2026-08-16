# PuzzleCam --- Gesture Capture

A browser-based photobooth app controlled entirely by hand gestures.

PuzzleCam uses your webcam and MediaPipe hand tracking to let you
capture a photo by forming a frame with both hands, turn that photo into
a 3x3 puzzle, solve it using pinch-and-drag gestures, and save completed
puzzles into a downloadable photo strip.

No backend. No framework. No local package installation required.


## 🌐 Live Demo

👉 [Try PuzzleCam Live](https://puzzle-main-rose.vercel.app/)

## Features

-   Webcam-based photobooth experience
-   Real-time hand tracking with MediaPipe
-   Gesture-controlled photo capture
-   Countdown before taking the photo
-   Photo converted into a 3x3 puzzle
-   Black-and-white photobooth effect
-   Pinch-and-drag puzzle interaction
-   Puzzle pieces snap to the grid
-   Pieces swap positions when dropped onto an occupied cell
-   Capture-frame cancel marker
-   Open-palm gesture to cancel capture
-   Closed-fist gesture to save/reset
-   Shatter animation when the puzzle is completed
-   Gallery/photo strip for completed puzzles
-   Download the complete strip as a PNG
-   Reset the entire session

## Gesture Controls

  Gesture            Action
  ------------------ --------------------------------------------------
  Both hands pinch   Create the capture frame and start the countdown
  One hand pinch     Grab and move a puzzle piece
  Open palm          Cancel the current capture frame
  Closed fist        Save a completed puzzle or reset the board

### How to use

1.  Show both hands to the webcam.
2.  Pinch with both hands to define the photo frame.
3.  Hold the pinch while the countdown runs.
4.  The captured image becomes a 3x3 puzzle.
5.  Pinch a puzzle piece with one hand.
6.  Move your hand to drag the piece.
7.  Release the pinch to drop the piece.
8.  The piece snaps to the nearest grid cell.
9.  Complete all 9 positions.
10. Make a fist to save the completed puzzle.
11. The completed puzzle is added to the photo strip.
12. After 3 completed puzzles, download the strip.

## Tech Stack

-   JavaScript ES Modules
-   MediaPipe Tasks Vision v0.10.14
-   Canvas 2D API
-   HTML5
-   CSS Custom Properties

All external dependencies are loaded through CDN.

## Project Structure

``` text
Puzzle/
|
|-- index.html
|
|-- css/
|   `-- styles.css
|
|-- js/
|   |-- app.js
|   |-- state.js
|   |-- camera.js
|   |-- handTracking.js
|   |-- gestures.js
|   |-- rendering.js
|   |-- puzzle.js
|   |-- gallery.js
|   `-- shatter.js
|
`-- README.md
```

### Module responsibilities

  -----------------------------------------------------------------------
  File                                Responsibility
  ----------------------------------- -----------------------------------
  `app.js`                            Application flow, render loop and
                                      event handling

  `state.js`                          Shared state, constants and
                                      configuration

  `camera.js`                         Webcam initialization and video
                                      rendering

  `handTracking.js`                   MediaPipe initialization, landmarks
                                      and gesture detection

  `gestures.js`                       Gesture-to-action logic

  `rendering.js`                      Canvas drawing, overlays and UI
                                      rendering

  `puzzle.js`                         Puzzle creation, dragging, snapping
                                      and solving

  `gallery.js`                        Gallery, photo strip and download
                                      functionality

  `shatter.js`                        Puzzle completion/shatter animation

  `index.html`                        Main application entry point

  `styles.css`                        Visual design and layout
  -----------------------------------------------------------------------

## Installation and Setup

### 1. Clone the repository

``` bash
git clone https://github.com/mishu006/Puzzle.git
cd Puzzle
```

### 2. Run a local server

The app uses ES modules and webcam access, so it should be served over
HTTP instead of being opened directly as a local file.

Using VS Code:

1.  Install the Live Server extension.
2.  Open the project folder in VS Code.
3.  Open `index.html`.
4.  Click Go Live.

The application should open at:

``` text
http://localhost:5500
```

### 3. Allow camera access

When the browser asks for camera permission, select Allow.

## System Requirements

### Browser

-   Chrome --- recommended
-   Microsoft Edge --- recommended
-   Firefox --- supported
-   Safari --- limited support
-   Desktop is recommended over mobile

### Hardware

-   Webcam

### Internet

An internet connection is required when loading the external MediaPipe
runtime and hand-landmark model.

### Local server

A local HTTP server is required.

Do not open the project directly as:

``` text
file:///...
```

Use Live Server or another local HTTP server instead.

## How It Works

### 1. Camera

The browser requests webcam access using `getUserMedia()`.

The video stream is rendered onto a Canvas.

### 2. Hand Tracking

MediaPipe HandLandmarker detects hand landmarks in real time.

The application uses landmarks such as the wrist, thumb tip, index tip,
middle finger, ring finger and pinky.

### 3. Pinch Detection

A pinch is detected by measuring the distance between the thumb tip and
index fingertip.

When that distance is below the configured threshold, the gesture is
considered a pinch.

### 4. Capture

When both hands are pinching, the application calculates a frame between
the two hand positions.

Holding the gesture starts the countdown.

The image inside the frame is captured and converted into the puzzle
source image.

### 5. Photobooth Effect

The captured image is converted to grayscale and processed to create a
black-and-white photobooth appearance.

### 6. Puzzle Generation

The captured image is divided into:

``` text
3 x 3 = 9 pieces
```

The pieces are shuffled and placed on the board.

### 7. Gesture-Based Dragging

A single-hand pinch selects a nearby puzzle piece.

Moving the index fingertip moves the selected piece.

When the pinch is released, the piece is placed into the corresponding
grid cell.

The piece snaps to the grid instead of remaining at an arbitrary
position.

If the target cell already contains another piece, the pieces swap
positions.

### 8. Puzzle Completion

A piece is considered correctly placed when its current grid position
matches its original position.

When all 9 pieces are correctly placed, the puzzle is considered solved.

### 9. Save and Shatter

After completing the puzzle, making a closed fist triggers the
completion flow.

The completed puzzle breaks into fragments using a shatter animation and
the completed image is added to the gallery.

### 10. Photo Strip

Completed puzzles are stored in the right-side gallery.

The session supports up to 3 completed puzzles.

The complete strip can then be downloaded as a PNG image.

## Performance

PuzzleCam separates the live webcam background from the captured puzzle
layer.

During the puzzle phase:

-   The webcam remains visible in the background.
-   The captured puzzle image remains stable.
-   Puzzle pieces are rendered independently.
-   Hand tracking continues so gestures remain interactive.
-   Puzzle rendering is not dependent on every MediaPipe detection
    result.

This helps prevent the puzzle image from blinking or being replaced by
live video frames.

## Configuration

Most interaction values are centralized in:

``` text
js/state.js
```

Examples include:

``` javascript
PINCH_THRESHOLD
FRAME_PADDING
FREEZE_HOLD_MS
COUNTDOWN_SECONDS
FIST_HOLD_FRAMES
GRID
HAND_TRACKING_FPS
SNAP_DISTANCE_RATIO
PHOTOS_MAX
SHATTER_DURATION_MS
```

These values can be adjusted to tune gesture sensitivity, countdown
duration, puzzle size and other behavior.

## Troubleshooting

### Camera does not start

Check that:

-   The browser has camera permission.
-   Another application such as Teams, Zoom or Discord is not using the
    webcam.
-   The app is running through a local server.
-   Chrome or Edge is being used for best compatibility.

### MediaPipe model does not load

Check your internet connection.

The application needs to load the MediaPipe runtime and hand-landmark
model from external URLs.

If your network blocks those domains, hand tracking may not start.

### Black screen

Make sure you are running the project through Live Server or another
local HTTP server.

Do not open `index.html` directly from the file explorer.

### Pinch is not detected

Try:

-   Better lighting
-   Keeping both hands clearly visible
-   Moving closer to the webcam
-   Bringing the thumb and index finger closer together
-   Keeping your hands inside the camera frame

### Puzzle pieces feel misaligned

The piece should snap to the calculated grid cell when the pinch is
released.

If snapping feels inaccurate, adjust the puzzle and grid calculations
in:

``` text
js/puzzle.js
```

### Puzzle image blinks

The intended render order is:

``` text
Live webcam
    |
Puzzle pieces
    |
Grid and overlays
    |
Hand interaction
```

The captured puzzle should remain stable while the webcam continues in
the background.

## Browser Compatibility

  Browser           Support
  ----------------- ------------------------------
  Chrome            Recommended
  Edge              Recommended
  Firefox           Supported
  Safari            Limited
  Mobile browsers   Limited; desktop recommended

## Privacy

PuzzleCam is designed to run entirely in the browser.

There is no application backend or database required for the core
experience.

The webcam is accessed locally by the browser for hand tracking and
photo capture.

## License

MIT License

Free to use, modify and share.
