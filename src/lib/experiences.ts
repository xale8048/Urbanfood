// Erlebnis-Kategorien nach der URBANFOOD-Vision:
// Catering ist mehr als Events und Bankette – es sind Erlebnisse zuhause.
export type Experience = {
  value: string;
  label: string;
  teaser: string;
  highlight?: boolean; // Hervorgehobene Erlebnisse der Vision
};

// Teaser bewusst gleich lang gehalten (~140-170 Zeichen), damit die
// Kästchen auf der Startseite einheitlich wirken.
export const EXPERIENCES: Experience[] = [
  {
    value: "CANDLELIGHT",
    label: "Candlelight Dinner zuhause",
    teaser:
      "Für Paare: Kerzen, Rosenblätter und ein 5-Gänge-Menü von Kellner " +
      "und Koch – ein Abend wie im Traum, ganz ohne das Haus zu verlassen.",
    highlight: true,
  },
  {
    value: "FAMILY",
    label: "Familien-Erlebnis zuhause",
    teaser:
      "Ein kulinarisches Fest für die ganze Familie in euren vier Wänden – " +
      "zum Beispiel Bisonsteak auf heissen Lavasteinen, mit Ambiente und Wein.",
    highlight: true,
  },
  {
    value: "FRIENDS",
    label: "Erlebnis mit Freunden",
    teaser:
      "Gemeinsames Essen an beliebigen Orten: bei euch zuhause, im Park, " +
      "am See – wir bringen das Streetfood-Erlebnis dorthin, wo ihr seid.",
    highlight: true,
  },
  {
    value: "EVENT",
    label: "Event / Fest / Bankett",
    teaser: "Klassisches Catering für Hochzeiten, Geburtstage und private Feste.",
  },
  {
    value: "BUSINESS",
    label: "Geschäftsanlass",
    teaser: "Firmen-Events, Apéros und Geschäftsessen mit Stil.",
  },
];

export function experienceLabel(value: string): string {
  return EXPERIENCES.find((e) => e.value === value)?.label ?? value;
}

export function isExperience(value: unknown): value is string {
  return typeof value === "string" && EXPERIENCES.some((e) => e.value === value);
}

// Catering-Anlässe (Mehrfachauswahl in der Anfrage)
export const OCCASIONS = [
  { value: "fruehstueck", label: "Frühstück" },
  { value: "znueni", label: "Znüni" },
  { value: "lunch", label: "Lunch" },
  { value: "zvieri", label: "Zvieri" },
  { value: "abendessen", label: "Abendessen" },
  { value: "nachts", label: "Nachts-Service" },
  { value: "party", label: "Partyservice" },
] as const;

export function occasionLabel(value: string): string {
  return OCCASIONS.find((o) => o.value === value)?.label ?? value;
}
