import assert from "node:assert/strict";
import test from "node:test";
import {mountPage, trafficReply, wait} from "./helper.mjs";

test("router health shows diagnostics, charts, missing data and period selection", async () => {
  const now = Math.floor(Date.now() / 1000);
  const calls = [];
  const {window, get} = await mountPage("nl", path => {
    if (path.includes("/api/traffic")) return trafficReply;
    if (!path.includes("/api/router-health")) return;
    calls.push(path);
    if (path.endsWith("hours=6")) return {configured: true, samples: []};
    return {configured: true, samples: [
      {timestamp: now - 120, reachable: true, uptime: 600, cpu_pct: 25, storage_available_bytes: 78 * 1048576},
      {timestamp: now - 60, reachable: false},
      {timestamp: now, reachable: true, cpu_pct: 96, memory_pct: 85, wifi_clients: 23, wifi_weak: 3,
        wifi_signal_count: 21, conntrack_count: 1580, conntrack_max: 2000, conntrack_pct: 79,
        nlbwmon_running: true, board: {model: "Redmi AX6S"}, database_directory: "/etc/nlbwmon-data",
        storage_pct: 4, storage_available_bytes: 76 * 1048576, storage_total_bytes: 80 * 1048576,
        storage_used_bytes: 3 * 1048576, memory: {available: 32 * 1048576},
        log_events: {memory: 1}, log_gap: true, connectivity: {
          dns: true, dns_ms: 12.5, router_ping: true, router_ping_ms: 2,
          internet_tcp: true, internet_tcp_ms: 8, internet_target: "quad9",
        },
        conntrack_changes: {drop: 2}, wifi_groups: [{name: "radio0", band: "2g", clients: 4, weak: 1, signals: 4, moves: 0}],
        database_bytes: 8291, periods: ["2026-12-01"], load: [1.01]},
    ]};
  });

  window.document.querySelector('[data-kind="health"]').click();
  await wait();
  assert.equal(get("health-panel").hidden, false);
  assert.equal(get("measurement-panel").hidden, true);
  assert.match(get("health-overview").querySelector(".health-danger").textContent, /96%/);
  assert.match(get("health-events").textContent, /OpenWrt-uitlezing mislukt/);
  assert.match(get("health-diagnostics").textContent, /Redmi AX6S.*\/etc\/nlbwmon-data/);
  assert.ok(get("health-resources").querySelector("svg"));
  assert.match(get("health-overview").textContent, /76 MiB vrij van 80 MiB/);
  assert.match(get("health-storage-change").textContent, /-2 MiB vrije ruimte over 2 min/);
  assert.ok(get("health-storage").querySelector("svg"));
  assert.ok(get("health-memory").querySelector("svg"));
  assert.ok(get("health-latency").querySelector('[data-stability-series="internet_tcp_ms"]'));
  const overview = get("health-overview").textContent;
  assert.match(overview, /Routerping2 ms/);
  assert.match(overview, /Internet \(TCP 443\)8 msQuad9/);
  assert.match(overview, /Systeem-DNS12,5 ms/);
  assert.ok(get("health-conntrack").querySelector("svg"));
  assert.match(get("health-events").textContent, /Geheugentekort.*Mogelijk gat/);
  assert.match(get("health-wifi-groups").textContent, /radio0.*2,4 GHz/);
  assert.ok(get("health-database").querySelector("svg"));
  window.document.querySelector('[data-expand-chart="health-resources"]').click();
  assert.equal(get("stability-chart-dialog").open, true);
  assert.ok(get("stability-chart-content").querySelector("input[type=range]"));
  get("stability-chart-close").click();

  get("health-hours").value = "6";
  get("health-hours").dispatchEvent(new window.Event("change"));
  await wait();
  assert.equal(get("health-results").hidden, true);
  assert.match(get("health-status").textContent, /geen metingen/i);
  assert.deepEqual(calls, ["./api/router-health?hours=24", "./api/router-health?hours=6"]);
  get("dashboard-link").click();
  await wait();
  assert.equal(get("health-panel").hidden, true);
  assert.equal(get("measurement-panel").hidden, false);
  assert.equal(get("dashboard-link").getAttribute("aria-pressed"), "true");
  assert.equal(window.document.querySelectorAll('[data-kind="host"]').length, 1);
  window.close();
});

test("Gezondheid switches between router and modem and plots signed radio values", async () => {
  const now = Math.floor(Date.now() / 1000);
  const wan = {id: "zyxel/1", name: "Cellular WAN 1", rx: 1000000, tx: 300000, ErrorsSent: 0};
  const radio = {status: "Up", rsrp: -88, rsrq: -11, sinr: 12, technology: "NR-NSA"};
  const {window, get} = await mountPage("nl", path => {
    if (path.includes("/api/traffic")) return trafficReply;
    if (path.includes("/api/router-health")) return {configured: true, samples: [{timestamp: now}]};
    if (path.includes("/api/modem-health")) return {configured: true, samples: [
      {timestamp: now - 60, mode: "zyxel", wan: [wan], radio},
      {timestamp: now, mode: "zyxel", wan: [{...wan, rx: 2000000}], radio},
    ]};
  });
  window.document.querySelector('[data-kind="health"]').click();
  await wait();
  assert.equal(get("health-results").hidden, false);
  get("health-device").value = "modem";
  get("health-device").dispatchEvent(new window.Event("change"));
  await wait();
  assert.equal(get("health-results").hidden, true);
  assert.equal(get("modem-health-results").hidden, false);
  assert.match(get("modem-health-overview").textContent, /NR-NSA.*-88 dBm/);
  assert.match(get("modem-health-wan").textContent, /Cellular WAN 1.*2 MB/);
  assert.ok(get("health-modem-strength").querySelector('[data-stability-series="modem_rsrp"]'));
  assert.ok(get("health-modem-traffic").querySelector("svg"));
  get("health-device").value = "router";
  get("health-device").dispatchEvent(new window.Event("change"));
  await wait();
  assert.equal(get("modem-health-results").hidden, true);
  assert.equal(get("health-results").hidden, false);
  window.close();
});
