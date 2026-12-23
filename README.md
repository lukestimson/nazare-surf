# Nazaré Surf

A big wave surfing game set at Praia do Norte, Nazaré, Portugal. A rescue ski tows you onto a wave up to 100 feet tall that breaks both left and right. Pick a side, stay ahead of the lip and ride to the lighthouse.

**[Play it here](https://lukestimson.github.io/nazare-surf/)**

It runs in the browser with WebGL 2. There is no build step.

## Run it

Open `index.html` in a current browser, or serve the folder:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Controls

| Input | Action |
|---|---|
| Space | Let go of the rope, jump, hold in the air to grab |
| Left, Right | Pick a side, carve, spin in the air |
| Up, Down | Tuck for speed, stall for the barrel, flip in the air |
| C | Change camera, or change the angle during a replay |
| V, F, R, P, M | Look back, photo mode, restart, pause, mute |

Touch controls and gamepads are supported.

## Files

| File | What it holds |
|---|---|
| `js/wave.js` | The wave shape shared by the graphics and the physics |
| `js/shaders.js` | Water, whitewater, mist, sky, underwater and post effects |
| `js/models.js` | Surfer, boards, jet ski, headland, fort, manta rays |
| `js/audio.js` | Synthesized sound |
| `js/game.js` | Game loop, physics, scoring, cameras, replay, menus |

## License

MIT, see `LICENSE`. `js/three.min.js` is [three.js](https://threejs.org) r160, also under the MIT license.
