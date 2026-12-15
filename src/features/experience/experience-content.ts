export type ResumeRole = Readonly<{
  id: string;
  role: string;
  organization: string;
  period: string;
  current?: boolean;
  bullets: readonly string[];
  skills: readonly string[];
}>;

export const resumeEducation = {
  school: "University of Texas at Dallas",
  degree:
    "B.S. Computer Science · Minor in Finance · Entrepreneurship & Innovation Certificate",
  credentials: ["Dean's List", "NCAA DII Tennis", "Class of 2027"],
} as const;

export const resumeRoles = [
  {
    id: "base-power-swe-intern",
    role: "Software Engineering Intern",
    organization: "Base Power · Austin, TX",
    period: "Incoming",
    bullets: [],
    skills: [],
  },
  {
    id: "medceptor-swe-intern",
    role: "Software Engineering Intern",
    organization: "Medceptor",
    period: "Apr 2026 — Aug 2026",
    current: false,
    bullets: [
      "I automated question imports and validation, cutting the time to process 100 questions from 70 minutes to 15.",
      "I built the question bank and practice exams that brought CNA and LPN prep to Medceptor, a platform serving 2,100+ paying users. Students could filter questions by track and level, take a scored exam, and review their answers.",
    ],
    skills: ["Next.js", "TypeScript", "Django", "Supabase/Postgres"],
  },
  {
    id: "cyc-vp-finance",
    role: "President",
    organization: "Consult Your Community · UT Dallas",
    period: "Jan 2026 — Present",
    current: true,
    bullets: [
      "I run the UT Dallas chapter, recruit new clients, manage client and partner relationships, and coordinate project teams. I started as a project team lead and became Head of Engineering before taking on the presidency. I also supported Glydr's hardware work and led delivery of its web-based gaming hub, which Glydr adopted and more than 1,800 people used.",
      "I cut page load time from 3.9 seconds to 1.4 by optimizing assets and caching data. I also tuned database queries and removed duplicate requests, bringing API response time down from 610 ms to 220 ms.",
    ],
    skills: ["Web prototyping", "Requirements scoping", "Technical delivery"],
  },
  {
    id: "uav-smart-city-researcher",
    role: "Undergraduate Researcher, UAV / Smart City Systems",
    organization: "University of Texas at Dallas",
    period: "Oct 2025 — Present",
    current: true,
    bullets: [
      "I built a simulation to see how much of Dallas a fleet of drones could observe when buildings blocked their view. I used the footprints of 1,553 buildings to calculate which targets each drone could see.",
      "A greedy set cover algorithm picked the position that added the most new targets at each step. That cut the number of observation points from 11 to 6 while keeping 93.3% of 240 simulated targets in view.",
    ],
    skills: ["Python", "Blender / OSM", "Multi-agent planning", "Simulation"],
  },
  {
    id: "peer-advisor-university-housing",
    role: "Peer Advisor, University Housing",
    organization: "University of Texas at Dallas",
    period: "May 2024 — Aug 2026",
    bullets: [
      "I was the first point of contact for 120+ residents seeking help with housing issues, academic concerns, or personal problems.",
    ],
    skills: ["Leadership", "Communication", "Residence life"],
  },
  {
    id: "independent-sat-tutor",
    role: "SAT Tutor & Student Outreach",
    organization: "Independent · Dallas–Fort Worth",
    period: "May 2025 — Aug 2025",
    bullets: [
      "I reached out to Dallas–Fort Worth students preparing for the SAT and volunteered as a one-on-one tutor, tailoring each session to the student's goals.",
    ],
    skills: ["Sales outreach", "Prospecting", "Communication", "Teaching"],
  },
  {
    id: "nova-electrical-engineer",
    role: "Software Research Assistant, NOVA Autonomous Driving",
    organization: "University of Texas at Dallas",
    period: "Sep 2023 — Jun 2025",
    bullets: [
      "I wrote a Python tool that groups nearby points in a 3D scan into small cubes and keeps one representative point per cube. It reduced a scan from 370,277 points to 20,528 while preserving the shape of the scene.",
      "I traced sensor reliability issues across the vehicle's power supplies and data buses to diagnose problems in the perception system.",
    ],
    skills: ["Python", "Point clouds", "Power systems", "Perception"],
  },
  {
    id: "aim-ai-ml-mentee",
    role: "Mentee, AIM: AI & Machine Learning Program",
    organization: "University of Texas at Dallas",
    period: "Sep 2023 — Apr 2024",
    bullets: [
      "My team built CircuitSeer, a model we fine-tuned to solve physics problems involving electrical circuits.",
    ],
    skills: ["Model fine-tuning", "Machine learning", "Physics reasoning", "Collaboration"],
  },
] as const satisfies readonly ResumeRole[];
