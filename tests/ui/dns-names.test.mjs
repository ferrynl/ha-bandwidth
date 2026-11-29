import test from "node:test";
import assert from "node:assert/strict";
import {mountPage, wait, trafficReply} from "./helper.mjs";

const reply = {
  ...trafficReply, status: {...trafficReply.status, peers_enabled: true, app_destinations_enabled: true},
  rows: [{source: "93.184.216.34", label: "93.184.216.34", rx: 1000, tx: 500, lookup_ip: "93.184.216.34", dns_name: "video.example.net"},
         {source: "203.0.113.5", label: "203.0.113.5", rx: 10, tx: 5, lookup_ip: "203.0.113.5", dns_name: ""}],
  destinations: [{ip: "93.184.216.34", protocol: "TCP", port: 443, domain: "video.example.net", evidence: "AdGuard Home", scope: "Publiek IP",
                  lookup_ip: "93.184.216.34", rx: 1000, tx: 500},
                 {ip: "198.51.100.50", protocol: "TCP", port: 443, domain: "eigen.example", evidence: "TLS", scope: "Publiek IP",
                  lookup_ip: "198.51.100.50", rx: 10, tx: 10}],
  dns_names: {enabled: true, entries: 2, error: null},
};

function routes(path) {
  if (path.startsWith("./api/traffic")) return reply;
  if (path.startsWith("./api/budget")) return {enabled: false};
  if (path.startsWith("./api/settings")) return {};
}

test("de bestemmingstabel toont de naam met de bron en legt de herkomst uit", async () => {
  const page = await mountPage("nl", routes);
  const text = page.get("destination-rows").textContent;
  assert.match(text, /video\.example\.net \(AdGuard Home\)/);
  assert.match(text, /eigen\.example \(TLS\)/);
  assert.match(page.get("destinations-note").textContent, /DNS-log.*recentste/);
});

test("de IP-lijst toont de DNS-naam alleen als die er is", async () => {
  const page = await mountPage("nl", routes);
  page.window.document.querySelector('button[data-kind="peer"]').click();
  await wait(150);
  const rows = [...page.get("rows").querySelectorAll("tr")];
  assert.equal(rows.length, 2);
  assert.match(rows[0].textContent, /video\.example\.net/);
  assert.doesNotMatch(rows[1].textContent, /example/);
  assert.equal(rows[0].querySelector('[title="Naam uit het DNS-log van AdGuard Home"]')?.textContent, "video.example.net");
});

for (const [lang, title, note] of [["en", "Name from the AdGuard Home DNS log", /most recent is shown/],
                                   ["de", "Name aus dem DNS-Protokoll von AdGuard Home", /neueste wird angezeigt/],
                                   ["es", "Nombre del registro DNS de AdGuard Home", /el más reciente/]]) {
  test(`vertaling ${lang}`, async () => {
    const page = await mountPage(lang, routes);
    assert.match(page.get("destinations-note").textContent, note);
    page.window.document.querySelector('button[data-kind="peer"]').click();
    await wait(150);
    assert.ok(page.get("rows").querySelector(`[title="${title}"]`));
  });
}
