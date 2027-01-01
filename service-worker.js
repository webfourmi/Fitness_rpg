/* Fitness RPG — service worker V7.14.0 */

"use strict";

importScripts("./app-camp-manifest.js?v=7.14.0", "./app-camp-pack.js?v=7.14.0");
const campPack = self.FitnessRpgCampPack;
const APP_VERSION = "7.14.0";
const CACHE_PREFIX = "fitness-rpg-";
const STATIC_CACHE = `${CACHE_PREFIX}static-v${APP_VERSION}`;
const IMAGE_CACHE = `${CACHE_PREFIX}images-v1`;

const DRAGON_EXERCISES = [
  "knee_clap", "side_crunch", "cross_hinge", "diagonal_chop",
  "knee_pull", "double_knee", "cross_boxing", "wall_climber",
  "mermaid", "standing_abduction", "pallof_press", "suitcase_carry",
  "band_chop", "standard_bearer", "cross_thigh_press", "wall_plank",
  "wall_side_plank", "anti_rotation_step", "wall_open_book", "single_leg_hinge",
  "split_band_row", "diagonal_wall_press", "split_arm_reach",
];

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest?v=7.14.0",
  "./version.json",
  "./app-v5.css?v=7.14.0",
  "./app-sport.css?v=7.14.0",
  "./app-challenges.css?v=7.14.0",
  "./app-config.js?v=7.14.0",
  "./app-data.js?v=7.14.0",
  "./app-dragon-exercises.js?v=7.14.0",
  "./app-dragon-program.js?v=7.14.0",
  "./app-program-forge-exercises.js?v=7.14.0",
  "./app-program-forge.js?v=7.14.0",
  "./app-program-champion-arenes.js?v=7.14.0",
  "./app-phenix-exercises.js?v=7.14.0",
  "./app-program-phenix.js?v=7.14.0",
  "./app-rewards.js?v=7.14.0",
  "./app-state.js?v=7.14.0",
  "./app-camp-catalog.js?v=7.14.0",
  "./app-camp.js?v=7.14.0",
  "./app-camp-storage.js?v=7.14.0",
  "./app-camp-astral.js?v=7.14.0",
  "./app-camp-refuge.js?v=7.14.0",
  "./app-camp-forge.js?v=7.14.0",
  "./app-camp-shop.js?v=7.14.0",
  "./app-camp-wardrobe.js?v=7.14.0",
  "./app-camp-trophies.js?v=7.14.0",
  "./app-camp-views.js?v=7.14.0",
  "./app-progress.js?v=7.14.0",
  "./app-render.js?v=7.14.0",
  "./app-navigation.js?v=7.14.0",
  "./app-exercises.js?v=7.14.0",
  "./app-programs.js?v=7.14.0",
  "./app-media.js?v=7.14.0",
  "./app-backup.js?v=7.14.0",
  "./app-stats.js?v=7.14.0",
  "./app-exercise-adaptation.js?v=7.14.0",
  "./app-exercise-guide.js?v=7.14.0",
  "./app-goal-rules.js?v=7.14.0",
  "./app-sport.js?v=7.14.0",
  "./app-weight-planning.js?v=7.14.0",
  "./app-hero-planning.js?v=7.14.0",
  "./app-hero-dashboard.js?v=7.14.0",
  "./app-adaptive-coach.js?v=7.14.0",
  "./app-weight-dashboard.js?v=7.14.0",
  "./app-dragon-tools.js?v=7.14.0",
  "./app-personalization.js?v=7.14.0",
  "./app.js?v=7.14.0",
  "./app-camp-manifest.js?v=7.14.0",
  "./app-camp-pack.js?v=7.14.0",
  "./app-camp-offline.js?v=7.14.0",
  "./app-pwa.js?v=7.14.0",
  "./app-challenge-lessons.js?v=7.14.0",
  "./app-challenges.js?v=7.14.0",
  "./assets/pwa/icon.svg",
  "./assets/pwa/icon-192.png",
  "./assets/pwa/icon-512.png",
  "./assets/pwa/apple-touch-icon.png",
  "./assets/ecran/ecran_accueil.webp",
  "./assets/categories/default.webp",
  "./assets/exercices/homme_default.webp",
  "./assets/exercices/femme_default.webp",
  "./assets/exercices/phenix/phenix_treadmill_walk.webp",
  "./assets/exercices/phenix/phenix_bulgarian_squat.webp",
  "./assets/exercices/phenix/phenix_hip_thrust.webp",
  "./assets/exercices/phenix/phenix_incline_press.webp",
  "./assets/exercices/phenix/phenix_hanging_knee_raise.webp",
  "./assets/exercices/phenix/phenix_renegade_row.webp",
  "./assets/exercices/phenix/phenix_single_leg_rdl.webp",
  ...DRAGON_EXERCISES.flatMap((id) => ["homme", "femme"].map(
    (gender) => `./assets/exercices/dragon/${gender}_${id}_v3.webp`
  )),
  "./assets/coach/korvan/idle.jpg",
  "./assets/coach/xara/xara_idle.jpg",
  "./assets/coach/violette/violette_idle.jpg",
  "./assets/coach/elmin/elmin_idle.jpg",
  "./assets/coach/bazul/bazul_idle.jpg",
  "./assets/coach/satyne/satyne_idle.jpg",
  "./assets/guilde/salle.webp",
  "./assets/guilde/grimoire.webp",
  "./assets/guilde/arsenal.webp",
  "./assets/guilde/cormorant.woff",
  "./assets/joueur/joueur_niveau_01.webp",
  "./assets/joueuse/joueuse_niveau_01.webp"
];

