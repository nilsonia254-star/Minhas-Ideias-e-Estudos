// Faz o "Minhas Ideias e Estudos" abrir sem internet.
// - Arquivos do aplicativo: busca a versão nova com internet; sem internet usa a cópia guardada.
// - Leitor de PDF/EPUB e fonte: ficam guardados para ler livros sem internet.
// - Miniaturas dos vídeos: guardadas quando aparecem, para ver a lista sem internet.
// - Gemini e títulos do YouTube precisam de internet (não passam pelo cache).
const CACHE = 'ideias-v1';
const LIBS = [
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
  'https://cdn.jsdelivr.net/npm/epubjs@0.3.93/dist/epub.min.js'
];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png']).catch(() => {});
    for (const u of LIBS) { try { await c.add(new Request(u, { mode: 'cors' })); } catch (_) {} }
  }));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ideias-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
const guarda = (req, r) => { const copia = r.clone(); caches.open(CACHE).then(c => c.put(req, copia)); return r; };
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (/generativelanguage|youtube\.com\/oembed|noembed\.com/.test(url.href)) return;   // sempre online
  if (url.origin === self.location.origin) {                                            // o próprio aplicativo
    e.respondWith(fetch(req).then(r => guarda(req, r))
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
    return;
  }
  if (/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com|i\.ytimg\.com/.test(url.host)) {  // bibliotecas, fonte e miniaturas
    e.respondWith(caches.match(req).then(c => c || fetch(req).then(r => (r.ok || r.type === 'opaque') ? guarda(req, r) : r)
      .catch(() => c || Response.error())));
  }
});
