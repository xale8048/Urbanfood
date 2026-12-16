import path from "path";

// Phase 6: Dokumenten-Center und Betreiber-Portal

export const DOCUMENT_CATEGORY_LABELS: Record<string, string> = {
  MIETVERTRAG: "Mietvertrag",
  ERWEITERUNG: "Vertrags-Erweiterung",
  MITTEILUNG: "Mitteilung",
  FORMULAR: "Formular",
  SONSTIGES: "Sonstiges",
};

// Wo Dateien abgelegt werden (ausserhalb von Git!).
export function documentsDir(): string {
  return process.env.STORAGE_DIR ?? path.join(process.cwd(), "storage", "documents");
}

export type AdminDocumentDTO = {
  id: string;
  title: string;
  category: string;
  description: string;
  fileName: string;
  validUntil: string | null;
  requiresAck: boolean;
  recipients: { vendorId: string; name: string; acknowledgedAt: string | null; emailSentAt: string | null }[];
  totalRecipients: number;
  acked: number;
};

export type VendorDocumentDTO = {
  id: string;
  title: string;
  category: string;
  description: string;
  fileName: string;
  validUntil: string | null;
  requiresAck: boolean;
  acknowledgedAt: string | null;
};

export type NewsDTO = {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  publishedAt: string;
};

export type VendorTaskDTO = {
  id: string;
  title: string;
  details: string;
  dueDate: string | null;
  status: string;
};
