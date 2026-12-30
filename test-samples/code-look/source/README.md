# The code of the test film (30 December 2026)

Sixteen seconds of a night in a village, drawn only by our own code. No AI pictures, no AI video. It is a test: when the user says yes to the look, it becomes a real drawing style of the engine.

Run it in this folder. It needs Node 22.18 or newer, FFmpeg, Python, and `npm install` done once in `engine/`.

```
OUT=picture.png node film.mjs still 1.9 7.4        # pictures at these seconds
node film.mjs part 0 394 silent.mp4 1920           # the film without sound, 1920 wide
python3 mix.py 8                                   # sound.wav, from the free sounds of the engine
ffmpeg -i silent.mp4 -i sound.wav -c:v copy -c:a aac film.mp4
```

In PowerShell the first line is `$env:OUT='picture.png'; node film.mjs still 1.9 7.4`. Not tested on Windows.

| File | What it does |
|---|---|
| `film.mjs` | the five shots, camera, light, fog, shadow on the wall |
| `man.mjs` | the old watchman: body, clothes, face, lantern |
| `ghost.mjs` | the woman in the window, the women in the fog |
| `village.mjs` | sky, tree, temple, houses, ground: painted once with brush strokes |
| `bvh.mjs` | reads a recording and gives the joints of the person for every moment |
| `kit.mjs` | ink lines, shading, brush strokes |
| `mix.py` | places the sounds |

**Movement:** `moves/` holds three recordings of a real person: 77_28 careful walk, 77_05 look around with flashlight, 77_10 careful run. They come from the motion database of Carnegie Mellon University, in the [BVH version of Bruce Hahne](https://github.com/una-dinosauria/cmu-mocap). His terms file quotes the university: "This data is free for use in research and commercial projects worldwide." It asks for these words of thanks: The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. The page of the university itself did not open on 30 December. **Read https://mocap.cs.cmu.edu before the first upload.**
