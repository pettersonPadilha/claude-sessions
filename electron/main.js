"use strict";

const { app, BrowserWindow, ipcMain, shell } = require("electron");
const { fork } = require("node:child_process");
const net = require("node:net");
const path = require("node:path");

const isDev = !app.isPackaged;
const DEV_URL = "http://127.0.0.1:3000";
const SERVER_BOOT_TIMEOUT_MS = 30_000;

let serverProcess = null;
let appUrl = DEV_URL;

/**
 * Porta efemera do SO: evita colidir com outro Next rodando na maquina.
 * CLAUDE_SESSIONS_PORT forca uma porta fixa (util para depurar o pacote).
 */
function findFreePort() {
  const forced = Number(process.env.CLAUDE_SESSIONS_PORT);
  if (Number.isInteger(forced) && forced > 0) return Promise.resolve(forced);

  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.unref();
    probe.on("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

function waitForServer(port) {
  const deadline = Date.now() + SERVER_BOOT_TIMEOUT_MS;

  return new Promise((resolve, reject) => {
    const attempt = () => {
      const socket = net.connect(port, "127.0.0.1");
      socket.on("connect", () => {
        socket.end();
        resolve();
      });
      socket.on("error", () => {
        socket.destroy();
        if (Date.now() > deadline) {
          reject(new Error("Servidor Next nao subiu a tempo"));
          return;
        }
        setTimeout(attempt, 150);
      });
    };
    attempt();
  });
}

/**
 * O standalone fica em extraResources (fora do asar) porque o Next precisa
 * escrever cache em disco e ler .next/static como arquivo real.
 */
async function startServer() {
  const port = await findFreePort();
  const serverDir = path.join(process.resourcesPath, "app-server");

  serverProcess = fork(path.join(serverDir, "server.js"), [], {
    cwd: serverDir,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      NODE_ENV: "production",
      HOSTNAME: "127.0.0.1",
      PORT: String(port),
    },
    stdio: ["ignore", "inherit", "inherit", "ipc"],
  });

  serverProcess.on("exit", (code) => {
    if (code !== 0 && !app.isQuitting) {
      console.error(`[server] encerrou com codigo ${code}`);
    }
  });

  await waitForServer(port);
  return `http://127.0.0.1:${port}`;
}

function createWindow(url) {
  const window = new BrowserWindow({
    width: 1100,
    height: 800,
    minWidth: 640,
    minHeight: 480,
    // Sem moldura do sistema: a barra de titulo e desenhada pela propria pagina
    // (components/title-bar.tsx), no estilo do Fulgor.
    frame: false,
    backgroundColor: "#0d0b12",
    title: "Sessoes do Claude",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Link externo abre no navegador, nunca dentro da janela do app.
  window.webContents.setWindowOpenHandler(({ url: target }) => {
    void shell.openExternal(target);
    return { action: "deny" };
  });

  const notifyMaximize = () =>
    window.webContents.send("window:maximize-changed", window.isMaximized());
  window.on("maximize", notifyMaximize);
  window.on("unmaximize", notifyMaximize);

  void window.loadURL(url);
  return window;
}

function registerWindowControls() {
  // Resolver pelo sender, e nao por getFocusedWindow(): no Linux a janela pode
  // nao constar como focada no instante do IPC e o comando virava no-op.
  const sender = (event) => BrowserWindow.fromWebContents(event.sender);

  ipcMain.on("window:minimize", (event) => sender(event)?.minimize());
  ipcMain.on("window:close", (event) => sender(event)?.close());
  ipcMain.on("window:toggle-maximize", (event) => {
    const window = sender(event);
    if (!window) return;
    if (window.isMaximized()) window.unmaximize();
    else window.maximize();
  });
}

app.whenReady().then(async () => {
  registerWindowControls();

  try {
    appUrl = isDev ? DEV_URL : await startServer();
    createWindow(appUrl);
  } catch (error) {
    console.error("[app] falha ao iniciar", error);
    app.quit();
    return;
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow(appUrl);
    }
  });
});

app.on("before-quit", () => {
  app.isQuitting = true;
  serverProcess?.kill();
});

app.on("window-all-closed", () => {
  app.quit();
});
