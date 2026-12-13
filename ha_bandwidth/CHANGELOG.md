## 0.30.13

- Compacteer lokale migratiesnapshots met SQLite VACUUM zonder de actieve database of onbekende historie te wijzigen.
- Controleer integriteit en aantallen per ondersteunde tabel; rapporteer tabelgrootte waar beschikbaar.

## 0.30.12

- Accepteer lege chunked migratieverzoeken via Home Assistant Ingress; weiger niet-lege en dubbelzinnige verzoeken.
- Neem de HTTP-validator op in het Docker-image.

## 0.30.11

- Herstel uitlezen van gecomprimeerde WiFi-gezondheidshistorie; behoud oude JSON-gegevens.
- Log afgewezen lokale migratieverzoeken zonder inhoud te lekken.

## 0.30.10

- Add administrator-approved local migration handoff to Control Center, including non-secret preferences.

## 0.30.9

- Eigen Database Center met opslagoverzicht en optimalisatievoorvertoningen.
- Verliesvrije compressie van router- en modemmetingen, inclusief bestaande historie en compatibele herstelvalidatie.
- SQLite geeft vrije pagina's terug bij opstarten indien integriteitscontrole en vrije schijfruimte dit toelaten.

## 0.30.8

- Bewaar maximaal tien lokale automatische back-ups, ook bij centrale Home Assistant-back-ups. Herstelkopieën blijven behouden.
- Databaseanalyse toont queryplannen van de bestemmingsindex en meet verliesvrije compressie op maximaal 512 recente router- en modemmetingen per tabel. Geen automatische wijziging aan actieve metingen.

## 0.30.7

- Voeg een alleen-lezen databaseanalyse-export toe aan Gezondheid, met tabel- en indexgroottes, vrije pagina's, WAL/SHM en back-upinventaris.
- Toon hoeveel uurrecords na 7 of 30 dagen kunnen worden samengevat zonder wijziging van dagtotalen. Geen automatische verwijdering of verkleining.
- Herstel de integratie met de bestaande verkeersrapportage en Docker-runtime.

## 0.30.6

- Default to Home Assistant-managed automatic backups; preserve existing local snapshots and manual export/restore.
- Optional legacy local scheduler remains available in configuration. Verify central backup coverage before removing any old copies.
- Include database, WAL, recovery and scheduled snapshot sizes in the local security export.

## 0.30.5

- Download vooraf gebouwde, geteste AMD64- en ARM64-containers; geen lokale Docker-build meer bij updates.

## 0.30.4

- Voeg een lokale Security Center-diagnose-export toe aan Gezondheid, via de bestaande ingress-beveiliging.
- Herstel de rapportagefunctie; ontbrekende CVE- en lokale controles worden als onbekend weergegeven.

## 0.30.3

- Open het mobiele menu Meer schermvullend. De opties staan in twee kolommen, zodat Gezondheid makkelijker bereikbaar is.

## 0.30.2

- Open het mobiele menu direct onder de kop. Ook in Home Assistant-ingress is het menu bereikbaar zonder op Home naar beneden te scrollen.
- Zet de sluitknop van de Home Assistant-installatiecheck bovenaan, zodat het venster ook op mobiel direct te sluiten is.
- Begin Gezondheid met zes kernmetingen en geef meetgeschiedenis, wifi-stabiliteit en diagnose een eigen sectie. Klap aanvullende metingen en grafieken uit wanneer je ze nodig hebt.

## 0.30.1

- Open Meer als mobiel dialoogvenster en ga bij een menukeuze naar het begin van de pagina.
- Toon wifi-stabiliteit boven de routergrafieken en behoud de weergave tijdens automatisch verversen.
- Toon routermetingen ook bij ontbrekende wifi-logs, maak gedeeltelijke logdekking zichtbaar en meld waarom TCP-tellers ontbreken.

## 0.30.0

- Wifi-stabiliteit per apparaat over 24 uur, 7 dagen en 30 dagen, met herkenbare apparaatnamen en een top 10.
- Uurgrafieken per radioband. Dubbele wifi-meldingen vormen één onderbreking en inactiviteit telt apart.
- Vergelijk CPU, geheugen, routerjitter en pakketverlies rond onderbrekingen. Signaleer loggaten en tijdzoneverschillen.

