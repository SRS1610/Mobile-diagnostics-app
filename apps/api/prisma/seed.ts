import { PrismaClient, RoleName } from '@prisma/client';
import { createClient } from '@supabase/supabase-js';

const prisma = new PrismaClient();

const SEED_ADMIN_EMAIL = 'admin@demo-refurb-co.test';
const SEED_ADMIN_PASSWORD = 'ChangeMe123!';

// Credentials live in Supabase Auth now, not this database — see
// apps/api/src/modules/auth/auth.service.ts. Requires SUPABASE_URL and
// SUPABASE_SERVICE_ROLE_KEY (apps/api/.env).
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } },
);

/**
 * Re-running the seed shouldn't fail on "user already registered" — looks
 * the auth user up by email first (via raw SQL, since supabase-js's admin
 * API has no getUserByEmail) and only creates one if missing.
 */
async function ensureSeedAuthUser(): Promise<string> {
  const existing = await prisma.$queryRaw<Array<{ id: string }>>`
    SELECT id FROM auth.users WHERE email = ${SEED_ADMIN_EMAIL} LIMIT 1
  `;
  if (existing[0]) {
    return existing[0].id;
  }

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email: SEED_ADMIN_EMAIL,
    password: SEED_ADMIN_PASSWORD,
    email_confirm: true,
  });
  if (error || !data.user) {
    throw new Error(`Failed to create seed auth user: ${error?.message ?? 'unknown error'}`);
  }
  return data.user.id;
}

const ROLE_SEEDS: Array<{ name: RoleName; description: string; permissions: string[] }> = [
  {
    name: RoleName.SUPER_ADMIN,
    description: 'Cross-tenant platform operator',
    permissions: ['*'],
  },
  {
    name: RoleName.ORG_ADMIN,
    description: 'Manages a single organization (users, devices, settings)',
    permissions: [
      'organization:manage',
      'memberships:manage',
      'devices:manage',
      'sessions:manage',
      'reports:manage',
    ],
  },
  {
    name: RoleName.REVIEWER,
    description: 'Reviews and overrides AI cosmetic grading decisions',
    permissions: ['grading:review', 'grading:override', 'reviewer-feedback:create', 'reports:read'],
  },
  {
    name: RoleName.TECHNICIAN,
    description: 'Runs diagnostics and image capture in the field',
    permissions: ['sessions:create', 'tests:submit', 'images:upload', 'reports:read'],
  },
  {
    name: RoleName.VIEWER,
    description: 'Read-only access to reports and dashboards',
    permissions: ['reports:read', 'dashboard:read'],
  },
];

async function main(): Promise<void> {
  for (const roleSeed of ROLE_SEEDS) {
    await prisma.role.upsert({
      where: { name: roleSeed.name },
      update: { description: roleSeed.description, permissions: roleSeed.permissions },
      create: roleSeed,
    });
  }

  const organization = await prisma.organization.upsert({
    where: { slug: 'demo-refurb-co' },
    update: {},
    create: {
      name: 'Demo Refurb Co',
      slug: 'demo-refurb-co',
      settings: {
        create: {
          lowConfidenceReviewThreshold: 0.75,
          requireReviewBeforeFinalization: true,
          defaultGradingRulesetVersion: 'v1',
        },
      },
    },
  });

  const authUserId = await ensureSeedAuthUser();

  const adminUser = await prisma.user.upsert({
    where: { email: SEED_ADMIN_EMAIL },
    update: {},
    create: {
      id: authUserId,
      email: SEED_ADMIN_EMAIL,
      fullName: 'Demo Org Admin',
    },
  });

  const orgAdminRole = await prisma.role.findUniqueOrThrow({ where: { name: RoleName.ORG_ADMIN } });

  await prisma.membership.upsert({
    where: { organizationId_userId: { organizationId: organization.id, userId: adminUser.id } },
    update: {},
    create: {
      organizationId: organization.id,
      userId: adminUser.id,
      roleId: orgAdminRole.id,
      status: 'ACTIVE',
      joinedAt: new Date(),
    },
  });

  const modelVersion = await prisma.modelVersion.upsert({
    where: { name_version: { name: 'cosmetic-defect-detector', version: '0.1.0-seed' } },
    update: {},
    create: {
      name: 'cosmetic-defect-detector',
      version: '0.1.0-seed',
      stage: 'STAGING',
      metrics: { mAP: 0, note: 'placeholder seed version — no trained weights yet' },
      artifactUri: 's3://diagnostics-media/models/cosmetic-defect-detector/0.1.0-seed.pt',
    },
  });

  // eslint-disable-next-line no-console
  console.log('Seed complete:', {
    organization: organization.slug,
    adminUser: adminUser.email,
    modelVersion: `${modelVersion.name}@${modelVersion.version}`,
  });
}

main()
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
