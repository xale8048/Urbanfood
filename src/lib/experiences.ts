// Erlebnis-Kategorien nach der URBANFOOD-Vision:
// Catering ist mehr als Events und Bankette – es sind Erlebnisse zuhause.
export type Experience = {
  value: string;
  label: string;
  teaser: string;
  highlight?: boolean; // Signature-Erlebnisse der Vision
};

export const EXPERIENCES: Experience[] = [
  {
    value: "CANDLELIGHT",
    label: "Candlelight Dinner zuhause",
    teaser:
      "Für Paare: Rosenblätter, Kerzen und Mondlicht auf eurer Terrasse – " +
      "ein elegant gekleideter Kellner und ein Koch verwöhnen euch mit einem " +
      "himmlischen 5-Gänge-Menü. Ein Abend wie im Traum, ohne das Haus zu verlassen.",
    highlight: true,
  },
  {
    value: "FAMILY",
    label: "Familien-Erlebnis zuhause",
    teaser:
      "Ein kulinarisches Fest für die ganze Familie in euren vier Wänden – " +
      "zum Beispiel Bisonsteak auf heissen Lavasteinen, mit liebevoll " +
      "geschaffenem Ambiente und gutem Wein. Das beste Erlebnis, das man zuhause haben kann.",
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
