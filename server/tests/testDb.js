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
      ['--dbpath', dbPath, '--port', String(port), '--bind_ip', '127.0.0.1', '--quiet'],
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

export async function setupTestDB() {
  // Prefer external test URI when explicitly supplied (e.g., GitHub Actions MongoDB service)
  if (process.env.MONGO_URI_TEST) {
    await connectDB(process.env.MONGO_URI_TEST);
    return;
  }

  const binaryPath = findLocalMongodBinary();
  if (!binaryPath) {
    await connectDB('mongodb://127.0.0.1:27017/studysync_test');
    return;
  }

  const port = await findFreePort();
  tempDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'studysync-test-mongo-'));
  mongodProcess = await startLocalMongod(binaryPath, tempDbDir, port);
  await connectDB(`mongodb://127.0.0.1:${port}/studysync_test`);
}

export async function clearTestDB() {
  if (mongoose.connection.readyState !== 1) return;
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function teardownTestDB() {
  await disconnectDB();
  if (mongodProcess) {
    mongodProcess.kill('SIGTERM');
    await new Promise((resolve) => {
      mongodProcess.once('exit', resolve);
      setTimeout(resolve, 4000);
    });
    mongodProcess = null;
  }
  if (tempDbDir && fs.existsSync(tempDbDir)) {
    fs.rmSync(tempDbDir, { recursive: true, force: true });
    tempDbDir = null;
  }
}
