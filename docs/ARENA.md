# Beat Albert: the Arena game

A browser game on the portfolio at `/arena`. You program a small robot vehicle to finish jobs on a grid
(carry water to a school, sort rubbish, push crates, build a wall). Runs are scored, ranked on a public
leaderboard per level, and the owner (Albert) holds a "record" on each level that visitors try to beat.
You can program with **blocks**, **Python** or **Arduino C**. All three compile to the same internal
program and are scored the same way.

---

## 1. What a player sees

- **Level bar** at the top: previous/next arrows and an "All levels" menu. The menu has five groups:
  Training (11 hand-made levels) and four campaign districts (25 levels each). Cleared levels get a tick.
- **The arena**: a 3D scene (three.js). Drag to rotate, scroll to zoom. A 2D view is available and is the
  automatic fallback when WebGL is missing. Under the board: a legend ("Water cans → School tank") and a tip.
- **Garage**: four vehicle parts you can fit or remove. The 3D vehicle changes with them.
- **Program editor** with three tabs: Blocks, Python, Arduino C.
- **Leaderboard** for the current level, with Albert's record (or the reference "par" before he sets one).
- **Fixed bottom bar**: status, time, block count, live score, playback speed, Reset and a large **Run** button.
  On phones, pressing Run scrolls the arena into view.
- After a successful run: result panel, a "Next level" button, a nickname field and "Post to leaderboard".

## 2. The world and the rules

A grid of cells. The robot occupies one cell and faces north, east, south or west. Everything is turn-based
and deterministic: the same program always gives the same result.

| Symbol (map) | Meaning |
|---|---|
| `#` | wall |
| `.` | floor |
| `* ` | finish pad: the run must **end** on it |
| `> < ^ v` | robot start and facing |
| `r b y g` | an item on the floor (red, blue, yellow, green) |
| `R B Y G` | a bin: only items of the same colour go in |
| `c` | pushable crate |
| `x` | crate target |
| `o` | build spot: an item must be put down on it |

**A level is solved** when all of these hold: every target has a crate on it; every build spot has an item on it;
every item whose colour has a bin has been delivered to that bin; and, if there is a finish pad, the robot is on it.

### Actions

| Action | Effect | Time |
|---|---|---|
| Move forward n | Drive up to n cells (1 to 9). Stops early if blocked. | 1.0 s per cell (0.7 with Turbo) |
| Push | Driving into a crate pushes it one cell if the cell beyond is free and you have the Plow | +0.3 s |
| Turn left / right | Quarter turn on the spot | 0.5 s |
| Pick up | Take the item in front. Holds one at a time. | 1.0 s |
| Put down | Into the bin in front if colours match, otherwise onto free floor or a build spot | 1.0 s |
| Bump | Any action that fails (blocked, nothing to pick up, wrong bin) | 0.5 s |
| Condition check | Each `if` or `repeat until` test | 0.1 s |

### Control flow

- **Repeat n times** (1 to 30).
- **Repeat until** a condition is true.
- **If / else** on a condition.
- Conditions: path ahead is clear, an item is in front, a bin is in front, I am holding an item, I am on the
  finish pad, the bin ahead matches my item, a crate is in front, an empty build spot is in front. Any can be negated.

### Limits

150 blocks, nesting depth 6, loop budget 9000 iterations, 1800 actions per run. These stop endless programs.

## 3. Difficulty and the vehicle (Garage)

### Three difficulties

A selector at the top of `/arena` (remembered in the browser, also settable with `?mode=hard`):

| | Easy (default) | Hard (developer mode) | Extreme |
|---|---|---|---|
| Parts | the parts a program needs are fitted for you; turbo is optional | you choose every part | you choose every part |
| Sensors | fitted from the conditions you use | pick IR, ultrasonic, line, colour yourself | same as Hard |
| Motor, driver, battery | fixed defaults, no weight or battery | your choice, weight and battery matter | same as Hard |
| Wiring | none | none | you wire every part to the Arduino |

