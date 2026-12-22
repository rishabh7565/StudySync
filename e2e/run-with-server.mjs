import { spawn } from 'child_process';
import fs from 'fs';
import net from 'net';
import os from 'os';
import path from 'path';
import { createApp } from '../server/app.js';
import { connectDB, disconnectDB } from '../server/config/db.js';

const PORT = 5055;
const MONGOD = 'C:\\Program Files\\MongoDB\\Server\\9.0\\bin\\mongod.exe';

function findFreePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
    s.on('error', reject);
  });
}

function startMongod(dbPath, port) {
  return new Promise((resolve, reject) => {
    const proc = spawn(
      MONGOD,
      ['--dbpath', dbPath, '--port', String(port), '--bind_ip', '127.0.0.1', '--quiet'],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    );
    const onData = (chunk) => {
      if (/waiting for connections/i.test(chunk.toString())) resolve(proc);
    };
    proc.stdout.on('data', onData);
    proc.stderr.on('data', onData);
    proc.on('error', reject);
  });
}

function runCommand(cmd, args, env) {
  return new Promise((resolve) => {
    const proc = spawn(cmd, args, {
      stdio: 'inherit',
      env: { ...process.env, ...env },
      shell: true,
    });
    proc.on('exit', (code) => resolve(code ?? 1));
  });
}

async function main() {
  const mongoPort = await findFreePort();
  const dbPath = fs.mkdtempSync(path.join(os.tmpdir(), 'studysync-e2e-mongo-'));
  const mongoUri = `mongodb://127.0.0.1:${mongoPort}/studysync_e2e`;

  process.env.NODE_ENV = 'production';
  process.env.PORT = String(PORT);
  process.env.MONGO_URI = mongoUri;
  process.env.COOKIE_SECURE = 'false';
  process.env.CLIENT_URL = `http://127.0.0.1:${PORT}`;
  process.env.JWT_SECRET = 'e2e-verification-secret-minimum-32-characters-long';

  const mongod = await startMongod(dbPath, mongoPort);
  let server = null;
  let exitCode = 1;

  try {
    console.log(`[E2E] MongoDB ready on port ${mongoPort}`);
    const seedCode = await runCommand('node', ['server/scripts/seed.js'], {
      NODE_ENV: 'development',
      MONGO_URI: mongoUri,
      JWT_SECRET: process.env.JWT_SECRET,
    });
    if (seedCode !== 0) throw new Error(`Seed failed with code ${seedCode}`);

    await connectDB(mongoUri);
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(PORT, '127.0.0.1', resolve);
    });
    console.log(`[E2E] Production server serving client/dist at http://127.0.0.1:${PORT}`);

    const healthRes = await fetch(`http://127.0.0.1:${PORT}/api/health`);
    const healthJson = await healthRes.json();
    console.log('[E2E] Health probe:', JSON.stringify(healthJson));

    exitCode = await runCommand('npx', ['playwright', 'test'], {
      E2E_BASE_URL: `http://127.0.0.1:${PORT}`,
    });
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
    mongod.kill('SIGTERM');
    await new Promise((resolve) => {
      mongod.once('exit', resolve);
      setTimeout(resolve, 4000);
    });
    fs.rmSync(dbPath, { recursive: true, force: true });
  }

  process.exit(exitCode);
}

main().catch((err) => {
  console.error('[E2E] Failed:', err);
  process.exit(1);
});
