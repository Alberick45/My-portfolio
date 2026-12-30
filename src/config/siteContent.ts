// Single source of truth for the System (board) mode and Alverri's answers.
// Edit facts here and both the board panels and the assistant update.
// Keep this in sync with cv/resume.typ.

export interface Project {
  id: string;
  name: string;
  status: 'complete' | 'in_progress' | 'paused';
  kind: string;
  blurb: string;
  tags: string[];
  link?: string;
}

export const PROFILE = {
  name: 'Albert Baiden-Amissah',
  short: 'Albert',
  role: 'Embedded, IoT & software engineer',
  school: 'University of Mines and Technology (UMaT), Tarkwa',
  degree: 'B.Sc. Computer Science and Engineering, Level 400',
  location: 'Tema, Ghana (studying in Tarkwa)',
  seeking: 'Seeking an internship in embedded web development, software development or IoT.',
  summary:
    'Fourth-year Computer Science & Engineering student and former IoT Head at Aaenics. I build across embedded firmware, web and mobile, and take ideas from CAD and prototype to working systems.',
  email: 'albertbaidenamissah@gmail.com',
  github: 'https://github.com/Alberick45',
  linkedin: 'https://linkedin.com/in/albert-baiden-amissah',
  cv: '/resume.pdf',
};

export const PROJECTS: Project[] = [
  {
    id: 'sanitary-hub-pro',
    name: 'Sanitary Hub Pro',
    status: 'complete',
    kind: 'Smart vending machine',
    blurb:
      'ESP32 vending controller with keypad entry and fingerprint verification, plus a web dashboard for live inventory and telemetry. Complete and open to orders.',
    tags: ['ESP32', 'Fingerprint', 'Dashboard'],
  },
  {
    id: 'thoughtholder',
    name: 'ThoughtHolder',
    status: 'in_progress',
    kind: 'Private capture app (Flutter)',
    blurb:
      'One-tap voice/text capture for Android and Windows with a global Ctrl+Shift+B hotkey and screen-off recording. Offline SQLite, AES-256-GCM / Argon2id encrypted backups, BLE/QR peer sync. 126+ tests.',
    tags: ['Flutter', 'SQLite', 'Encryption'],
    link: 'https://github.com/Alberick45/Thoughtholder',
  },
  {
    id: 'focusflow',
    name: 'FocusFlow',
    status: 'in_progress',
    kind: 'IoT desk productivity device',
    blurb:
      'ESP32 desk device that syncs study sessions to Supabase with Pomodoro timing and subject tags. Software is nearly done; hardware integration is next.',
    tags: ['ESP32', 'Supabase', 'IoT'],
  },
  {
    id: 'alverri',
    name: 'Alverri',
    status: 'in_progress',
    kind: 'Study and research planner',
    blurb:
      'A planner that runs on your own computer: it reads your course PDFs into a topic tree and suggests a short plan each day. No account, no hosting.',
    tags: ['Local-first', 'Study tool'],
    link: 'https://github.com/Alberick45/Alverri',
  },
  {
    id: 'emergency-hygiene-station',
    name: 'Emergency Hygiene Station',
    status: 'complete',
    kind: 'Autodesk Designathon (Fusion 360)',
    blurb:
      'Zero-power portable hygiene station with foot-pedal taps, foldable basins and dual water sources for disaster relief.',
    tags: ['Fusion 360', 'CAD'],
  },
];

export const SKILLS: { group: string; items: string[] }[] = [
  { group: 'Languages', items: ['Python', 'C++', 'JavaScript / TypeScript', 'SQL', 'PHP', 'HTML / CSS'] },
  { group: 'Web & backend', items: ['React', 'Next.js', 'FastAPI', 'REST APIs', 'Supabase', 'MySQL', 'MongoDB', 'Vite'] },
  { group: 'Embedded & IoT', items: ['ESP32', 'Arduino', 'PlatformIO', 'ESP-NOW', 'Sensors', 'Servo / stepper motors'] },
  { group: 'Tools', items: ['Git / GitHub', 'Fusion 360', 'Linux (WSL, Kali)'] },
];

export const EXPERIENCE = [
  {
    title: 'Organiser',
    org: 'BuzzChat Labs',
    dates: '',
    points: ['Help run a community where beginners and programmers build real projects together.'],
  },
  {
    title: 'Robotics and IoT Lead',
    org: 'GDG on Campus, UMaT',
    dates: '',
    points: ['Lead the robotics and IoT track of the campus developer group.'],
  },
  {
    title: 'IT Hardware Engineering Intern',
    org: 'Ghana Grid Company Limited (GRIDCo)',
    dates: 'Aug 2025 – Sep 2025',
    points: [
      'Diagnosed and repaired faults in IT hardware and peripherals through component-level testing.',
      'Carried out preventive maintenance and worked with IT teams to keep systems reliable.',
    ],
  },
  {
    title: 'Former IoT Head and Tutor',
    org: 'Aaenics (UMaT robotics & technology club)',
    dates: '',
    points: [
      'Led the IoT track and mentored members on embedded and software projects.',
      'Member of Google Developer Groups (GDG), UMaT chapter.',
    ],
  },
];

export const ACHIEVEMENTS: { title: string; detail: string }[] = [
  { title: '1st place, UMaT Hackathon', detail: 'Smart City Builders Challenge: traffic congestion prediction.' },
  { title: '3rd place, Goldfields Innovation Fair Hackathon', detail: '2025.' },
  { title: '3rd place (onsite), Yango Competition', detail: '2025. Time and traffic challenge; certificate, prizes and dinner.' },
  { title: 'Best Notebook Award', detail: 'Ghana Robotics Competition (GRC) 2025.' },
  { title: 'Ghana Robotics Competition', detail: 'Participation certificate.' },
  { title: 'Basic Ethical Hacking Certificate', detail: '' },
  { title: 'Aaenics certificate', detail: '' },
  { title: 'UMaT Hult Prize', detail: 'Participant.' },
];

export type PanelId = 'about' | 'projects' | 'journal' | 'wins' | 'contact' | 'cv';

export const PANELS: { id: PanelId; numeral: string; label: string; pin: string; classicId: string }[] = [
  { id: 'about', numeral: 'I', label: 'ABOUT', pin: 'GPIO0', classicId: 'about' },
  { id: 'projects', numeral: 'II', label: 'PROJECTS', pin: 'GPIO1', classicId: 'workshop' },
  { id: 'journal', numeral: 'III', label: 'JOURNAL', pin: 'GPIO2', classicId: 'journal' },
  { id: 'wins', numeral: 'IV', label: 'AWARDS', pin: 'GPIO3', classicId: 'about' },
  { id: 'contact', numeral: 'V', label: 'CONTACT', pin: 'GPIO4', classicId: 'contact' },
  { id: 'cv', numeral: 'VI', label: 'RÉSUMÉ', pin: 'TX0', classicId: 'cv' },
];
