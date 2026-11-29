import test from "node:test";
import assert from "node:assert/strict";
import {mountPage, submit, trafficReply} from "./helper.mjs";

const off = {url: "", username: "", has_password: false, from_settings_page: false, enabled: false, entries: 0, error: null, error_code: null, updated: null};
const connected = {...off, url: "http://192.168.1.2:3000", username: "ha", has_password: true, enabled: true, entries: 842, updated: "2026-11-29T09:12:00+01:00"};

function server(initial, reply) {
  const state = {current: initial, reply};
  state.routes = (path, options = {}) => {
    if (path.startsWith("./api/settings/adguard")) {
      if (options.method !== "POST") return state.current;
      return state.reply ? state.reply(JSON.parse(options.body)) : state.current;
    }
    if (path.startsWith("./api/settings/hourly")) return {hourly_days: 0, min: 30, max: 3650, retention_days: 400, stored_days: 0, pending_days: 0};
    if (path.startsWith("./api/settings/budget")) return {limit_gb: 0, source: "modem", reset_day: 1, warn_percent: 80};
    if (path.startsWith("./api/budget")) return {enabled: false};
    if (path.startsWith("./api/settings")) return {retention_days: 400, configured: 400, from_settings_page: false, stored_days: 5, min: 30, max: 3650};
    if (path.startsWith("./api/traffic")) return trafficReply;
  };
  return state;
}

async function send(page, values) {
  if (values.url !== undefined) page.get("adguard-url").value = values.url;
  if (values.username !== undefined) page.get("adguard-username").value = values.username;
  if (values.password !== undefined) page.get("adguard-password").value = values.password;
  if (values.clear) page.get("adguard-clear").checked = true;
  await submit(page.window, page.get("adguard-form"));
}

test("uit: legt uit wat je moet doen en toont geen wachtwoordopties", async () => {
  const page = await mountPage("nl", server(off).routes);
  assert.equal(page.get("adguard-connection").textContent, "AdGuard Home staat uit. Vul een adres in om namen bij IP-adressen te tonen.");
  assert.equal(page.get("adguard-clear-row").hidden, true);
});

test("verbonden: toont het aantal namen en waar je ze ziet, en bewaart het wachtwoord niet in het veld", async () => {
  const page = await mountPage("nl", server(connected).routes);
  const text = page.get("adguard-connection").textContent;
  assert.match(text, /^Verbonden\. 842 adressen met een naam, laatst gelezen om \d{2}[:.]\d{2}\./);
  assert.match(text, /lijst met IP-adressen en in de bestemmingstabel/);
  assert.equal(page.get("adguard-password").value, "");
  assert.equal(page.get("adguard-password").placeholder, "(ongewijzigd)");
  assert.equal(page.get("adguard-clear-row").hidden, false);
  assert.equal(page.get("adguard-url").value, "http://192.168.1.2:3000");
});

test("fouten worden vertaald weergegeven", async () => {
  const cases = [["auth", "AdGuard Home accepteert de ingestelde inloggegevens niet."], ["unreachable", "AdGuard Home is niet bereikbaar."],
    ["http", "AdGuard Home gaf een foutmelding terug (HTTP 500)."], ["address", "Het adres moet er zo uitzien"]];
  for (const [code, expected] of cases) {
    const page = await mountPage("nl", server({...connected, error: code === "http" ? "AdGuard Home gaf HTTP 500." : "x", error_code: code}).routes);
    assert.ok(page.get("adguard-connection").textContent.startsWith("Niet verbonden: " + expected), code + ": " + page.get("adguard-connection").textContent);
  }
});

test("verbonden maar nog geen namen geeft een tip", async () => {
  const page = await mountPage("nl", server({...connected, entries: 0}).routes);
  assert.match(page.get("adguard-connection").textContent, /querylog in AdGuard Home aan staat/);
});

test("opslaan verstuurt de waarden met de beschermende header; het wachtwoord alleen als je iets invult of wist", async () => {
  const state = server(off, body => ({...connected, url: body.url, username: body.username}));
  const page = await mountPage("nl", state.routes);
  await send(page, {url: " http://192.168.1.2:3000 ", username: " ha ", password: "geheim"});
  assert.deepEqual(page.posts[0].body, {url: "http://192.168.1.2:3000", username: "ha", password: "geheim"});
  assert.equal(page.posts[0].headers["X-HA-Bandwidth-Settings"], "1");
  assert.equal(page.get("adguard-status").textContent, "Opgeslagen.");
  assert.match(page.get("adguard-connection").textContent, /^Verbonden\. 842 adressen/);
  assert.equal(page.get("adguard-password").value, "", "het veld wordt na het opslaan leeg gemaakt");
  await send(page, {});
  assert.ok(!("password" in page.posts[1].body), "ongewijzigd wachtwoord wordt niet meegestuurd");
  await send(page, {clear: true});
  assert.equal(page.posts[2].body.password, "");
});

test("een afgewezen invoer toont de vertaalde melding en laat de verbindingsstatus staan", async () => {
  const state = server(connected, () => null);
  const page = await mountPage("en", state.routes);
  const before = page.get("adguard-connection").textContent;
  const original = state.reply;
  state.reply = () => ({http: 400, body: {error: "adguard_url moet een adres zijn als http://192.168.1.2:3000, zonder pad of inloggegevens."}});
  await send(page, {url: "ftp://x"});
  assert.equal(page.get("adguard-status").textContent, "The address must look like this: http://192.168.1.2:3000, without a path or login details.");
  assert.equal(page.get("adguard-connection").textContent, before);
  assert.equal(page.get("adguard-save").disabled, false);
  state.reply = original;
});

test("een serverfout wordt gemeld", async () => {
  const state = server(connected, () => false);
  const page = await mountPage("nl", state.routes);
  await send(page, {url: "http://x"});
  assert.equal(page.get("adguard-status").textContent, "Opslaan is mislukt. Probeer het opnieuw.");
});

for (const [lang, title, button, ok] of [["en", "AdGuard Home", "Save and test", /^Connected\. 842 addresses with a name/],
                                         ["de", "AdGuard Home", "Speichern und testen", /^Verbunden\. 842 Adressen mit Namen/],
                                         ["es", "AdGuard Home", "Guardar y probar", /^Conectado\. 842 direcciones con nombre/]]) {
  test(`vertaling ${lang}`, async () => {
    const page = await mountPage(lang, server(connected).routes);
    assert.equal(page.get("adguard-title").textContent, title);
    assert.equal(page.get("adguard-save").textContent, button);
    assert.match(page.get("adguard-connection").textContent, ok);
    assert.ok(!/[{}]/.test(page.get("adguard-connection").textContent));
  });
}
