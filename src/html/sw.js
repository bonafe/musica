// Offline: rede primeiro, cache como reserva. A lista de arquivos é o precache.json gerado
// (tools/gerar_precache.py). Registrado com ?v=<VERSAO_APP>, reinstala a cada release.
// Adaptado de ultima-agora/sw.js.
const PRECACHE = new URL("precache.json", self.location.href);
const PREFIXO = "violao-";
const NOME_DO_CACHE = `${PREFIXO}${new URL(self.location.href).searchParams.get("v")}`;
const ESPERA_REDE_MS = 4000;

self.addEventListener("install", evento => {
    evento.waitUntil((async () => {
        const lista = await (await fetch(PRECACHE, { cache: "reload" })).json();
        const cache = await caches.open(NOME_DO_CACHE);
        // tudo ou nada: um app guardado pela metade quebraria offline
        await Promise.all(lista.files.map(async arquivo => {
            const url = new URL(arquivo, PRECACHE);
            const resposta = await fetch(url, { cache: "reload" });
            if (!resposta.ok) throw new Error(`${resposta.status} ${url}`);
            await cache.put(url, resposta);
        }));
        await self.skipWaiting();
    })());
});

self.addEventListener("activate", evento => {
    evento.waitUntil((async () => {
        for (const nome of await caches.keys()) {
            if (nome.startsWith(PREFIXO) && nome !== NOME_DO_CACHE) await caches.delete(nome);
        }
        await self.clients.claim();
    })());
});

self.addEventListener("fetch", evento => {
    const pedido = evento.request;
    if (pedido.method !== "GET" || new URL(pedido.url).origin !== self.location.origin) return;

    evento.respondWith((async () => {
        const cache = await caches.open(NOME_DO_CACHE);
        try {
            // "no-cache" revalida com o servidor; o limite evita travar em rede ruim
            const resposta = await fetch(pedido, { cache: "no-cache", signal: AbortSignal.timeout(ESPERA_REDE_MS) });
            if (resposta.ok) return resposta;
            return (await cache.match(pedido, { ignoreSearch: true })) ?? resposta;
        } catch {
            return (await cache.match(pedido, { ignoreSearch: true })) ?? Response.error();
        }
    })());
});
