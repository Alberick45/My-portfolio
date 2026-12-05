#import "@preview/basic-resume:0.2.8": *

// Built from the facts in the existing resume.pdf. Nothing here is invented.
// Items marked TODO need a real number or link from you; delete the line if you have none.

#let name = "Albert Baiden-Amissah"
#let email = "albertbaidenamissah@proton.me"
#let github = "github.com/Alberick45"
#let linkedin = "linkedin.com/in/albert-baiden-amissah" // TODO: confirm this URL is live (the old PDF had a placeholder).
#let personal-site = "my-portfolio-ten-theta-68.vercel.app"

#show: resume.with(
  author: name,
  email: email,
  github: github,
  linkedin: linkedin,
  personal-site: personal-site,
  phone: "+233 20 850 6317",
  location: "Tema, Ghana (studying in Tarkwa)",
  accent-color: "#000",
  font: "New Computer Modern",
  paper: "us-letter",
  font-size: 9pt,
  author-position: center,
  personal-info-position: center,
)

== Summary
Third-year Computer Science & Engineering student who ships across the stack: ESP32 firmware, embedded hardware, FastAPI/React backends and local-first AI. Has taken ideas from CAD and prototype to working systems, including a fingerprint-secured vending controller, an offline-first field-logging PWA and a voice-driven local AI assistant. Seeking an internship in embedded, IoT or full-stack engineering.

== Education
#edu(
  institution: "University of Mines and Technology (UMaT)",
  location: "Tarkwa, Ghana",
  dates: "In progress",
  degree: "B.Sc. Computer Science and Engineering (Level 300)",
)
- Coursework: Data Structures & Algorithms, Databases, Computer Networks, Embedded Systems, Operating Systems

== Experience
#work(
  title: "IT Hardware Engineering Intern",
  company: "Ghana Grid Company Limited (GRIDCo)",
  location: "Ghana",
  dates: "Aug 2025 - Sep 2025",
)
- Diagnosed and repaired faults in IT hardware and peripherals through component-level testing at a national power-transmission utility.
- Carried out preventive maintenance and worked with IT teams to keep systems reliable. // TODO: add one number if you have it (machines serviced, tickets closed, etc.)

== Projects
#project(
  name: "Hardware & Firmware",
  role: "Sanitary Hub Pro: Smart Vending Machine",
)
- Built an ESP32 vending controller with keypad entry and fingerprint verification for secure automated dispensing.
- Added a web dashboard showing live inventory and system telemetry.

#project(
  name: "Developer",
  role: "ThoughtHolder: Local-First Capture App",
)
- Built a Flutter app for Android and Windows: one-tap voice/text capture, a global Ctrl+Shift+B hotkey and screen-off recording.
- Stores everything offline in SQLite, with AES-256-GCM / Argon2id encrypted backups and peer-to-peer BLE/QR sync (no accounts, no cloud). 126+ tests. github.com/Alberick45/Thoughtholder

#project(
  name: "Developer",
  role: "Alverri: Local-First AI Assistant",
)
- Wrote the full Software Design Document, then built a FastAPI assistant with voice input via Whisper.
- Routes requests between local (Ollama) and cloud (Gemini) models so it keeps working offline.

#project(
  name: "Developer",
  role: "Core Logging & Recovery Tracking System",
)
- Built an offline-first React PWA for geological core logging with barcode scanning, inventory tracking, sensor input and background sync.

#project(
  name: "Developer",
  role: "FocusFlow: IoT Desk Productivity Device",
)
- Prototyped an ESP32 desk device that syncs study sessions to Supabase, with Pomodoro timing and subject tags.

#project(
  name: "Designer",
  role: "Emergency Hygiene Station (Autodesk Designathon)",
)
- Designed a zero-power, portable hygiene station in Fusion 360 with foot-pedal taps, foldable basins and dual water sources for disaster relief.

== Skills
- *Languages:* Python, C++, JavaScript/TypeScript, SQL, PHP, HTML/CSS
- *Web & Backend:* React, Next.js, FastAPI, REST APIs, Supabase, MySQL, MongoDB, Vite
- *Embedded & IoT:* ESP32, Arduino, PlatformIO, LoRa, ESP-NOW, sensors, servo/stepper motors
- *AI & Vision:* Local LLM integration (Ollama), Whisper, OpenCV
- *Tools:* Git/GitHub, Fusion 360, Linux (WSL, Kali)

== Leadership & Community
#extracurriculars(
  activity: "Tutor, Aaenics (UMaT robotics & technology club)",
)
- Mentored members on embedded and software projects, and gave a talk on the gap between club-level and industry-level engineering.
- Member of Google Developer Groups (GDG), UMaT chapter.

== Certifications & Awards
- *Basic Ethical Hacking Certificate*
- *UMaT Hackathon*, Smart City Builders Challenge: traffic congestion prediction with Random Forest / Gradient Boosting
