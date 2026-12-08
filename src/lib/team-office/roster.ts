export type Pose = "working" | "idle" | "blocked" | "waiting";

export type MemberConfig = {
  id: string;
  name: string;
  seat: string;
  department: string;
  role: string;
  reportsTo: string;
  x: number;
  y: number;
};

export type Room = {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
};

/** Checked-in roster from the 24 Nov 2026 Team office Page. Not invented at request time. */
export const MEMBERS: MemberConfig[] = [
  {
    id: "ceo",
    name: "Kayden · CEO",
    seat: "CEO",
    department: "Leadership",
    role: "Intake, confirm, and assign work; follow it to delivery; own the org",
    reportsTo: "Kayden",
    x: 214,
    y: 200,
  },
  {
    id: "hr",
    name: "【HR｜ESFJ】",
    seat: "Lisa",
    department: "People & fleet",
    role: "Set up and adjust one bot at a time, then give Kayden a job card",
    reportsTo: "Kayden · CEO",
    x: 580,
    y: 200,
  },
  {
    id: "fleet",
    name: "【Fleet Manager｜ISTJ】",
    seat: "Fleet",
    department: "People & fleet",
    role: "Weekly health, safety, and credit checks",
    reportsTo: "Kayden · CEO",
    x: 820,
    y: 200,
  },
  {
    id: "builder",
    name: "【Builder｜ISTP】",
    seat: "Builder",
    department: "Product",
    role: "Build and change code, apps, and dashboards",
    reportsTo: "Kayden · CEO",
    x: 1206,
    y: 200,
  },
  {
    id: "support",
    name: "【Support Manager｜ISFJ】",
    seat: "Support",
    department: "Client desk",
    role: "AXPM client support",
    reportsTo: "Kayden · CEO",
    x: 180,
    y: 520,
  },
  {
    id: "signals",
    name: "【Signals Manager｜ISTJ】",
    seat: "Signals",
    department: "Client desk",
    role: "AXPM trading signals",
    reportsTo: "Kayden · CEO",
    x: 400,
    y: 520,
  },
  {
    id: "designer",
    name: "【Website Designer｜ISFP】",
    seat: "Designer",
    department: "Brand & growth",
    role: "Website design and page builds",
    reportsTo: "Kayden · CEO",
    x: 680,
    y: 520,
  },
  {
    id: "marketing",
    name: "【Marketing｜ENFP】",
    seat: "Marketing",
    department: "Brand & growth",
    role: "Marketing and copy",
    reportsTo: "Kayden · CEO",
    x: 850,
    y: 520,
  },
  {
    id: "seo",
    name: "【SEO & AEO｜INFJ】",
    seat: "SEO",
    department: "Brand & growth",
    role: "Keyword-to-brief work",
    reportsTo: "Kayden · CEO",
    x: 1020,
    y: 520,
  },
  {
    id: "audit",
    name: "【Site Audit｜ISTJ】",
    seat: "Audit",
    department: "Brand & growth",
    role: "Scored site audits with evidence",
    reportsTo: "Kayden · CEO",
    x: 1190,
    y: 520,
  },
  {
    id: "presentation",
    name: "【Presentation｜ESTJ】",
    seat: "Decks",
    department: "Brand & growth",
    role: "Slide decks",
    reportsTo: "Kayden · CEO",
    x: 1360,
    y: 520,
  },
  {
    id: "research",
    name: "【Research｜INTJ】",
    seat: "Research",
    department: "Strategy",
    role: "Research with sources",
    reportsTo: "Kayden · CEO",
    x: 400,
    y: 820,
  },
  {
    id: "bre",
    name: "【Business Reverse Engineer｜ENTP】",
    seat: "Reverse Eng",
    department: "Strategy",
    role: "Reverse-engineer a business to steal",
    reportsTo: "Kayden · CEO",
    x: 700,
    y: 820,
  },
];

export const ROOMS: Room[] = [
  { id: "leadership", label: "Leadership", x: 24, y: 24, w: 380, h: 300 },
  { id: "people", label: "People & fleet", x: 420, y: 24, w: 520, h: 300 },
  { id: "product", label: "Product", x: 956, y: 24, w: 500, h: 300 },
  { id: "client", label: "Client desk", x: 24, y: 340, w: 520, h: 300 },
  { id: "brand", label: "Brand & growth", x: 560, y: 340, w: 896, h: 300 },
  { id: "strategy", label: "Strategy", x: 24, y: 656, w: 1432, h: 280 },
];

export const FLOOR_VIEWBOX = { w: 1480, h: 960 } as const;
