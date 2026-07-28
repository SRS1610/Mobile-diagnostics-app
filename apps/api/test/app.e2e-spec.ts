import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import type { TestingModule } from '@nestjs/testing';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { API_GLOBAL_PREFIX } from '../src/common/constants/app.constants';

/**
 * Full-stack smoke test: boots the real Nest application (every module
 * wired exactly as in production) against a real Postgres database and
 * exercises the register -> login -> tenant-scoped-read flow over HTTP.
 * Requires DATABASE_URL to point at a migrated database — see
 * apps/api/prisma/schema.prisma and `pnpm db:migrate`.
 */
describe('AppModule (e2e)', () => {
  let app: INestApplication;
  const uniqueSuffix = Date.now();
  const testEmail = `e2e-user-${uniqueSuffix}@example.com`;
  const testPassword = 'SuperSecret123!';
  const testOrgName = `E2E Test Org ${uniqueSuffix}`;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix(API_GLOBAL_PREFIX);
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects unauthenticated requests to a tenant-scoped route', async () => {
    await request(app.getHttpServer())
      .get(`/${API_GLOBAL_PREFIX}/organizations/current`)
      .expect(401);
  });

  it('rejects login with invalid credentials', async () => {
    await request(app.getHttpServer())
      .post(`/${API_GLOBAL_PREFIX}/auth/login`)
      .send({ email: 'nobody@example.com', password: 'wrong-password' })
      .expect(401);
  });

  it('registers a new organization owner, logs in, and reads the current organization', async () => {
    const registerResponse = await request(app.getHttpServer())
      .post(`/${API_GLOBAL_PREFIX}/auth/register`)
      .send({
        email: testEmail,
        password: testPassword,
        fullName: 'E2E Test User',
        organizationName: testOrgName,
      })
      .expect(201);

    expect(registerResponse.body.session.activeOrganizationId).toBeTruthy();
    expect(registerResponse.body.tokens.accessToken).toBeTruthy();

    const loginResponse = await request(app.getHttpServer())
      .post(`/${API_GLOBAL_PREFIX}/auth/login`)
      .send({ email: testEmail, password: testPassword })
      .expect(200);

    const { accessToken } = loginResponse.body.tokens;
    const organizationId = loginResponse.body.session.activeOrganizationId;

    const organizationResponse = await request(app.getHttpServer())
      .get(`/${API_GLOBAL_PREFIX}/organizations/current`)
      .set('Authorization', `Bearer ${accessToken}`)
      .set('X-Organization-Id', organizationId)
      .expect(200);

    expect(organizationResponse.body.name).toBe(testOrgName);
    expect(organizationResponse.body.settings).toBeTruthy();
  });
});
