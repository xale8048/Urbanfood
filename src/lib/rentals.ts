// Phase 10a: Mietflächen & Lieferanten – Labels und Typen

export const RENTAL_TYPE_LABELS: Record<string, string> = {
  KUECHE: "Küche & Verkaufsstand",
  PARKPLATZ: "Parkplatz",
  LAGER: "Lagerplatz / Abteil",
  KUEHLANLAGE: "Kühlanlage",
  FOODTRUCK: "Foodtruck-Parkplatz",
};

export const RENTAL_TYPES = Object.keys(RENTAL_TYPE_LABELS);

export type RentalUnitDTO = {
  id: string;
  name: string;
  type: string;
  vendorId: string | null;
  vendorName: string | null;
  rentCents: number;
  active: boolean;
};

export type SupplierDTO = {
  id: string;
  companyName: string;
  contactPerson: string | null;
  address: string | null;
  email: string | null;
  phone: string | null;
  products: string | null;
  notes: string | null;
};

export type VendorAdminDTO = {
  id: string;
  name: string;
  cuisine: string;
  description: string;
  specialties: string;
  email: string;
  active: boolean;
  // Interne Stammdaten (nur Admin)
  companyName: string | null;
  contactPerson: string | null;
  address: string | null;
  phone: string | null;
  billingEmail: string | null;
};

export const chf = (cents: number) => "CHF " + (cents / 100).toFixed(2);
