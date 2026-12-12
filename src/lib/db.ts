import { PrismaClient } from "@prisma/client";

// Verhindert, dass bei "next dev" mehrere Prisma-Instanzen entstehen
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
