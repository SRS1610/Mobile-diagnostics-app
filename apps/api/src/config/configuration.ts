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
  jwt: {
    accessSecret: string;
    refreshSecret: string;
    accessTtl: string;
    refreshTtl: string;
  };
  storage: {
    endpoint: string;
    region: string;
    accessKeyId: string;
    secretAccessKey: string;
    bucketName: string;
    forcePathStyle: boolean;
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
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? '',
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? '',
    accessTtl: process.env.JWT_ACCESS_TTL ?? '900s',
    refreshTtl: process.env.JWT_REFRESH_TTL ?? '30d',
  },
  storage: {
    endpoint: process.env.S3_ENDPOINT ?? 'http://localhost:9000',
    region: process.env.S3_REGION ?? 'us-east-1',
    accessKeyId: process.env.S3_ACCESS_KEY_ID ?? '',
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? '',
    bucketName: process.env.S3_BUCKET_NAME ?? 'diagnostics-media',
    forcePathStyle: (process.env.S3_FORCE_PATH_STYLE ?? 'true') === 'true',
  },
  cvService: {
    url: process.env.CV_SERVICE_URL ?? 'http://localhost:8000',
    apiKey: process.env.CV_SERVICE_API_KEY ?? '',
  },
});
