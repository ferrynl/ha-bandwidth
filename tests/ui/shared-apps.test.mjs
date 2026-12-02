import assert from "node:assert/strict";
import test from "node:test";
import {mountPage, trafficReply, type, wait} from "./helper.mjs";

test("the Apps filter finds HA-Bandwidth without inventing traffic counters", async () => {
  const {window, get} = await mountPage("nl", path => path.includes("/api/traffic") ? {
    ...trafficReply, status: {...trafficReply.status, shared: ["app_repo_ha_bandwidth", "homeassistant"]},
  } : undefined);
  window.document.querySelector('[data-kind="app"]').click();
  await wait();
  const search = get("ranking-panel").querySelector('input[type="search"]');
  type(window, search, "ha_bandwidth");
  const rows = [...get("rows").rows].filter(row => !row.hidden);
  assert.equal(rows.length, 1);
  assert.match(rows[0].cells[0].textContent, /HA-Bandwidth.*geen aparte tellers/);
  assert.equal(rows[0].cells[1].dataset.sortNumber, undefined);
  assert.equal(rows[0].querySelector("button"), null);
  window.close();
});
