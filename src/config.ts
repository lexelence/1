import dotenv from 'dotenv';

dotenv.config();

const requiredEnvVars = [
  'TELEGRAM_BOT_TOKEN',
  'WEBHOOK_URL',
  'WEBHOOK_SECRET',
  'GOOGLE_SHEET_ID',
  'GOOGLE_SERVICE_ACCOUNT_EMAIL',
  'GOOGLE_PRIVATE_KEY',
];

for (const varName of requiredEnvVars) {
  if (!process.env[varName]) {
    throw new Error(`Environment variable ${varName} is not set.`);
  }
}

// Replace \\n with \n in the private key
const GOOGLE_PRIVATE_KEY = (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n');

export const config = {
  telegram: {
    token: process.env.TELEGRAM_BOT_TOKEN!,
    webhookUrl: process.env.WEBHOOK_URL!,
    webhookSecret: process.env.WEBHOOK_SECRET!,
  },
  google: {
    sheetId: process.env.GOOGLE_SHEET_ID!,
    serviceAccountEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!,
    privateKey: GOOGLE_PRIVATE_KEY,
  },
};
