import { PrismaClient } from "@prisma/client";

// Una sola conexión, también cuando Next recarga el código en desarrollo.
const g = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = g.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") g.prisma = prisma;
