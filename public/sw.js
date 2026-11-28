// //evento que escucha al service worker, cuando se instala el service worker, se ejecuta la funcion que esta dentro del addEventListener, se cachea en el mismo evento, se abre la cache llamada static, y se agregan los archivos que se quieren cachear, en este caso el index.html, el css, el js y las imagenes, ademas de las fuentes de google y material design lite.
// self.addEventListener("install", function (event) {
//   console.log("[Service Worker] Installing Service Worker ...", event);
//   event.waitUntil(
//     caches.open("static").then(function (cache) {
//       console.log("[Service Worker] Precaching App Shell");
//       return cache.addAll([
//         //ES EL PRECAUCHEO, METE LAS RUTAS O PETICIONENS, TODAS ESAS RUTAS SON LAS LLAVES Y EL RESULTADO EL VALOR
//         "/",
//         "/index.html",
//         // "/src/js/feed.js",
//         "/src/js/app.js",
//         '/src/js/material.min.js',
//         "/src/css/app.css",
//         "/src/css/feed.css",
//         "/src/js/feed.js",
//         "/src/css/help.css",
  // "/src/images/main-image-lg2.png",
  // "/src/images/sf-boat.jpg",
//         "https://fonts.googleapis.com/css?family=Roboto:400,700",
//         "https://fonts.googleapis.com/icon?family=Material+Icons",
//         "https://cdnjs.cloudflare.com/ajax/libs/material-design-lite/1.3.0/material.indigo-pink.min.css",
//       ]);
//     }),
//   );
// });

// self.addEventListener("activate", function (event) {
//   console.log("[Service Worker] Activating Service Worker ....", event);
//   return self.clients.claim();
// });
// self.addEventListener("fetch", function (event) {
//   //cuando se hace una peticion a la aplicacion, se ejecuta la funcion que esta dentro del addEventListener, se responde con lo que se encuentra en la cache, si no se encuentra en la cache, se hace una peticion a la red, se manda la info si esta en la cache, si no se encuentra en la cache, se hace una peticion a la red, y se devuelve la respuesta de la red
//   event.respondWith(
//     caches.match(event.request).then(function (response) {
//       if (response) {
//         return response;
//       } else {
//         return fetch(event.request)
//           .then(function (res) {
//             return caches.open("dynamic").then(function (cache) {
//               cache.put(event.request.url, res.clone());
//               return res;
//             });
//           }) //;
//           .catch(function (err) {});
//       }
//     }),
//   );
// });
importScripts('/src/js/idb.js');
importScripts('/src/js/utility.js');

var CACHE_STATIC_NAME = "static-v11";
var CACHE_DYNAMIC_NAME = "dynamic-v6";
var STATIC_FILES = [
  "/",
  "/index.html",
  "/offline.html",
  "/src/js/app.js",
  "/src/js/feed.js",
  "/src/js/material.min.js",
  "/src/js/idb.js",
  "/src/js/utility.js",
  "/src/css/app.css",
  "/src/css/feed.css",
  "/src/images/main-image-lg.jpg",
  "https://fonts.googleapis.com/css?family=Roboto:400,700",
  "https://fonts.googleapis.com/icon?family=Material+Icons",
  "https://cdnjs.cloudflare.com/ajax/libs/material-design-lite/1.3.0/material.indigo-pink.min.css"
];

self.addEventListener("install", function (event) {
  console.log('(Service Worker) Installing Service Worker ...', event);
  event.waitUntil(
    caches.open(CACHE_STATIC_NAME)
      .then(function (cache) {
        console.log('[Service Worker] Precaching App Shell');
        // Se agrega archivo por archivo: si uno falla (404) no se cancela toda la instalación
        return Promise.all(STATIC_FILES.map(function (url) {
          return cache.add(url).catch(function (err) {
            console.warn('[Service Worker] No se pudo cachear', url, err);
          });
        }));
    })
  );
});

self.addEventListener("activate", function (event) {
  console.log('(Service Worker) Activating Service Worker ...', event);
  event.waitUntil(
    caches.keys().then(function (keyList) {
      return Promise.all(
        keyList.map(function (key) {
          if (key !== CACHE_STATIC_NAME && key !== CACHE_DYNAMIC_NAME) {
            console.log('[Service Worker] Removing old cache.', key);
            return caches.delete(key);
          }
        })
      );
    })
  );
  return self.clients.claim();
});

function isInArray(string, array){
  var cachePath;
  if (string.indexOf(self.origin) === 0) {
    cachePath = string.substring(self.origin.length);
  } else {
    cachePath = string;
  }
  return array.indexOf(cachePath) > -1;
}

self.addEventListener("fetch", function (event) {
  if (event.request.method !== 'GET') return; // POST/PUT etc. pasan directo a la red

  if (event.request.url.indexOf(SUPABASE_URL) > -1) {
    event.respondWith(
      fetch(event.request)
        .then(function (res) {
          var clonedRes = res.clone();
          clearAllData('posts')
            .then(function () {
              return clonedRes.json();
            })
            .then(function (data) {
              for (var key in data) {
                writeData('posts', data[key]);
              }
              var imgs = data.map(function (p) { return p.image; })
                .filter(function (u, i, a) { return u && a.indexOf(u) === i; });
              return caches.open(CACHE_DYNAMIC_NAME).then(function (cache) {
                return Promise.all(imgs.map(function (u) {
                  return fetch(u, { mode: 'no-cors' })
                    .then(function (r) { return cache.put(u, r); })
                    .catch(function () {});
                }));
              });
            });
          return res;
        })
    );
  }
  else if (isInArray(event.request.url, STATIC_FILES)) {
    event.respondWith(
      caches.match(event.request).then(function (r) {
        return r || fetch(event.request);
      })
    );
  } 
  else {
    event.respondWith(
      caches.match(event.request).then(function (response) {
        if (response) {
          return response;
        } else {
          return fetch(event.request)
            .then(function (res) {
              return caches.open(CACHE_DYNAMIC_NAME).then(function (cache) {
                cache.put(event.request.url, res.clone());
                return res;
              });
            })
            .catch(function (err) {
              return caches.open(CACHE_STATIC_NAME)
                .then(function (cache) {
                  var accept = event.request.headers.get('accept') || '';
                  if (accept.includes('text/html')) {
                    return cache.match('/offline.html');
                  }
                  return Response.error();
                });
            });
        }
      })
    );
  }
});

self.addEventListener('sync', function (event) {
  console.log('[Service Worker] Background syncing', event);
  if (event.tag === 'sync-new-posts') {
    console.log('[Service Worker] Syncing new Posts');
    event.waitUntil(
      readAllData('sync-posts').then(function (data) {
        return Promise.all(data.map(function (dt) {
          return fetch(SUPABASE_URL, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: SUPABASE_KEY,
              Authorization: 'Bearer ' + SUPABASE_KEY,
              Prefer: 'return=minimal'
            },
            body: JSON.stringify({
              title: dt.title,
              location: dt.location,
              image: SF_IMAGE
            })
          }).then(function (res) {
            console.log('Sent data', res);
            if (res.ok) {
              return deleteItemFromData('sync-posts', dt.id);
            }
          });
        }));
      })
    );
  }
});