Each difficulty has its **own leaderboard and its own Albert record** (`game:lb:<level>` for Easy, `game:lb:<level>:hard`,
`:extreme`). Easy is the original game with its original scores. The server decides the vehicle from the difficulty,
so a client cannot claim parts it is not allowed: Easy ignores the submitted parts (except turbo), Hard ignores any
wiring, Extreme requires correct wiring. Alert emails and the alert panel name the difficulty and link to it.

Parts cost score, so a lean vehicle is a strategy. Nothing is fitted for the player: if a program needs a part
that is not fitted, the run still plays and then fails visibly (the robot stops at that block, or a crate does not
move), with a "Missing part" box naming the part, its cost, what went wrong and an "Add the part" button.

### Tools and sensors

| Part | Score cost | Mass | Does |
|---|---|---|---|
| Gripper | +0.5 | 45 g | Pick up and put down. Needed on levels with items. Its contact switch answers `holding()`. |
| Plow | +0.8 | 70 g | Push crates. Needed on levels with crates. |
| Turbo wheels | +2.0 | 30 g | 0.3 s less per cell. |
| IR obstacle sensor | +0.4 | 4 g | `front_clear()` |
| Ultrasonic (HC-SR04) | +1.0 | 9 g | `front_clear()`, `item_ahead()`, `bin_ahead()`, `crate_ahead()` |
| Line sensor | +0.6 | 5 g | `at_goal()`, `slot_ahead()` |
| Colour sensor (TCS3200) | +1.2 | 8 g | `item_ahead()`, `bin_ahead()`, `bin_matches()` |

Each `if` / `repeat until` condition needs one of the sensors that can read it (the table above is
`COND_NEEDS` in `shared/game/engine.js`). A level that uses `front_clear()` and `at_goal()` needs an IR sensor
plus a line sensor, which is +1.0, the same as the old single "Sensor".

### Drivetrain (motor, driver, battery)

Pick one of each. The defaults (TT motor, L298N driver, 4xAA pack) cost nothing and reproduce the original
timings exactly, so every existing par score is unchanged.

| | Cost | Mass | Notes |
|---|---|---|---|
| TT gear motor | free | 80 g | 1.0 s per cell, full speed up to 700 g |
| N20 micro motor | +0.8 | 30 g | 0.8 s per cell, low energy, but only 380 g at full speed |
| Stepper | +0.6 | 140 g | 1.2 s per cell, 0.2 s turns, 900 g, thirsty |
| L298N driver | free | 30 g | wastes 25% of the power |
| L293D driver | +0.3 | 8 g | only 70% of the motor's load capacity |
| TB6612FNG driver | +0.5 | 5 g | no waste, light |
| 4xAA pack | free | 110 g | 6,000 units |
| 2S LiPo | +0.8 | 45 g | 9,000 units |
| 9V block | +0.2 | 50 g | 2,500 units |

- **Weight** is the 200 g body plus every part and a carried item (25 g). Above the motor/driver limit each move
  takes longer (N20: +0.1 s per 15 g over). The Garage shows weight, limit and speed live.
- **Battery**: every move, turn and pick costs units (more when heavy, more through a wasteful driver). Running
  out ends the run with "battery flat" and offers bigger batteries. Parts cost is the only score effect; energy
  is a limit, not a score term.
- All numbers are fixed tables in `shared/game/engine.js`, so browser and server agree.

### Hand-wiring (optional)

In Extreme the Garage shows an Arduino wiring panel. The motor driver and every fitted sensor or
gripper need each wire connected to a suitable Arduino Uno pin (`shared/game/wiring.js`): motor speed and the
gripper signal need a ~PWM pin, the line sensor an analog pin, every signal its own pin, sensors VCC on 5V and
every part a GND. A wrong wire kills that part: bad driver wiring means the motors never turn; a mis-wired sensor
or gripper stops the run at the block that uses it. The result panel lists each bad wire and why. It changes no
scores. A "Show me a working layout" button gives a hint. Easy and Hard wire everything for you.

### Missing parts

Nothing is fitted for the player: if a program needs a part that is not fitted, the run still plays and then
fails visibly (the robot stops at that block, or a crate does not move). The result panel names the missing part
or parts, what went wrong, and offers "Add" buttons. The server enforces the same rules, so a run cannot be saved
with parts it does not have.

