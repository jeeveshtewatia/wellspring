import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';

export default async function globalSetup(): Promise<void> {
  const envTestPath = path.resolve(__dirname, '../../.env.test');
  if (fs.existsSync(envTestPath)) {
    const lines = fs.readFileSync(envTestPath, 'utf-8').split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIndex = trimmed.indexOf('=');
      if (eqIndex === -1) continue;
      const key = trimmed.slice(0, eqIndex).trim();
      const raw = trimmed.slice(eqIndex + 1).trim();
      const value = raw.replace(/^["']|["']$/g, '');
      process.env[key] = value;
    }
  }

  console.log('Applying migrations to test database...');
  try {
    execSync('npx prisma migrate deploy', {
      cwd: path.resolve(__dirname, '../../'),
      env: { ...process.env },
      stdio: 'pipe',
    });
    console.log('Test database migrations applied');
  } catch (err) {
    console.error('Failed to apply test database migrations');
    console.error(err);
    process.exit(1);
  }
}