## 0.29.0

- Uitgebreide routerlogs, ubus-foutdetails en storingstijdlijn.
- HTTPS-bereikbaarheid van Microsoft Graph en OneDrive.
- Routerlokale TCP-tellers, WAN-fouten en controle van databaseopslag.
- Passieve waarschuwingen voor mogelijke bufferbloat op basis van verkeer en latentie.

## 0.28.0

- Geef een actief databudget een eigen pagina en haal de budgetkaart weg uit de overige apppagina’s.
- Toon de bundelstatus en het download- en uploadverbruik per dag van de huidige cyclus.

## 0.27.0

- Voeg op Gezondheid een keuze tussen OpenWrt en Modem toe.
- Toon WAN-tellers en snelheid per modeminterface en beschikbare Zyxel-radiometingen.

## 0.26.1

- Herstel de Dashboard-navigatie en verwijder de dubbele knop Server.
- Toon ping-, DNS- en TCP-tijden in milliseconden onder OpenWrt-gezondheid.

## 0.26.0

- Voeg optionele IP-verkeersmeting voor HA-Bandwidth zelf toe via cgroup v2 en eBPF. Zet `track_self_traffic` aan om de teller te testen.

## 0.25.0

- Voeg een storingstijdlijn met routermeldingen en mogelijke loggaten toe.
- Toon wifi per radio en mesh-interface, beschikbaar geheugen, conntrack-fouten en netfilter-netlinkdrops.
- Bewaar bereikbaarheid en vertraging van router, internet en systeem-DNS bij de routermetingen.

## 0.24.1

- Lijn het dashboard links uit en verbeter de leesbaarheid van routergrafieken.
- Toon gedeelde netwerkcontainers zoals HA-Bandwidth in de zoeklijst onder Apps.

## 0.24.0

- Vernieuwd Tabler-dashboard met horizontale navigatie en verkeerskaarten.
- Grafieken voor vrije en gebruikte routeropslag en de grootte van de nlbwmon-database.

## 0.23.0

- Nieuw dashboard OpenWrt-gezondheid met CPU-, geheugen-, conntrack- en wifi-metingen.
- Vergrootbare grafieken, waarschuwingen, meetgaten en gedetecteerde routerherstarts.
- nlbwmon-diagnostiek en maximaal 90 dagen meetgeschiedenis met ondersteuning voor back-up en herstel.

## 0.21.0

- Responsive dashboard with collapsible desktop navigation and mobile bottom menu.
- Persistent light, dark and system theme selection.
- Compact cards and touch-friendly controls.
- Chromium regression checks across five viewport sizes, navigation and theme persistence.

# Changelog

## 0.22.0

- Integrate locally bundled Tabler UI 1.4.0 and Tabler Icons 3.34.1.
- Responsive desktop and mobile navigation, theme selection and Home Assistant card styling.
- Validate browser layouts and Docker builds in CI.

## 0.20.0

- Start handmatig **Latentie onder belasting** voor P95-ping in rust, tijdens download en tijdens upload. De test gebruikt maximaal 64 MiB download en 32 MiB upload.
- Bekijk maximaal 24 uur achtergrondmetingen, met markeringen voor afwijkingen en dataverkeer rond hetzelfde tijdstip.
- Zie per door OpenWrt waargenomen wifi- of mesh-apparaat signaalsterkte, ruis, hertransmissies en zichtbare aansluitingswisselingen.
- Zet in een vergrote grafiek lijnen aan of uit en lees de exacte meettijd en waarde af met de muis of schuifregelaar.

## 0.19.4

- De vier netwerkstabiliteitsgrafieken tonen ook NextDNS. Nieuwe tests bewaren tijdstippen, reactietijden en mislukte DNS-opvragen per protocol. Oude Google-meetpunten zijn verborgen.
- Klik op een grafiek of op **Vergroten** om de grafiek in een groot venster te bekijken.

## 0.19.3

