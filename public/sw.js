// Service worker do ALP.pdv — serve só para receber notificações push.
// Propositalmente NÃO guarda cache nem intercepta páginas: as telas (inclusive as do QR da comanda)
// continuam sendo carregadas direto da internet, exatamente como antes.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  // No endereço antigo os avisos são desligados: a equipe reativa no endereço novo (senão o mesmo
  // aparelho receberia tudo duas vezes).
  if (self.location.hostname === "thiro-pedido.vercel.app") {
    event.waitUntil(self.registration.pushManager.getSubscription().then((inscricao) => inscricao?.unsubscribe()));
    return;
  }
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let dados = {};
  try {
    dados = event.data ? event.data.json() : {};
  } catch {
    dados = {};
  }
  const titulo = dados.titulo || "ALP.pdv";
  event.waitUntil(
    self.registration.showNotification(titulo, {
      body: dados.corpo || "",
      tag: dados.tag,
      icon: "/logo-simbolo.png",
      badge: "/logo-simbolo.png",
      data: { url: dados.url || "/" },
      renotify: Boolean(dados.tag),
      vibrate: [200, 100, 200],
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const destino = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((janelas) => {
      for (const janela of janelas) {
        if ("focus" in janela) {
          if (janela.url !== destino && "navigate" in janela) janela.navigate(destino);
          return janela.focus();
        }
      }
      return self.clients.openWindow(destino);
    })
  );
});
