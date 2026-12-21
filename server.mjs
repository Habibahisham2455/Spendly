import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, 'dist');
const backendDir = path.join(__dirname, 'backend');
const reqFile = path.join(backendDir, 'requirements.txt');
const port = Number(process.env.PORT || 4173);
const apiPort = Number(process.env.API_PORT || 8000);

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function isPortOpen(targetPort, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port: targetPort, host });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
  });
}

function findPythonCommand() {
  for (const cmd of ['python', 'py', 'python3']) {
    const check = spawnSync(cmd, ['--version'], { stdio: 'ignore', windowsHide: true });
    if (check.status === 0) return cmd;
  }
  return null;
}

function hasFastApi(pythonCmd) {
  const check = spawnSync(pythonCmd, ['-c', 'import fastapi, uvicorn'], {
    stdio: 'ignore',
    windowsHide: true,
  });
  return check.status === 0;
}

function buildFallbackChatbotReply(message = '', totals = {}) {
  const lower = String(message).toLowerCase();
  const income = Number(totals?.income) || 0;
  const expenses = Number(totals?.expenses) || 0;
  const balance = Number(totals?.balance ?? income - expenses) || 0;
  const fmt = (n) => `EGP ${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  let reply;
  if (/balance|how much|net worth|total/.test(lower)) {
    reply = `Your current balance is ${balance < 0 ? '-' : ''}${fmt(balance)} (Monthly Income: ${fmt(income)} | Monthly Expenses: ${fmt(expenses)}).`;
  } else if (/save|saving|tip|advice|budget/.test(lower)) {
    const rate = income > 0 ? Math.round(((income - expenses) / income) * 100) : 0;
    reply =
      income <= 0
        ? 'Add your salary jobs on Banks & Profile so I can calculate your savings rate and recommend budgets.'
        : `You are currently saving ${rate}% of your monthly income (${fmt(income - expenses)}).`;
  } else {
    reply = `Snapshot — Balance: ${balance < 0 ? '-' : ''}${fmt(balance)}, Income: ${fmt(income)}, Expenses: ${fmt(expenses)}. Ask about your balance, savings rate, or budgets anytime.`;
  }

  return { reply, totals: { income, expenses, balance }, currency: 'EGP' };
}

let fallbackApiServer = null;

function startNodeFallbackApi() {
  if (fallbackApiServer) return;
  fallbackApiServer = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    if (req.url === '/api/health' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', backend: 'node-fallback', currency: 'EGP' }));
      return;
    }

    if (req.url === '/api/chatbot' && req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => (body += chunk));
      req.on('end', () => {
        try {
          const parsed = JSON.parse(body || '{}');
          const out = buildFallbackChatbotReply(parsed.message, parsed.totals);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(out));
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ detail: 'Invalid JSON payload' }));
        }
      });
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ detail: 'Not found' }));
  });

  fallbackApiServer.listen(apiPort, '0.0.0.0', () => {
    console.log(`Built-in Node fallback API running at http://127.0.0.1:${apiPort}`);
  });
}

let backendProc = null;

async function startBackend() {
  if (await isPortOpen(apiPort)) {
    console.log(`Backend already running at http://127.0.0.1:${apiPort}`);
    return;
  }

  const pythonCmd = findPythonCommand();
  if (!pythonCmd) {
    console.log('Python not found on this PC — starting built-in Node fallback API...');
    startNodeFallbackApi();
    return;
  }

  if (!hasFastApi(pythonCmd)) {
    console.log(
      'FastAPI not installed on this PC — starting built-in Node API immediately (optional: pip install -r backend/requirements.txt)'
    );
    startNodeFallbackApi();
    return;
  }

  backendProc = spawn(
    pythonCmd,
    ['-m', 'uvicorn', 'main:app', '--host', '0.0.0.0', '--port', String(apiPort)],
    {
      cwd: backendDir,
      stdio: 'inherit',
      windowsHide: true,
    }
  );

  backendProc.on('error', () => {
    startNodeFallbackApi();
  });

  backendProc.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`FastAPI backend exited with code ${code} — switching to built-in Node fallback API...`);
      startNodeFallbackApi();
    }
    backendProc = null;
  });

  console.log(`Starting FastAPI backend (${pythonCmd}) at http://127.0.0.1:${apiPort}...`);
}

function shutdown() {
  if (backendProc && !backendProc.killed) backendProc.kill();
  if (fallbackApiServer) fallbackApiServer.close();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(distDir, safePath === '/' || safePath === '\\' ? 'index.html' : safePath);

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(port, '0.0.0.0', () => {
  console.log(`SmartSpend frontend running at http://localhost:${port}`);
  startBackend();
});
