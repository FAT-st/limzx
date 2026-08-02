const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const QRCode = require('qrcode');
const { Server } = require('socket.io');
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
} = require('@whiskeysockets/baileys');
const pino = require('pino');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const AUTH_FOLDER = path.join(__dirname, 'auth_info');
const RULES_FILE = path.join(__dirname, 'data', 'autoReply.json');

let sock;
let connectionStatus = 'disconnected'; // disconnected | connecting | connected
let lastQR = null;
let messageLog = [];

function loadRules() {
  try {
    return JSON.parse(fs.readFileSync(RULES_FILE, 'utf-8'));
  } catch (e) {
    return [];
  }
}

function saveRules(rules) {
  fs.mkdirSync(path.dirname(RULES_FILE), { recursive: true });
  fs.writeFileSync(RULES_FILE, JSON.stringify(rules, null, 2));
}

function addLog(entry) {
  messageLog.unshift({ ...entry, time: new Date().toISOString() });
  if (messageLog.length > 100) messageLog.pop();
  io.emit('log', messageLog);
}

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_FOLDER);
  const { version } = await fetchLatestBaileysVersion();

  sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      lastQR = await QRCode.toDataURL(qr);
      connectionStatus = 'connecting';
      io.emit('status', { status: connectionStatus, qr: lastQR });
    }

    if (connection === 'open') {
      connectionStatus = 'connected';
      lastQR = null;
      io.emit('status', { status: connectionStatus, qr: null });
      console.log('WhatsApp tersambung');
    }

    if (connection === 'close') {
      connectionStatus = 'disconnected';
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      io.emit('status', { status: connectionStatus, qr: null });
      console.log('Koneksi terputus, reconnect:', shouldReconnect);
      if (shouldReconnect) startBot();
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;

    for (const msg of messages) {
      if (!msg.message || msg.key.fromMe) continue;

      const from = msg.key.remoteJid;
      const text =
        msg.message.conversation ||
        msg.message.extendedTextMessage?.text ||
        '';

      if (!text) continue;

      addLog({ from, text, direction: 'in' });

      const reply = getAutoReply(text);
      if (reply) {
        await sock.sendMessage(from, { text: reply });
        addLog({ from, text: reply, direction: 'out' });
      }
    }
  });
}

function getAutoReply(text) {
  const lower = text.toLowerCase().trim();
  const rules = loadRules();

  if (lower === '!help' || lower === '!menu') {
    const list = rules.map((r) => `- ${r.keyword}`).join('\n');
    return `Halo! Ketik salah satu kata kunci berikut untuk info otomatis:\n${list}\n\nAtau chat langsung, nanti dibalas manual ya.`;
  }

  if (lower === '!jam' || lower === '!waktu') {
    return `Sekarang jam ${new Date().toLocaleString('id-ID')}`;
  }

  for (const rule of rules) {
    if (lower.includes(rule.keyword.toLowerCase())) {
      return rule.response;
    }
  }

  return null;
}

// ---- API buat panel web ----
app.get('/api/status', (req, res) => {
  res.json({ status: connectionStatus, qr: lastQR });
});

app.get('/api/rules', (req, res) => {
  res.json(loadRules());
});

app.post('/api/rules', (req, res) => {
  const rules = req.body;
  if (!Array.isArray(rules)) return res.status(400).json({ error: 'Format salah' });
  saveRules(rules);
  res.json({ ok: true });
});

app.get('/api/logs', (req, res) => {
  res.json(messageLog);
});

app.post('/api/logout', async (req, res) => {
  try {
    if (sock) {
      try { await sock.logout(); } catch (e) {}
    }
    fs.rmSync(AUTH_FOLDER, { recursive: true, force: true });
    connectionStatus = 'disconnected';
    res.json({ ok: true });
    startBot();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

io.on('connection', (socket) => {
  socket.emit('status', { status: connectionStatus, qr: lastQR });
  socket.emit('log', messageLog);
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Panel jalan di http://localhost:${PORT}`);
  startBot();
});
