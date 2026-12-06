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
Fourth-year Computer Science & Engineering student and former IoT Head at Aaenics, building across embedded firmware, web and mobile. Has taken ideas from CAD and prototype to working systems, including a fingerprint-secured vending controller and ThoughtHolder, an encrypted Flutter capture app. Seeking an internship in embedded web development, software development or IoT.

== Education
#edu(
  institution: "University of Mines and Technology (UMaT)",
  location: "Tarkwa, Ghana",
  dates: "In progress",
  degree: "B.Sc. Computer Science and Engineering (Level 400)",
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
- Added a web dashboard showing live inventory and system telemetry. Complete and open to orders.

#project(
  name: "Developer",
  role: "ThoughtHolder: Private Capture App",
)
- Built a Flutter app for Android and Windows: one-tap voice/text capture, a global Ctrl+Shift+B hotkey and screen-off recording.
- Stores everything offline in SQLite, with AES-256-GCM / Argon2id encrypted backups and peer-to-peer BLE/QR sync (no accounts, no cloud). 126+ tests. github.com/Alberick45/Thoughtholder

#project(
  name: "Developer",
  role: "FocusFlow: IoT Desk Productivity Device (In progress)",
)
- Software side is nearly complete: an ESP32 desk device that syncs study sessions to Supabase, with Pomodoro timing and subject tags. Hardware integration is next.

#project(
  name: "Developer",
  role: "Alverri: Local Companion (Paused)",
)
- Wrote the full Software Design Document and prototyped the software for a local companion device; paused before hardware integration.

#project(
  name: "Designer",
  role: "Emergency Hygiene Station (Autodesk Designathon)",
)
- Designed a zero-power, portable hygiene station in Fusion 360 with foot-pedal taps, foldable basins and dual water sources for disaster relief.

== Skills
- *Languages:* Python, C++, JavaScript/TypeScript, SQL, PHP, HTML/CSS
- *Web & Backend:* React, Next.js, FastAPI, REST APIs, Supabase, MySQL, MongoDB, Vite
- *Embedded & IoT:* ESP32, Arduino, PlatformIO, LoRa, ESP-NOW, sensors, servo/stepper motors
- *Tools:* Git/GitHub, Fusion 360, Linux (WSL, Kali)

== Leadership & Community
#extracurriculars(
  activity: "Former IoT Head and Tutor, Aaenics (certificate) (UMaT robotics & technology club)",
)
- Led the IoT track and mentored members on embedded and software projects, and gave a talk on the gap between club-level and industry-level engineering.
- Member of Google Developer Groups (GDG), UMaT chapter.

== Certifications & Awards
- *Best Notebook Award*, Ghana Robotics Competition (GRC) 2025
- *Ghana Robotics Competition (GRC)* participation certificate
- *Basic Ethical Hacking Certificate*
- *1st Place, UMaT Hackathon*, Smart City Builders Challenge: traffic congestion prediction with Random Forest / Gradient Boosting
- *3rd Place, Goldfields Innovation Fair Hackathon* (2025)
- *3rd Place (onsite), Yango Competition* (2025), time and traffic challenge
- *UMaT Hult Prize*, participant