- **Jittertest** meet gedurende ongeveer twee minuten vier pings per seconde naar de router en beide internetdoelen. Grafieken tonen de verschillen tussen opeenvolgende pings en vergelijken de gemiddelde jitter van tests met hetzelfde meetinterval.
- De resultaattabel toont nu P95 voor ping en jitter, plus de langste reeks gemiste pings.

## 0.19.2

- Voeg maximaal twee NextDNS IPv4-adressen toe via **NextDNS instellen**. Beide worden vanaf Home Assistant afzonderlijk getest op gewone DNS via UDP-poort 53.
- Tijdens de netwerktest verschijnt een animatie met netwerkpakketjes. De app respecteert de systeeminstelling voor minder beweging.

## 0.19.1

- Het NextDNS-profiel en andere dashboardinstellingen kunnen nu ook worden opgeslagen als de Home Assistant-proxy het verzoek in delen doorstuurt.

## 0.19.0

- **Netwerkstabiliteit** toont nu de laatste status van lokaal netwerk, internet en DNS, een pinggrafiek per test en pakketverlies over eerdere metingen. Actuele metingen worden vernieuwd zolang het tabblad zichtbaar is.
- Stel een **NextDNS-profiel-ID** in om DNS-over-HTTPS, DNS-over-TLS en beide IPv6-adressen rechtstreeks te testen en de uitkomst naast de resolver van Home Assistant te leggen. Quad9 vervangt Google als tweede internetmeetpunt.

## 0.18.0

- Nieuw tabblad **Netwerkstabiliteit** met een snelle en een uitgebreide test vanaf Home Assistant. Bekijk pakketverlies, vertraging, pieken en jitter naar je router en twee internetdoelen. De test controleert ook DNS en vergelijkt ping met TCP-bereikbaarheid.
- De app geeft gericht advies bij afwijkingen en bewaart de laatste 30 metingen, ook na een herstart.

## 0.17.0

- AdGuard Home stel je nu ook in op de pagina **Instellingen** (adres, gebruikersnaam, wachtwoord), zonder herstart. Na **Opslaan en testen** zie je direct of de verbinding werkt en hoeveel adressen een naam hebben, of de reden als het niet lukt.
- Het opgeslagen wachtwoord wordt nooit naar de pagina teruggestuurd. Het bestand met instellingen is alleen leesbaar voor de app.

## 0.16.0

- Nieuw: namen bij IP-adressen uit het DNS-log van AdGuard Home. Stel `adguard_url` (en eventueel `adguard_username` en `adguard_password`) in bij Configuratie. De namen staan in de bestemmingstabel en de lijst met IP-adressen. Zonder instelling verandert er niets.

## 0.15.0

- Nieuw op de pagina **Instellingen**: **Uurdetail**. Vat uurmetingen ouder dan een instelbaar aantal dagen samen tot dagtotalen, zodat de database klein blijft bij een lange bewaartijd. Standaard uit. Totalen, grafieken per dag, week, maand en jaar en de CSV-export blijven kloppen. Het dashboard vraagt om bevestiging omdat het definitief is.
- De controle in CI of alle modules in de Docker-image zitten kijkt nu ook naar gewone `import`-regels.

## 0.14.2

- Intern: het lezen, valideren en opslaan van instellingen staat in een eigen module zonder globale toestand. Het gedrag is gelijk gebleven.

## 0.14.1

- De database heeft nu een versienummer en genummerde migraties. Bestaande installaties worden zonder gegevensverlies als versie 1 herkend. Een database die nieuwer is dan de app wordt niet aangeraakt: de app meldt dat in het logboek in plaats van gegevens te beschadigen.

## 0.14.0

- Het databudget stel je nu ook in op de pagina **Instellingen**: limiet, bron, dag waarop de cyclus begint en waarschuwingspercentage, zonder herstart. De opties in Configuratie blijven de beginwaarde.

## 0.13.1

- Op het tabblad Apparaten staat de netwerkkaart nu onder de grafiek, zodat de grafiek altijd direct onder de totalen staat.
- De bewaartijd staat alleen nog op de pagina **Instellingen**. De optie `retention_days` is uit de configuratie gehaald. Een eerder ingestelde waarde blijft als beginwaarde werken.

