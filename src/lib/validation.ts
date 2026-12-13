import { z } from "zod";

const shortText = (max: number) => z.string().trim().min(1).max(max);
const longText = (max: number) => z.string().trim().max(max);
export const emailSchema = z.string().trim().toLowerCase().email().max(254);
export const dateSchema = z.string().refine((value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, "Ungültiges Datum");

export const bookingRequestSchema = z.object({
  customerName: shortText(120),
  customerEmail: emailSchema,
  eventDate: dateSchema,
  experience: z.enum(["EVENT", "CANDLELIGHT", "FAMILY", "BUSINESS"]).default("EVENT"),
  guests: z.coerce.number().int().min(1).max(100000),
  amountCents: z.coerce.number().int().min(0).max(1000000000).default(0),
  message: longText(5000).default(""),
  vendorId: z.string().trim().min(1).max(100).nullable().optional(),
  website: longText(200).optional().default(""),
}).strict();

const optionalEmailSchema = z.union([z.literal(""), emailSchema]).default("");
const phoneSchema = z.string().trim().max(100).refine(
  (value) => !value || /^[+0-9()\/\s.-]{5,100}$/.test(value),
  "Bitte eine gültige Telefonnummer angeben",
);
const vendorIdsSchema = z.array(z.string().trim().min(1).max(100)).max(50).default([])
  .transform((ids) => [...new Set(ids)]);

export const bookingAdminSchema = z.object({
  customerName: shortText(120),
  customerCompany: longText(160).default(""),
  customerEmail: optionalEmailSchema,
  customerPhone: phoneSchema.default(""),
  billingAddress: longText(2000).default(""),
  eventAddress: longText(2000).default(""),
  eventDate: dateSchema,
  experience: z.enum(["EVENT", "CANDLELIGHT", "FAMILY", "BUSINESS"]),
  guests: z.coerce.number().int().min(1).max(100000),
  amountCents: z.coerce.number().int().min(0).max(1000000000),
  message: longText(5000),
  internalNotes: longText(10000),
  vendorIds: vendorIdsSchema,
  status: z.enum(["REQUESTED", "ASSIGNED", "CONFIRMED", "COMPLETED", "CANCELLED"]),
}).strict().superRefine((data, context) => {
  if (!data.customerEmail && !data.customerPhone) {
    context.addIssue({ code: "custom", path: ["customerPhone"], message: "Bitte mindestens E-Mail oder Telefonnummer angeben" });
  }
});

export const vendorSchema = z.object({
  name: shortText(120),
  cuisine: shortText(120),
  description: longText(2000),
  email: z.union([z.literal(""), emailSchema]).default(""),
  active: z.boolean().default(true),
}).strict();

export const userCreateSchema = z.object({
  email: emailSchema,
  password: z.string().min(12).max(200),
  role: z.enum(["ADMIN", "VENDOR", "CUSTOMER"]),
  vendorId: z.string().trim().min(1).max(100).nullable().optional(),
  active: z.boolean().default(true),
}).strict();

export const userUpdateSchema = z.object({
  role: z.enum(["ADMIN", "VENDOR", "CUSTOMER"]),
  vendorId: z.string().trim().min(1).max(100).nullable().optional(),
  active: z.boolean(),
  password: z.union([z.literal(""), z.string().min(12).max(200)]).default(""),
}).strict();

export const menuDraftSchema = z.object({
  name: shortText(160),
  description: longText(2000).default(""),
  category: longText(120).default(""),
  priceCents: z.coerce.number().int().min(0).max(100000000).default(0),
  allergens: longText(1000).default(""),
  sortOrder: z.coerce.number().int().min(-100000).max(100000).default(0),
  available: z.boolean().default(true),
}).strict();

export const STATUS_TRANSITIONS: Record<string, string[]> = {
  REQUESTED: ["REQUESTED", "CANCELLED"],
  ASSIGNED: ["ASSIGNED", "CONFIRMED", "CANCELLED"],
  CONFIRMED: ["CONFIRMED", "COMPLETED", "CANCELLED"],
  COMPLETED: ["COMPLETED"],
  CANCELLED: ["CANCELLED"],
};

export function validationMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Ungültige Eingabe";
}
