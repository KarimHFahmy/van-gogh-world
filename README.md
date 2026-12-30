# Van Gogh World

A walkable 3D world where the places are Vincent van Gogh's paintings. You start at the Café Terrace at night, can step inside the Yellow House and its Bedroom, and walk out through the Rhône quay, the Starry Night village, the church at Auvers, wheat fields, olive groves, irises, sunflowers and an orchard to the sea.

## Run it

It is a static site with no build step, but it needs a web server (browsers block modules on `file://`):

    python3 -m http.server 8000     # then open http://localhost:8000

`#starry`, `#crows`, `#bedroom` and so on in the address start you at that place.

| | |
|---|---|
| Walk | click or tap the ground, or W A S D or arrows; Shift to hurry |
| Look | drag, or Q and E |
| Paintings, map, this painting, Vincent's viewpoint | P, M, F, V |
| Phone | tap to walk there, or the stick on the left; drag to look |

## How it is made

- `tools/pack.py` is the last step after building any image: it writes the WebP files the site downloads (full size for computers, half size in `m/` for phones), the easel canvases and `src/texinfo.js`.
- `tools/build_faces.py` fits a 3D head to 23 of his portraits and unwraps the painted faces onto it. The café owners, Joseph and Marie Ginoux, have their own faces.
- `tools/sharpen.py` doubles the scans' resolution with Real-ESRGAN, blended with the original so his colour and grain stay. It feeds the world's surfaces only: the pictures shown as paintings are the untouched scans.
- `tools/build_textures.py` cuts patches from scans of the paintings and grows them into seamless tiles by image quilting, straightens facades and pictures, cuts out figures, and reads the direction of the brushstrokes in each sky.
- `src/core.js` terrain, collisions, the geometry kit, instanced brushstrokes, and figures inflated from cutouts
- `src/sky.js` painted skies that flow along their own strokes, ground, water
- `src/light.js` light: oil paint that shines under the nearest lamps and the sun (roughness per material, relief from the brushstrokes), bloom from what truly glows, shafts of light, and the world mirrored in the water. The colours stay as painted. Phones get a lighter version, and it steps down by itself when frames are slow; `?fx=0` to `?fx=3` in the address fixes a level
- `src/grass.js` short strokes that grow out of the ground around you, worked out on the graphics card in the colour the painting has at that spot
- `src/details.js` the small things: tableware, the carriage, the train, nets, smoke, petals, loose dabs of paint
- `src/people.js` the people: sculpted bodies, faces from his portraits, walking, breathing, looking at you
- `src/sound.js` the sound of each place, from public-domain recordings listed in `assets/sound/SOURCES.md`; cut by `tools/build_sounds.py`
- `src/flora.js` trees, wheat, flowers and crows, stroke by stroke
- `src/places.js` the fifteen places, their layout and texts
- `src/letters.js` fifteen letters, one where he stood for each painting, in the order he lived them (the guided walk follows it), and how the world answers while one is read. The French is from the manuscripts at vangoghletters.org, spelling tidied; the English is translated afresh; each quote links to its letter. Add a quote only after checking it there. `AFTER` is the ending, shown when the guided walk is over or the fifteenth letter is kept
- `src/main.js` walking, map, guided walk, sound
- `assets/map.webp` the world photographed from above by `node tools/build_map.cjs`; run it again after moving things

## Sources

Van Gogh's paintings are in the public domain. Scans come from the CC0 dataset [jaddai/openbrush-van-gogh](https://huggingface.co/datasets/jaddai/openbrush-van-gogh); titles, dates and collections were added by hand. Figure mattes were made with the IS-Net model from [rembg](https://github.com/danielgatis/rembg). [three.js](https://threejs.org) (MIT) is in `vendor/`.

## Loading

Every surface starts in its average colour and gets its real texture nearest first, so you can walk in once the café has arrived. Phones drop textures again when they are far behind. The town is cut into squares and only the ones in view are drawn; see `tex()`, `stream()` and `Kit.build()` in `src/core.js`.
