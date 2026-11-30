import test from "node:test";
import assert from "node:assert/strict";
import {mountPage, submit, wait} from "./helper.mjs";

test("network stability shows the latest status, graphs and NextDNS results", async () => {
  const ping = {sent: 3, received: 2, loss_pct: 33.3, avg_ms: 5, max_ms: 8, jitter_ms: null, samples_ms: [2, null, 8]};
  const lookup = {sent: 2, received: 2, avg_ms: 24, max_ms: 26};
  const ipv4 = {ipv4_primary: "45.90.28.101", ipv4_secondary: "45.90.30.101"};
  const current = {
    started_at: new Date().toISOString(), finished_at: new Date().toISOString(),
    targets: [{id: "router", address: "192.168.1.1", ping},
      {id: "quad9", address: "9.9.9.9", ping: {...ping, loss_pct: 0}, tcp: true}],
    dns: lookup, advice: ["lan_unstable"],
    nextdns: [{method: "doh", ...lookup}, {method: "dot", ...lookup},
      {method: "ipv6_primary", ...lookup, received: 0}, {method: "ipv6_secondary", ...lookup, received: 0},
      ...Object.entries(ipv4).map(([method, address]) => ({method, address, ...lookup}))],
  };
  const historical = {
    ...current, started_at: new Date(Date.now() - 3600000).toISOString(),
    targets: [{id: "router", ping: {...ping, samples_ms: undefined, loss_pct: 0}}],
    advice: ["stable"], nextdns: [],
  };
  let active = {mode: "quick"};
  const page = await mountPage("en", path => {
    if (path === "./api/network-stability") return {active, history: [current, historical], nextdns_profile: "ab12cd", nextdns_ipv4: ipv4};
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
  assert.match(get("stability-overview").textContent, /Local networkNeeds attention/);
  assert.match(get("stability-advice").textContent, /switch port/);
  assert.equal(get("stability-latency-chart").querySelectorAll("circle").length, 4);
  assert.equal(get("stability-loss-chart").querySelectorAll("circle").length, 3);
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

  get("stability-nextdns").value = "012abc";
  await submit(window, get("stability-nextdns-form"));
  assert.deepEqual(posts.at(-1).body, {profile: "012abc", ipv4});
  assert.match(get("stability-nextdns-status").textContent, /Saved/);
});
