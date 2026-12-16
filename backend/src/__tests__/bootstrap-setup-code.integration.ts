import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaClient } from "../generated/client";
import { getTestPrisma, setupTestDb } from "./testUtils";
import { BOOTSTRAP_USER_ID } from "../auth/authMode";
import { shouldRequireBootstrapSetupCode } from "../auth/bootstrapSetupCode";

/**
 * A database first created in local mode stores authEnabled=false. Switching
 * AUTH_MODE to hybrid turns auth on everywhere else, so first-admin setup must
 * still require the bootstrap code instead of letting anyone claim admin.
 */
describe("shouldRequireBootstrapSetupCode", () => {
  let prisma: PrismaClient;

  beforeAll(() => {
    setupTestDb();
    prisma = getTestPrisma();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await prisma.user.deleteMany({});
    await prisma.user.create({
      data: {
        id: BOOTSTRAP_USER_ID,
        email: "bootstrap@mermaiddash.local",
        passwordHash: "",
        name: "Bootstrap Admin",
        role: "ADMIN",
        mustResetPassword: true,
        isActive: false,
      },
    });
    await prisma.systemConfig.upsert({
      where: { id: "default" },
      update: { authEnabled: false },
      create: { id: "default", authEnabled: false },
    });
  });

  it("requires the code in hybrid mode even when the stored toggle is off", async () => {
    await expect(shouldRequireBootstrapSetupCode(prisma, { authMode: "hybrid" })).resolves.toBe(true);
  });

  it("follows the stored toggle in local mode", async () => {
    await expect(shouldRequireBootstrapSetupCode(prisma, { authMode: "local" })).resolves.toBe(false);
    await prisma.systemConfig.update({ where: { id: "default" }, data: { authEnabled: true } });
    await expect(shouldRequireBootstrapSetupCode(prisma, { authMode: "local" })).resolves.toBe(true);
  });
});
