// Phaser sprite animations built from strips that appearances.js already loaded. Each key is
// the strip's URL, so players who share a strip share one sheet and one animation.

/** Add a strip of equal cells as a sprite sheet and an animation, once per key.
 * `holdMs` adds time to single cells, like test-animations' `duracionCuadro`.
 * @param {import('phaser').Scene} scene @param {Set<string>} keys Keys added so far.
 * @param {HTMLImageElement} image
 * @param {{frames:number, fps:number, repeat:number, holdMs?:number[]}} timing */
export function addStripAnimation(scene, keys, image, { frames, fps, repeat, holdMs }) {
  const key = image.src;
  if (keys.has(key)) return;
  keys.add(key);
  const frameWidth = image.naturalWidth / frames;
  scene.textures.addSpriteSheet(key, image, { frameWidth, frameHeight: image.naturalHeight });
  scene.anims.create({
    key,
    frames: scene.anims
      .generateFrameNumbers(key, { start: 0, end: frames - 1 })
      .map((frame, i) => ({ ...frame, duration: holdMs?.[i] ?? 0 })),
    frameRate: fps,
    repeat,
  });
}

/** Remove the animations and sprite sheets added under these keys.
 * @param {import('phaser').Scene} scene @param {Set<string>} keys */
export function removeStripAnimations(scene, keys) {
  for (const key of keys) {
    scene.anims.remove(key);
    scene.textures.remove(key);
  }
  keys.clear();
}
