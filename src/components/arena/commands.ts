import type { PartKey } from '../../../shared/game/engine';

export interface CommandDoc {
  key: string;
  label: string;
  what: string;
  cost: string;
  py: string;
  c: string;
  needs?: PartKey;
  needsLabel?: string; // shown instead of a part name, e.g. when several parts could do it
}

// One place that explains every block, shown in the in-game command guide and as tooltips.
export const COMMANDS: CommandDoc[] = [
  { key: 'fwd', label: 'Move forward', what: 'Drives straight ahead the number of cells you choose. Stops early if something is in the way. With the Plow it pushes a crate one cell.', cost: '1.0 s per cell (0.7 with Turbo), +0.3 s when pushing, 0.5 s if blocked', py: 'forward(3)', c: 'forward(3);' },
  { key: 'left', label: 'Turn left', what: 'Spins the robot a quarter turn to the left on the spot. It stays in its cell.', cost: '0.5 s', py: 'turn_left()', c: 'turnLeft();' },
  { key: 'right', label: 'Turn right', what: 'Spins the robot a quarter turn to the right on the spot.', cost: '0.5 s', py: 'turn_right()', c: 'turnRight();' },
  { key: 'pick', label: 'Pick up', what: 'Grabs the item in the cell directly in front of you. You can only hold one item at a time.', cost: '1.0 s', py: 'pick()', c: 'pick();', needs: 'gripper' },
  { key: 'drop', label: 'Put down', what: 'Puts the held item into the cell in front. Into a bin only if the colours match; onto empty floor or a build spot otherwise.', cost: '1.0 s', py: 'drop()', c: 'drop();', needs: 'gripper' },
  { key: 'repeat', label: 'Repeat ×', what: 'Runs the blocks inside it a fixed number of times. One repeat block is much cheaper than copying the same blocks again and again.', cost: 'Free, but the block counts toward your score', py: 'for _ in range(4):', c: 'for (int i = 0; i < 4; i++) {', },
  { key: 'until', label: 'Repeat until', what: 'Keeps running the blocks inside until the condition becomes true. Use it when you do not know how far to go.', cost: '0.1 s per check', py: 'while not at_goal():', c: 'while (!(atGoal())) {', needsLabel: 'a sensor' },
  { key: 'if', label: 'If / else', what: 'Chooses between two groups of blocks depending on what a sensor reads.', cost: '0.1 s per check', py: 'if front_clear():  /  else:', c: 'if (frontClear()) {  } else {  }', needsLabel: 'a sensor' },
];

export const COND_DOCS: Record<string, string> = {
  frontClear: 'path ahead is clear',
  itemAhead: 'an item is in front',
  binAhead: 'a bin is in front',
  holding: 'I am holding an item',
  atGoal: 'I am on the finish pad',
  binMatches: 'the bin ahead matches my item',
  crateAhead: 'a crate is in front',
  slotAhead: 'an empty build spot is in front',
};