// Garder les images historiques du Dragon sans rendre l’installation
// dépendante de la disponibilité de chacune d’elles.
const CAMP_STARTER = [
  "assets/camp/camp.webp", "assets/camp/atelier.webp", "assets/camp/victoire.webp",
  "assets/heros-campement/heros.webp", "assets/heros-campement/heroine.webp",
  "assets/equipements/dragon_scales_arm.webp", "assets/equipements/tenue-dragon.webp",
  ...["bronze","argent","or"].map(metal => `assets/badges/badge_dragon_${metal}.webp`),
  "assets/badges/badge_phenix.webp",
  ...[1,2,3,4].map(week => `assets/badges/badge_phenix_${week}.webp`)
];
const currentCaches = new Set([STATIC_CACHE, IMAGE_CACHE, campPack.cache]);

// Ce dessin local ne doit jamais être enregistré à la place du fichier absent.
function campFallback(key) {
  const sprite = /\/(refuge|equipements)\/|\/(collections-[ab]|astral|dragons)\.webp$/.test(key);
  const art = sprite ? "" : `<rect width="160" height="160" fill="#132443"/>
    <path d="M0 130L55 61L72 83L109 45L160 118V160H0Z" fill="#253b59"/>
    <path d="M80 34L88 68L118 80L88 91L80 126L72 91L42 80L72 68Z" fill="#ffe2a0"/>`;
  return new Response(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">${art}</svg>`,
    {headers:{"Content-Type":"image/svg+xml","Cache-Control":"no-store"}});
}

async function campImage(key) {
  try {
    const store = await caches.open(campPack.cache);
    return await campPack.read(store,key) || await campPack.download(store,key,undefined,false);
  } catch {
    return campFallback(key);
  }
}

function isCacheableResponse(response) {
  return Boolean(response && response.ok && response.type !== "opaque");
}

// Les scripts et styles privilégient le réseau : une fusion sur main reste
// visible même si un développeur oublie d'incrémenter le numéro de version.
// En l'absence de réseau, la dernière copie locale assure le mode hors ligne.
async function networkFirstAsset(request) {
  try {
    const response = await fetch(request, { cache: "no-cache" });

    if (response.status >= 500) throw new Error('Serveur temporairement indisponible');
    if (isCacheableResponse(response)) {
      const cache = await caches.open(STATIC_CACHE);
      await cache.put(request, response.clone());
    }

    return response;
  } catch {
    return (await caches.match(request)) || Response.error();
  }
}

async function staleWhileRevalidateImage(request, event) {
  const cache = await caches.open(IMAGE_CACHE);
  const cached = (await cache.match(request)) || (await caches.match(request));

  const networkResponse = fetch(request)
    .then(async (response) => {
      if (isCacheableResponse(response)) {
        await cache.put(request, response.clone());
      }

      return response;
    })
    .catch(() => null);

  if (cached) {
    event.waitUntil(networkResponse);
    return cached;
  }

  return (await networkResponse)
    || caches.match("./assets/categories/default.webp");
}

async function networkFirstNavigation(request) {
  try {
    const response = await fetch(request);

    if (response.status >= 500) throw new Error('Serveur temporairement indisponible');
    if (isCacheableResponse(response)) {
      const cache = await caches.open(STATIC_CACHE);
      await cache.put(request, response.clone());
    }

    return response;
  } catch {
    return (await caches.match(request))
      || (await caches.match("./index.html"))
      || (await caches.match("./"));
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(Promise.all([
    caches.open(STATIC_CACHE).then(cache => cache.addAll(CORE_ASSETS)),
    Promise.allSettled(CAMP_STARTER.map(campImage))
  ]));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => Promise.all(
        cacheNames
          .filter((cacheName) => (
            /^fitness-rpg-(static-v|camp-[a-f0-9]{20}$)/.test(cacheName)
            && !currentCaches.has(cacheName)
          ))
          .map((cacheName) => caches.delete(cacheName))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    void self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/service-worker.js")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (request.destination === "image") {
    const key = campPack.find(url.href);
    event.respondWith(key ? campImage(key) : staleWhileRevalidateImage(request, event));
    return;
  }

  if (
    request.destination === "script"
    || request.destination === "style"
    || request.destination === "font"
    || url.pathname.endsWith(".webmanifest")
  ) {
    event.respondWith(networkFirstAsset(request));
  }
});
