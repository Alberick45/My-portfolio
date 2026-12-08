// Hand-wiring rules for the robot, shared by the browser and the server.
// In "hand-wire" mode a part only works when each of its wires goes to a pin that suits that wire.
// Everything is a fixed rule (no randomness), so the server can re-check a run exactly.

const range = (prefix, from, to) => Array.from({ length: to - from + 1 }, (_, i) => `${prefix}${from + i}`);

// D0 and D1 are left out on purpose: they are the USB serial lines.
export const DIGITAL_PINS = [...range('D', 2, 13), ...range('A', 0, 5)]; // analog pins can also act as digital
export const PWM_PINS = ['D3', 'D5', 'D6', 'D9', 'D10', 'D11']; // the ~ pins on an Uno
export const ANALOG_PINS = range('A', 0, 5);
export const RAIL_PINS = ['5V', '3V3', 'GND'];
export const ALL_PINS = [...range('D', 2, 13), ...ANALOG_PINS, ...RAIL_PINS];

// kind: pwm | digital | analog | 5v | gnd
export const WIRING_SPEC = {
  drive: {
    label: 'Motor driver',
    signals: [
      { id: 'pwmL', label: 'Left motor speed', kind: 'pwm' },
      { id: 'dirL', label: 'Left motor direction', kind: 'digital' },
      { id: 'pwmR', label: 'Right motor speed', kind: 'pwm' },
      { id: 'dirR', label: 'Right motor direction', kind: 'digital' },
      { id: 'gnd', label: 'Common ground', kind: 'gnd' },
    ],
  },
  ultrasonic: {
    label: 'Ultrasonic sensor',
    signals: [
      { id: 'trig', label: 'TRIG', kind: 'digital' },
      { id: 'echo', label: 'ECHO', kind: 'digital' },
      { id: 'vcc', label: 'VCC', kind: '5v' },
      { id: 'gnd', label: 'GND', kind: 'gnd' },
    ],
  },
  ir: {
    label: 'IR obstacle sensor',
    signals: [
      { id: 'out', label: 'OUT', kind: 'digital' },
      { id: 'vcc', label: 'VCC', kind: '5v' },
      { id: 'gnd', label: 'GND', kind: 'gnd' },
    ],
  },
  line: {
    label: 'Line sensor',
    signals: [
      { id: 'out', label: 'OUT (analog)', kind: 'analog' },
      { id: 'vcc', label: 'VCC', kind: '5v' },
      { id: 'gnd', label: 'GND', kind: 'gnd' },
    ],
  },
  color: {
    label: 'Colour sensor',
    signals: [
      { id: 'out', label: 'OUT', kind: 'digital' },
      { id: 'vcc', label: 'VCC', kind: '5v' },
      { id: 'gnd', label: 'GND', kind: 'gnd' },
    ],
  },
  gripper: {
    label: 'Gripper servo',
    signals: [
      { id: 'sig', label: 'Signal', kind: 'pwm' },
      { id: 'vcc', label: 'Power', kind: '5v' },
      { id: 'gnd', label: 'GND', kind: 'gnd' },
    ],
  },
};

export const wireKey = (part, signal) => `${part}.${signal}`;

// Keeps only known signals mapped to known pins, so stored or submitted data cannot carry junk.
export function cleanWiring(w) {
  const out = {};
  if (!w || typeof w !== 'object') return out;
  for (const part of Object.keys(WIRING_SPEC)) {
    for (const s of WIRING_SPEC[part].signals) {
      const v = w[wireKey(part, s.id)];
      if (typeof v === 'string' && ALL_PINS.includes(v)) out[wireKey(part, s.id)] = v;
    }
  }
  return out;
}

// One correct layout, offered as a hint.
export function exampleWiring(parts) {
  const out = {};
  const pwm = [...PWM_PINS];
  const dig = range('D', 2, 13).filter((p) => !PWM_PINS.includes(p));
  const ana = [...ANALOG_PINS];
  const take = (kind) => (kind === 'pwm' ? pwm.shift() : kind === 'analog' ? ana.shift() : kind === '5v' ? '5V' : kind === 'gnd' ? 'GND' : dig.shift() || ana.shift());
  for (const part of ['drive', ...parts]) {
    if (!WIRING_SPEC[part]) continue;
    for (const s of WIRING_SPEC[part].signals) out[wireKey(part, s.id)] = take(s.kind);
  }
  return out;
}

const isSignal = (kind) => kind === 'pwm' || kind === 'digital' || kind === 'analog';

function checkPin(kind, pin) {
  if (!pin) return 'Not connected.';
  if (kind === 'pwm') {
    if (PWM_PINS.includes(pin)) return null;
    if (DIGITAL_PINS.includes(pin)) return `${pin} cannot do PWM. Use a ~ pin: ${PWM_PINS.join(', ')}.`;
    return `${pin} is a power pin, not a signal pin.`;
  }
  if (kind === 'analog') {
    if (ANALOG_PINS.includes(pin)) return null;
    return RAIL_PINS.includes(pin) ? `${pin} is a power pin, not a signal pin.` : `${pin} is digital only. Use A0 to A5.`;
  }
  if (kind === 'digital') {
    if (DIGITAL_PINS.includes(pin)) return null;
    return `${pin} is a power pin, not a signal pin.`;
  }
  if (kind === '5v') {
    if (pin === '5V') return null;
    if (pin === '3V3') return 'Needs 5 V. The 3.3 V pin is too weak, so the part gives wrong readings.';
    if (pin === 'GND') return 'This would short the power. Connect it to 5V.';
    return `${pin} is a signal pin. Power goes to 5V.`;
  }
  if (kind === 'gnd') return pin === 'GND' ? null : 'Ground must go to GND, or the circuit has no return path.';
  return null;
}

// partsOn: which optional parts are fitted. Returns { [part]: { ok, label, problems: [{ signal, label, msg }] } }.
export function wiringReport(vehicle) {
  const wiring = cleanWiring(vehicle?.wiring);
  const parts = ['drive', ...['ultrasonic', 'ir', 'line', 'color', 'gripper'].filter((p) => vehicle && vehicle[p])];
  // Which signals share a signal pin?
  const used = {};
  for (const part of parts) {
    for (const s of WIRING_SPEC[part].signals) {
      const pin = wiring[wireKey(part, s.id)];
      if (pin && isSignal(s.kind) && !RAIL_PINS.includes(pin)) (used[pin] = used[pin] || []).push(`${WIRING_SPEC[part].label} ${s.label}`);
    }
  }
  const report = {};
  for (const part of parts) {
    const problems = [];
    for (const s of WIRING_SPEC[part].signals) {
      const pin = wiring[wireKey(part, s.id)];
      let msg = checkPin(s.kind, pin);
      if (!msg && pin && used[pin] && used[pin].length > 1) {
        const me = `${WIRING_SPEC[part].label} ${s.label}`;
        msg = `${pin} is also used by ${used[pin].filter((u) => u !== me).join(' and ')}. Each signal needs its own pin.`;
      }
      if (msg) problems.push({ signal: s.id, label: s.label, msg });
    }
    report[part] = { ok: problems.length === 0, label: WIRING_SPEC[part].label, problems };
  }
  return report;
}
