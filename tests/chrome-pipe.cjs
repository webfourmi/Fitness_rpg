"use strict";
// Pilotage des tests Chrome par le canal DevTools du processus local.
const { setTimeout: delay } = require("node:timers/promises");

async function until(check, label, timeout = 15_000) {
  const end = Date.now() + timeout;
  let error;
  while (Date.now() < end) {
    try {
      const result = await check();
      if (result) return result;
    } catch (caught) {
      error = caught;
    }
    await delay(100);
  }
  throw new Error(`${label}${error ? ` (${error.message})` : ""}`);
}

function connection(input, output) {
  const callbacks = new Map();
  let nextId = 0;
  let buffer = "";
  output.setEncoding("utf8");
  output.on("data", (chunk) => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf("\0")) >= 0) {
      const message = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      const callback = callbacks.get(message.id);
      if (!callback) continue;
      callbacks.delete(message.id);
      clearTimeout(callback.timeout);
      if (message.error) callback.reject(new Error(message.error.message));
      else callback.resolve(message.result);
    }
  });
  const disconnect = () => {
    for (const { timeout, reject } of callbacks.values()) {
      clearTimeout(timeout);
      reject(new Error("La connexion DevTools est fermée."));
    }
    callbacks.clear();
  };
  output.once("close", disconnect);
  input.on("error", disconnect);
  return {
    close: () => input.end(),
    send(method, params = {}, sessionId) {
      return new Promise((resolve, reject) => {
        const id = ++nextId;
        const timeout = setTimeout(() => {
          callbacks.delete(id);
          reject(new Error(`Délai dépassé pour ${method}`));
        }, 30_000);
        callbacks.set(id, { resolve, reject, timeout });
        input.write(JSON.stringify({ id, method, params, sessionId }) + "\0");
      });
    }
  };
}

async function attach(browser, targetId) {
  const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
  return { send: (method, params) => browser.send(method, params, sessionId) };
}

// La réponse à Browser.close précède la fin des écritures du profil.
// Laisser le processus sortir normalement avant de fermer le canal.
async function closeChrome(chrome,browser) {
  if (chrome.pid && chrome.exitCode===null && chrome.signalCode===null) {
    const exited = new Promise(resolve=>chrome.once("exit",resolve));
    const fallback = setTimeout(()=>chrome.kill(),8000);
    const forced = setTimeout(()=>chrome.kill("SIGKILL"),12000);
    try {
      void browser.send("Browser.close").catch(()=>{});
      await exited;
    } finally {
      clearTimeout(fallback);
      clearTimeout(forced);
    }
  }
  browser.close();
}

async function clearTestProfile(dir) {
  try {
    await require("node:fs/promises").rm(dir,{recursive:true,force:true,maxRetries:8,retryDelay:200});
  } catch (error) {
    if (!["EBUSY","ENOTEMPTY"].includes(error.code)) throw error;
    console.warn("Profil Chrome de test encore occupé dans le dossier temporaire.",error.code);
  }
}

module.exports = {until,connection,attach,closeChrome,clearTestProfile};