## 0.13.0

- Databudget: vul op de pagina **Instellingen** het verbruik in dat je provider toont, zodat een budget midden in een cyclus klopt. De correctie geldt alleen voor de lopende cyclus en is te wissen.
- Een back-up zet nu ook de bewaarde verkeerspieken terug. Oudere back-ups zonder pieken laten de huidige pieken staan.
- Het databudget is een kaartonderdeel voor Home Assistant en staat in het automatisch aangemaakte dashboard.

## 0.12.1

- De bewaartijd stel je nu ook in op de pagina **Instellingen** van het dashboard, zonder herstart. Bij een verlaging vraagt het dashboard eerst om bevestiging, omdat oudere metingen dan verdwijnen. De waarde van die pagina gaat voor op de optie `retention_days` in Configuratie.

## 0.12.0

- Nieuwe optie `retention_days` (30 tot en met 3650, standaard 400): bepaal zelf hoe lang metingen, bestemmingen van apps en verkeerspieken bewaard blijven. Een lagere waarde verwijdert oudere metingen bij de eerstvolgende opruiming.
- Onder de grafiek staat **Exporteren als CSV** voor de periode en bron die je bekijkt.
- Een test bewaakt dat de grafiek direct onder de totalen blijft staan.

## 0.11.0

- Databudget: stel een maandbundel in. Het dashboard toont de voortgang en een verwachting voor het einde van de cyclus. Home Assistant krijgt sensoren voor het percentage, het verbruik en het restant, en waarschuwingen bij de ingestelde drempel en bij overschrijding.
- Verkeerspieken worden bewaard en blijven na een herstart zichtbaar op Live. Home Assistant krijgt een sensor die aan staat bij een recente piek en een teller voor vandaag.
- Onder de totalen staat het verschil met de vorige dag, week, maand of het vorige jaar. Een lopende periode wordt vergeleken met hetzelfde moment in de vorige.

## 0.10.21

- Toon de grafiek met verkeer direct onder de totalen. De tabel met bestemmingen staat nu onder de grafiek.
- Scroll bij het kiezen van een app naar de grafiek in plaats van naar de bestemmingen.

## 0.10.20

- Volg geen redirects bij verzoeken aan de Home Assistant Supervisor.
- Gebruik voor de interne dashboard-WebSocket geen proxy en controleer de WebSocket-upgrade voordat het token wordt verzonden.
- Pin GitHub Actions op vaste commits.

## 0.10.19

- Bekijk per verkeerspiek het meetvenster en de grootste apps en apparaten.
- Versnel historiequeries met database-indexen.
- Controleer toegangsbeperkingen in de containercheck.

## 0.10.18

- Toon de meetstatus en laatste uitlezing per bron op Live.
- Voorkom dubbele tellerstanden en verouderde snelheden na uitval.
- Valideer de gebouwde add-on en back-upherstel voor publicatie.

## 0.10.17

- Verplaats live WAN-snelheden, de top 10 en verkeerspieken naar de aparte tab Live.
- Voeg Live toe aan nieuwe en bestaande Home Assistant-dashboards van HA-Bandwidth. De losse Lovelace-kaart blijft beschikbaar.

## 0.10.16

- Herstel opstartfout: kopieer `live_monitor.py` naar de app-container zodat de realtime monitor kan laden.
- Voeg CI-controle toe die ontbrekende lokale Python-modules in de Dockerfile detecteert.

## 0.10.15

- Live snelheidsoverzicht per WAN-bron, apps en apparaten op basis van de bestaande tellerinterval.
- Top 10 actuele app- en apparaatverbruikers, afzonderlijk van overlappende WAN-totalen.
- Waarschuwingssignalen bij grote verkeerspieken met lokale baseline en waarschuwing-cooldown.
- Duidelijker onderscheid tussen gemeten OpenWrt-aansluitingen en logisch getekende verbindingen.
- Losse, herbruikbare Lovelace-kaart voor live verkeer en waarschuwingen.

