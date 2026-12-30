/** What a difficulty mode changes in the user's match. The rival always shoots from the same
 * distance and never gets extra energy or running speed.
 * `rivalRating`: points added to his side of every duel; each one moves the odds by 1%.
 * `reactionSeconds`: how long he takes to decide with the ball.
 * `pressSpeed`: how fast he closes the user down, in m/s; a carrier runs at 6.
 * `markMetres`: how close to the receiver of a risky pass he can stand and still fight for it.
 * @typedef {{rivalRating:number, reactionSeconds:number, pressSpeed:number, markMetres:number}} Mode */

export const modes = {
  easy: { rivalRating: -10, reactionSeconds: 1.4, pressSpeed: 3.4, markMetres: 6 },
  regular: { rivalRating: -4, reactionSeconds: 1.05, pressSpeed: 4, markMetres: 7 },
  hard: { rivalRating: 10, reactionSeconds: 0.75, pressSpeed: 5, markMetres: 9 },
};
