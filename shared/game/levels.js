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
];

export const getLevel = (id) => LEVELS.find((l) => l.id === id);
