import { getCampaignLevel } from './campaign.js';

// Arena levels. Map legend:
//   #  wall            .  floor            *  finish pad
//   > < ^ v  robot start and facing direction
//   r b y g  cube on the floor (red / blue / yellow / green)
//   R B Y G  bin (a cube only goes into the bin of its own colour)
//
// `par` is a reference solution. The server runs it through the same simulator to get the
// time to beat until Albert sets a real record by logging in and playing the level himself.

const fwd = (n) => ({ t: 'fwd', n });
const left = { t: 'left' };
const right = { t: 'right' };
const pick = { t: 'pick' };
const drop = { t: 'drop' };

export const LEVELS = [
  {
    id: 'l1',
    name: 'Roll Out',
    tier: 'Easy',
    brief: 'Drive from the start pad to the finish pad.',
    tip: 'Use "move forward" with a bigger number instead of many blocks.',
    map: ['#######', '>.....*', '#######'],
    par: [fwd(6)],
  },
  {
    id: 'l2',
    name: 'Corner Cut',
    tier: 'Easy',
    brief: 'The track bends. Turn at the corners.',
    tip: 'Turning costs time too. Fewer turns, faster run.',
    map: ['#######', '>...###', '###.###', '###.###', '###.###', '###...*', '#######'],
    par: [fwd(3), right, fwd(4), left, fwd(3)],
  },
  {
    id: 'l3',
    name: 'Pick & Place',
    tier: 'Easy',
    brief: 'Pick up the green cube and put it in the green bin.',
    tip: 'The arm works on the cell in front of the robot.',
    map: ['#######', '>.g....', '#.....#', '#.G...#', '#######'],
    par: [fwd(1), pick, fwd(1), right, fwd(1), drop],
  },
  {
    id: 'l4',
    name: 'Staircase',
    tier: 'Medium',
    brief: 'A zig-zag track. Repeat blocks keep the program short.',
    tip: 'The same four moves repeat. Put them in a "repeat" block.',
    map: ['#######', '>.#####', '#..####', '##..###', '###..##', '####.*#', '#######'],
    par: [fwd(1), { t: 'repeat', n: 4, body: [right, fwd(1), left, fwd(1)] }],
  },
  {
    id: 'l5',
    name: 'Sort Run',
    tier: 'Medium',
    brief: 'Sort the red and blue cubes into their matching bins.',
    tip: 'A cube only drops into the bin of its own colour.',
    map: ['########', '>.r.b..#', '#......#', '#.R.B..#', '########'],
    par: [
      fwd(1), pick, fwd(1), right, fwd(1), drop,
      left, fwd(1), left, fwd(1), right,
      pick, fwd(1), right, fwd(1), drop,
    ],
  },
  {
    id: 'l6',
    name: 'Sensor Run',
    tier: 'Hard',
    brief: 'Same program, different track. Use the sensors: loop until the finish pad.',
    tip: 'Repeat until "at finish": if the way ahead is clear go forward, otherwise turn right.',
    map: ['########', '>......#', '######.#', '#*.....#', '########'],
    par: [
      {
        t: 'until',
        cond: 'atGoal',
        body: [{ t: 'if', cond: 'frontClear', then: [fwd(1)], else: [right] }],
      },
    ],
  },
  {
    id: 'l7',
    name: 'Switchback',
    tier: 'Easy',
    brief: 'A winding road with five bends. Plan the turns before you run.',
    tip: 'Count the cells on each straight, then use one move block per straight.',
    map: ['########', '>.....##', '#####.##', '##....##', '##.#####', '##.....*', '########'],
    par: [fwd(5), right, fwd(2), right, fwd(3), left, fwd(2), left, fwd(5)],
  },
  {
    id: 'l11',
    name: 'Castle Wall',
    tier: 'Medium',
    brief: 'Up, over and down again, three times. A loop is much shorter than copying blocks.',
    tip: 'Find the pattern that repeats, build it once, and wrap it in a repeat block.',
    map: ['##############', '##...#...#...#', '>..#...#...#.*', '##############'],
    par: [{ t: 'repeat', n: 3, body: [fwd(2), left, fwd(1), right, fwd(2), right, fwd(1), left] }, fwd(1)],
  },
  {
    id: 'l9',
    name: 'Left Hook',
    tier: 'Medium',
    brief: 'The track only ever bends left. Let the sensor decide when to turn.',
    tip: 'Repeat until at finish: go forward if the way is clear, otherwise turn left.',
    map: ['########', '#*.....#', '######.#', '>......#', '########'],
    par: [{ t: 'until', cond: 'atGoal', body: [{ t: 'if', cond: 'frontClear', then: [fwd(1)], else: [left] }] }],
  },
  {
    id: 'l8',
    name: 'Double Delivery',
    tier: 'Medium',
    brief: 'Two green cubes, one green bin. The arm holds one cube at a time.',
    tip: 'Deliver the first cube, come back for the second.',
    map: ['########', '>gg....#', '#......#', '#..G...#', '########'],
    par: [pick, fwd(1), right, fwd(1), left, fwd(1), right, fwd(1), left, drop, left, fwd(1), pick, right, fwd(1), right, drop],
  },
  {
    id: 'l10',
    name: 'Maze Runner',
    tier: 'Hard',
    brief: 'Bends go both ways now. One loop with sensors has to handle every corner.',
    tip: 'At a wall turn right. If that is blocked too, the road went left: turn left twice.',
    map: ['########', '>..#..*#', '##.#.###', '##...###', '########'],
    par: [
      {
        t: 'until',
        cond: 'atGoal',
        body: [
          {
            t: 'if',
            cond: 'frontClear',
            then: [fwd(1)],
            else: [right, { t: 'if', cond: '!frontClear', then: [left, left], else: [] }],
          },
        ],
      },
    ],
  },
];

const ORDER = ['l1', 'l2', 'l3', 'l7', 'l4', 'l11', 'l9', 'l8', 'l5', 'l6', 'l10'];
LEVELS.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

export const getLevel = (id) => LEVELS.find((l) => l.id === id) || getCampaignLevel(id);
