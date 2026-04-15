import { randomUUID } from "node:crypto";
import { prisma as testPrisma } from "@/lib/prisma";

export async function createTestTenant() {
  const [country, currency, role] = await Promise.all([
    testPrisma.refCountry.findFirst({ where: { isActive: true }, select: { id: true } }),
    testPrisma.refCurrency.findFirst({ where: { isActive: true }, select: { id: true } }),
    testPrisma.role.findFirst({ where: { isActive: true }, select: { id: true, handle: true } }),
  ]);

  if (!country || !currency || !role) {
    throw new Error("Missing reference data for integration tests.");
  }

  const orgToken = randomUUID().slice(0, 8);
  const userId = randomUUID();

  const org = await testPrisma.organization.create({
    data: {
      name: `Test Org ${orgToken}`,
      slug: `test-org-${orgToken}`,
      countryId: country.id,
      currencyId: currency.id,
      isActive: true,
    },
  });

  const department = await testPrisma.department.create({
    data: {
      organizationId: org.id,
      departmentTypeId: (await testPrisma.refDepartmentType.findFirst({ where: { isActive: true }, select: { id: true } }))!
        .id,
      name: `Dept ${orgToken}`,
      isActive: true,
    },
  });

  const user = await testPrisma.user.create({
    data: {
      id: userId,
      email: `test-${orgToken}@bis.test`,
      name: "Test User",
      organizationId: org.id,
      departmentId: department.id,
      roleId: role.id,
      isActive: true,
    },
  });

  const rolePermissions = await testPrisma.rolePermission.findMany({
    where: { roleId: role.id },
    include: { permission: true },
  });
  const permissions = rolePermissions.map((item) => item.permission.handle);

  return {
    org,
    department,
    user,
    permissions,
    ctx: {
      prisma: testPrisma,
      supabase: null,
      user: {
        id: user.id,
        user_metadata: {
          organization_id: org.id,
          role: role.handle,
        },
      },
      userId: user.id,
      organizationId: org.id,
      role: role.handle,
      departmentId: department.id,
      teamId: null,
      permissions,
    },
    cleanup: async () => {
      const oid = org.id;
      try {
        await testPrisma.$executeRaw`DELETE FROM audit.audit_entry WHERE organization_id = ${oid}`;
        await testPrisma.$executeRaw`DELETE FROM public.operational_event WHERE organization_id = ${oid}`;
        await testPrisma.$executeRaw`DELETE FROM public.correction_request WHERE organization_id = ${oid}`;
        await testPrisma.$executeRaw`DELETE FROM public.notification WHERE organization_id = ${oid}`;
        await testPrisma.$executeRaw`DELETE FROM public.task WHERE organization_id = ${oid}`;
        await testPrisma.$executeRaw`DELETE FROM public.incident WHERE organization_id = ${oid}`;
        await testPrisma.$executeRaw`DELETE FROM public.lead WHERE organization_id = ${oid}`;
        await testPrisma.$executeRaw`DELETE FROM public.opportunity WHERE organization_id = ${oid}`;
        await testPrisma.$executeRaw`DELETE FROM public."user" WHERE organization_id = ${oid}`;
        await testPrisma.$executeRaw`DELETE FROM public.team WHERE organization_id = ${oid}`;
        await testPrisma.$executeRaw`DELETE FROM public.department WHERE organization_id = ${oid}`;
        await testPrisma.organization.delete({ where: { id: oid } });
      } catch (error) {
        console.warn(`[TEST CLEANUP] Failed for org ${oid}:`, error);
      }
    },
  };
}

export { testPrisma };