## 0.10.14

- Alle Lovelace-kaarten gebruiken de beschikbare kaartbreedte. Op smalle kaarten passen de bediening, totalen, grafiek en netwerkkaart zich aan.

## 0.10.13

- Het Lovelace-dashboard gebruikt afzonderlijk bewerkbare HA-Bandwidth-kaarten op alle tabbladen. De kaarten gebruiken dezelfde grafieken, tabellen en bediening als de app en delen de periode en bronselectie binnen een tabblad.

## 0.10.12

- Het Home Assistant-dashboard opent met dezelfde schermvullende HA-Bandwidth-pagina. De bestaande losse kaarten en aangepaste weergaven blijven beschikbaar.

## 0.10.11

- Het Home Assistant-dashboard wordt standaard automatisch aangemaakt. Een bestaande dashboardconfiguratie blijft behouden.

## 0.10.10

- Optie om bij het starten automatisch een bewerkbaar Home Assistant-dashboard met alle HA-Bandwidth-kaarten aan te maken.

## 0.10.9

- Installatiecheck met stappen voor de MQTT-broker, MQTT-integratie, publicatie en gevonden Home Assistant-entiteiten.

## 0.10.8

- Home Assistant ontdekt verkeerssensoren voor server, WAN, modem, apps en apparaten via MQTT.
- Exporteer een dashboard met bewerkbare Home Assistant-entiteitskaarten en losse kaarten voor de bestaande grafieken, tabellen, netwerkkaart en back-upbeheer.

## 0.10.7

- Dashboard in het Nederlands, Engels, Spaans en Duits. De taalkeuze rechtsboven wordt per browser bewaard.

## 0.10.6

- Automatische dagback-ups van dinsdag tot en met zondag en een weekback-up op maandag. De app bewaart de 25 nieuwste en kan ze terugzetten of verwijderen via Back-up.

## 0.10.4

- De vergelijkingsgrafiek gebruikt beter onderscheidbare kleuren en per bron een eigen lijnstijl. Lichtere vlakken en lijnen op de voorgrond verbeteren de leesbaarheid bij overlap.

## 0.10.3

- Download staat als vlak boven de nullijn en upload eronder. Ontbrekende metingen blijven open en de waarden per tijdvak zijn opvraagbaar.

## 0.10.2

- IPinfo-resultaten worden per publiek IP opgeslagen en verschijnen direct in IP- en bestemmingstabellen, ook na een herstart.
- De verkeersgrafieken krijgen balken met een licht bovenvlak, een donker zijvlak en schaduw.

## 0.10.1

- Vermeld de HTTP-status van een mislukte Zyxel-login en een eventuele Zyxel-resultaatcode, zonder inloggegevens of sessiegegevens te loggen.

## 0.10.0

- Optionele rechtstreekse Zyxel-uitlezing via `Traffic_Status` voor Cellular WAN 1 en 2.
- Houd de beginstanden per interface apart, zodat een tellerreset geen verkeer van de andere interface weggooit.

## 0.9.9

- Maak onderscheid tussen ongewijzigde Zyxel-tellers en werkelijk gemeten verkeer.
- Meld ontbrekende rechten voor de bridge-tabel en gebruik bekende wifi-poorten uit die tabel ook bij beperkte iwinfo-toegang.
- Verberg de dubbele modemstip wanneer het geconfigureerde IP overeenkomt.

## 0.9.8

- Herken bridge-poorten met `ifname` of `dev` in de OpenWrt-uitvoer.
- Gebruik de bridge-tabel ook voor wifi- en mesh-aansluitingen. Rechtstreeks gemelde wifi-associaties hebben voorrang.

## 0.9.7

- Accepteert Zyxel-sensor-ID’s met of zonder `sensor.` en meldt fouten per configuratieveld.
- Gedateerde meldingen voor uitlezing, storingen, herstel van verbindingen, versieovergangen en back-upacties.

## 0.9.6

- Vergelijk de bestaande Home Assistant-modemtellers naast OpenWrt WAN en de HA-server.

## 0.9.5

