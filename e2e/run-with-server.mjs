import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { setupTestDB, teardownTestDB } from '../server/tests/testDb.js';

async function run(args, env = {}) {
  const child = spawn(process.execPath, args, {
    stdio: 'inherit',
    env: { ...process.env, ...env },
  });
  const [code] = await once(child, 'exit');
  if (code !== 0) throw new Error(`${args[0]} failed with exit code ${code}`);
}

const server = createServer();
try {
  const uri = await setupTestDB({ isolated: true });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  Object.assign(process.env, {
    MONGO_URI: uri,
    STUDYSYNC_DEMO_PASSWORD: randomBytes(24).toString('hex'),
    CLIENT_URL: origin,
    NODE_ENV: 'production',
    JWT_SECRET: randomBytes(48).toString('hex'),
    COOKIE_SECURE: 'false',
    COOKIE_SAME_SITE: 'lax',
  });
  await run(['server/scripts/seed.js'], { NODE_ENV: 'development' });
  // Read settings only after the isolated DB and ephemeral port are known.
  const { createApp } = await import('../server/app.js');
  server.on('request', createApp());
  const health = await fetch(origin + '/api/health');
  if (!health.ok || (await health.json()).database !== 'connected') {
    throw new Error('StudySync health check failed');
  }
  if (process.argv.includes('--demo')) {
    const url = origin + '/login';
    console.log('\nStudySync demo ready at ' + url);
    if (process.stdout.isTTY) {
      console.log('Temporary local demo password:', process.env.STUDYSYNC_DEMO_PASSWORD);
    }
    console.log('This temporary demo resets when you stop it. Press Ctrl+C to close.');
    if (process.platform === 'win32') {
      const open = spawn('explorer.exe', [url], { stdio: 'ignore' });
      open.on('error', () => console.log('Open the link above in your browser.'));
      open.unref();
    }
    await new Promise((stop) => {
      process.once('SIGINT', stop);
      process.once('SIGTERM', stop);
    });
  } else {
    await run(['node_modules/@playwright/test/cli.js', 'test'], { E2E_BASE_URL: origin });
  }
} finally {
  if (server.listening) await new Promise((resolve) => server.close(resolve));
  await teardownTestDB();
}
