/* 國中會考雙館互動網 Service Worker v3.0 — 專為 iPhone / iPad 主畫面 App 秒開加速設計 */
const CACHE_NAME = "cap-exam-v4-5";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./standard.html",
  "./elite.html",
  "./past_exams.html",
  "./past_exams_data/manifest.json",
  "./readers/cap_formula_math.html",
  "./readers/cap_formula_physchem.html",
  "./readers/cap_grammar_english.html",
  "./manifest.json",
  "./apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        CORE_ASSETS.map((url) =>
          cache.add(new Request(url, { cache: "reload" })).catch(() => {})
        )
      )
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 輕量化 PDF 手冊：讀過一次自動快取進本機，下次 0 秒秒開（背景仍會自動檢查更新）
  if (url.pathname.endsWith(".pdf")) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req).then((cached) => {
          const netFetch = fetch(req)
            .then((res) => {
              if (res && res.ok) cache.put(req, res.clone());
              return res;
            })
            .catch(() => cached);
          return cached || netFetch;
        })
      )
    );
    return;
  }

  // MP3 語音：快取優先（聽過一次就存本機，下次 0 秒秒播）
  if (url.pathname.includes("/audio/") && url.pathname.endsWith(".mp3")) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req).then((hit) => {
          if (hit) return hit;
          return fetch(req).then((res) => {
            if (res && res.ok) cache.put(req, res.clone());
            return res;
          });
        })
      )
    );
    return;
  }

  // HTML / JSON / Icon：Stale-While-Revalidate（iPhone 秒開本機快取＋背景自動更新最新版本！）
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(req, { ignoreSearch: true }).then((cached) => {
        const netFetch = fetch(req)
          .then((res) => {
            if (res && res.ok) cache.put(req, res.clone());
            return res;
          })
          .catch(() => cached);
        return cached || netFetch;
      })
    )
  );
});
