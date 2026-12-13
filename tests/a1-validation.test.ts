import test from "node:test";
import assert from "node:assert/strict";
import { bookingAdminSchema, bookingRequestSchema } from "../src/lib/validation";
import { bookingVendorIds, bookingVendorNames, hasVendorAccess } from "../src/lib/booking-vendors";

const adminBooking = {
  customerName: "Telefonkunde AG",
  customerCompany: "Telefonkunde AG",
  customerEmail: "",
  customerPhone: "+41 44 555 12 34",
  billingAddress: "Musterstrasse 1, 8048 Zürich",
  eventAddress: "Eventhalle, Zürich",
  eventDate: "2027-06-15",
  experience: "BUSINESS",
  guests: 80,
  amountCents: 240000,
  message: "Bitte vegetarische Optionen",
  internalNotes: "Telefonisch erfasst",
  vendorIds: ["vendor-a", "vendor-b"],
  status: "REQUESTED",
};

test("manuelle Buchung akzeptiert Telefon ohne E-Mail und mehrere Foodstände", () => {
  const result = bookingAdminSchema.parse(adminBooking);
  assert.equal(result.customerEmail, "");
  assert.equal(result.customerPhone, "+41 44 555 12 34");
  assert.deepEqual(result.vendorIds, ["vendor-a", "vendor-b"]);
});

test("manuelle Buchung akzeptiert E-Mail ohne Telefon", () => {
  const result = bookingAdminSchema.parse({ ...adminBooking, customerPhone: "", customerEmail: "kunde@example.ch" });
  assert.equal(result.customerEmail, "kunde@example.ch");
});

test("manuelle Buchung ohne E-Mail und Telefon wird abgelehnt", () => {
  const result = bookingAdminSchema.safeParse({ ...adminBooking, customerPhone: "" });
  assert.equal(result.success, false);
  assert.match(result.success ? "" : result.error.issues[0].message, /E-Mail oder Telefonnummer/);
});

test("ungültige Telefonnummer wird abgelehnt", () => {
  assert.equal(bookingAdminSchema.safeParse({ ...adminBooking, customerPhone: "abc" }).success, false);
});

test("doppelte Foodstände werden entfernt", () => {
  const result = bookingAdminSchema.parse({ ...adminBooking, vendorIds: ["vendor-a", "vendor-a", "vendor-b"] });
  assert.deepEqual(result.vendorIds, ["vendor-a", "vendor-b"]);
});

test("unbekannte Felder werden nicht still akzeptiert", () => {
  assert.equal(bookingAdminSchema.safeParse({ ...adminBooking, isAdmin: true }).success, false);
});

test("öffentliche Anfrage verlangt weiterhin eine gültige E-Mail", () => {
  const publicBooking = {
    customerName: "Website-Kunde", customerEmail: "", eventDate: "2027-06-15",
    experience: "EVENT", guests: 20, amountCents: 0, message: "", vendorId: null, website: "",
  };
  assert.equal(bookingRequestSchema.safeParse(publicBooking).success, false);
  assert.equal(bookingRequestSchema.safeParse({ ...publicBooking, customerEmail: "kunde@example.ch" }).success, true);
});

test("alte Einzelstand-Buchungen bleiben als Fallback lesbar", () => {
  const legacy = { vendorId: "vendor-a", vendor: { name: "Bangkok Bites" }, vendorAssignments: [] };
  assert.deepEqual(bookingVendorIds(legacy), ["vendor-a"]);
  assert.equal(bookingVendorNames(legacy), "Bangkok Bites");
  assert.equal(hasVendorAccess(legacy, "vendor-a"), true);
  assert.equal(hasVendorAccess(legacy, "vendor-b"), false);
});

test("sekundärer Foodstand erhält Zugriff, fremder Foodstand nicht", () => {
  const booking = {
    vendorId: "vendor-a", vendor: { name: "Stand A" },
    vendorAssignments: [{ vendorId: "vendor-a", vendor: { name: "Stand A" } }, { vendorId: "vendor-b", vendor: { name: "Stand B" } }],
  };
  assert.deepEqual(bookingVendorIds(booking), ["vendor-a", "vendor-b"]);
  assert.equal(bookingVendorNames(booking), "Stand A, Stand B");
  assert.equal(hasVendorAccess(booking, "vendor-b"), true);
  assert.equal(hasVendorAccess(booking, "vendor-c"), false);
});
