import { registerAs } from '@nestjs/config';

export const databaseConfig = registerAs('database', () => ({
  url: process.env.DATABASE_URL ?? 'sqlite:./data/billing-hub.sqlite',
}));

export interface DatabaseConfig {
  url: string;
}
