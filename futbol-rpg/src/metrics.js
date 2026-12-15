/** @param {number} progress */
export function loadingMessage(progress) {
  return `Loading artwork… ${Math.round(progress * 100)}%`;
}

/** @param {number} fps @param {number} delta @param {string} scene */
export function debugMessage(fps, delta, scene) {
  return `${Math.round(fps)} FPS · ${delta.toFixed(2)} ms · Scene: ${scene}`;
}
