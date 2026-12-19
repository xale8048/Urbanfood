// DTO und Mapping fuer die Zwei-Spur-Versionierung der Menue-Angebote:
// Live-Werte (freigegeben) + Entwurf (wartet auf Admin-Freigabe).
import type { MenuItem, Vendor } from "@prisma/client";

export type MenuItemDTO = {
  id: string;
  name: string | null;          // angezeigter Name: Entwurf, falls vorhanden
  description: string;
  category: string;
  priceCents: number;
  status: "PENDING" | "PUBLISHED" | "REJECTED";
  hasDraft: boolean;            // true = Aenderung wartet auf Freigabe
  hasLive: boolean;             // true = es gibt eine freigegebene Version
  vendorName?: string;
  draftName: string | null;
  draftDescription: string;
  draftCategory: string;
  draftPriceCents: number;
  ingredients: string;
  imagePath: string | null;
};

export function toMenuDTO(
  m: MenuItem & { vendor?: Pick<Vendor, "name"> }
): MenuItemDTO {
  const hasDraft = m.draftName != null;
  return {
    id: m.id,
    name: hasDraft ? m.draftName : m.name,
    description: hasDraft ? m.draftDescription : m.description,
    category: hasDraft ? m.draftCategory : m.category,
    priceCents: hasDraft ? m.draftPriceCents : m.priceCents,
    status: hasDraft ? "PENDING" : m.status,
    hasDraft,
    hasLive: m.name != null,
    vendorName: m.vendor?.name,
    draftName: m.draftName,
    draftDescription: m.draftDescription,
    draftCategory: m.draftCategory,
    draftPriceCents: m.draftPriceCents,
    ingredients: m.ingredients,
    imagePath: m.imagePath,
  };
}
