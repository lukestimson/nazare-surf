# Nazaré Surf

![Inside the barrel at sunset, looking out toward the lighthouse](docs/barrel.jpg)

A big wave surfing game set at Praia do Norte, Nazaré, Portugal. Waves up to 100 feet tall break both left and right.

**[Play it here](https://lukestimson.github.io/nazare-surf/)**

| | |
|---|---|
| ![First person, deep in the barrel](docs/first-person.jpg) | ![The crowd on the fort terrace, watching a wave break behind the red lantern](docs/headland.jpg) |
| ![Hydrofoil at sunset](docs/hydrofoil.jpg) | ![Spidey-Verse at 58: the drawn world opening through a web around the surfer](docs/spidey-verse.jpg) |

Your first rides, on the surfboard and on the foil, come with a short lesson that waits for you at each step.

- **Lighthouse:** run off the rocks under the fort, jump onto the sled behind a jet ski and ride out through the first swell. Then the ski tows you in. Pick a side, stay ahead of the lip and ride to the lighthouse.
- **Endless:** the same wave with no finish line.
- **Contest:** three lighthouse waves against seven invented rivals. Your best two scores count.
- **Free world:** open sea with endless waves. Ride anywhere, launch off a face, land behind it and jump the next one. A crash costs you a moment, not the session.
- **Hydrofoil:** a motor assisted foil board, simulated from the forces on its wing, mast and hull. Lean to carve, lean forward and back to work the board up and down on its mast, pump in rhythm for speed, breach the wing to fly, and flip or roll in any direction.

The game opens on Lighthouse, 60 ft, glassy water and the real look. From there, choose the swell, the light, and the water: glassy, windy or storm.

The Fort of São Miguel Arcanjo, its red lantern and the cliffs under it are modelled on photographs of the real place. The people on the terrace follow you with their eyes, film you, and jump about when you land something big.

## Characters

![The four characters on the ledge with their boards, a wave breaking behind them](docs/characters.jpg)

Press **Change Your Character** on the title screen. Left and right change the surfer, up and down change the board, and you can drag to turn them round. Each board has its own shape, speed, turning, hold in the barrel and height in the air.

| Character | Boards | Extra |
|---|---|---|
| The Local | Red, Yellow, Sea Glass, Night | None. Good at everything |
| Kai Lenny | Jaws Tow, Air Tow, Downwinder | Foil battery lasts longer |
| John John Florence | Pipe Pin, Title Board, Big Day Gun | Steadier in the barrel |
| Danny Duncan | Skate Deck, Soft Top, Front Door | Spins faster in the air |

The three named characters are a fan tribute. Kai Lenny, John John Florence and Danny Duncan have no part in this game and have not endorsed it. Their faces are generic, their boards and ratings are invented for the game, and no logos are used.

## Two looks

- **Real:** the Atlantic, as close to a photograph as the browser allows.
- **Spidey-Verse:** a drawn world leaking into the real one, on a slider from 0 to 100. The two are divided by a web that hangs on the surfer, and airs, barrels and big tricks tear it wider for a moment.
  - **1 to 20:** a real wave with small printing faults: a few dots, thin ink on the skyline, a thread of silk off the lip when you launch, and marks round your head when you are about to be hit.
  - **21 to 70:** cells of the web open into the drawn world and close again as you ride.
  - **71 to 100:** mostly ink, then all of it.

At the top The Local becomes Overprint, an original masked surfer in a mint visor. The other characters keep their own kit, drawn in ink. Paper birds flicker in and out, and the inside of the barrel tears open into the Slip, the space between prints. Stay in a barrel, or fly through a doorway in Free world, and the whole world is reprinted. There are six prints and a beat that is generated as you ride. Three original surfers from other presses drop in beside you: Grain, a woodcut; Pane, leaded glass; and Stitch, sewn onto linen.

Set it on the title screen, drag it on the pause screen, or press comma and period while you ride. It works with every ride, swell, light and water setting. The higher settings contain flashing frames, which are switched off when your system asks for reduced motion. The Spidey-Verse characters, art and sound are original, and the game is not connected with any film or comic publisher.

It runs in the browser with WebGL 2. There is no build step. On a phone the controls are touch, the labels turn into icons after your first few rides, and only one message shows at a time.

## Dares, gates and medals

Short optional dares appear while you ride, and get harder as you land them. On the hydrofoil, pairs of buoys mark gates that top up the battery. The judges give bronze, silver and gold for every ride and swell size, and the logbook keeps your medals and records. All of it is stored in your browser only.

In the Lighthouse ride the wave eases a little after several wipeouts in a row, and returns to full strength once you make it.

## Secrets

Twelve things are hidden across the rides. The logbook on the title and pause screens keeps count and gives a hint for each one. Six of them earn every character a gold board.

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
| C | Chase or first person, or the angle during a replay |
| 1, 2, 3, 4, 5 | First person, chase, wide, lighthouse, in the water |
| Mouse wheel, plus, minus | Wider or narrower field of view |
| Comma, period | Less or more Spidey-Verse |
| Enter | Skip the ride out |
| V, F, R, P, M | Look back, photo mode, restart, pause, mute |

On the hydrofoil:

| Input | Action |
|---|---|
| Left, Right | Lean into a carve, roll in the air |
| Up, Down | Lean forward, or back to rise. Flip in the air |
| Up and Down in rhythm | Pump for speed without the motor |
| Hold Space | Propeller, or a flat spin in the air with Left or Right |

The pause screen has volume, field of view, the Spidey-Verse slider, a balance assist switch for the foil and an option to reverse its Up and Down.

Touch controls and gamepads are supported.

## Files

| File | What it holds |
|---|---|
| `js/wave.js` | The wave shape shared by the graphics and the physics |
| `js/shaders.js` | Water, whitewater, mist, sky, underwater, post effects and the Spidey-Verse look |
| `js/models.js` | Surfer, boards, foil, ski, headland, manta rays and gulls, built in code |
| `js/riders.js` | The characters, their boards, and what each board does to the ride |
| `js/fort.js` | The fort, its lantern, the cars and the crowd |
| `js/audio.js` | Synthesized sound |
| `js/game.js` | Game loop, physics, scoring, cameras, replay, menus |

## License

MIT, see `LICENSE`. `js/three.min.js` is [three.js](https://threejs.org) r160, also under the MIT license.
