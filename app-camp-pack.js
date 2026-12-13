/* Même contrôle dans la page et dans le service worker. Seules les images
   répertoriées et vérifiées entrent dans le cache propre à ce manifeste. */
globalThis.FitnessRpgCampPack = (() => {
  "use strict";
  const {cache,files} = globalThis.FitnessRpgCampManifest;
  const paths = Object.keys(files);
  const bytes = paths.reduce((sum,key) => sum + files[key][0],0);
  const url = key => new URL(key,globalThis.location.href).href;
  const lookup = new Map(paths.map(key => [url(key),key]));

  async function valid(key,response) {
    if (!Object.hasOwn(files,key) || response?.status !== 200 ||
        !/^image\/webp\b/i.test(response.headers.get("Content-Type") || "")) return false;
    const data = await response.arrayBuffer();
    if (files[key][0] !== data.byteLength) return false;
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256",data));
    return files[key][1] === Array.from(digest,n => n.toString(16).padStart(2,"0")).join("");
  }

  async function read(store,key) {
    const saved = await store.match(url(key));
    return saved && await valid(key,saved.clone()) ? saved : null;
  }

  async function download(store,key,signal,required=true) {
    if (!Object.hasOwn(files,key)) throw new Error("Image inconnue");
    const response = await fetch(url(key),{cache:"no-store",signal});
    if (!await valid(key,response.clone())) throw new Error("Image incomplète");
    signal?.throwIfAborted();
    try { await store.put(url(key),response.clone()); }
    catch (error) { if (required) throw error; }
    return response;
  }

  return {cache,paths,bytes,find:address => lookup.get(address),valid,read,download};
})();
