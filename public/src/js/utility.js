// Constantes compartidas (las usan la página y el Service Worker via importScripts)
var SUPABASE_URL = 'https://zdzghfnqvnoynqhticwa.supabase.co/rest/v1/post';
var SUPABASE_KEY = 'sb_publishable_QRanZ0DCvuE26x3Y1zyDhw_lus7fLA4';
var SF_IMAGE = 'https://zdzghfnqvnoynqhticwa.supabase.co/storage/v1/object/public/imagenes/sf-boat2.jpg';

var dbPromise = idb.open('post-store', 1, function(db) {
    if (!db.objectStoreNames.contains('posts')) {
        db.createObjectStore('posts', { keyPath: 'id' });
    }
    if (!db.objectStoreNames.contains('sync-posts')) {
        db.createObjectStore('sync-posts', { keyPath: 'id' });
    }
});

function writeData(st, data) {
    return dbPromise
        .then(function(db) {
            var tx = db.transaction(st, 'readwrite');
            var store = tx.objectStore(st);
            store.put(data);
            return tx.complete;
        });
}
function readAllData(st) {
    return dbPromise
        .then(function(db) {
            var tx = db.transaction(st, 'readonly');
            var store = tx.objectStore(st);
            return store.getAll();
        });
}
function clearAllData(st) {
    return dbPromise
        .then(function(db) {
            var tx = db.transaction(st, 'readwrite');
            var store = tx.objectStore(st);
            store.clear();
            return tx.complete;
        });
}

function deleteItemFromData(st, id) {
    return dbPromise
        .then(function(db) {
            var tx = db.transaction(st, 'readwrite');
            var store = tx.objectStore(st);
            store.delete(id);
            return tx.complete;
        })
        .then(function() {
            console.log('Item deleted!');
        });
}

