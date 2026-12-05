// The camera that looks round the painted garden (Scene.svelte), shared with its button in the header (LookAround).
//   away   the camera has turned or looked up away from the front view
//   hint   show the "drag the sky" hint (until the visitor first looks around; see Scene.svelte)
//   home() turn back to the front view
//   turn(dx, dy)  turn right by dx and look up by dy (logical px of the painting; a full turn is PW)
// Scene.svelte fills in home and turn while it's on the page.
export const cam = $state({ away: false, hint: false, home: null, turn: null });