- Optioneel modem tussen internet en OpenWrt op de netwerkkaart, met instelbare naam en beheer-IP.

## 0.9.4

- Plaats OpenWrt centraal en verdeel alle apparaten rondom de router. Groepen zijn standaard open.
- Toon wifi per frequentieband via iwinfo of hostapd. Toon een LAN-poort als de bridge-tabel die bevestigt.

## 0.9.2

- Interactieve netwerkkaart met versleepbare knooppunten, zoom, verschuiven, zoeken en uitklapbare apparaatgroepen.

## 0.9.1

- Compacte apparatenwolk met zoekveld, gegroepeerd per wifi-netwerk of onbekende verbinding.
- IP-, MAC- en verkeersdetails verschijnen bij selectie van een apparaat.

## 0.9.0

- Bekende OpenWrt-apparaatnamen staan in de kolom **Domein / apparaat**. Het MAC-adres blijft onder het IP-adres zichtbaar.
- **Apparaten** bevat een netwerkdiagram met OpenWrt, zichtbare wifi-clients en apparaten waarvan de verbinding onbekend is. Gemeten apparaten zijn aanklikbaar.

## 0.8.0

- IP-adressen in **Server**, **Apps** en **IP-adressen** tonen de huidige apparaatnaam en het MAC-adres uit OpenWrt, indien bekend.
- Dubbelzinnige IP-adressen krijgen geen apparaatkoppeling. Apparaatnamen en MAC-adressen zijn doorzoekbaar in de tabellen.

## 0.7.0

- Zoek en sorteer in alle verkeerstabellen. Klik op een kolomkop om de sorteerrichting te wijzigen.
- Zoek publieke IP-adressen via IPinfo op voor ASN, netwerkorganisatie en organisatiedomein. Dit werkt met een IPinfo Lite-token en wordt op verzoek uitgevoerd.

## 0.6.0

- **Apparaten** toont upload en download per wifi- of bekabeld apparaat via OpenWrt Bandwidth Monitor.
- Klik op een apparaat om de grafiek te filteren. IPv4- en IPv6-verkeer met hetzelfde MAC-adres wordt samengevoegd.

## 0.5.0

- **Server** toont de grootste bronnen en bestemmingen op de serverinterface, inclusief verkeer dat niet afzonderlijk onder **Apps** zichtbaar is.
- De tabel toont domein indien herkenbaar, IP-adres, adrestype, protocol, poort en upload en download. Bestaande totalen blijven bewaard.

## 0.4.0

- HA-Bandwidth leest WAN-upload en -download rechtstreeks uit OpenWrt via ubus.
- **OpenWrt vergelijken** toont het WAN-verkeer van alle apparaten achter de router naast het verkeer van de HA-server.
- Bestaande gegevens en back-ups blijven behouden. Oude WAN-metingen via Home Assistant-sensoren worden apart gehouden van de nieuwe OpenWrt-metingen.

## 0.3.0

- Nieuwe tab **Back-up** voor het downloaden en terugzetten van de meetdatabase, met een automatische kopie van vóór het terugzetten.
- Nieuwe tab **Modem vergelijken** met een gezamenlijke grafiek en aparte upload- en downloadtotalen voor de modem en de HA-server.
- Modemmetingen worden opgehaald via twee instelbare cumulatieve Home Assistant-sensoren.

## 0.2.0

- Klik op een appnaam om de bestemmingen voor de gekozen dag, week, maand of het jaar te bekijken.
- Per bestemming zie je het IP-adres, het protocol, de poort en de hoeveelheid download en upload. Waar beschikbaar wordt de domeinnaam getoond met de herkomst TLS of DNS.
- De bestemmingsmeting werkt voor apps op een Docker-bridge. Verkeer van apps op het gedeelde hostnetwerk blijft opgenomen in de servermeting.
- Bestaande verkeerstotalen blijven bewaard. De bestemmingshistorie begint na deze update.

## 0.1.0

- Eerste versie met upload- en downloadgrafieken voor serververkeer, apps en IP-adressen.
- Dag-, week-, maand- en jaaroverzichten met lokale opslag in SQLite.