## 4. Scoring and ranking

```
score = run time + 0.6 s x (number of blocks) + (cost of parts fitted)      lower is better
```

- Run time is simulated, not measured, so a slow phone is never at a disadvantage.
- "Blocks" is the number of statements in the program tree (a repeat block and everything inside it).
  A loop around four moves counts 5, not 4 x repeats. This rewards loops over copy-paste.
- Ties go to fewer blocks, then cheaper parts.
- Internally one number encodes the ranking: `total x 1,000,000 + blocks x 1,000 + parts`, so a single
  Redis sorted set orders everything and the three values can be decoded back out.

## 5. Programming modes

All modes produce the same block tree. The simulator and server only ever see that tree.

### Blocks
Click palette blocks to append them to the selected slot; containers (repeat, until, if/else) have their own
slots. Each block has a tooltip. A **"What do the blocks do?"** panel lists every block with its meaning, time
cost, which part it needs and its Python and C equivalents. Blocks that need a part you have not fitted are
greyed out and name the part.

### Python (subset)
```python
for _ in range(4):
    forward(2)
    turn_right()
while not at_goal():
    if front_clear():
        forward(1)
    else:
        turn_left()
```
Commands: `forward(n)`, `turn_left()`, `turn_right()`, `pick()`, `drop()`. Loops: `for _ in range(n):`,
`while [not] sensor():`. Choices: `if`, `elif`, `else`. Comments with `#`, `pass`. Indent by 4 spaces or a tab.

### Arduino C (subset)
```c
void mission() {
  for (int i = 0; i < 4; i++) { forward(2); turnRight(); }
  while (!atGoal()) {
    if (frontClear()) { forward(1); } else { turnLeft(); }
  }
}
```
Same commands in camelCase (`turnLeft()`), statements end with `;`, braces required, `//` and `/* */` comments.
Boilerplate `setup()` and `loop()` is ignored. Bare statements without `mission()` also work.

