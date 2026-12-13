import type { Prisma } from "@prisma/client";

export const bookingVendorInclude = {
  vendor: true,
  vendorAssignments: {
    include: { vendor: true },
    orderBy: { assignedAt: "asc" },
  },
} satisfies Prisma.BookingInclude;

type VendorLike = { name: string };
type BookingWithVendors<T extends VendorLike> = {
  vendor: T | null;
  vendorAssignments?: Array<{ vendor: T }>;
};

export function bookingVendors<T extends VendorLike>(booking: BookingWithVendors<T>): T[] {
  if (booking.vendorAssignments?.length) return booking.vendorAssignments.map((assignment) => assignment.vendor);
  return booking.vendor ? [booking.vendor] : [];
}

export function bookingVendorNames<T extends VendorLike>(booking: BookingWithVendors<T>, fallback = "Noch offen"): string {
  const names = bookingVendors(booking).map((vendor) => vendor.name);
  return names.length ? names.join(", ") : fallback;
}

export function bookingVendorIds(booking: {
  vendorId: string | null;
  vendorAssignments?: Array<{ vendorId: string }>;
}): string[] {
  if (booking.vendorAssignments?.length) return booking.vendorAssignments.map((assignment) => assignment.vendorId);
  return booking.vendorId ? [booking.vendorId] : [];
}

export function vendorBookingWhere(vendorId: string): Prisma.BookingWhereInput {
  return { OR: [{ vendorId }, { vendorAssignments: { some: { vendorId } } }] };
}

export function hasVendorAccess(booking: {
  vendorId: string | null;
  vendorAssignments?: Array<{ vendorId: string }>;
}, vendorId: string | null): boolean {
  if (!vendorId) return false;
  return bookingVendorIds(booking).includes(vendorId);
}
