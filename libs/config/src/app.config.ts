import { registerAs } from '@nestjs/config';

export const appConfig = registerAs('app', () => ({
  name: process.env.APP_NAME ?? 'billing-hub',
  httpPort: parseInt(process.env.HTTP_PORT ?? '3000', 10),
}));

export interface AppConfig {
  name: string;
  httpPort: number;
}
