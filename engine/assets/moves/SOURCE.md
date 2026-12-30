# Where the movements come from

Every file here is a small recording of a **real person**: 22 joints, 30 times a second. The painted look (`library/paint/`) draws its people round these joints. No AI is used.

- **Made by:** Carnegie Mellon University, motion capture lab, http://mocap.cs.cmu.edu
- **Taken from:** the BVH version of Bruce Hahne, https://github.com/una-dinosauria/cmu-mocap, on 30 December 2026
- **Terms:** his terms file quotes the university: "This data is free for use in research and commercial projects worldwide."
- **Words of thanks that it asks for:** The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

**Before the first upload to YouTube:** open https://mocap.cs.cmu.edu and read the terms of the university itself. The page did not open on 30 December 2026, so only the copy above was read.

| File | What the person does | Recording and seconds |
|---|---|---|
| `argue` | quarrels, steps nearer | 19_10, 0.40 to 6.20 |
| `comfort` | puts a hand on somebody's shoulder | 23_04, 0.30 to 4.20 |
| `creep` | creeps, bent, half turned to the side | 77_14, 1.40 to 2.80 |
| `cry` | cries, face in the hands | 79_72, 0.40 to 7.20 |
| `drag` | walks like a dead man | 120_22, 5.57 to 7.03 |
| `explain` | talks, points, counts | 80_48, 1.00 to 8.60 |
| `floor` | sits on the ground | 82_05, 0.50 to 13.00 |
| `limp` | limps | 77_19, 1.37 to 2.77 |
| `look` | looks round with a light | 77_05, 0.20 to 4.22 |
| `pick-up` | goes down and picks something up | 69_71, 2.60 to 5.00 |
| `run` | careful run | 77_10, 1.27 to 2.63 |
| `scared` | is scared, looks everywhere | 79_73, 0.40 to 6.20 |
| `sit` | sits, hands in the lap | 86_15, 18.00 to 34.00 |
| `sit-chin` | sits, chin on the hands | 13_05, 17.60 to 24.00 |
| `sit-grief` | sits, face in the hands | 22_03, 0.80 to 5.80 |
| `sit-talk` | sits and talks with the hands | 86_15, 24.00 to 50.00 |
| `stand` | stands and listens | 18_08, 2.80 to 9.90 |
| `stand-old` | an old man stands bent | 137_32, 24.00 to 41.00 |
| `talk` | explains with big gestures | 19_08, 0.60 to 16.20 |
| `wait` | waits, looks round | 40_10, 0.50 to 7.50 |
| `walk` | normal walk | 137_29, 1.47 to 2.63 |
| `walk-careful` | careful walk | 77_28, 16.23 to 17.50 |
| `walk-old` | an old man walks | 137_33, 3.47 to 5.10 |

## A new movement

1. Find the recording in the list of the university and take its BVH file from the address above into the temporary folder, not into the repo.
2. Run in `engine/`: `node library/paint/import-move.ts <file.bvh> <name> <from second> <to second> "<what the person does>" --walk` (`--walk` for steps, `--once` for something that happens one time, nothing for a movement that goes on and on).
3. Add a line to the table, and an act in `library/paint/acts.ts`.
4. Look at it: `node src/cli.ts samples mitti-ke-putle acts`.
