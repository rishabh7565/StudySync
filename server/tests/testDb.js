import { spawn } from 'child_process';
import fs from 'fs';
import net from 'net';
import os from 'os';
import path from 'path';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';

const WINDOWS_MONGOD_PATHS = [
  'C:\\Program Files\\MongoDB\\Server\\9.0\\bin\\mongod.exe',
  'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe',
  'C:\\Program Files\\MongoDB\\Server\\7.0\\bin\\mongod.exe',
];

let mongodProcess = null;
let tempDbDir = null;

function findFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
    server.on('error', reject);
  });
}

function findLocalMongodBinary() {
  if (process.env.MONGOD_PATH && fs.existsSync(process.env.MONGOD_PATH)) {
    return process.env.MONGOD_PATH;
  }
  for (const candidate of WINDOWS_MONGOD_PATHS) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function startLocalMongod(binaryPath, dbPath, port) {
  return new Promise((resolve, reject) => {
    const proc = spawn(
      binaryPath,
      [
        '--dbpath',
        dbPath,
        '--port',
        String(port),
        '--bind_ip',
        '127.0.0.1',
        '--quiet',
        ...(process.platform === 'win32'
          ? []
          : ['--nounixsocket', '--wiredTigerCacheSizeGB', '0.25']),
      ],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    );

    let settled = false;
    const timeout = setTimeout(() => {
      if (!settled) {
        settled = true;
        proc.kill();
        reject(new Error('Timed out waiting for local mongod to start.'));
      }
    }, 25000);

    const onData = (chunk) => {
      const text = chunk.toString();
      if (!settled && /waiting for connections/i.test(text)) {
        settled = true;
        clearTimeout(timeout);
        resolve(proc);
      }
    };

    proc.stdout.on('data', onData);
    proc.stderr.on('data', onData);

    proc.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timeout);
        reject(err);
      }
    });

    proc.on('exit', (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timeout);
        reject(new Error(`mongod exited early with code ${code}`));
      }
    });
  });
}

export async function setupTestDB({ isolated = false } = {}) {
  if (!isolated && process.env.MONGO_URI_TEST) {
    const uri = process.env.MONGO_URI_TEST;
    if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/studysync(_ci)?_test$/.test(uri)) {
      throw new Error('Use a dedicated local studysync_test or studysync_ci_test database.');
    }
    await connectDB(uri);
    return uri;
  }
  const binaryPath = findLocalMongodBinary();
  if (!binaryPath && !isolated) {
    const uri = 'mongodb://127.0.0.1:27017/studysync_test';
    await connectDB(uri);
    return uri;
  }

  const port = await findFreePort();
  tempDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'studysync-test-mongo-'));
  mongodProcess = await startLocalMongod(binaryPath || 'mongod', tempDbDir, port);
  const uri = `mongodb://127.0.0.1:${port}/studysync_test`;
  await connectDB(uri);
  return uri;
}

export async function clearTestDB() {
  if (mongoose.connection.readyState !== 1) return;
  if (!['studysync_test', 'studysync_ci_test'].includes(mongoose.connection.name)) {
    throw new Error('Refusing to clear a non-test database.');
  }
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function teardownTestDB() {
  await disconnectDB();
  if (mongodProcess) {
    if (mongodProcess.exitCode === null && mongodProcess.signalCode === null) {
      await new Promise((resolve) => {
        mongodProcess.once('exit', resolve);
        mongodProcess.kill('SIGTERM');
        setTimeout(() => mongodProcess?.kill('SIGKILL'), 5000).unref();
      });
    }
    mongodProcess = null;
  }
  if (tempDbDir && fs.existsSync(tempDbDir)) {
    fs.rmSync(tempDbDir, { recursive: true, force: true, maxRetries: 4 });
    tempDbDir = null;
  }
}
