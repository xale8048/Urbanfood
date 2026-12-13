import type { MenuItem, Vendor } from "@prisma/client";

export type MenuItemDTO = {
  id: string;
  name: string | null;
  description: string;
  category: string;
  priceCents: number;
  allergens: string;
  sortOrder: number;
  available: boolean;
  status: "PENDING" | "PUBLISHED" | "REJECTED";
  hasDraft: boolean;
  hasLive: boolean;
  vendorName?: string;
};

export function toMenuDTO(m: MenuItem & { vendor?: Pick<Vendor, "name"> }): MenuItemDTO {
  const hasDraft = m.draftName != null;
  return {
    id: m.id,
    name: hasDraft ? m.draftName : m.name,
    description: hasDraft ? m.draftDescription : m.description,
    category: hasDraft ? m.draftCategory : m.category,
    priceCents: hasDraft ? m.draftPriceCents : m.priceCents,
    allergens: hasDraft ? m.draftAllergens : m.allergens,
    sortOrder: hasDraft ? m.draftSortOrder : m.sortOrder,
    available: hasDraft ? m.draftAvailable : m.available,
    status: hasDraft ? "PENDING" : m.status,
    hasDraft,
    hasLive: m.name != null,
    vendorName: m.vendor?.name,
  };
}
