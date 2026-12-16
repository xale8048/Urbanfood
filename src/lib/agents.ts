// Phase 5: Hilfsfunktionen und Labels fürs Agenten-System
// und die Projekt-Verwaltung im Dashboard.

export type AgentDTO = {
  id: string;
  key: string;
  name: string;
  focus: string;
  duties: string[];
  openTasks: number;
};

export type AgentTaskDTO = {
  id: string;
  agentId: string;
  agentName: string;
  title: string;
  details: string;
  draft: string;
  priority: string;
  status: string;
};

export const AGENT_STATUS_LABELS: Record<string, string> = {
  QUEUED: "Offen",
  DRAFT: "Entwurf wartet",
  APPROVED: "Freigegeben",
  DONE: "Erledigt",
  DISMISSED: "Abgelehnt",
};

export const PRIORITY_LABELS: Record<string, string> = {
  LOW: "Tief",
  NORMAL: "Normal",
  HIGH: "Hoch",
};

export type ProjectDTO = {
  id: string;
  name: string;
  type: string;
  status: string;
  description: string;
  budgetCents: number;
  startDate: string | null;
  endDate: string | null;
};

export const PROJECT_STATUS_LABELS: Record<string, string> = {
  IDEA: "Idee",
  PLANNING: "Planung",
  ACTIVE: "Laufend",
  DONE: "Abgeschlossen",
};

// Reihenfolge fuer die Pipeline-Darstellung
export const PROJECT_STATUS_ORDER = ["IDEA", "PLANNING", "ACTIVE", "DONE"];

export const PROJECT_TYPE_LABELS: Record<string, string> = {
  LOCATION: "Neuer Standort",
  EVENT: "Event",
  CAMPAIGN: "Kampagne",
  OTHER: "Sonstiges",
};
