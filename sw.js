/* अभ्यास केंद्र — ऑफ़लाइन सहायता: पेज और प्रश्न-बैंक कैश करता है */
var CACHE = "abhyaas-kendra-v6";
var CORE = ["../index.html", "./arts-database.json", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(CORE.map(function (u) {
        return c.add(u).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = req.url || "";
  var isBank = url.indexOf("arts-database.json") >= 0;
  if (isBank) {
    /* प्रश्न-बैंक: पहले नेटवर्क (ताज़ा प्रश्न), न मिले तो कैश */
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () { return caches.match(req); })
    );
    return;
  }
  if (url.indexOf("gstatic.com") >= 0 || url.indexOf("googleapis.com") >= 0 || url.indexOf("firestore") >= 0) return;
  /* बाकी सब: पहले कैश, साथ में नेटवर्क से ताज़ा */
  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
