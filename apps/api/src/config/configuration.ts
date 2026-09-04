/**
 * Structured configuration factory consumed via ConfigModule.forRoot({ load: [configuration] }).
 * Keeps env-var parsing in one place; the rest of the app reads typed nested
 * keys (e.g. configService.get<number>('app.port')) instead of process.env.
 */
export interface AppConfig {
  app: {
    port: number;
    nodeEnv: string;
  };
  database: {
    url: string;
  };
  redis: {
    url: string;
  };
  supabase: {
    url: string;
    anonKey: string;
    serviceRoleKey: string;
  };
  storage: {
    bucketName: string;
  };
  cvService: {
    url: string;
    apiKey: string;
  };
}

export default (): AppConfig => ({
  app: {
    port: parseInt(process.env.API_PORT ?? '3000', 10),
    nodeEnv: process.env.NODE_ENV ?? 'development',
  },
  database: {
    url: process.env.DATABASE_URL ?? '',
  },
  redis: {
    url: process.env.REDIS_URL ?? 'redis://localhost:6379',
  },
  supabase: {
    url: process.env.SUPABASE_URL ?? '',
    anonKey: process.env.SUPABASE_ANON_KEY ?? '',
    // Server-only — never exposed to apps/mobile or apps/admin. Bypasses
    // RLS and can call auth.admin.*; see SupabaseService.
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  },
  storage: {
    bucketName: process.env.SUPABASE_STORAGE_BUCKET ?? 'diagnostics-media',
  },
  cvService: {
    url: process.env.CV_SERVICE_URL ?? 'http://localhost:8000',
    apiKey: process.env.CV_SERVICE_API_KEY ?? '',
  },
});
