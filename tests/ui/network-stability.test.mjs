import test from "node:test";
import assert from "node:assert/strict";
import {mountPage, submit, wait} from "./helper.mjs";

test("network stability shows the latest status, graphs and NextDNS results", async () => {
  const ping = {sent: 4, received: 3, loss_pct: 25, avg_ms: 5, max_ms: 8, p95_ms: 8, jitter_ms: 2,
    jitter_p95_ms: 2, max_loss_burst: 1, samples_ms: [2, 4, null, 8]};
  const lookup = {sent: 2, received: 2, avg_ms: 24, max_ms: 26};
  const ipv4 = {ipv4_primary: "45.90.28.101", ipv4_secondary: "45.90.30.101"};
  const current = {
    started_at: new Date().toISOString(), finished_at: new Date().toISOString(),
    sample_interval: 0.25,
    under_load: {
      download: {mbps: 45, targets: {router: {p95_ms: 20}}},
      upload: {mbps: 8, targets: {router: {p95_ms: 32}}},
    },
    targets: [{id: "router", address: "192.168.1.1", ping},
      {id: "quad9", address: "9.9.9.9", ping: {...ping, loss_pct: 0}, tcp: true}],
    dns: lookup, advice: ["lan_unstable"],
    nextdns: [{method: "doh", ...lookup, jitter_ms: 2, samples: [{elapsed_s: 0.15, ms: 25}, {elapsed_s: 0.5, ms: 27}]}, {method: "dot", ...lookup},
      {method: "ipv6_primary", ...lookup, received: 0}, {method: "ipv6_secondary", ...lookup, received: 0},
      ...Object.entries(ipv4).map(([method, address]) => ({method, address, ...lookup}))],
  };
  const historical = {
    ...current, started_at: new Date(Date.now() - 3600000).toISOString(),
    sample_interval: 1,
    targets: [{id: "router", ping: {...ping, samples_ms: undefined, loss_pct: 0}},
      {id: "google", address: "8.8.8.8", ping}],
    advice: ["stable"], nextdns: [],
  };
  let active = {mode: "quick"};
  const page = await mountPage("en", path => {
    if (path === "./api/network-stability") return {active, history: [current, historical], nextdns_profile: "ab12cd", nextdns_ipv4: ipv4};
    if (path === "./api/network-diagnostics") return {background: [{started_at: current.started_at,
      targets: {router: {p95_ms: 30, jitter_ms: 2, loss_pct: 10}}, advice: ["lan_unstable"],
      traffic: {rx_bps: 2000000, tx_bps: 6000000, kind: "openwrt", updated: current.started_at}}],
      openwrt_configured: true, wifi: {devices: [{mac: "aa:bb:cc:dd:ee:ff", name: "Phone", connection: "Wifi 5 GHz",
        port: "wlan0", ssid: "Mesh", radio: {signal: -61, noise: -95}, tx_retries: 9,
        changes: [{time: current.started_at, from: "wlan1", to: "wlan0"}]}]}};
    if (path === "./api/settings/nextdns") return {nextdns_profile: "012abc", nextdns_ipv4: ipv4};
  });
  const {window, get, posts} = page;
  window.document.querySelector('[data-kind="stability"]').click();
  await wait();
  assert.equal(get("stability-animation").hidden, false);
  assert.equal(get("stability-start").disabled, true);
  active = null;
  window.document.querySelector('[data-kind="stability"]').click();
  await wait();
  assert.equal(get("stability-animation").hidden, true);
  assert.equal(get("stability-start").disabled, false);
  assert.match(get("stability-load-rows").textContent, /20 ms \(\+12 ms\)/);
  assert.match(get("stability-background-ping").textContent, /Anomaly/);
  assert.match(get("stability-background-events").textContent, /6 Mbit\/s/);
  assert.match(get("stability-wifi-info").textContent, /-61 dBm/);
  assert.match(get("stability-wifi-changes").textContent, /wlan1 → wlan0/);
  assert.match(get("stability-overview").textContent, /Local networkNeeds attention/);
  assert.match(get("stability-advice").textContent, /switch port/);
  assert.equal(get("stability-latency-chart").querySelectorAll("circle").length, 8);
  assert.equal(get("stability-jitter-chart").querySelectorAll("circle").length, 3);
  assert.match(get("stability-jitter-chart").textContent, /0\.75 s/);
  assert.equal(get("stability-jitter-history").querySelectorAll("circle").length, 3);
  assert.match(get("stability-jitter-history-note").textContent, /0\.25 s/);
  assert.equal(get("stability-loss-chart").querySelectorAll("circle").length, 9);
  for (const id of ["stability-latency-chart", "stability-jitter-chart", "stability-jitter-history", "stability-loss-chart"]) {
    assert.match(get(id).textContent, /NextDNS DoH/);
    assert.doesNotMatch(get(id).textContent, /Google/);
    get(id).querySelector("svg").dispatchEvent(new window.MouseEvent("click", {bubbles: true}));
    assert.equal(get("stability-chart-dialog").open, true);
    assert.match(get("stability-chart-content").textContent, /NextDNS DoH/);
    if (id === "stability-latency-chart") {
      const line = [...get("stability-chart-content").querySelectorAll("button")]
        .find(button => button.textContent === "NextDNS DoH");
      assert.equal(line.getAttribute("aria-pressed"), "true");
      assert.match(get("stability-chart-content").querySelector(".stability-readout").textContent, /NextDNS DoH.*27 ms/);
      line.click();
      assert.equal(line.getAttribute("aria-pressed"), "false");
      assert.equal(get("stability-chart-content").querySelector('[data-stability-series="doh"]').style.display, "none");
      assert.doesNotMatch(get("stability-chart-content").querySelector(".stability-readout").textContent, /NextDNS DoH/);
    }
    get("stability-chart-close").click();
    assert.equal(get("stability-chart-dialog").open, false);
  }
  assert.equal(get("stability-nextdns-rows").children.length, 6);
  assert.match(get("stability-nextdns-rows").textContent, /45\.90\.28\.101/);
  assert.match(get("stability-nextdns-rows").textContent, /45\.90\.30\.101/);
  assert.equal(get("stability-ipv6-note").hidden, false);
  assert.equal(get("stability-nextdns").value, "ab12cd");

  const history = get("stability-history");
  history.selectedIndex = 1;
  history.dispatchEvent(new window.Event("change"));
  assert.match(get("stability-latency-chart").textContent, /Start a new test/);
  assert.match(get("stability-overview").textContent, /Local networkNeeds attention/);
  assert.equal(get("stability-nextdns-results").hidden, true);
  assert.doesNotMatch(get("stability-rows").textContent, /8\.8\.8\.8/);

  get("stability-nextdns").value = "012abc";
  await submit(window, get("stability-nextdns-form"));
  assert.deepEqual(posts.at(-1).body, {profile: "012abc", ipv4});
  assert.match(get("stability-nextdns-status").textContent, /Saved/);
});