### How text modes stay safe
User text is never executed. `shared/game/lang.js` is a hand-written tokeniser and parser for the two small
grammars above. It produces block nodes or an error with a **line number and a suggestion** ("Unknown command
"forwad". Did you mean forward?"). The server re-parses the submitted source itself, so a client cannot submit
a tree that differs from the text. Maximum 8000 characters. Fuzz-tested with thousands of random inputs.

Editor helpers: snippet chips that insert at the cursor, **Start from my blocks** (generates code from the
current blocks), line numbers, live "Looks good, N blocks" or error line, and a cheat sheet with every command,
sensor and an example.

## 6. Levels

### Training (11, hand-made)
Roll Out, Corner Cut, Pick & Place, Switchback, Staircase, Castle Wall, Left Hook, Double Delivery, Sort Run,
Sensor Run, Maze Runner. They teach driving, turns, pick and place, repeat loops and sensor loops.

### Campaign (100, generated)
Four districts of 25. Each district has five stages of five levels, and **the number of jobs rises by one every
stage** (1 job for the first five levels, 2 for the next five, and so on).

| District | Levels | Jobs |
|---|---|---|
| Village | 1 to 25 | Water to a school tank, sort food waste, plastic and glass into bins, park on the pad |
| Building Yard | 26 to 50 | Push crates onto X targets, build a brick wall, park |
| Town | 51 to 75 | Mixed: water, sorting, crates, wall |
| Megacity | 76 to 100 | Up to 8 jobs on 16 x 12 maps |

Level ids are `l1`..`l11` for Training and `c1`..`c100` for the campaign.

### Generation (`shared/game/campaign.js`)
Levels are built from a seed derived from the id, so the browser and the server produce the identical level.
Walls are scattered without disconnecting the floor, objects are placed with space to reach them, crates are
placed with a clear push line, and build spots get a free row to stand on.

Every level is **proved solvable** before it is used: a planner (Dijkstra for moving, a Sokoban search for
crates) solves it, the action list is compressed into blocks with detected repeats, and the real simulator
confirms the result. If a layout fails, the next seed is tried. All 111 levels verify. The planner's program is the
level's **par** (reference) solution, shown as the target until Albert sets a record.

### Look
Water cans (jerrycans), food bags, bottles and bricks are different 3D models; the water bin is a small school
building; sorting bins are drums; crates are wooden; targets and build spots are floor markings. The vehicle
model shows its parts (gripper arms, plow blade, sensor mast, turbo wheels and spoiler).

## 7. Leaderboard and Albert's record

- One leaderboard per level (top 10 shown). Nickname 2 to 16 characters (letters, numbers, space, `-`, `_`);
  `albert`, `par` and `admin` are reserved. Posting again only replaces your entry if the new score is better.
- **Verification**: the server receives the program (or the source text) plus the vehicle, re-simulates it, and
  only then stores it. No score is ever taken from the client.
- **Albert's record**: after logging in as admin (`sudo` in the site terminal), runs submitted from `/arena` are
  stored under the nickname `ALBERT`. That score becomes the record to beat. Until then the record is the par run.
- **Beat-Albert alerts**: when a non-admin run improves their entry and beats the record, the event is logged
  (Redis list `game:alerts`, last 50) and an email is sent through Resend to `ALERT_EMAIL`. The log works even
  if email is off or fails. When logged in as admin, a **Record alerts** panel on `/arena` shows the log with an
  unread badge (and a count in the tab title), whether email is configured, a **Send test email** button and the
  exact reason any email failed. Resend's free test sender (`onboarding@resend.dev`) only delivers to the
  address the Resend account was created with, so `ALERT_EMAIL` must be that address until a domain is verified.
- **Moderation**: admin can delete any entry from the board.
- **Rate limit**: 12 submissions per minute per hashed IP.

## 8. Technical map

| Path | Role |
|---|---|
| `shared/game/engine.js` | Simulator, parts, scoring, validation. Runs in browser and server |
| `shared/game/campaign.js` | District/stage tables, level generator, planner, program compressor |
| `shared/game/levels.js` | Training levels and `getLevel(id)` for every id |
| `shared/game/lang.js` | Python and C parsers |
| `api/game.js` | `GET` board, `POST` verified submission, `DELETE` moderation |
| `src/components/arena/ArenaPage.tsx` | Page, state, run loop, results |
| `.../Board3D.tsx`, `Board.tsx` | three.js scene and 2D SVG fallback |
| `.../BlockEditor.tsx`, `CodeEditor.tsx` | Block and text editors |
| `.../Garage.tsx`, `LevelPicker.tsx`, `commands.ts`, `codegen.ts` | Parts, level menu, command docs, blocks to text |

**Storage** (Upstash Redis over REST): `game:lb:<level>[:hard|:extreme]` sorted set of scores, `game:prog:<level>[:hard|:extreme]` hash of each
player's stored program, source and vehicle, `game:rl:<hash>` rate-limit counters, `portfolio:visits` counter.

**Environment variables**: `ADMIN_TOKEN` (admin runs and moderation), Upstash (`STORAGE_KV_REST_API_URL` and
`STORAGE_KV_REST_API_TOKEN`, or `UPSTASH_REDIS_REST_*`, or `KV_REST_API_*`), `RESEND_API_KEY` and `ALERT_EMAIL`.
Without Redis the game still plays; the leaderboard just reports "not switched on" and shows the par run.

**Local progress** is kept in `localStorage`: current level, per-level blocks and code, cleared levels, vehicle
choice, nickname, 2D/3D choice, active tab.

## 9. Quality notes

- All 111 levels verified solvable by the simulator. All 111 reference programs round-trip through both
  text languages with identical scores.
- Server tests cover: missing Gripper or Sensor rejected, unknown level, bad code with line number, unsolved run
  not saved, wrong admin token rejected.
- Mobile layout, fixed Run bar, reduced-motion support (no animation lerp), keyboard-reachable controls.

## 10. Known limits and ideas

- The hardest generated levels need long programs (the last level's reference is about 143 blocks).
- Text modes have no variables, functions or compound conditions yet. Functions would be the natural next step
  but need a fair rule for counting blocks.
- No timed or moving obstacles, no multi-robot levels, no daily challenge or replays yet. Stored programs make
  replays possible.
- Level order is fixed; there is no unlock gate, so every level is playable from the start.
