# Start here: what is in each folder

| Folder | What it is | Do I use it? |
|---|---|---|
| `engine/` | **Our engine.** It makes our videos | **Yes, always this one** |
| `friend-examples/` | A friend's two kits (divine and horror) | Only to look at. Not ours, do not copy |
| `test-samples/` | Small test clips: voice tests and the 2D and 3D example | Only to listen or watch |

`YT channels` is a list of YouTube channels to look at. `CREDITS.md` says who made what.
`test-samples/` is only on this computer. It is not on GitHub.

## Inside `engine`

| Folder | What it is | Do I open it? |
|---|---|---|
| `films/` | **Your videos.** One folder for each film | **Yes** |
| `settings/` | Style, voices, how names are spoken | Sometimes |
| `docs/` | The guide, the plan, work for later, old chats | To read |
| `library/` | Characters, places, props | No, Claude changes it |
| `engine/` (inside `engine`) | The main code | No, Claude changes it |
| `voice/` | Makes the Hindi voice. It has about 39,000 files of voice tools, which is normal | No |
| `assets/` | Hindi fonts | No |
| `tests/` | Automatic checks of the code | No |
| `node_modules/` | Drawing tools that were installed | No |

## Where is my finished video?

`engine/films/<film name>/renders/`

| File or folder in a film | What it is |
|---|---|
| `film.json` | the script |
| `renders/` | the finished videos |
| `voice/recorded/` | your own voice files, if you add them |
| `reports/` | results of the quality checks |
| `cache/` and `build/` | temporary files, made again when needed |

The three films there now (`aadhi-chhatri`, `aakhri-diya`, `aakhri-laltain`) are **samples** that show what the engine can do.
