# HA-Bandwidth

Home Assistant OS-app voor upload, download en de grootste verbruikers per dag, week, maand en jaar.

## Installatie via GitHub

1. Open **Instellingen → Apps → App store → ⋮ → Repositories**.
2. Voeg `https://github.com/ferrynl/ha-apps` toe.
3. Installeer **HA-Bandwidth**. Zet bij de app **Beveiligde modus** uit om Docker-statistieken te lezen. Start de app en open de webinterface. Schakel eventueel **Weergeven in zijbalk** in.
4. Controleer bovenaan het dashboard of de gemeten interface de gewenste aansluiting is. Zet onder **Configuratie** zo nodig `interface` op de exacte interfacenaam. De standaardtijdzone is `Europe/Amsterdam`.

## Filteren, sorteren en IPinfo

Gebruik de zoekbalk boven een verkeerstabel en klik op een kolomkop om te sorteren. Dit werkt op de weergegeven regels en laat de grafiek en periodetotalen intact.

Vul bij **HA-Bandwidth → Configuratie** je IPinfo Lite-token in bij `ipinfo_token`, sla op en herstart de app. Klik naast een publiek IP-adres op **IPinfo** om het ASN, de netwerkorganisatie en het organisatiedomein op te zoeken. Alleen een aangeklikt publiek adres wordt naar IPinfo gestuurd. Gevonden gegevens worden in `/data/bandwidth.sqlite3` opgeslagen en in de IP- en bestemmingstabellen getoond, ook na herstart. De SQLite-back-up bevat ook deze gegevens. Het organisatiedomein komt van IPinfo en kan verschillen van het TLS- of DNS-domein dat in het verkeer is waargenomen. [IPinfo Lite](https://ipinfo.io/developers/lite-api)

## Lokale IP-adressen herkennen

Met de bestaande OpenWrt-verbinding toont HA-Bandwidth bij bekende IP-adressen de apparaatnaam en het MAC-adres uit `luci-rpc.getHostHints`. Dit werkt in **Server**, **Apps** en **IP-adressen**. Het routeraccount moet de methode mogen lezen. De namen worden gekoppeld op basis van de huidige routerlijst en kunnen afwijken voor oudere metingen als een adres intussen opnieuw is toegewezen. Een adres dat OpenWrt aan meer dan één MAC-adres koppelt, krijgt geen apparaatnaam.

## OpenWrt vergelijken

Vul op het tabblad **Configuratie** van HA-Bandwidth het LAN-adres van je OpenWrt-router in bij `openwrt_url` (bijvoorbeeld `http://192.168.1.1`). Vul de gebruikersnaam en het wachtwoord van de router in bij `openwrt_username` en `openwrt_password`. Laat `openwrt_interface` op `wan` staan als dat de naam van je WAN-interface is. Sla op, herstart de app en open **OpenWrt vergelijken**.

De router moet vanuit Home Assistant bereikbaar zijn op de HTTP(S)-interface voor ubus. Op een standaardinstallatie met uhttpd wordt `/ubus` geleverd door `uhttpd-mod-ubus`. De app gebruikt `session.login`, `network.interface.wan status` (met jouw interfacenaam) en `network.device status`. Een rpcd-account met leesrechten voor die twee statusmethoden volstaat. HTTPS vereist een certificaat dat de app vertrouwt. [OpenWrt ubus-documentatie](https://openwrt.org/docs/techref/ubus)

OpenWrt WAN telt verkeer over de gekozen WAN-interface van alle aangesloten apparaten samen. Verkeer tussen lokale apparaten gaat normaal niet via WAN. De HA-server meet zijn eigen interface inclusief lokaal verkeer. De grafiek toont beide bronnen met dezelfde tijdindeling en schaal. De eerste uitlezing legt de beginstand vast. Ook na een tellerreset of wisseling van interface wordt eerst een nieuwe beginstand vastgelegd.

Eerder ingestelde cumulatieve Home Assistant-sensoren blijven bruikbaar als `openwrt_url` leeg is. Die historie wordt apart bewaard van de rechtstreekse OpenWrt-metingen.

## Netwerkdiagram

Op **Apparaten** verbindt het diagram internet, OpenWrt en de apparaten die de router kent of waarvoor in de gekozen periode verkeer is gemeten. Wifi-clients die OpenWrt rechtstreeks ziet, worden per SSID gegroepeerd. Bij andere apparaten geeft de lijn alleen de logische route via OpenWrt weer. Het diagram kan de fysieke poort of route via een losse switch, mesh-node of accesspoint niet afleiden. Zoek in de apparatenwolk op naam, IP of MAC. Klik op een apparaat voor de details en kies daarna **Toon verkeersgrafiek** als er metingen zijn.

## Netwerkstabiliteit

**Latentie onder belasting** vergelijkt P95-ping in rust, tijdens download en tijdens upload. De handmatige test verstuurt maximaal 32 MiB en haalt maximaal 64 MiB op bij Cloudflare. De tabel toont P95 tijdens de daadwerkelijk gemeten overdracht en hoeveel sneller of trager die was dan in rust. Bij te weinig antwoorden blijft de waarde leeg.

**Netwerkgeschiedenis** bewaart om de vijf minuten een korte meting, ook als het dashboard gesloten is. De app bewaart maximaal 24 uur aan ping, jitter, pakketverlies en beschikbaar verkeer uit OpenWrt, het modem of de host. **Wifi- en mesh-diagnose** toont de apparaten en aansluitingswisselingen die de gekoppelde OpenWrt-router waarneemt. Signaal, ruis en zendstatistieken hangen af van de OpenWrt-driver. De lijst van aansluitingswisselingen begint opnieuw na herstart van de app.

Open een grafiek met **Vergroten**. Zet reeksen aan en uit met de knoppen in de legenda en gebruik de muis of schuifregelaar om tijd en waarde af te lezen.

Kies **Jittertest** om gedurende ongeveer twee minuten vier pings per seconde naar de router en beide internetdoelen te sturen. De app berekent jitter als de absolute verandering in pingtijd tussen twee opeenvolgende antwoorden. Bij gemiste pings blijft er een gat in de grafiek. De historiegrafiek vergelijkt alleen testen met hetzelfde meetinterval. In de tabel staan ook P95 van ping en jitter en de langste reeks gemiste pings.

Open **Netwerkstabiliteit** in het dashboard. Zolang dit tabblad zichtbaar is, vernieuwt de app metingen ouder dan vijf minuten. Je kunt ook zelf een snelle test of een uitgebreide meting van ongeveer één minuut starten. De test meet vanaf Home Assistant naar het LAN-adres van OpenWrt of de IPv4-standaardgateway en naar Cloudflare en Quad9. De grafieken tonen ping per seconde tijdens de test en pakketverlies voor bewaarde testmomenten. In de tabel staan ook de gemiddelde vertraging, piek, jitter en een TCP-controle op poort 443.

Gebruik **NextDNS instellen** om je profiel-ID op te slaan. De app test je profiel rechtstreeks via DNS-over-HTTPS, DNS-over-TLS en de twee profielspecifieke IPv6-adressen. Vul ook de IPv4-adressen van NextDNS in om gewone DNS via UDP-poort 53 per adres te testen. De test van de actieve resolver van Home Assistant gebruikt dezelfde domeinnamen en verschijnt apart, zodat je de routes kunt vergelijken. Een mislukte IPv6-test kan betekenen dat de Home Assistant-host geen IPv6-route heeft.

Bij verlies of vertraging geeft het dashboard advies over de verbinding naar de router, WAN of DNS. Pak bij een terugkerende storing de uitgebreide test erbij terwijl het probleem speelt en vergelijk met een eerder meetmoment. De laatste 30 testrondes worden bewaard in de appgegevens, ook na een herstart.

## Gezondheid

Open **Gezondheid** in het dashboard en kies rechtsboven **OpenWrt** of **Modem**.
Op mobiel staat het tabblad onder **Meer**. Bij directe Zyxel-uitlezing toont Modem de
WAN-tellers per interface, beschikbare pakketfouten en verworpen pakketten, plus
mobiele status, band, signaalsterkte en signaalkwaliteit wanneer de firmware die gegevens
levert. De weergave bevat grafieken voor het signaal en de verkeerssnelheid per WAN.
Een modem dat via Home Assistant-sensoren is gekoppeld toont de ingestelde WAN-tellers
en hun verkeersgeschiedenis.

De app meet ongeveer elke minuut en bewaart de metingen maximaal 90 dagen. De grafieken tonen
6 uur, 24 uur of 7 dagen. Vergelijk CPU, geheugen en conntrack met het aantal zichtbare wifi- en
mesh-apparaten rond een waarschuwing, herstart of meetgat. Bij een onbeantwoorde uitlezing
blijft er een gat in de grafiek. De **storingstijdlijn** herkent meldingen van onder meer wifi,
mesh, WAN, kernel, conntrack en nlbwmon. De app leest per meetronde maximaal 50 regels,
ontdubbelt overlappende regels en bewaart tijdstip van uitlezen, categorie en aantal.
Bij een vol venster zonder overlap toont de app een mogelijk loggat.

Onder **Wifi-stabiliteit per apparaat** kies je 24 uur, 7 dagen of 30 dagen. De app koppelt
OpenWrt-meldingen aan apparaatnamen via het MAC-adres en groepeert herhaalde meldingen van
hetzelfde apparaat op dezelfde interface binnen 30 seconden. Een nieuwe associatie sluit de
groep. Expliciete inactiviteit telt apart. Meldingen zonder duidelijk signaal over de oorzaak
staan als onbekend vermeld. De top 10 sorteert eerst op verbindingsproblemen en daarna op
onderbrekingen met onbekende oorzaak.

De grafiek telt per uur de onderbrekingen met betrouwbare tijd, per bekende radioband. Uren
met mogelijke loggaten geven alleen waargenomen aantallen. De app meldt het verschil tussen de
routertijdzone en de dashboardtijdzone en markeert logregels waarvan de tijd niet betrouwbaar
is. Apparaten en logdekking worden vanaf de eerste uitlezing met deze versie opgebouwd.
De tabel vergelijkt CPU, geheugen, routerjitter en pakketverlies naar de router binnen twee
minuten van onderbrekingen met de overige beschikbare metingen.

De pagina toont wifi-clients per bekende radio en mesh-interface, plus zwak signaal,
hertransmissies, zendfouten en wissels waar de driver die laat zien. Vanuit Home Assistant
worden ook routerping, TCP 443 naar externe doelen en een systeem-DNS-opvraging gemeten.
Netfilter-netlinkdrops zijn deltas van sockets die in twee opeenvolgende metingen aanwezig
zijn. Dat is een meting voor netfilter en geen afzonderlijke teller voor nlbwmon.

**Routeropslag** toont de vrije en gebruikte ruimte op het rootbestandssysteem (`/`).
Onder de grafiek staat de verandering binnen de geselecteerde periode en vanaf één uur
het gemiddelde per dag. **Grootte nlbwmon-database** toont de bestanden in de databasemap
apart. De map kan op sommige routers op een afzonderlijk bestandssysteem staan.

De app gebruikt de bestaande OpenWrt-verbinding. Een beperkt routeraccount heeft aanvullend
leesrechten nodig voor `system.info`, `system.board`, `service.list` voor nlbwmon en
`file.read` voor `/proc/stat`, `/proc/sys/net/netfilter/nf_conntrack_count` en
`/proc/sys/net/netfilter/nf_conntrack_max`. Conntrack-fouten en netlinkdrops gebruiken,
waar aanwezig, `file.read` voor `/proc/net/stat/nf_conntrack` en `/proc/net/netlink`. Databasegrootte vereist `file.list` voor
`/etc/nlbwmon-data` of `/var/lib/nlbwmon`. De logcontrole gebruikt uitsluitend
`file.exec` met `/sbin/logread -l 50`. Onder **Uitleesproblemen en ontbrekende gegevens**
zie je welke controles het routeraccount niet kan uitvoeren. De uitlezing voert geen wijzigingen
op de router uit.

## Verkeer per apparaat

Installeer `luci-app-nlbwmon` op OpenWrt en controleer of **Status → Bandwidth Monitor** op de router verkeer toont. De app gebruikt de bestaande OpenWrt-verbinding en leest hetzelfde overzicht als LuCI. Voor een beperkt routeraccount is leestoegang tot `luci-app-nlbwmon` nodig. Apparaatnamen uit OpenWrt worden gebruikt als ze beschikbaar zijn.

Open **Apparaten** in HA-Bandwidth. De tabel toont upload en download per apparaat voor de gekozen periode. Klik op een apparaatnaam voor de bijbehorende grafiek. De app voegt IPv4- en IPv6-regels met hetzelfde MAC-adres samen. Zonder herkenbaar MAC-adres gebruikt de app het IP-adres. Metingen beginnen na de eerste uitlezing van de router. OpenWrt meet via de router gevolgde verbindingen. Lokaal verkeer dat rechtstreeks via wifi of een switch loopt, valt buiten die meting.

## Back-up

Open **Back-up** om een SQLite-kopie met de volledige meetgeschiedenis te downloaden. Selecteer een SQLite-back-up van HA-Bandwidth, bevestig de vervanging en klik op **Back-up terugzetten**. De app controleert het bestand en bewaart automatisch één downloadbare kopie van de meetgegevens van vóór het terugzetten. Het uploadmaximum is 256 MiB. Een back-up via Home Assistant zelf blijft beschikbaar voor de hele app inclusief instellingen. De bewaarde verkeerspieken en routermetingen worden mee teruggezet. Ontbreken deze tabellen in een oudere back-up, dan blijven de huidige metingen behouden.

## Bronnen en bestemmingen van de server

Op **Server** staan vanaf 0.5.0 de grootste IP-bronnen en -bestemmingen op de gekozen serverinterface. De tabel omvat ook zichtbaar verkeer van Home Assistant Core en andere software op het gedeelde hostnetwerk. Ze wijst dat verkeer niet toe aan een proces of integratie. Bij download is het adres de bron en bij upload de bestemming. De aanduiding Publiek IP of Lokaal / speciaal IP is gebaseerd op de adresruimte. De optie `track_peers` bestuurt deze meting.

## Bestemmingen per app

Kies **Apps** en klik op een appnaam. Het detailoverzicht volgt de ingestelde dag, week, maand of het jaar. Per regel zie je het domein, het IP-adres, het IP-protocol (zoals TCP of UDP), de poort van de wederpartij en de gemeten download en upload. De tabel toont maximaal 100 regels, gesorteerd op verbruik.

De app meet op Docker-bridges. Home Assistant Core en andere containers die de hostnetwerknamespace delen hebben hier geen eigen uitsplitsing. Een zichtbaar TLS ClientHello kan de domeinnaam van een verbinding opleveren. Een eenduidig, waargenomen DNS-antwoord geeft een aanwijzing voor het domein. Bij gedeelde IP-adressen, verborgen DNS of een niet-zichtbare TLS-handshake kan alleen het IP-adres overblijven. De app ontsleutelt geen verkeer en schrijft geen packetinhoud naar schijf.

De bestemmingshistorie begint met versie 0.2.0. Bestaande verkeerstotalen blijven bewaard. Met `track_app_destinations: false` stop je het verzamelen van nieuwe app-bestemmingen.

## Wat wordt gemeten?

- **Server** meet upload en download op één netwerkinterface. Standaard kiest de app de interface van de IPv4-default-route en valt zij terug op IPv6. De cijfers bevatten zowel lokaal verkeer als internetverkeer.
- **Apps** toont Docker-containers met een eigen netwerknamespace en bruikbare tellers. Onder **Gedeeld hostnetwerk** staan containers die de hostinterface delen, zoals Home Assistant Core. Dat verkeer zit in het servertotaal. Een integratie binnen Core heeft hier geen aparte teller. App-tellers kunnen intern Docker-verkeer bevatten. Tel de appregels en het servertotaal daarom niet bij elkaar op.

### Eigen verkeer van HA-Bandwidth

Zet in de configuratie van de add-on `track_self_traffic` aan en herstart de add-on.
Bij ondersteuning verschijnt **HA-Bandwidth** onder **Apps** met de gemeten inkomende en
uitgaande IP-bytes van de eigen container. Dit is een cgroup-meting en kan afwijken van
linklaagtellers. De meting omvat zowel lokaal IP-verkeer als internetverkeer van de add-on.
Het servertotaal wordt apart gemeten en kan dit verkeer al bevatten.

De add-on vraagt bij installatie `BPF` en `NET_ADMIN` aan. De optionele teller heeft
cgroup v2 en ondersteuning voor eBPF-cgroup-links nodig. Bij een installatie die de teller
blokkeert of niet ondersteunt blijft de container onder gedeeld netwerk staan, en staat
de reden in het logboek van HA-Bandwidth.

- **IP-adressen** toont de externe kant van inkomend en uitgaand IPv4- en IPv6-verkeer op de gekozen interface. Dit zijn waargenomen IP-bytes. Packet drops, offloading, tunnels en het verschil tussen IP- en linklaag kunnen afwijkingen geven ten opzichte van het servertotaal. Het dashboard slaat geen packetinhoud op en koppelt IP-adressen niet aan individuele apps. Met `track_peers: false` kan deze meting uit.
- Historie begint na installatie. Verkeer van vóór de installatie, zoals een bestaande routerteller, kan niet worden teruggehaald. Tellers worden iedere 30 seconden uitgelezen. Een onderbreking of herstart kan een meetgat veroorzaken.
- Het dagoverzicht is per uur, week en maand per dag, en jaar per maand. De app bewaart standaard 400 lokale kalenderdagen in SQLite in de eigen `/data`-map (zie [Bewaartijd](#bewaartijd)). Gebruik een Home Assistant-back-up van de app om historie te behouden.

De app gebruikt de Docker-socket uitsluitend voor leesverzoeken. Toegang tot de Docker-socket is een ruime hostmachtiging, ook met een alleen-lezen mount. Ingress biedt toegang via Home Assistant. De HTTP-server weigert verbindingen vanaf andere bronadressen dan de Supervisor-ingressproxy.

## Verkeerssensoren en dashboard in Home Assistant

1. Start een MQTT-broker die zich bij Supervisor aanmeldt, bijvoorbeeld de Mosquitto-app, en configureer de MQTT-integratie in Home Assistant. Laat MQTT Discovery aanstaan.
2. Zet in de HA-Bandwidth-configuratie `publish_to_ha` aan. Via **Instellingen → Apparaten en diensten → MQTT** vind je het apparaat **HA-Bandwidth**. De app publiceert download, upload en totaal voor vandaag, deze week, deze maand en dit jaar. Er zijn sensoren voor de server, OpenWrt WAN, het modem, apps, apparaten en het gezamenlijke IP-verkeer. Met `publish_ip_entities` aan krijg je ook sensoren per gemeten IP-adres. Dit kan veel entiteiten opleveren.
3. HA-Bandwidth maakt bij het starten standaard het dashboard **HA-Bandwidth** aan in de zijbalk. Een dashboard met dezelfde naam of hetzelfde pad wordt behouden. Zet `create_ha_dashboard` uit onder **HA-Bandwidth → Configuratie** als je de automatische aanmaak wilt uitschakelen.

Voor handmatige installatie, open HA-Bandwidth via zijn Home Assistant-zijbalk en klik op **Home Assistant-dashboard downloaden**. Maak een leeg dashboard via **Instellingen → Dashboards**, open de ruwe configuratie-editor en plak de inhoud van het gedownloade YAML-bestand. Je kunt elke kaart daarna verplaatsen, aanpassen of kopiëren naar een ander dashboard. Als je entiteiten eerder hebt hernoemd, pas je hun ID's aan in de kaarten.

De totalen gebruiken gewone Home Assistant-entiteitskaarten. Grafieken, tabellen, de netwerkkaart en back-upbeheer zijn aparte webpagina-kaarten die de interactieve onderdelen van HA-Bandwidth via Ingress laden. Voor deze kaarten heb je toegang tot de app nodig. Open de app vanuit de zijbalk als je Ingress-sessie verlopen is. Bewaar het dashboard binnen je eigen Home Assistant-installatie.


## Live monitoring, afwijkingen en netwerkkaart (0.10.15)

De kaart **Live netwerkverkeer** geeft de gemiddelde snelheid over de laatste collection interval (momenteel 30 seconden) en vernieuwt de weergave iedere vijf seconden. Zonder OpenWrt WAN-tellers wordt indien beschikbaar de modembron gebruikt; zonder WAN-bron staan de WAN-snelheden op onbekend. De top 10 toont apparaten en apps apart van de WAN-totalen, omdat deze meetdomeinen overlappen.

Afwijkingen worden pas na acht vorige metingen per bron beoordeeld. Een waarschuwing vereist minstens 5 Mbit/s gecombineerd verkeer en meer dan viermaal de mediaan van recente metingen. De waarschuwingen worden maximaal vijftien minuten onderdrukt per bron en blijven uitsluitend in het geheugen, zodat een herstart ze wist. Een waarschuwing bewijst geen onveilig verkeer.

De netwerkkaart onderscheidt de door OpenWrt gerapporteerde aansluiting van logisch getekende verbindingen. Een getekende route mag niet als fysieke poortdetectie worden geïnterpreteerd. De kaart hergebruikt bestaande apparaatgegevens en behoudt zijn zoompositie bij live polls.

## Totalen vergelijken met de vorige periode

Onder download, upload en totaal staat het verschil met de vorige dag, week, maand of het vorige jaar. Loopt de gekozen periode nog, dan vergelijkt de app met hetzelfde moment in de vorige periode. Anders zou een halve dag altijd tegen een hele dag verliezen. De vergelijking verschijnt alleen als de vorige periode helemaal binnen de meetgeschiedenis valt en verkeer bevat. Bij een filter op één bron geldt de vergelijking voor die bron.

## Namen bij IP-adressen met AdGuard Home

In de lijsten staan vooral IP-adressen. Draai je AdGuard Home als DNS-server, dan kan de app uit het DNS-log halen welke naam bij een adres hoort ("video.example.net" in plaats van alleen een nummer).

1. Open het dashboard, ga naar **Instellingen** en vul onder **AdGuard Home** het adres in, bijvoorbeeld `http://192.168.1.2:3000` (alleen schema, adres en poort, geen pad of inloggegevens).
2. Heb je een gebruikersnaam en wachtwoord voor AdGuard Home ingesteld, vul die dan ook in. Laat je het wachtwoord leeg bij een volgende keer opslaan, dan blijft het opgeslagen wachtwoord staan. Met het vinkje **Opgeslagen wachtwoord wissen** verdwijnt het.
3. Klik op **Opslaan en testen**. Een herstart is niet nodig.

**Zien dat het werkt:** direct na het opslaan staat onder het formulier de stand van de verbinding. Bijvoorbeeld *Verbonden. 842 adressen met een naam, laatst gelezen om 09:12.* Gaat er iets mis, dan staat er *Niet verbonden:* met de reden (niet bereikbaar, inloggegevens geweigerd, een foutmelding van AdGuard Home of een ongeldig adres). *Verbonden, maar er zijn nog geen namen gevonden* betekent dat het querylog in AdGuard Home aan moet staan of dat er nog geen verkeer is geweest. Daarna zie je de namen in de lijst met IP-adressen en in de bestemmingstabel.

De waarden op de pagina Instellingen gaan voor op de opties `adguard_url`, `adguard_username` en `adguard_password` onder **HA-Bandwidth → Configuratie**. Die opties blijven werken als beginwaarde. Het wachtwoord wordt in `/data/app-settings.json` bewaard (alleen leesbaar voor de app) en wordt nooit teruggestuurd naar de pagina.

Wat je ziet:
- In de bestemmingstabel verschijnt de naam als **naam (AdGuard Home)** bij verbindingen waar de app zelf geen naam had zien langskomen (bijvoorbeeld via TLS). Een naam die de app zelf waarnam gaat voor.
- In de lijst **IP-adressen** staat de naam naast het adres.

Goed om te weten:
- De app vraagt elke twee minuten de laatste 1000 vragen op en onthoudt de recentste naam per adres (maximaal 20.000 adressen, tot de volgende herstart). Een adres dat op meerdere namen hoort (CDN's), toont de recentste.
- Namen verschijnen bij het bekijken. Ze worden niet in de database bewaard, dus oudere periodes tonen alleen namen die AdGuard Home dan nog kent.
- De verbinding met AdGuard Home loopt via een gewone `http`- of `https`-verbinding op je eigen netwerk. Een fout (onbereikbaar, verkeerde inloggegevens) staat in het logboek en laat de rest van de app ongemoeid.
- **NextDNS** kan hiervoor niet dienen. Het NextDNS-log bevat per vraag het domein en het apparaat, maar niet de IP-adressen uit het antwoord, dus een adres in het verkeer is niet aan een naam te koppelen. Draai je AdGuard Home met NextDNS als upstream, dan is AdGuard Home de juiste bron. [NextDNS API](https://nextdns.github.io/api)

## Databudget

Bij een actief budget verschijnt **Databudget** als eigen pagina in het menu, op mobiel
onder **Meer**. Daar staan het actuele en resterende verbruik, cyclus, bron,
waarschuwingsgrens, eventuele correctie, eindverwachting en per meetdag de download en upload.

Stel het budget van je databundel in op de pagina **Instellingen** van het dashboard, onder **Databudget instellen**. Een limiet van 0 zet het budget uit. Wat je daar opslaat gaat voor op de opties onder **HA-Bandwidth → Configuratie**, die als beginwaarde blijven werken. Zonder `data_budget_gb` (of met 0) en zonder opgeslagen instelling is het budget uit. Wijzig je de dag waarop de cyclus begint, dan vervalt een eerder ingevulde correctie.

| Optie | Betekenis |
| --- | --- |
| `data_budget_gb` | Je bundel in decimale gigabytes (1 GB = 1.000.000.000 bytes), zoals providers rekenen. |
| `data_budget_source` | De bron die meetelt: `modem` (standaard), `openwrt` of `host`. |
| `data_budget_reset_day` | De dag van de maand waarop je cyclus begint, 1 tot en met 28. Een cyclus loopt van middernacht tot middernacht, in de ingestelde tijdzone. |
| `data_budget_warn_percent` | Het percentage waarbij de waarschuwing aangaat, standaard 80. |

Het dashboard toont boven de periodekeuze een voortgangsbalk met het verbruik (download plus upload van de gekozen bron), de einddatum van de cyclus en na een dag aan metingen een verwachting voor het einde van de cyclus. Die verwachting is lineair en dus alleen een indicatie. De app telt alleen metingen sinds de installatie. Begin je midden in een cyclus, dan staat het verbruik lager dan bij je provider. Vul daarom op de pagina **Instellingen** onder het budget het verbruik in dat je provider nu toont. De app bewaart het verschil als correctie, alleen voor de lopende cyclus, en je kunt de correctie wissen. In een nieuwe cyclus vervalt ze vanzelf. De correctie staat als `adjustment` bij de budgetsensor.

Het budget is ook een kaartonderdeel (**Databudget**) voor je eigen Home Assistant-dashboard. Nieuwe automatisch aangemaakte dashboards bevatten de kaart. Een bestaand dashboard wijzigt de app niet, voeg de kaart daar zelf toe.

Met `publish_to_ha` aan maakt de app deze entiteiten bij het apparaat **HA-Bandwidth**:

- `sensor.ha_bandwidth_budget_percent`, `sensor.ha_bandwidth_budget_used` en `sensor.ha_bandwidth_budget_remaining`. De eerste heeft als attributen onder meer de limiet, de cyclusdata en de verwachting.
- `binary_sensor.ha_bandwidth_budget_warning` staat aan vanaf het ingestelde percentage en `binary_sensor.ha_bandwidth_budget_exceeded` zodra het budget op is.

Voorbeeld van een melding:

```yaml
automation:
  - alias: Databudget bijna op
    triggers:
      - trigger: state
        entity_id: binary_sensor.ha_bandwidth_budget_warning
        to: "on"
    actions:
      - action: notify.notify
        data:
          message: "Databudget: {{ states('sensor.ha_bandwidth_budget_percent') }}% gebruikt."
```

## Verkeerspieken bewaren en melden

Verkeerspieken (zie Live) worden vanaf deze versie in de database bewaard, 400 dagen lang. Ze blijven na een herstart van de app zichtbaar op **Live**, waar de laatste 20 staan, en een piek die vlak voor de herstart al was gemeld wordt niet opnieuw gemeld. Met `publish_to_ha` aan komen er twee entiteiten bij:

- `binary_sensor.ha_bandwidth_spike_active` staat aan tot een kwartier na de laatste piek. De attributen noemen onder meer de bron, de snelheid in Mbit/s en de normale snelheid.
- `sensor.ha_bandwidth_spikes_today` telt de pieken van vandaag.

Voorbeeld van een melding met details:

```yaml
automation:
  - alias: Verkeerspiek
    triggers:
      - trigger: state
        entity_id: binary_sensor.ha_bandwidth_spike_active
        to: "on"
    actions:
      - action: notify.notify
        data:
          message: >-
            Verkeerspiek bij {{ state_attr('binary_sensor.ha_bandwidth_spike_active', 'label') }}:
            {{ state_attr('binary_sensor.ha_bandwidth_spike_active', 'mbit_s') }} Mbit/s.
```

Een piek is een statistische aanwijzing en geen bewijs van misbruik. De drempels zijn ongewijzigd.

## Uurdetail samenvatten

Standaard bewaart de app metingen per uur. Op de pagina **Instellingen** onder **Uurdetail** kun je instellen na hoeveel dagen oude uurmetingen tot één dagtotaal per bron worden samengevat (30 tot en met 3650 dagen, 0 betekent altijd uurdetail bewaren, de standaard). Zo blijven de database en de back-ups klein bij een lange bewaartijd.

- Totalen en de grafieken per dag, week, maand en jaar veranderen niet, en de CSV-export geeft dezelfde totalen. Alleen de uurweergave van een oude dag toont één blok.
- Samenvatten is definitief: het uurdetail komt niet terug. Het dashboard vraagt daarom eerst om een vinkje als er oude dagen met uurdetail zijn. Opslaan zelf doet niets. Het samenvatten gebeurt bij de eerstvolgende opruiming (na middernacht of bij een herstart).
- Download eerst een back-up als je het uurdetail nog nodig hebt.

## Bewaartijd

Je stelt hoeveel lokale kalenderdagen metingen, bestemmingen van apps en verkeerspieken bewaard blijven in op de pagina **Instellingen** van het dashboard, onder **Bewaartijd**. Toegestaan is 30 tot en met 3650 dagen, standaard 400. De app ruimt op bij elke start en na middernacht.

De optie `retention_days` onder **HA-Bandwidth → Configuratie** bestaat niet meer. Een waarde die je daar eerder instelde blijft als beginwaarde werken zolang je op de pagina niets hebt opgeslagen. De pagina laat zien welke waarde nu geldt. Een wijziging werkt direct, ook zonder herstart, en wordt bewaard in `/data`.

- Een **lagere waarde verwijdert de oudere metingen definitief** bij de eerstvolgende opruiming. Het dashboard vraagt daarvoor eerst om een vinkje. Opslaan zelf verwijdert niets. Download eerst een back-up als je de oudere metingen nog nodig hebt.
- De vergelijking met het vorige jaar en de jaaroverzichten hebben pas zin met minstens een jaar aan metingen. Met 400 dagen kan dat net.
- Meer dagen betekent een grotere database en grotere back-ups.

## CSV-export

Onder de grafiek staat **Exporteren als CSV**. Het bestand bevat de periode en bron die je op dat moment bekijkt, met dezelfde indeling als de grafiek: per uur bij een dag, per dag bij een week of maand en per maand bij een jaar. Kolommen: `bucket`, `kind`, `source`, `label`, `download_bytes`, `upload_bytes` en `total_bytes`. Bij **OpenWrt vergelijken** zitten alle drie de bronnen in het bestand.

- Bedragen staan in bytes en de tijden zijn lokale tijd, zoals in het dashboard.
- Het bestand is UTF-8 met BOM. Staat je Excel op Nederlands en komt alles in één kolom terecht, kies dan *Gegevens → Uit tekst/CSV* en stel de scheidingsteken in op een komma.
- Namen die met `=`, `+`, `-` of `@` beginnen krijgen een voorafgaande `'`, zodat een spreadsheet ze niet als formule uitvoert.
- De bestemmingen van apps zitten niet in de export.

## Beveiliging

Wat de Semgrep-scan heeft gevonden, wat er is aangepast en welke meldingen bewust zijn onderdrukt staat in [docs/beveiliging-semgrep.md](docs/beveiliging-semgrep.md).
