export function mountDashboard(document, fetch, pageUrl, shared) {

const locales = {nl: "nl-NL", en: "en-GB", es: "es-ES", de: "de-DE"};
const translationColumn = {en: 0, es: 1, de: 2};
const translations = new Map([
  ["Start",["Home","Inicio","Start"]],
  ["Netwerk",["Network","Red","Netzwerk"]],
  ["Meetgeschiedenis",["Measurement history","Historial de mediciones","Messverlauf"]],
  ["Wifi-stabiliteit",["Wi-Fi stability","Estabilidad wifi","WLAN-Stabilität"]],
  ["Diagnose",["Diagnostics","Diagnóstico","Diagnose"]],
  ["Verbindingen en overige metingen",["Connections and other readings","Conexiones y otras mediciones","Verbindungen und weitere Messwerte"]],
  ["Meer routergrafieken",["More router charts","Más gráficos del router","Weitere Routerdiagramme"]],
  ["Routeroverzicht",["Router overview","Vista general del router","Routerübersicht"]],
  ["Uitleesproblemen",["Read errors","Errores de lectura","Auslesefehler"]],
  ["Router TCP · totaal sinds herstart",["Router TCP · total since restart","TCP del router · total desde el reinicio","Router-TCP · Gesamtwert seit Neustart"]],
  ["Wachten op de eerste TCP-meting.",["Waiting for the first TCP reading.","Esperando la primera medición de TCP.","Warten auf den ersten TCP-Messwert."]],
  ["Geen routerlogs ontvangen in deze periode.",["No router logs received for this period.","No se recibieron registros del router en este periodo.","Für diesen Zeitraum wurden keine Routerprotokolle empfangen."]],
  ["Geen onderbrekingen gevonden in de ontvangen logs.",["No interruptions found in the received logs.","No se encontraron interrupciones en los registros recibidos.","Keine Unterbrechungen in den empfangenen Protokollen gefunden."]],
  ["Wifi-stabiliteit per apparaat",["Wi-Fi stability by device", "Estabilidad wifi por dispositivo", "WLAN-Stabilität je Gerät"]],
  ["Periode wifi-stabiliteit",["Wi-Fi reporting period", "Periodo de estabilidad wifi", "Zeitraum der WLAN-Stabilität"]],
  ["Wifi-onderbrekingen per uur",["Wi-Fi interruptions per hour", "Interrupciones wifi por hora", "WLAN-Unterbrechungen pro Stunde"]],
  ["Top 10 instabiele apparaten",["10 least stable devices", "Los 10 dispositivos menos estables", "Die 10 instabilsten Geräte"]],
  ["Verbindingsprobleem",["Connection problem", "Problema de conexión", "Verbindungsproblem"]],
  ["Oorzaak onbekend",["Unknown cause", "Causa desconocida", "Unbekannte Ursache"]],
  ["Inactiviteit",["Inactivity", "Inactividad", "Inaktivität"]],
  ["Alle waargenomen wifi-apparaten",["All observed Wi-Fi devices", "Todos los dispositivos wifi detectados", "Alle erkannten WLAN-Geräte"]],
  ["Routermetingen rond onderbrekingen",["Router readings around interruptions", "Mediciones del router en torno a las interrupciones", "Routermesswerte rund um Unterbrechungen"]],
  ["Gemiddelden van metingen binnen twee minuten van een onderbreking en van de overige beschikbare metingen.",["Averages for readings within two minutes of an interruption and for the other available readings.", "Promedios de las mediciones a menos de dos minutos de una interrupción y del resto de mediciones disponibles.", "Mittelwerte der Messungen innerhalb von zwei Minuten um eine Unterbrechung sowie der übrigen verfügbaren Messungen."]],
  ["Meting",["Reading", "Medición", "Messwert"]],
  ["Rond onderbrekingen",["Around interruptions", "En torno a las interrupciones", "Rund um Unterbrechungen"]],
  ["Overige metingen",["Other readings", "Otras mediciones", "Übrige Messungen"]],
  ["Recente wifi-loggebeurtenissen",["Recent Wi-Fi log events", "Eventos recientes del registro wifi", "Aktuelle WLAN-Protokollereignisse"]],
  ["Classificatie",["Classification", "Clasificación", "Klassifizierung"]],
  ["Logregels",["Log lines", "Líneas del registro", "Protokollzeilen"]],
  ["Uren met onvolledige logdekking",["Hours with incomplete logs", "Horas con registros incompletos", "Stunden mit unvollständigen Protokollen"]],
  ["Metingen zonder beschikbaar wifi-log",["Readings without Wi-Fi logs", "Mediciones sin registro wifi", "Messungen ohne WLAN-Protokoll"]],
  ["Logregels zonder betrouwbare tijd",["Log lines without a reliable timestamp", "Líneas sin fecha y hora fiables", "Protokollzeilen ohne verlässlichen Zeitstempel"]],
  ["Metingen met ontbrekende klok, afwijkende tijdzone of klokverschil",["Readings with missing clock, time zone mismatch or clock skew", "Mediciones sin reloj, con otra zona horaria o con desfase", "Messungen mit fehlender Uhrzeit, anderer Zeitzone oder Zeitabweichung"]],
  ["geschat",["estimated", "estimado", "geschätzt"]],
  ["Klokverschil",["Clock skew", "Desfase del reloj", "Zeitabweichung"]],
  ["Geen onderbrekingen geregistreerd.",["No interruptions recorded.", "No se registraron interrupciones.", "Keine Unterbrechungen aufgezeichnet."]],
  ["Geen apparaten waargenomen.",["No devices observed.", "No se detectaron dispositivos.", "Keine Geräte erkannt."]],
  ["Tijd onbekend",["Unknown time", "Hora desconocida", "Unbekannte Uhrzeit"]],
  ["Geen gebeurtenissen geregistreerd.",["No events recorded.", "No se registraron eventos.", "Keine Ereignisse aufgezeichnet."]],
  ["Wifi-geschiedenis wordt opgehaald.",["Loading Wi-Fi history.", "Cargando el historial wifi.", "WLAN-Verlauf wird geladen."]],
  ["Wifi-geschiedenis ophalen mislukt.",["Could not load Wi-Fi history.", "No se pudo cargar el historial wifi.", "WLAN-Verlauf konnte nicht geladen werden."]],
  ["Band onbekend",["Unknown band", "Banda desconocida", "Unbekanntes Band"]],
  ["Mogelijke bufferbloat: internetlatentie stijgt tijdens dataverkeer; dit is geen bewijs van verzadiging.",["Possible bufferbloat: internet latency rises during traffic; this does not prove saturation.","Posible bufferbloat: aumenta la latencia durante el tráfico; no demuestra saturación.","Möglicher Bufferbloat: Internetlatenz steigt bei Datenverkehr; kein Nachweis einer Auslastung."]],
  ["Routerlog",["Router log","Registro del router","Routerprotokoll"]],
  ["Microsoft Graph HTTPS unavailable",["Microsoft Graph HTTPS unavailable","Microsoft Graph HTTPS no disponible","Microsoft Graph HTTPS nicht erreichbar"]],
  ["OneDrive HTTPS unavailable",["OneDrive HTTPS unavailable","OneDrive HTTPS no disponible","OneDrive HTTPS nicht erreichbar"]],
  ["Router TCP retransmissions",["Router TCP retransmissions","Retransmisiones TCP del router","TCP-Neuübertragungen des Routers"]],
  ["Router TCP resets",["Router TCP resets","Reinicios TCP del router","TCP-Resets des Routers"]],
  ["Router-local TCP only",["Router-local TCP only","Solo TCP local del router","Nur routerlokales TCP"]],
  ["WAN RX errors",["WAN RX errors","Errores WAN RX","WAN-RX-Fehler"]],
  ["WAN TX errors",["WAN TX errors","Errores WAN TX","WAN-TX-Fehler"]],
  ["WAN RX drops",["WAN RX drops","Descartes WAN RX","WAN-RX-Verwerfungen"]],
  ["WAN TX drops",["WAN TX drops","Descartes WAN TX","WAN-TX-Verwerfungen"]],
  ["WAN unavailable",["WAN unavailable","WAN no disponible","WAN nicht verfügbar"]],
  ["WAN restored",["WAN restored","WAN restaurada","WAN wiederhergestellt"]],
  ["Filesystem",["Filesystem","Sistema de archivos","Dateisystem"]],
  ["Achtergrondmetingen lopen ook als dit tabblad gesloten is.",["Background measurements continue when this tab is closed.","Las mediciones continúan con esta pestaña cerrada.","Hintergrundmessungen laufen auch bei geschlossenem Tab."]],
  ["Latentie onder belasting · ca. 30 seconden",["Loaded latency · about 30 seconds","Latencia bajo carga · unos 30 segundos","Latenz unter Last · ca. 30 Sekunden"]],
  ["Deze handmatige test verstuurt maximaal 32 MiB en haalt maximaal 64 MiB op bij Cloudflare.",["This manual test sends up to 32 MiB and downloads up to 64 MiB from Cloudflare.","Esta prueba manual envía hasta 32 MiB y descarga hasta 64 MiB de Cloudflare.","Der manuelle Test sendet bis zu 32 MiB und lädt bis zu 64 MiB von Cloudflare."]],
  ["Latentie onder belasting",["Loaded latency","Latencia bajo carga","Latenz unter Last"]],
  ["P95 in rust",["Idle P95","P95 en reposo","P95 im Leerlauf"]],
  ["P95 tijdens download",["Download P95","P95 durante descarga","P95 beim Download"]],
  ["P95 tijdens upload",["Upload P95","P95 durante subida","P95 beim Upload"]],
  ["Een streep betekent dat er tijdens de overdracht te weinig geldige pingantwoorden waren.",["A dash means the transfer window contained too few valid ping replies.","Un guion indica que hubo muy pocas respuestas de ping válidas durante la transferencia.","Ein Strich bedeutet, dass es während der Übertragung zu wenige gültige Ping-Antworten gab."]],
  ["Gemeten belasting: download {down} · upload {up}.",["Measured load: download {down} · upload {up}.","Carga medida: descarga {down} · subida {up}.","Gemessene Last: Download {down} · Upload {up}."]],
  ["Netwerkgeschiedenis · laatste 24 uur",["Network history · last 24 hours","Historial de red · últimas 24 horas","Netzwerkverlauf · letzte 24 Stunden"]],
  ["Elke vijf minuten meet HA-Bandwidth ping, pakketverlies en jitter. De verkeergrafiek toont de gemeten snelheid rond hetzelfde tijdstip.",["HA-Bandwidth measures ping, packet loss and jitter every five minutes. The traffic chart shows the rate measured around the same time.","HA-Bandwidth mide ping, pérdida y fluctuación cada cinco minutos. El gráfico muestra el tráfico medido alrededor de ese momento.","HA-Bandwidth misst Ping, Paketverlust und Jitter alle fünf Minuten. Das Verkehrsdiagramm zeigt die ungefähr zeitgleich gemessene Rate."]],
  ["P95-ping over 24 uur",["P95 ping over 24 hours","Ping P95 en 24 horas","P95-Ping über 24 Stunden"]],
  ["Jitter over 24 uur",["Jitter over 24 hours","Fluctuación en 24 horas","Jitter über 24 Stunden"]],
  ["Pakketverlies over 24 uur",["Packet loss over 24 hours","Pérdida de paquetes en 24 horas","Paketverlust über 24 Stunden"]],
  ["Download en upload over 24 uur",["Download and upload over 24 hours","Descarga y subida en 24 horas","Download und Upload über 24 Stunden"]],
  ["Recente afwijkingen",["Recent anomalies","Anomalías recientes","Letzte Auffälligkeiten"]],
  ["Afwijking",["Anomaly","Anomalía","Auffälligkeit"]],
  ["Download / upload",["Download / upload","Descarga / subida","Download / Upload"]],
  ["Geen afwijkingen gemeten.",["No anomalies measured.","No se midieron anomalías.","Keine Auffälligkeiten gemessen."]],
  ["Wachten op de eerste achtergrondmeting.",["Waiting for the first background measurement.","Esperando la primera medición en segundo plano.","Warten auf die erste Hintergrundmessung."]],
  ["Wifi- en mesh-diagnose per apparaat",["Per-device Wi-Fi and mesh diagnostics","Diagnóstico de wifi y malla por dispositivo","WLAN- und Mesh-Diagnose pro Gerät"]],
  ["Signaalsterkte",["Signal strength","Intensidad de señal","Signalstärke"]],
  ["Ruis",["Noise","Ruido","Rauschen"]],
  ["Hertransmissies sinds vorige meting",["Retries since the previous reading","Reintentos desde la lectura anterior","Wiederholungen seit der letzten Messung"]],
  ["Mislukte verzendingen sinds vorige meting",["Failed transmissions since the previous reading","Transmisiones fallidas desde la lectura anterior","Fehlgeschlagene Übertragungen seit der letzten Messung"]],
  ["Geen wisselingen waargenomen.",["No changes observed.","No se observaron cambios.","Keine Wechsel beobachtet."]],
  ["Stel OpenWrt in om wifi en mesh te meten.",["Configure OpenWrt to measure Wi-Fi and mesh.","Configura OpenWrt para medir el wifi y la malla.","Konfiguriere OpenWrt für WLAN- und Mesh-Messung."]],
  ["OpenWrt heeft nog geen wifi- of mesh-apparaten gerapporteerd.",["OpenWrt has not reported Wi-Fi or mesh devices yet.","OpenWrt aún no ha informado de dispositivos wifi o de malla.","OpenWrt hat noch keine WLAN- oder Mesh-Geräte gemeldet."]],
  ["OpenWrt toont de aansluitingen die de gekoppelde router kan waarnemen.",["OpenWrt shows the connections visible to the linked router.","OpenWrt muestra las conexiones visibles para el router enlazado.","OpenWrt zeigt die für den verbundenen Router sichtbaren Verbindungen."]],
  ["Meetpunt kiezen",["Choose a data point","Elegir punto de medición","Messpunkt auswählen"]],
  ["Vergroten",["Expand","Ampliar","Vergrößern"]],
  ["Vertraging tijdens deze test",["Latency during this test","Latencia durante esta prueba","Latenz während dieses Tests"]],
  ["Verlies over tijd",["Loss over time","Pérdidas a lo largo del tiempo","Verluste im Zeitverlauf"]],
  ["Router, Cloudflare en Quad9 tonen ping. NextDNS toont DNS-reactietijd en mislukte DNS-opvragen.",["Router, Cloudflare and Quad9 show ping. NextDNS shows DNS response times and failed DNS requests.","Router, Cloudflare y Quad9 muestran el ping. NextDNS muestra la latencia DNS y las consultas fallidas.","Router, Cloudflare und Quad9 zeigen Ping. NextDNS zeigt DNS-Antwortzeiten und fehlgeschlagene Anfragen."]],
  ["Jittertest · ca. 2 minuten",["Jitter test · about 2 minutes","Prueba de fluctuación · unos 2 minutos","Jitter-Test · ca. 2 Minuten"]],
  ["Jitter tijdens deze test",["Jitter during this test","Fluctuación durante esta prueba","Jitter während dieses Tests"]],
  ["Gemiddelde jitter over tijd",["Average jitter over time","Fluctuación media a lo largo del tiempo","Durchschnittlicher Jitter im Zeitverlauf"]],
  ["Meetinterval voor deze vergelijking: {interval} s.",["Sampling interval for this comparison: {interval} s.","Intervalo de muestreo para esta comparación: {interval} s.","Messintervall für diesen Vergleich: {interval} s."]],
  ["Langste uitvalreeks",["Longest run of lost pings","Mayor racha de pings perdidos","Längste Folge verlorener Pings"]],
  ["P95 ping",["P95 ping","Ping P95","P95 Ping"]],
  ["P95 jitter",["P95 jitter","Fluctuación P95","P95 Jitter"]],
  ["P95 laat de waarde zien waar 95% van de meetpunten op of onder blijft. De uitvalreeks telt gemiste pings achter elkaar.",["P95 is the value that 95% of measurements are at or below. The longest run counts consecutive missed pings.","P95 es el valor que no supera el 95 % de las mediciones. La racha cuenta los pings perdidos consecutivos.","Bei oder unter P95 liegen 95 % der Messwerte. Die Verlustserie zählt aufeinanderfolgende ausgefallene Pings."]],
  ["IPv4 DNS-server 1",["IPv4 DNS server 1","Servidor DNS IPv4 1","IPv4-DNS-Server 1"]],
  ["IPv4 DNS-server 2",["IPv4 DNS server 2","Servidor DNS IPv4 2","IPv4-DNS-Server 2"]],
  ["Vul de IPv4-adressen uit je NextDNS-configuratie in om per server gewone DNS via UDP-poort 53 te testen.",["Enter the IPv4 addresses from your NextDNS setup to test plain DNS over UDP port 53 on each server.","Introduce las direcciones IPv4 de NextDNS para probar el DNS normal mediante el puerto UDP 53 de cada servidor.","Gib die IPv4-Adressen aus deiner NextDNS-Konfiguration ein, um klassisches DNS über UDP-Port 53 je Server zu testen."]],
  ["Vul geldige IPv4-adressen van NextDNS in.",["Enter valid NextDNS IPv4 addresses.","Introduce direcciones IPv4 válidas de NextDNS.","Gib gültige IPv4-Adressen von NextDNS ein."]],
  ["Beide IPv6-adressen gaven geen antwoord. Gebruik je NextDNS via IPv6, controleer dan de IPv6-route vanaf Home Assistant en uitgaand DNS-verkeer op poort 53.",["Neither IPv6 address replied. If you use NextDNS over IPv6, check the IPv6 route from Home Assistant and outbound DNS on port 53.","Ninguna dirección IPv6 respondió. Si usas NextDNS mediante IPv6, comprueba la ruta desde Home Assistant y las consultas salientes en el puerto 53.","Keine IPv6-Adresse antwortete. Bei NextDNS über IPv6 prüfe die IPv6-Route ab Home Assistant und ausgehendes DNS an Port 53."]],
  ["Huidige netwerkstatus",["Current network status","Estado actual de la red","Aktueller Netzwerkstatus"]],
  ["NextDNS instellen",["Set up NextDNS","Configurar NextDNS","NextDNS einrichten"]],
  ["NextDNS-profiel-ID",["NextDNS profile ID","ID de perfil NextDNS","NextDNS-Profil-ID"]],
  ["Met een profiel-ID test de app NextDNS via HTTPS, TLS en beide IPv6-adressen. De DNS van Home Assistant wordt apart gemeten.",["With a profile ID, the app checks NextDNS over HTTPS, TLS and both IPv6 addresses. The Home Assistant resolver is measured separately.","Con el ID de perfil, la aplicación prueba NextDNS por HTTPS, TLS y ambas direcciones IPv6. El DNS de Home Assistant se mide por separado.","Mit einer Profil-ID prüft die App NextDNS über HTTPS, TLS und beide IPv6-Adressen. Der Home Assistant-Resolver wird separat gemessen."]],
  ["Ping tijdens deze test",["Ping during this test","Ping durante esta prueba","Ping während dieses Tests"]],
  ["Pakketverlies over tijd",["Packet loss over time","Pérdida de paquetes a lo largo del tiempo","Paketverlust im Zeitverlauf"]],
  ["NextDNS rechtstreeks",["Direct NextDNS","NextDNS directo","Direktes NextDNS"]],
  ["Laatst gemeten om {time}",["Last measured at {time}","Última medición a las {time}","Zuletzt gemessen um {time}"]],
  ["Metingen ouder dan vijf minuten worden automatisch vernieuwd zolang dit tabblad open is.",["Measurements older than five minutes are refreshed while this tab is open.","Las mediciones de más de cinco minutos se actualizan mientras esta pestaña esté abierta.","Messungen, die älter als fünf Minuten sind, werden bei geöffnetem Tab aktualisiert."]],
  ["Er is nog geen meting beschikbaar.",["No measurement is available yet.","Aún no hay mediciones disponibles.","Noch keine Messung verfügbar."]],
  ["Lokaal netwerk",["Local network","Red local","Lokales Netzwerk"]],
  ["Internet",["Internet","Internet","Internet"]],
  ["DNS via Home Assistant",["DNS from Home Assistant","DNS desde Home Assistant","DNS von Home Assistant"]],
  ["Stabiel",["Stable","Estable","Stabil"]],
  ["Aandacht nodig",["Needs attention","Requiere atención","Handlungsbedarf"]],
  ["Onbereikbaar",["Unreachable","Inaccesible","Nicht erreichbar"]],
  ["Onvoldoende gegevens",["Insufficient data","Datos insuficientes","Unzureichende Daten"]],
  ["{received}/{sent} geslaagd",["{received}/{sent} successful","{received}/{sent} correctas","{received}/{sent} erfolgreich"]],
  ["{loss} verlies · {latency} gemiddeld",["{loss} loss · {latency} average","{loss} de pérdida · {latency} de media","{loss} Verlust · {latency} im Mittel"]],
  ["Start een nieuwe test voor de pinggrafiek.",["Start a new test to see the ping chart.","Inicia una prueba nueva para ver el gráfico de ping.","Starte einen neuen Test für das Ping-Diagramm."]],
  ["Punten zonder antwoord blijven leeg in de pinggrafiek.",["Missed replies leave gaps in the ping chart.","El gráfico deja huecos cuando no hay respuesta.","Ausbleibende Antworten erscheinen als Lücken im Ping-Diagramm."]],
  ["Opgeslagen. Start een test om het profiel te controleren.",["Saved. Start a test to check the profile.","Guardado. Inicia una prueba para comprobar el perfil.","Gespeichert. Starte einen Test zur Profilprüfung."]],
  ["NextDNS-instelling opslaan mislukt.",["Could not save the NextDNS setting.","No se pudo guardar el ajuste de NextDNS.","Die NextDNS-Einstellung konnte nicht gespeichert werden."]],
  ["Vul de zes tekens van je NextDNS-profiel in.",["Enter the six characters of your NextDNS profile.","Introduce los seis caracteres de tu perfil NextDNS.","Gib die sechs Zeichen deines NextDNS-Profils ein."]],
  ["NextDNS via HTTPS werkt rechtstreeks, terwijl DNS via Home Assistant hapert. Controleer of OpenWrt of AdGuard Home het juiste NextDNS-profiel doorgeeft.",["Direct NextDNS over HTTPS works, while DNS from Home Assistant has issues. Check that OpenWrt or AdGuard Home forwards to the right NextDNS profile.","NextDNS directo por HTTPS funciona, pero el DNS de Home Assistant presenta problemas. Comprueba si OpenWrt o AdGuard Home reenvía al perfil correcto.","Direktes NextDNS über HTTPS funktioniert, während DNS von Home Assistant Probleme zeigt. Prüfe die Weiterleitung zum richtigen Profil in OpenWrt oder AdGuard Home."]],
  ["De DNS van Home Assistant reageerde, maar de rechtstreekse NextDNS-test via HTTPS mislukte. Controleer het profiel-ID en toegang tot dns.nextdns.io op poort 443.",["Home Assistant DNS replied, but direct NextDNS over HTTPS failed. Check the profile ID and access to dns.nextdns.io on port 443.","El DNS de Home Assistant respondió, pero falló NextDNS directo por HTTPS. Comprueba el ID y el acceso a dns.nextdns.io en el puerto 443.","Home Assistant-DNS antwortete, aber direktes NextDNS über HTTPS schlug fehl. Prüfe Profil-ID und Zugriff auf dns.nextdns.io an Port 443."]],
  ["NextDNS via HTTPS werkt, terwijl TLS hapert. Gebruik je DNS-over-TLS, controleer dan poort 853 en je OpenWrt- of firewallregels.",["NextDNS over HTTPS works while TLS has issues. If you use DNS-over-TLS, check port 853 and your OpenWrt or firewall rules.","NextDNS por HTTPS funciona, pero TLS tiene problemas. Si usas DNS sobre TLS, comprueba el puerto 853 y las reglas de OpenWrt o del cortafuegos.","NextDNS über HTTPS funktioniert, während TLS Probleme zeigt. Prüfe bei DNS-over-TLS Port 853 und die OpenWrt- oder Firewall-Regeln."]],
  ["Netwerkstabiliteit",["Network stability","Estabilidad de red","Netzwerkstabilität"]],
  ["De test meet vanaf Home Assistant. Heb je vooral problemen op wifi? Vergelijk de resultaten met een test op het apparaat dat last heeft.",["The test runs from Home Assistant. If problems mainly affect Wi-Fi, compare the results with a test from the affected device.","La prueba se realiza desde Home Assistant. Si los problemas se concentran en el wifi, compara los resultados con una prueba desde el dispositivo afectado.","Der Test läuft von Home Assistant aus. Bei WLAN-Problemen vergleiche die Ergebnisse mit einem Test auf dem betroffenen Gerät."]],
  ["Testduur",["Test duration","Duración de la prueba","Testdauer"]],
  ["Snelle test · ca. 15–30 seconden",["Quick test · about 15–30 seconds","Prueba rápida · unos 15–30 segundos","Schnelltest · ca. 15–30 Sekunden"]],
  ["Uitgebreide test · ca. 1 minuut",["Extended test · about 1 minute","Prueba ampliada · alrededor de 1 minuto","Ausführlicher Test · ca. 1 Minute"]],
  ["Start netwerktest",["Start network test","Iniciar prueba de red","Netzwerktest starten"]],
  ["Eerdere metingen",["Previous measurements","Mediciones anteriores","Frühere Messungen"]],
  ["Advies op basis van de meting",["Advice based on this test","Consejos según la medición","Empfehlungen zur Messung"]],
  ["Meetresultaten",["Test results","Resultados de la prueba","Messergebnisse"]],
  ["Doel",["Target","Destino","Ziel"]],
  ["Antwoorden",["Replies","Respuestas","Antworten"]],
  ["Pakketverlies",["Packet loss","Pérdida de paquetes","Paketverlust"]],
  ["Gemiddeld",["Average","Media","Mittelwert"]],
  ["Piek",["Peak","Pico","Spitzenwert"]],
  ["Jitter",["Jitter","Fluctuación","Jitter"]],
  ["TCP 443 bij start",["TCP 443 at start","TCP 443 al inicio","TCP 443 zu Beginn"]],
  ["Jitter is het gemiddelde verschil in vertraging tussen opeenvolgende pingantwoorden.",["Jitter is the average difference in round-trip time between consecutive ping replies.","La fluctuación es la diferencia media de latencia entre respuestas de ping consecutivas.","Jitter ist die durchschnittliche Latenzdifferenz zwischen aufeinanderfolgenden Ping-Antworten."]],
  ["Netwerktest loopt…",["Network test running…","Prueba de red en curso…","Netzwerktest läuft…"]],
  ["Nog geen netwerktest uitgevoerd.",["No network test has run yet.","Todavía no se ha realizado ninguna prueba de red.","Es wurde noch kein Netzwerktest ausgeführt."]],
  ["Netwerkmetingen ophalen mislukt.",["Could not load network measurements.","No se pudieron cargar las mediciones de red.","Netzwerkmessungen konnten nicht geladen werden."]],
  ["Netwerktest starten mislukt.",["Could not start the network test.","No se pudo iniciar la prueba de red.","Netzwerktest konnte nicht gestartet werden."]],
  ["De netwerktest of het opslaan van het resultaat is mislukt. Bekijk het app-logboek.",["The network test or saving its result failed. Check the app log.","La prueba de red o el guardado del resultado ha fallado. Consulta el registro de la aplicación.","Der Netzwerktest oder das Speichern des Ergebnisses ist fehlgeschlagen. Prüfe das App-Protokoll."]],
  ["Router of gateway",["Router or gateway","Router o puerta de enlace","Router oder Gateway"]],
  ["Bereikbaar",["Reachable","Accesible","Erreichbar"]],
  ["Geen TCP-verbinding",["No TCP connection","Sin conexión TCP","Keine TCP-Verbindung"]],
  ["{value} ms",["{value} ms","{value} ms","{value} ms"]],
  ["{value}%",["{value}%","{value}%","{value} %"]],
  ["DNS via Home Assistant · {received}/{sent} geslaagd · gemiddeld {average} · piek {peak}",["DNS from Home Assistant · {received}/{sent} successful · average {average} · peak {peak}","DNS desde Home Assistant · {received}/{sent} correctas · media {average} · pico {peak}","DNS von Home Assistant · {received}/{sent} erfolgreich · Mittelwert {average} · Spitzenwert {peak}"]],
  ["Geen antwoorden van de router gemeten. Controleer het OpenWrt-adres of de standaardgateway en kijk of de router ping toestaat.",["No router replies were measured. Check the OpenWrt address or default gateway and whether the router allows ping.","No se registraron respuestas del router. Comprueba la dirección de OpenWrt o la puerta de enlace y si el router permite el ping.","Vom Router wurden keine Antworten gemessen. Prüfe die OpenWrt-Adresse oder das Standardgateway und ob der Router Ping erlaubt."]],
  ["De meting naar de router vertoont verlies of pieken. Controleer de kabel en switchpoort van Home Assistant. Gebruikt Home Assistant wifi of mesh, test dan ook via een kabel.",["The router test shows loss or spikes. Check the Home Assistant cable and switch port. If Home Assistant uses Wi-Fi or mesh, also test over Ethernet.","La prueba al router muestra pérdidas o picos. Revisa el cable y el puerto del switch de Home Assistant. Si Home Assistant usa wifi o malla, prueba también por Ethernet.","Die Messung zum Router zeigt Verluste oder Spitzen. Prüfe Kabel und Switch-Port von Home Assistant. Bei WLAN oder Mesh teste zusätzlich per Ethernet."]],
  ["Een TCP-verbinding lukte, terwijl beide internetdoelen geen pingantwoord gaven. ICMP kan onderweg worden gefilterd.",["A TCP connection succeeded while neither internet target replied to ping. ICMP may be filtered along the path.","Se pudo establecer una conexión TCP, pero ninguno de los destinos de internet respondió al ping. Puede haber un filtro ICMP en la ruta.","Eine TCP-Verbindung war möglich, während beide Internetziele nicht auf Ping antworteten. ICMP kann unterwegs gefiltert werden."]],
  ["Geen van beide internetdoelen was via ping of TCP bereikbaar tijdens de test. Controleer de WAN-status van OpenWrt, de modemverbinding en de logboeken rond dit tijdstip.",["Neither internet target could be reached by ping or TCP during the test. Check OpenWrt WAN status, the modem link and logs around this time.","Ningún destino de internet respondió por ping ni TCP durante la prueba. Revisa el estado WAN de OpenWrt, la conexión del módem y los registros de ese momento.","Keines der Internetziele war per Ping oder TCP erreichbar. Prüfe den WAN-Status in OpenWrt, den Modem-Link und die Protokolle zu diesem Zeitpunkt."]],
  ["Beide internetdoelen vertonen verlies of pieken. Vergelijk met de routermeting en kijk in Live of upload of download rond die tijd piekte. Blijven de afwijkingen terugkomen terwijl de router stabiel meet, controleer dan de modem- en WAN-logboeken.",["Both internet targets show loss or spikes. Compare with the router results and check Live for upload or download spikes. If the issues recur while the router tests cleanly, check the modem and WAN logs.","Ambos destinos de internet muestran pérdidas o picos. Compara con el router y busca picos de tráfico en En directo. Si el problema se repite con el router estable, revisa los registros del módem y la WAN.","Beide Internetziele zeigen Verluste oder Spitzen. Vergleiche mit der Routermessung und prüfe Live auf Übertragungsspitzen. Wenn das bei stabiler Routermessung wiederkehrt, prüfe Modem- und WAN-Protokolle."]],
  ["De twee internetdoelen geven verschillende resultaten. Herhaal de test om te zien of steeds hetzelfde doel afwijkt.",["The two internet targets show different results. Repeat the test to see if the same target keeps showing issues.","Los dos destinos de internet muestran resultados distintos. Repite la prueba para ver si siempre falla el mismo destino.","Die beiden Internetziele liefern unterschiedliche Ergebnisse. Wiederhole den Test und prüfe, ob immer dasselbe Ziel auffällt."]],
  ["Internet via IP was bereikbaar, terwijl een of meer DNS-opvragingen mislukten. Controleer welke DNS-server Home Assistant gebruikt. Gebruikt die AdGuard Home, kijk dan naar mislukte queries en upstream-fouten.",["An internet IP was reachable, while one or more DNS lookups failed. Check which DNS server Home Assistant uses. If it uses AdGuard Home, look for failed queries and upstream errors.","Se pudo acceder a una IP de internet, pero fallaron consultas DNS. Comprueba qué servidor DNS utiliza Home Assistant. Si usa AdGuard Home, revisa las consultas fallidas y los errores de los servidores DNS ascendentes.","Eine Internet-IP war erreichbar, während DNS-Abfragen fehlschlugen. Prüfe den DNS-Server von Home Assistant. Bei AdGuard Home sieh nach fehlgeschlagenen Abfragen und Upstream-Fehlern."]],
  ["Een of meer DNS-opvragingen mislukten. Controleer eerst de bereikbaarheid van internet en herhaal daarna de test.",["One or more DNS lookups failed. Check internet reachability first, then repeat the test.","Fallaron una o más consultas DNS. Comprueba primero el acceso a internet y repite la prueba.","Eine oder mehrere DNS-Abfragen schlugen fehl. Prüfe zuerst die Internetverbindung und wiederhole dann den Test."]],
  ["DNS reageerde traag tijdens deze meting. Controleer de responstijden van je DNS-server en eventuele upstream-servers.",["DNS was slow during this test. Check response times on your DNS server and any upstream servers.","El DNS respondió lentamente. Comprueba los tiempos de respuesta de tu servidor DNS y de los servidores ascendentes.","DNS reagierte während dieses Tests langsam. Prüfe die Antwortzeiten deines DNS-Servers und seiner Upstream-Server."]],
  ["Tijdens deze meting zijn geen duidelijke afwijkingen gevonden. Herhaal de uitgebreide test op het moment dat je de storing merkt.",["No clear issues appeared during this test. Run the extended test again when you notice the problem.","No se detectaron anomalías claras en esta medición. Repite la prueba ampliada cuando notes el problema.","Bei dieser Messung sind keine deutlichen Auffälligkeiten aufgetreten. Wiederhole den ausführlichen Test, wenn das Problem auftritt."]],
  ["Dashboard downloaden mislukt.",["Could not download the dashboard.","No se pudo descargar el panel.","Das Dashboard konnte nicht heruntergeladen werden."]],
  ["Home Assistant-installatie controleren",["Check Home Assistant setup","Comprobar la instalación de Home Assistant","Home-Assistant-Einrichtung prüfen"]],
  ["Home Assistant-installatie",["Home Assistant setup","Instalación de Home Assistant","Home-Assistant-Einrichtung"]],
  ["De MQTT-broker ontvangt de meetwaarden. De MQTT-integratie maakt er entiteiten van in Home Assistant.",["The MQTT broker receives measurements. The MQTT integration turns them into Home Assistant entities.","El broker MQTT recibe las mediciones. La integración MQTT las convierte en entidades de Home Assistant.","Der MQTT-Broker empfängt Messwerte. Die MQTT-Integration stellt sie als Entitäten in Home Assistant bereit."]],
  ["Opnieuw controleren",["Check again","Comprobar de nuevo","Erneut prüfen"]],
  ["Sluiten",["Close","Cerrar","Schließen"]],
  ["Installatie wordt gecontroleerd…",["Checking setup…","Comprobando instalación…","Einrichtung wird geprüft…"]],
  ["Alle controles zijn geslaagd.",["All checks passed.","Todas las comprobaciones son correctas.","Alle Prüfungen waren erfolgreich."]],
  ["Volg de onderstaande stappen en controleer daarna opnieuw.",["Follow the steps below, then check again.","Sigue los pasos siguientes y vuelve a comprobar.","Befolge die folgenden Schritte und prüfe danach erneut."]],
  ["De installatiecheck kon niet worden geladen. Probeer het opnieuw.",["Could not load the setup check. Try again.","No se pudo cargar la comprobación. Inténtalo de nuevo.","Die Prüfung konnte nicht geladen werden. Versuche es erneut."]],
  ["MQTT-broker",["MQTT broker","Broker MQTT","MQTT-Broker"]],
  ["MQTT-integratie",["MQTT integration","Integración MQTT","MQTT-Integration"]],
  ["Publicatie vanuit HA-Bandwidth",["Publishing from HA-Bandwidth","Publicación desde HA-Bandwidth","Veröffentlichung durch HA-Bandwidth"]],
  ["HA-Bandwidth-entiteiten",["HA-Bandwidth entities","Entidades de HA-Bandwidth","HA-Bandwidth-Entitäten"]],
  ["Gereed",["Ready","Listo","Bereit"]],
  ["Ontbreekt",["Missing","Falta","Fehlt"]],
  ["Nog niet gereed",["Not ready yet","Aún no está listo","Noch nicht bereit"]],
  ["Uitgeschakeld",["Disabled","Desactivado","Deaktiviert"]],
  ["Niet te controleren",["Could not verify","No se pudo comprobar","Prüfung nicht möglich"]],
  ["Installeer en start Mosquitto broker in de appstore, of start je bestaande MQTT-broker die bij Supervisor is geregistreerd.",["Install and start Mosquitto broker from the app store, or start your existing MQTT broker registered with Supervisor.","Instala e inicia Mosquitto broker desde la tienda de aplicaciones o inicia tu broker MQTT registrado en Supervisor.","Installiere und starte Mosquitto broker aus dem App-Store oder starte deinen bei Supervisor registrierten MQTT-Broker."]],
  ["Open appstore",["Open app store","Abrir tienda de aplicaciones","App-Store öffnen"]],
  ["Open Apparaten en diensten. Kies Configureren bij de gevonden MQTT-integratie, of kies Integratie toevoegen en zoek naar MQTT.",["Open Devices & services. Select Configure for discovered MQTT, or add an integration and search for MQTT.","Abre Dispositivos y servicios. Configura la integración MQTT detectada o añade una integración y busca MQTT.","Öffne Geräte und Dienste. Konfiguriere die erkannte MQTT-Integration oder füge eine Integration hinzu und suche nach MQTT."]],
  ["Open Apparaten en diensten",["Open Devices & services","Abrir Dispositivos y servicios","Geräte und Dienste öffnen"]],
  ["Zet publish_to_ha aan onder HA-Bandwidth → Configuratie en herstart de app.",["Enable publish_to_ha under HA-Bandwidth → Configuration and restart the app.","Activa publish_to_ha en HA-Bandwidth → Configuración y reinicia la aplicación.","Aktiviere publish_to_ha unter HA-Bandwidth → Konfiguration und starte die App neu."]],
  ["Wacht ongeveer een minuut nadat de broker is gestart. Controleer het HA-Bandwidth-logboek als dit zo blijft.",["Wait about a minute after the broker starts. Check the HA-Bandwidth log if this persists.","Espera aproximadamente un minuto después de iniciar el broker. Consulta el registro de HA-Bandwidth si el problema continúa.","Warte nach dem Brokerstart etwa eine Minute. Prüfe das HA-Bandwidth-Protokoll, falls der Status bleibt."]],
  ["Controleer of MQTT verbonden is met dezelfde broker en of MQTT Discovery aanstaat. Als je de sensoren hebt hernoemd, kijk dan bij het apparaat HA-Bandwidth.",["Check that MQTT is connected to the same broker and MQTT Discovery is enabled. If you renamed the sensors, check the HA-Bandwidth device.","Comprueba que MQTT esté conectado al mismo broker y que la detección MQTT esté activada. Si cambiaste el nombre de los sensores, consulta el dispositivo HA-Bandwidth.","Prüfe, ob MQTT mit demselben Broker verbunden und MQTT Discovery aktiviert ist. Wenn du Sensoren umbenannt hast, prüfe das Gerät HA-Bandwidth."]],
  ["Home Assistant of Supervisor gaf geen bruikbaar antwoord. Probeer het opnieuw zodra Home Assistant volledig is gestart.",["Home Assistant or Supervisor did not return a usable response. Try again after Home Assistant has started fully.","Home Assistant o Supervisor no devolvió una respuesta válida. Inténtalo de nuevo cuando Home Assistant haya iniciado por completo.","Home Assistant oder Supervisor lieferte keine verwertbare Antwort. Versuche es nach dem vollständigen Start von Home Assistant erneut."]],
  ["Home Assistant-dashboard downloaden",["Download Home Assistant dashboard","Descargar panel de Home Assistant","Home Assistant-Dashboard herunterladen"]],
  ["Dashboard",["Dashboard","Panel","Dashboard"]],
  ["Instellingen",["Settings","Configuración","Einstellungen"]],
  ["Beheer de koppeling met Home Assistant en het dashboard.",["Manage the Home Assistant connection and dashboard.","Gestiona la conexión con Home Assistant y el panel.","Verwalte die Home-Assistant-Verbindung und das Dashboard."]],
  ["Pagina",["Page","Página","Seite"]],
  ["Publiek IP",["Public IP","IP pública","Öffentliche IP"]],
  ["Lokaal / speciaal IP",["Local / special-use IP","IP local / de uso especial","Lokale IP / IP für besondere Zwecke"]],
  ["5G-modem via HA",["5G modem via HA","Módem 5G mediante HA","5G-Modem über HA"]],
  ["HA-server",["HA server","Servidor HA","HA-Server"]],
  ["beginstand gelezen, wacht op volgende meting",["initial reading recorded, waiting for the next measurement","lectura inicial registrada, esperando la siguiente medición","Ausgangswert erfasst, nächste Messung steht aus"]],
  ["tellers uitgelezen, maar deze zijn sinds de vorige meting niet veranderd",["counters read, unchanged since the previous measurement","contadores leídos, sin cambios desde la medición anterior","Zähler ausgelesen, seit der letzten Messung unverändert"]],
  ["verkeer gemeten",["traffic measured","tráfico medido","Datenverkehr gemessen"]],
  ["Taal",["Language","Idioma","Sprache"]],
  ["HOME ASSISTANT · NETWERK",["HOME ASSISTANT · NETWORK","HOME ASSISTANT · RED","HOME ASSISTANT · NETZWERK"]],
  ["Metingen ophalen…",["Loading measurements…","Cargando mediciones…","Messwerte werden geladen…"]],
  ["Meetbron",["Measurement source","Fuente de medición","Messquelle"]],
  ["Server",["Server","Servidor","Server"]],
  ["Apps",["Apps","Aplicaciones","Apps"]],
  ["IP-adressen",["IP addresses","Direcciones IP","IP-Adressen"]],
  ["Apparaten",["Devices","Dispositivos","Geräte"]],
  ["OpenWrt vergelijken",["Compare OpenWrt","Comparar OpenWrt","OpenWrt vergleichen"]],
  ["Back-up",["Backup","Copia de seguridad","Sicherung"]],
  ["Back-up van meetgegevens",["Measurement backup","Copia de seguridad de mediciones","Sicherung der Messdaten"]],
  ["Download een kopie van alle metingen. Terugzetten vervangt de huidige meetgegevens. De app bewaart vóór het terugzetten automatisch een herstelkopie.",["Download a copy of all measurements. Restoring replaces the current measurements. The app automatically saves a recovery copy before restoring.","Descarga una copia de todas las mediciones. Al restaurar se sustituyen las mediciones actuales. La aplicación guarda automáticamente una copia de recuperación antes de restaurar.","Lade eine Kopie aller Messwerte herunter. Beim Wiederherstellen werden die aktuellen Messdaten ersetzt. Die App speichert vorher automatisch eine Wiederherstellungskopie."]],
  ["Back-up downloaden",["Download backup","Descargar copia de seguridad","Sicherung herunterladen"]],
  ["Kopie van vóór het terugzetten downloaden",["Download pre-restore copy","Descargar copia previa a la restauración","Kopie vor der Wiederherstellung herunterladen"]],
  ["SQLite-back-up (max. 256 MiB)",["SQLite backup (max. 256 MiB)","Copia SQLite (máx. 256 MiB)","SQLite-Sicherung (max. 256 MiB)"]],
  ["Ik wil de huidige meetgegevens vervangen.",["I want to replace the current measurements.","Quiero sustituir las mediciones actuales.","Ich möchte die aktuellen Messdaten ersetzen."]],
  ["Back-up terugzetten",["Restore backup","Restaurar copia de seguridad","Sicherung wiederherstellen"]],
  ["Periode kiezen",["Choose a period","Elegir período","Zeitraum wählen"]],
  ["Periode",["Period","Período","Zeitraum"]],
  ["Dag",["Day","Día","Tag"]],
  ["Week",["Week","Semana","Woche"]],
  ["Maand",["Month","Mes","Monat"]],
  ["Jaar",["Year","Año","Jahr"]],
  ["Datum",["Date","Fecha","Datum"]],
  ["Vandaag",["Today","Hoy","Heute"]],
  ["Verkeer per bron",["Traffic by source","Tráfico por fuente","Datenverkehr nach Quelle"]],
  ["Bron",["Source","Fuente","Quelle"]],
  ["Download",["Download","Descarga","Download"]],
  ["Upload",["Upload","Subida","Upload"]],
  ["Totaal",["Total","Total","Gesamt"]],
  ["Bestemmingen",["Destinations","Destinos","Ziele"]],
  ["Domein / apparaat",["Domain / device","Dominio / dispositivo","Domain / Gerät"]],
  ["IP-adres",["IP address","Dirección IP","IP-Adresse"]],
  ["Type adres",["Address type","Tipo de dirección","Adresstyp"]],
  ["Protocol",["Protocol","Protocolo","Protokoll"]],
  ["Poort wederpartij",["Remote port","Puerto remoto","Gegenstellenport"]],
  ["Netwerkdiagram",["Network diagram","Diagrama de red","Netzwerkdiagramm"]],
  ["Zoek op naam, IP of MAC…",["Search by name, IP or MAC…","Buscar por nombre, IP o MAC…","Nach Name, IP oder MAC suchen…"]],
  ["Zoek in de apparatenwolk",["Search network devices","Buscar dispositivos de red","Netzwerkgeräte suchen"]],
  ["Zoomen op de netwerkkaart",["Zoom the network map","Ampliar o reducir el mapa de red","Netzwerkkarte zoomen"]],
  ["Uitzoomen",["Zoom out","Alejar","Verkleinern"]],
  ["Inzoomen",["Zoom in","Acercar","Vergrößern"]],
  ["Alles in beeld",["Fit all","Mostrar todo","Alles anzeigen"]],
  ["Interactieve netwerkkaart",["Interactive network map","Mapa de red interactivo","Interaktive Netzwerkkarte"]],
  ["Geen apparaten gevonden.",["No devices found.","No se encontraron dispositivos.","Keine Geräte gefunden."]],
  ["Toon verkeersgrafiek",["Show traffic chart","Mostrar gráfico de tráfico","Datenverkehrsdiagramm anzeigen"]],
  ["Verkeer over tijd",["Traffic over time","Tráfico a lo largo del tiempo","Datenverkehr im Zeitverlauf"]],
  ["Alle bronnen",["All sources","Todas las fuentes","Alle Quellen"]],
  ["● Download",["● Download","● Descarga","● Download"]],
  ["● Upload",["● Upload","● Subida","● Upload"]],
  ["HA-download",["HA download","Descarga de HA","HA-Download"]],
  ["HA-upload",["HA upload","Subida de HA","HA-Upload"]],
  ["Voor deze periode zijn nog geen metingen opgeslagen.",["No measurements have been saved for this period.","No hay mediciones guardadas para este período.","Für diesen Zeitraum wurden keine Messwerte gespeichert."]],
  ["Download boven de nullijn en upload eronder",["Download above zero and upload below","Descargas por encima de cero y subidas por debajo","Download oberhalb der Nulllinie, Upload darunter"]],
  ["Verkeer per netwerkinterface",["Traffic by network interface","Tráfico por interfaz de red","Datenverkehr nach Netzwerkschnittstelle"]],
  ["Klik op een regel om de grafiek en totalen op die bron te filteren.",["Select a row to filter the chart and totals by source.","Selecciona una fila para filtrar el gráfico y los totales por fuente.","Wähle eine Zeile aus, um Diagramm und Summen nach Quelle zu filtern."]],
  ["Gedeeld netwerk · geen aparte tellers",["Shared network · no separate counters","Red compartida · sin contadores propios","Gemeinsames Netzwerk · keine eigenen Zähler"]],
  ["Containers met een gedeeld netwerk",["Containers sharing a network","Contenedores con red compartida","Container mit gemeinsamem Netzwerk"]],
  ["Internetverkeer per wifi- of bekabeld apparaat via OpenWrt Bandwidth Monitor. Klik op een apparaat om alleen het verkeer daarvan te bekijken.",["Internet traffic per wireless or wired device via OpenWrt Bandwidth Monitor. Select a device to see its traffic.","Tráfico de Internet por dispositivo Wi-Fi o cableado mediante OpenWrt Bandwidth Monitor. Selecciona un dispositivo para ver su tráfico.","Internetverkehr pro WLAN- oder kabelgebundenem Gerät über OpenWrt Bandwidth Monitor. Wähle ein Gerät aus, um dessen Datenverkehr zu sehen."]],
  ["Verkeer per apparaat",["Traffic by device","Tráfico por dispositivo","Datenverkehr nach Gerät"]],
  ["OpenWrt WAN telt het internetverkeer van alle apparaten die via de router online gaan. De HA-server telt op zijn eigen netwerkinterface ook lokaal verkeer mee.",["OpenWrt WAN counts internet traffic for devices that connect through the router. The HA server also counts local traffic on its own network interface.","La WAN de OpenWrt cuenta el tráfico de Internet de los dispositivos conectados a través del router. El servidor HA también cuenta el tráfico local de su propia interfaz de red.","OpenWrt WAN zählt den Internetverkehr der Geräte, die über den Router online sind. Der HA-Server zählt auf seiner eigenen Netzwerkschnittstelle auch lokalen Datenverkehr."]],
  ["Netwerkinterface van de server. Lokaal verkeer en internetverkeer zitten in dit totaal.",["Server network interface. The total includes local and internet traffic.","Interfaz de red del servidor. El total incluye tráfico local y de Internet.","Netzwerkschnittstelle des Servers. Die Summe umfasst lokalen Datenverkehr und Internetverkehr."]],
  ["Verkeer van containers met eigen tellers. Dit kan intern Docker-verkeer bevatten en overlapt deels met het servertotaal.",["Traffic from containers with their own counters. This can include internal Docker traffic and partially overlaps with the server total.","Tráfico de contenedores con contadores propios. Puede incluir tráfico interno de Docker y coincidir en parte con el total del servidor.","Datenverkehr von Containern mit eigenen Zählern. Dieser kann internen Docker-Verkehr enthalten und sich teilweise mit der Serversumme überschneiden."]],
  ["Top 30 apps en containers",["Top 30 apps and containers","30 aplicaciones y contenedores principales","Top 30 Apps und Container"]],
  ["Bron-IP voor downloads en doel-IP voor uploads op de serverinterface. Dit zijn waargenomen IP-bytes.",["Source IP for downloads and destination IP for uploads on the server interface. These are observed IP bytes.","IP de origen para descargas e IP de destino para subidas en la interfaz del servidor. Son bytes IP observados.","Quell-IP für Downloads und Ziel-IP für Uploads an der Serverschnittstelle. Angezeigt werden beobachtete IP-Bytes."]],
  ["Top 30 IP-adressen",["Top 30 IP addresses","30 direcciones IP principales","Top 30 IP-Adressen"]],
  ["Filter deze tabel…",["Filter this table…","Filtrar esta tabla…","Diese Tabelle filtern…"]],
  ["Filter ",["Filter ","Filtrar ","Filtern: "]],
  ["verkeer",["traffic","tráfico","Datenverkehr"]],
  ["bestemmingen",["destinations","destinos","Ziele"]],
  ["vergelijking",["comparison","comparación","Vergleich"]],
  ["Apparaat zonder naam",["Unnamed device","Dispositivo sin nombre","Unbenanntes Gerät"]],
  ["Huidige apparaatkoppeling uit OpenWrt",["Current device association from OpenWrt","Asociación actual del dispositivo en OpenWrt","Aktuelle Gerätezuordnung aus OpenWrt"]],
  ["Zoek netwerk en domein op voor ",["Look up network and domain for ","Consultar red y dominio de ","Netzwerk und Domain nachschlagen für "]],
  ["Netwerk opzoeken…",["Looking up network…","Buscando red…","Netzwerk wird gesucht…"]],
  ["Geen netwerkgegevens gevonden.",["No network information found.","No se encontraron datos de red.","Keine Netzwerkdaten gefunden."]],
  ["Bekijk op IPinfo",["View on IPinfo","Ver en IPinfo","Auf IPinfo anzeigen"]],
  ["IPinfo ophalen mislukt.",["Could not load IPinfo.","No se pudo consultar IPinfo.","IPinfo konnte nicht geladen werden."]],
  ["Wijs een tijdvak aan voor de waarden.",["Point to a time slot to see its values.","Señala un intervalo para ver sus valores.","Zeige auf einen Zeitabschnitt, um die Werte zu sehen."]],
  ["Geen meting",["No measurement","Sin medición","Kein Messwert"]],
  ["Grootste bronnen en bestemmingen van de server",["Top server sources and destinations","Principales fuentes y destinos del servidor","Größte Quellen und Ziele des Servers"]],
  ["Bestemmingen · ",["Destinations · ","Destinos · ","Ziele · "]],
  ["Waargenomen IP-verkeer. TLS geeft een zichtbare domeinnaam aan. DNS is een aanwijzing.",["Observed IP traffic. TLS identifies a visible domain name. DNS indicates a possible match.","Tráfico IP observado. TLS identifica un dominio visible. DNS indica una posible coincidencia.","Beobachteter IP-Verkehr. TLS identifiziert einen sichtbaren Domainnamen. DNS weist auf eine mögliche Zuordnung hin."]],
  ["De bestemmingsmeting staat uit.",["Destination monitoring is disabled.","La medición de destinos está desactivada.","Die Zielmessung ist deaktiviert."]],
  ["Nog geen bronnen of bestemmingen gemeten voor deze periode. De serverdetails beginnen bij versie 0.5.0.",["No sources or destinations measured for this period. Server details are available starting with version 0.5.0.","No se han medido fuentes ni destinos para este período. Los detalles del servidor están disponibles desde la versión 0.5.0.","Für diesen Zeitraum wurden keine Quellen oder Ziele gemessen. Serverdetails sind ab Version 0.5.0 verfügbar."]],
  ["Geen bestemmingen gemeten voor deze app en periode.",["No destinations measured for this app and period.","No se han medido destinos para esta aplicación y este período.","Für diese App und diesen Zeitraum wurden keine Ziele gemessen."]],
  [" Bij download zie je het bron-IP. Bij upload zie je het doel-IP.",[" Downloads show the source IP. Uploads show the destination IP."," Las descargas muestran la IP de origen. Las subidas muestran la IP de destino."," Downloads zeigen die Quell-IP. Uploads zeigen die Ziel-IP."]],
  [" Apparaatnamen en MAC-adressen komen uit de huidige OpenWrt-lijst.",[" Device names and MAC addresses come from the current OpenWrt list."," Los nombres y las direcciones MAC provienen de la lista actual de OpenWrt."," Gerätenamen und MAC-Adressen stammen aus der aktuellen OpenWrt-Liste."]],
  [" De tabel toont de 100 grootste regels.",[" The table shows the 100 largest entries."," La tabla muestra las 100 entradas con más tráfico."," Die Tabelle zeigt die 100 größten Einträge."]],
  ["Overige verbindingen",["Other connections","Otras conexiones","Weitere Verbindungen"]],
  ["OpenWrt-interface actief: ",["OpenWrt interface active: ","Interfaz OpenWrt activa: ","OpenWrt-Schnittstelle aktiv: "]],
  ["OpenWrt is niet ingesteld.",["OpenWrt is not configured.","OpenWrt no está configurado.","OpenWrt ist nicht eingerichtet."]],
  ["Vul modem_download_entity en modem_upload_entity in bij Configuratie.",["Enter modem_download_entity and modem_upload_entity under Configuration.","Introduce modem_download_entity y modem_upload_entity en Configuración.","Trage modem_download_entity und modem_upload_entity unter Konfiguration ein."]],
  ["Nog geen modemmetingen voor deze periode.",["No modem measurements for this period yet.","Todavía no hay mediciones del módem para este período.","Für diesen Zeitraum liegen noch keine Modem-Messwerte vor."]],
  ["Aansluiting niet gemeten",["Connection not measured","Conexión sin medir","Verbindung nicht gemessen"]],
  [" apparaten · Sleep een knooppunt of de achtergrond. Zoom met het muiswiel of twee vingers.",[" devices · Drag a node or the background. Zoom with the mouse wheel or two fingers."," dispositivos · Arrastra un nodo o el fondo. Usa la rueda del ratón o dos dedos para cambiar el zoom."," Geräte · Ziehe einen Knoten oder den Hintergrund. Zoome mit dem Mausrad oder zwei Fingern."]],
  ["Nog geen apparaten beschikbaar.",["No devices available yet.","Todavía no hay dispositivos disponibles.","Noch keine Geräte verfügbar."]],
  ["Geen meting in deze periode.",["No measurement in this period.","No hay mediciones en este período.","Keine Messung in diesem Zeitraum."]],
  ["Interface onbekend",["Unknown interface","Interfaz desconocida","Unbekannte Schnittstelle"]],
  [" · laatste meetronde ",[" · last measurement at "," · última medición a las "," · letzte Messung um "]],
  [" · historie vanaf ",[" · history since "," · historial desde "," · Verlauf ab "]],
  ["Wachten op de eerste meetronde",["Waiting for the first measurement","Esperando la primera medición","Warte auf die erste Messung"]],
  ["OpenWrt-apparaatnamen niet beschikbaar. ",["OpenWrt device names are unavailable. ","Los nombres de dispositivos OpenWrt no están disponibles. ","OpenWrt-Gerätenamen sind nicht verfügbar. "]],
  ["Stel OpenWrt in onder HA-Bandwidth → Configuratie.",["Set up OpenWrt under HA-Bandwidth → Configuration.","Configura OpenWrt en HA-Bandwidth → Configuración.","Richte OpenWrt unter HA-Bandwidth → Konfiguration ein."]],
  ["IP-meting staat uit.",["IP monitoring is disabled.","La medición IP está desactivada.","Die IP-Messung ist deaktiviert."]],
  ["Actief zonder bruikbare tellers: ",["Active without usable counters: ","Activos sin contadores utilizables: ","Aktiv ohne nutzbare Zähler: "]],
  ["Gebruik Home Assistant voor automatische back-ups. Controleer of HA-Bandwidth is opgenomen. Bestaande lokale back-ups blijven beschikbaar.",["Use Home Assistant for automatic backups. Verify HA-Bandwidth is included. Existing local backups remain available.","Usa las copias automáticas de Home Assistant. Comprueba que HA-Bandwidth esté incluido. Se conservan las copias locales.","Nutze Home Assistant für automatische Sicherungen. Prüfe, ob HA-Bandwidth enthalten ist. Bestehende lokale Sicherungen bleiben erhalten."]],
  ["Automatische back-ups",["Automatic backups","Copias de seguridad automáticas","Automatische Sicherungen"]],
  ["Dinsdag t/m zondag een dagback-up, maandag een weekback-up. {count} van {limit} opgeslagen.",["Daily backup Tuesday through Sunday, weekly backup on Monday. {count} of {limit} saved.","Copia diaria de martes a domingo y semanal el lunes. {count} de {limit} guardadas.","Tägliche Sicherung von Dienstag bis Sonntag, wöchentliche Sicherung am Montag. {count} von {limit} gespeichert."]],
  ["Weekback-up",["Weekly backup","Copia semanal","Wöchentliche Sicherung"]],
  ["Dagback-up",["Daily backup","Copia diaria","Tägliche Sicherung"]],
  ["Terugzetten",["Restore","Restaurar","Wiederherstellen"]],
  ["Verwijderen",["Delete","Eliminar","Löschen"]],
  ["Deze back-up terugzetten? De huidige meetgegevens worden vervangen.",["Restore this backup? The current measurements will be replaced.","¿Restaurar esta copia? Se sustituirán las mediciones actuales.","Diese Sicherung wiederherstellen? Die aktuellen Messdaten werden ersetzt."]],
  ["Deze back-up definitief verwijderen?",["Permanently delete this backup?","¿Eliminar esta copia de forma permanente?","Diese Sicherung endgültig löschen?"]],
  ["De meetgegevens zijn teruggezet.",["Measurements restored.","Se han restaurado las mediciones.","Die Messdaten wurden wiederhergestellt."]],
  ["Back-up verwijderd.",["Backup deleted.","Copia eliminada.","Sicherung gelöscht."]],
  ["Het bestand is groter dan 256 MiB.",["The file exceeds 256 MiB.","El archivo supera los 256 MiB.","Die Datei ist größer als 256 MiB."]],
  ["Back-up terugzetten…",["Restoring backup…","Restaurando copia…","Sicherung wird wiederhergestellt…"]],
  ["Terugzetten mislukt. ",["Restore failed. ","No se pudo restaurar la copia. ","Wiederherstellung fehlgeschlagen. "]],
  ["Dashboard kon de metingen niet ophalen (",["Could not load measurements (","No se pudieron cargar las mediciones (","Messwerte konnten nicht geladen werden ("]],
  ["Deze back-up is niet meer beschikbaar.",["This backup is no longer available.","Esta copia ya no está disponible.","Diese Sicherung ist nicht mehr verfügbar."]],
  ["De bewerking is mislukt. Bekijk het app-logboek.",["The operation failed. Check the app log.","La operación falló. Consulta el registro de la aplicación.","Der Vorgang ist fehlgeschlagen. Prüfe das App-Protokoll."]],
  ["Dit bestand kon niet worden teruggezet als SQLite-back-up.",["This file could not be restored as a SQLite backup.","No se pudo restaurar este archivo como copia SQLite.","Diese Datei konnte nicht als SQLite-Sicherung wiederhergestellt werden."]],
  ["Het terugzetten of opslaan van de herstelkopie is mislukt.",["Could not restore the backup or save the recovery copy.","No se pudo restaurar la copia o guardar la copia de recuperación.","Die Sicherung konnte nicht wiederhergestellt oder die Wiederherstellungskopie nicht gespeichert werden."]],
  ["Het SQLite-bestand is beschadigd.",["The SQLite file is corrupt.","El archivo SQLite está dañado.","Die SQLite-Datei ist beschädigt."]],
  ["Dit bestand bevat geen ondersteunde HA-Bandwidth-database.",["This file does not contain a supported HA-Bandwidth database.","Este archivo no contiene una base de datos compatible de HA-Bandwidth.","Diese Datei enthält keine unterstützte HA-Bandwidth-Datenbank."]],
  ["De back-up bevat ongeldige meetgegevens.",["The backup contains invalid measurements.","La copia contiene mediciones no válidas.","Die Sicherung enthält ungültige Messdaten."]],
  ["Lokaal",["Local","Local","Lokal"]],
  ["Publiek",["Public","Pública","Öffentlich"]],
  ["Onbekend",["Unknown","Desconocido","Unbekannt"]],
  ["Bekabeld",["Wired","Cableado","Kabelgebunden"]],
  ["Databudget",["Data budget","Presupuesto de datos","Datenbudget"]],
  ["Databudget ophalen mislukt.",["Could not load the data budget.","No se pudo cargar el presupuesto de datos.","Das Datenbudget konnte nicht geladen werden."]],
  ["Bundellimiet",["Plan limit","Límite del plan","Tariflimit"]],
  ["Resterend",["Remaining","Restante","Verbleibend"]],
  ["Waarschuwingsgrens",["Warning threshold","Umbral de aviso","Warnschwelle"]],
  ["Gemeten verkeer",["Measured traffic","Tráfico medido","Gemessener Verkehr"]],
  ["Correctie",["Adjustment","Corrección","Korrektur"]],
  ["Download in deze cyclus",["Download this cycle","Descarga del ciclo","Download in diesem Zeitraum"]],
  ["Upload in deze cyclus",["Upload this cycle","Subida del ciclo","Upload in diesem Zeitraum"]],
  ["Dagverbruik deze cyclus",["Daily usage this cycle","Uso diario del ciclo","Tagesverbrauch in diesem Zeitraum"]],
  ["Binnen budget",["Within budget","Dentro del presupuesto","Im Budget"]],
  ["Bijna op",["Almost used up","Casi agotado","Fast aufgebraucht"]],
  ["Budget overschreden",["Budget exceeded","Presupuesto superado","Budget überschritten"]],
  ["{used} van {limit} gebruikt ({percent}%)",["{used} of {limit} used ({percent}%)","{used} de {limit} usados ({percent}%)","{used} von {limit} verbraucht ({percent}%)"]],
  ["Cyclus {start} tot en met {end}",["Cycle {start} through {end}","Ciclo del {start} al {end}","Zeitraum {start} bis {end}"]],
  ["Nieuwe cyclus morgen",["New cycle tomorrow","Nuevo ciclo mañana","Neuer Zeitraum morgen"]],
  ["Nieuwe cyclus over {days} dagen",["New cycle in {days} days","Nuevo ciclo en {days} días","Neuer Zeitraum in {days} Tagen"]],
  ["Verwachting einde cyclus: {projected} ({percent}%)",["Expected at end of cycle: {projected} ({percent}%)","Previsto al final del ciclo: {projected} ({percent}%)","Erwartet am Ende des Zeitraums: {projected} ({percent}%)"]],
  ["Nog geen metingen van deze bron in deze cyclus. Controleer de bron onder Configuratie.",["No measurements from this source in this cycle yet. Check the source under Configuration.","Aún no hay mediciones de esta fuente en este ciclo. Comprueba la fuente en Configuración.","In diesem Zeitraum liegen noch keine Messwerte dieser Quelle vor. Prüfe die Quelle unter Konfiguration."]],
  ["Exporteren als CSV",["Export as CSV","Exportar como CSV","Als CSV exportieren"]],
  ["Bewaartijd",["Retention","Conservación de datos","Aufbewahrungsdauer"]],
  ["Hoe lang metingen, bestemmingen van apps en verkeerspieken bewaard blijven.",["How long measurements, app destinations and traffic spikes are kept.","Cuánto tiempo se conservan las mediciones, los destinos de las apps y los picos de tráfico.","Wie lange Messwerte, App-Ziele und Verkehrsspitzen aufbewahrt werden."]],
  ["Aantal dagen",["Number of days","Número de días","Anzahl Tage"]],
  ["Opslaan",["Save","Guardar","Speichern"]],
  ["Nu {days} dagen. Er zijn metingen van {stored} dagen. Kies {min} tot en met {max} dagen.",["Now {days} days. You have {stored} days of measurements. Choose {min} to {max} days.","Ahora {days} días. Hay mediciones de {stored} días. Elige de {min} a {max} días.","Jetzt {days} Tage. Es liegen Messwerte von {stored} Tagen vor. Wähle {min} bis {max} Tage."]],
  [" Deze waarde is op deze pagina ingesteld en gaat voor op de optie in Configuratie ({configured} dagen).",[" This value was set on this page and takes precedence over the option in Configuration ({configured} days)."," Este valor se ha definido en esta página y prevalece sobre la opción de Configuración ({configured} días)."," Dieser Wert wurde auf dieser Seite festgelegt und hat Vorrang vor der Option unter Konfiguration ({configured} Tage)."]],
  ["Ik wil metingen ouder dan {days} dagen definitief verwijderen. Dit gebeurt bij de eerstvolgende opruiming, na middernacht of bij een herstart van de app.",["I want to permanently delete measurements older than {days} days. This happens at the next cleanup, after midnight or when the app restarts.","Quiero eliminar de forma definitiva las mediciones de más de {days} días. Ocurre en la próxima limpieza, después de medianoche o al reiniciar la app.","Ich möchte Messwerte, die älter als {days} Tage sind, endgültig löschen. Das geschieht bei der nächsten Bereinigung, nach Mitternacht oder beim Neustart der App."]],
  ["Opgeslagen. Er worden geen metingen verwijderd.",["Saved. No measurements will be deleted.","Guardado. No se eliminará ninguna medición.","Gespeichert. Es werden keine Messwerte gelöscht."]],
  ["Opgeslagen. Oudere metingen worden bij de eerstvolgende opruiming verwijderd.",["Saved. Older measurements will be deleted at the next cleanup.","Guardado. Las mediciones más antiguas se eliminarán en la próxima limpieza.","Gespeichert. Ältere Messwerte werden bei der nächsten Bereinigung gelöscht."]],
  ["Kies een heel aantal dagen van {min} tot en met {max}.",["Choose a whole number of days from {min} to {max}.","Elige un número entero de días de {min} a {max}.","Wähle eine ganze Zahl von Tagen zwischen {min} und {max}."]],
  ["Bevestig eerst dat je oudere metingen wilt verwijderen.",["First confirm that you want to delete older measurements.","Confirma primero que quieres eliminar las mediciones más antiguas.","Bestätige zuerst, dass du ältere Messwerte löschen möchtest."]],
  ["Opslaan is mislukt. Probeer het opnieuw.",["Saving failed. Try again.","No se pudo guardar. Inténtalo de nuevo.","Speichern fehlgeschlagen. Versuche es erneut."]],
  ["Naam uit het DNS-log van AdGuard Home",["Name from the AdGuard Home DNS log","Nombre del registro DNS de AdGuard Home","Name aus dem DNS-Protokoll von AdGuard Home"]],
  [" Namen met AdGuard Home komen uit het DNS-log; een adres kan op meer namen horen, de recentste wordt getoond.",[" Names marked AdGuard Home come from the DNS log; an address can belong to several names, the most recent is shown."," Los nombres marcados con AdGuard Home vienen del registro DNS; una dirección puede tener varios nombres, se muestra el más reciente."," Namen mit AdGuard Home stammen aus dem DNS-Protokoll; eine Adresse kann zu mehreren Namen gehören, der neueste wird angezeigt."]],
  ["AdGuard Home",["AdGuard Home","AdGuard Home","AdGuard Home"]],
  ["Laat IP-adressen een naam krijgen uit het DNS-log van AdGuard Home. Laat het adres leeg om dit uit te zetten.",["Give IP addresses a name from the AdGuard Home DNS log. Leave the address empty to turn this off.","Da un nombre a las direcciones IP con el registro DNS de AdGuard Home. Deja la dirección vacía para desactivarlo.","Gib IP-Adressen einen Namen aus dem DNS-Protokoll von AdGuard Home. Lass die Adresse leer, um dies auszuschalten."]],
  ["Adres van AdGuard Home (bijvoorbeeld http://192.168.1.2:3000)",["Address of AdGuard Home (for example http://192.168.1.2:3000)","Dirección de AdGuard Home (por ejemplo http://192.168.1.2:3000)","Adresse von AdGuard Home (zum Beispiel http://192.168.1.2:3000)"]],
  ["Gebruikersnaam (leeg als AdGuard Home geen login heeft)",["Username (empty if AdGuard Home has no login)","Usuario (vacío si AdGuard Home no tiene inicio de sesión)","Benutzername (leer, wenn AdGuard Home keine Anmeldung hat)"]],
  ["Wachtwoord",["Password","Contraseña","Passwort"]],
  ["Opgeslagen wachtwoord wissen",["Clear the saved password","Borrar la contraseña guardada","Gespeichertes Passwort löschen"]],
  ["Opslaan en testen",["Save and test","Guardar y probar","Speichern und testen"]],
  ["(ongewijzigd)",["(unchanged)","(sin cambios)","(unverändert)"]],
  ["Opgeslagen.",["Saved.","Guardado.","Gespeichert."]],
  ["Verbinden met AdGuard Home…",["Connecting to AdGuard Home…","Conectando con AdGuard Home…","Verbindung mit AdGuard Home wird hergestellt…"]],
  ["AdGuard Home staat uit. Vul een adres in om namen bij IP-adressen te tonen.",["AdGuard Home is off. Enter an address to show names for IP addresses.","AdGuard Home está desactivado. Introduce una dirección para mostrar nombres de direcciones IP.","AdGuard Home ist aus. Gib eine Adresse ein, um Namen für IP-Adressen anzuzeigen."]],
  ["Niet verbonden: {reason}",["Not connected: {reason}","No conectado: {reason}","Nicht verbunden: {reason}"]],
  ["Verbonden, maar er zijn nog geen namen gevonden. Controleer of het querylog in AdGuard Home aan staat en wacht tot er verkeer is.",["Connected, but no names found yet. Check that the query log is on in AdGuard Home and wait for traffic.","Conectado, pero aún no se han encontrado nombres. Comprueba que el registro de consultas está activado en AdGuard Home y espera a que haya tráfico.","Verbunden, aber noch keine Namen gefunden. Prüfe, ob das Abfrageprotokoll in AdGuard Home aktiviert ist, und warte auf Datenverkehr."]],
  ["Verbonden. {entries} adressen met een naam, laatst gelezen om {time}. Je ziet de namen in de lijst met IP-adressen en in de bestemmingstabel.",["Connected. {entries} addresses with a name, last read at {time}. You can see the names in the IP address list and the destinations table.","Conectado. {entries} direcciones con nombre, leído por última vez a las {time}. Ves los nombres en la lista de direcciones IP y en la tabla de destinos.","Verbunden. {entries} Adressen mit Namen, zuletzt gelesen um {time}. Die Namen siehst du in der IP-Adressliste und in der Zieltabelle."]],
  ["AdGuard Home accepteert de ingestelde inloggegevens niet.",["AdGuard Home does not accept the saved login.","AdGuard Home no acepta las credenciales guardadas.","AdGuard Home akzeptiert die gespeicherten Anmeldedaten nicht."]],
  ["AdGuard Home is niet bereikbaar.",["AdGuard Home cannot be reached.","No se puede acceder a AdGuard Home.","AdGuard Home ist nicht erreichbar."]],
  ["AdGuard Home gaf een foutmelding terug (HTTP {code}).",["AdGuard Home returned an error (HTTP {code}).","AdGuard Home devolvió un error (HTTP {code}).","AdGuard Home hat einen Fehler gemeldet (HTTP {code})."]],
  ["AdGuard Home gaf een te groot antwoord.",["AdGuard Home returned a response that is too large.","AdGuard Home devolvió una respuesta demasiado grande.","AdGuard Home hat eine zu große Antwort geliefert."]],
  ["AdGuard Home gaf een onverwacht antwoord.",["AdGuard Home returned an unexpected response.","AdGuard Home devolvió una respuesta inesperada.","AdGuard Home hat eine unerwartete Antwort geliefert."]],
  ["Het adres moet er zo uitzien: http://192.168.1.2:3000, zonder pad of inloggegevens.",["The address must look like this: http://192.168.1.2:3000, without a path or login details.","La dirección debe tener este aspecto: http://192.168.1.2:3000, sin ruta ni credenciales.","Die Adresse muss so aussehen: http://192.168.1.2:3000, ohne Pfad oder Anmeldedaten."]],
  ["adguard_url moet een adres zijn als http://192.168.1.2:3000, zonder pad of inloggegevens.",["The address must look like this: http://192.168.1.2:3000, without a path or login details.","La dirección debe tener este aspecto: http://192.168.1.2:3000, sin ruta ni credenciales.","Die Adresse muss so aussehen: http://192.168.1.2:3000, ohne Pfad oder Anmeldedaten."]],
  ["Vul een geldige gebruikersnaam in, zonder dubbele punt.",["Enter a valid username, without a colon.","Introduce un usuario válido, sin dos puntos.","Gib einen gültigen Benutzernamen ohne Doppelpunkt ein."]],
  ["Vul een geldig wachtwoord in.",["Enter a valid password.","Introduce una contraseña válida.","Gib ein gültiges Passwort ein."]],
  ["Uurdetail",["Hourly detail","Detalle por hora","Stundendetail"]],
  ["Metingen worden per uur bewaard. Oude dagen kun je samenvatten tot één dagtotaal, zodat de database klein blijft. Totalen, grafieken per dag, week, maand en jaar en de CSV-export blijven kloppen.",["Measurements are kept per hour. You can summarize old days into one daily total to keep the database small. Totals, charts per day, week, month and year, and the CSV export stay correct.","Las mediciones se guardan por hora. Puedes resumir los días antiguos en un total diario para que la base de datos sea pequeña. Los totales, los gráficos por día, semana, mes y año y la exportación CSV siguen siendo correctos.","Messungen werden pro Stunde gespeichert. Alte Tage kannst du zu einer Tagessumme zusammenfassen, damit die Datenbank klein bleibt. Summen, Diagramme pro Tag, Woche, Monat und Jahr sowie der CSV-Export bleiben korrekt."]],
  ["Uurdetail bewaren (dagen, 0 = altijd)",["Keep hourly detail (days, 0 = always)","Conservar el detalle por hora (días, 0 = siempre)","Stundendetail behalten (Tage, 0 = immer)"]],
  ["Kies 0 of een heel aantal dagen van {min} tot en met {max}.",["Choose 0 or a whole number of days from {min} to {max}.","Elige 0 o un número entero de días de {min} a {max}.","Wähle 0 oder eine ganze Zahl von Tagen von {min} bis {max}."]],
  ["Het uurdetail wordt altijd bewaard.",["Hourly detail is always kept.","El detalle por hora se conserva siempre.","Das Stundendetail wird immer behalten."]],
  ["Uurdetail van dagen ouder dan {days} dagen wordt samengevat. Dat gebeurt bij de eerstvolgende opruiming. Nog samen te vatten: {pending} dagen.",["Hourly detail of days older than {days} days is summarized. This happens at the next cleanup. Still to summarize: {pending} days.","El detalle por hora de los días con más de {days} días se resume. Ocurre en la próxima limpieza. Pendientes de resumir: {pending} días.","Das Stundendetail von Tagen, die älter als {days} Tage sind, wird zusammengefasst. Das geschieht bei der nächsten Bereinigung. Noch zusammenzufassen: {pending} Tage."]],
  ["Ik wil het uurdetail van {count} dagen definitief samenvatten tot dagtotalen.",["I want to permanently summarize the hourly detail of {count} days into daily totals.","Quiero resumir de forma definitiva el detalle por hora de {count} días en totales diarios.","Ich möchte das Stundendetail von {count} Tagen endgültig zu Tagessummen zusammenfassen."]],
  ["Opgeslagen. Het uurdetail wordt altijd bewaard.",["Saved. Hourly detail is always kept.","Guardado. El detalle por hora se conserva siempre.","Gespeichert. Das Stundendetail wird immer behalten."]],
  ["Opgeslagen. Oude dagen worden bij de eerstvolgende opruiming samengevat.",["Saved. Old days are summarized at the next cleanup.","Guardado. Los días antiguos se resumen en la próxima limpieza.","Gespeichert. Alte Tage werden bei der nächsten Bereinigung zusammengefasst."]],
  ["Bevestig eerst dat je het uurdetail wilt samenvatten.",["First confirm that you want to summarize the hourly detail.","Primero confirma que quieres resumir el detalle por hora.","Bestätige zuerst, dass du das Stundendetail zusammenfassen möchtest."]],
  ["Databudget instellen",["Set up data budget","Configurar presupuesto de datos","Datenbudget einrichten"]],
  ["Volg je maandbundel. Zet de limiet op 0 om het budget uit te zetten.",["Track your monthly data plan. Set the limit to 0 to turn the budget off.","Sigue tu tarifa mensual. Pon el límite en 0 para desactivar el presupuesto.","Verfolge dein Monatsvolumen. Setze das Limit auf 0, um das Budget auszuschalten."]],
  ["Limiet (GB)",["Limit (GB)","Límite (GB)","Limit (GB)"]],
  ["Bron",["Source","Fuente","Quelle"]],
  ["Dag waarop je cyclus begint (1 tot en met 28)",["Day your cycle starts (1 to 28)","Día en que empieza tu ciclo (1 a 28)","Tag, an dem dein Zyklus beginnt (1 bis 28)"]],
  ["Waarschuwen bij (% van de limiet)",["Warn at (% of the limit)","Avisar al (% del límite)","Warnen bei (% des Limits)"]],
  ["Vul een limiet in van 0 tot en met 1.000.000 gigabyte.",["Enter a limit from 0 to 1,000,000 gigabytes.","Introduce un límite de 0 a 1.000.000 gigabytes.","Gib ein Limit von 0 bis 1.000.000 Gigabyte ein."]],
  ["Kies een dag van 1 tot en met 28.",["Choose a day from 1 to 28.","Elige un día del 1 al 28.","Wähle einen Tag von 1 bis 28."]],
  ["Kies een percentage van 1 tot en met 99.",["Choose a percentage from 1 to 99.","Elige un porcentaje del 1 al 99.","Wähle einen Prozentsatz von 1 bis 99."]],
  ["Opgeslagen. Het databudget staat uit.",["Saved. The data budget is off.","Guardado. El presupuesto de datos está desactivado.","Gespeichert. Das Datenbudget ist ausgeschaltet."]],
  ["Opgeslagen. Het databudget is bijgewerkt.",["Saved. The data budget has been updated.","Guardado. El presupuesto de datos se ha actualizado.","Gespeichert. Das Datenbudget wurde aktualisiert."]],
  ["Stel een limiet in op de pagina Instellingen om je databundel te volgen.",["Set a limit on the Settings page to track your data plan.","Define un límite en la página Ajustes para seguir tu tarifa de datos.","Lege auf der Seite Einstellungen ein Limit fest, um dein Datenvolumen zu verfolgen."]],
  ["Databudget kalibreren",["Calibrate data budget","Calibrar el presupuesto de datos","Datenbudget abgleichen"]],
  ["Begon je met de app midden in een cyclus, of loopt de telling achter op je provider? Vul in wat je provider nu aan verbruik meldt. De app telt de rest van de cyclus zelf door.",["Did you start the app partway through a cycle, or is the count behind your provider's? Enter the usage your provider reports now. The app counts the rest of the cycle itself.","¿Empezaste a usar la app a mitad de un ciclo, o el recuento va por detrás de tu proveedor? Introduce el consumo que indica ahora tu proveedor. La app cuenta el resto del ciclo por sí sola.","Hast du die App mitten in einem Zeitraum gestartet, oder liegt die Zählung hinter deinem Anbieter zurück? Trage ein, was dein Anbieter jetzt als Verbrauch meldet. Den Rest des Zeitraums zählt die App selbst."]],
  ["Verbruikt volgens je provider (GB)",["Used according to your provider (GB)","Consumido según tu proveedor (GB)","Verbraucht laut deinem Anbieter (GB)"]],
  ["Correctie wissen",["Clear correction","Borrar corrección","Korrektur löschen"]],
  ["De app telde {counted} in deze cyclus ({start} tot en met {end}).",["The app counted {counted} in this cycle ({start} through {end}).","La app contó {counted} en este ciclo ({start} al {end}).","Die App hat in diesem Zeitraum {counted} gezählt ({start} bis {end})."]],
  [" Nu geldt een correctie van {offset}. Die vervalt aan het einde van de cyclus.",[" A correction of {offset} applies now. It expires at the end of the cycle."," Ahora se aplica una corrección de {offset}. Caduca al final del ciclo."," Derzeit gilt eine Korrektur von {offset}. Sie läuft am Ende des Zeitraums ab."]],
  ["Gecorrigeerd met de stand van je provider ({offset}).",["Adjusted to your provider's reading ({offset}).","Ajustado con la lectura de tu proveedor ({offset}).","Mit dem Stand deines Anbieters abgeglichen ({offset})."]],
  ["Opgeslagen. De budgetbalk gebruikt nu {used}.",["Saved. The budget bar now uses {used}.","Guardado. La barra del presupuesto usa ahora {used}.","Gespeichert. Die Budgetanzeige verwendet jetzt {used}."]],
  ["Correctie gewist.",["Correction cleared.","Corrección borrada.","Korrektur gelöscht."]],
  ["Vul een getal van 0 of hoger in.",["Enter a number of 0 or more.","Introduce un número igual o mayor que 0.","Gib eine Zahl ab 0 ein."]],
  ["gisteren",["yesterday","ayer","gestern"]],
  ["vorige week",["last week","la semana pasada","letzte Woche"]],
  ["vorige maand",["last month","el mes pasado","letzten Monat"]],
  ["vorig jaar",["last year","el año pasado","letztes Jahr"]],
  ["{change} t.o.v. {period}",["{change} vs {period}","{change} frente a {period}","{change} gegenüber {period}"]],
  ["Gelijk aan {period}",["Same as {period}","Igual que {period}","Wie {period}"]],
  [" tot hetzelfde moment",[" up to the same time"," hasta el mismo momento"," bis zum gleichen Zeitpunkt"]],
]);

const languageSelect = document.getElementById("dashboard-language");
const languageKey = "ha-bandwidth.language";
const requestedLanguage = pageUrl.searchParams.get("lang");
let savedLanguage;
try {
  savedLanguage = window.localStorage.getItem(languageKey);
} catch {
  // The URL keeps the selection when browser storage is blocked.
}
const language = Object.hasOwn(locales, requestedLanguage) ? requestedLanguage
  : Object.hasOwn(locales, savedLanguage) ? savedLanguage : "nl";
const locale = locales[language];

function t(message, values = {}) {
  const translated = translations.get(message)?.[translationColumn[language]] ?? message;
  return translated.replace(/\{(\w+)\}/g, (placeholder, key) => values[key] ?? placeholder);
}

document.documentElement.lang = language;
languageSelect.value = language;
const textNodes = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT);
for (let node = textNodes.nextNode(); node; node = textNodes.nextNode()) {
  const label = node.data.trim();
  if (translations.has(label)) node.data = node.data.replace(label, () => t(label));
}
for (const element of document.querySelectorAll("main [aria-label], main [placeholder]")) {
  for (const attribute of ["aria-label", "placeholder"]) {
    if (element.hasAttribute(attribute)) element.setAttribute(attribute, t(element.getAttribute(attribute)));
  }
}
languageSelect.addEventListener("change", () => {
  try {
    window.localStorage.setItem(languageKey, languageSelect.value);
    if (shared || !pageUrl.searchParams.has("lang")) {
      window.location.reload();
      return;
    }
    pageUrl.searchParams.delete("lang");
  } catch {
    pageUrl.searchParams.set("lang", languageSelect.value);
  }
  window.location.assign(pageUrl);
});

const el = id => document.getElementById(id);
const dashboardPage = el("dashboard-page");
const settingsPage = el("settings-page");
const dashboardLink = el("dashboard-link");
const settingsLink = el("settings-link");
function selectPage(settings) {
  dashboardPage.hidden = settings;
  settingsPage.hidden = !settings;
  settingsLink.toggleAttribute("aria-current", settings);
  if (settings) settingsLink.setAttribute("aria-current", "page");
}
settingsLink.addEventListener("click", () => selectPage(true));
const format = new Intl.NumberFormat(locale, {maximumFractionDigits: 2});
const views = {
  device: [t("Internetverkeer per wifi- of bekabeld apparaat via OpenWrt Bandwidth Monitor. Klik op een apparaat om alleen het verkeer daarvan te bekijken."), t("Verkeer per apparaat")],
  compare: [t("OpenWrt WAN telt het internetverkeer van alle apparaten die via de router online gaan. De HA-server telt op zijn eigen netwerkinterface ook lokaal verkeer mee."), ""],
  host: [t("Netwerkinterface van de server. Lokaal verkeer en internetverkeer zitten in dit totaal."), t("Verkeer per netwerkinterface")],
  app: [t("Verkeer van containers met eigen tellers. Dit kan intern Docker-verkeer bevatten en overlapt deels met het servertotaal."), t("Top 30 apps en containers")],
  peer: [t("Bron-IP voor downloads en doel-IP voor uploads op de serverinterface. Dit zijn waargenomen IP-bytes."), t("Top 30 IP-adressen")],
};
const monthFormat = new Intl.DateTimeFormat(locale, {month: "short", timeZone: "UTC"});
const dateFormat = new Intl.DateTimeFormat(locale, {dateStyle: "medium", timeZone: "UTC"});
const months = Array.from({length: 12}, (_, index) => monthFormat.format(Date.UTC(2020, index, 1)));
const embeddedCards = new Set(["history", "ranking", "destinations", "app-details", "shared", "topology", "comparison", "backup", "live", "budget"]);
const embeddedCard = pageUrl.searchParams.get("card");
const embeddedKind = pageUrl.searchParams.get("kind");
if (embeddedCards.has(embeddedCard)) document.body.dataset.dashboardCard = embeddedCard;
let kind = ["live", "budget"].includes(embeddedCard) ? embeddedCard : embeddedKind;
if (!Object.hasOwn(views, kind) && !["backup", "live", "stability", "health", "budget", "database"].includes(kind)) kind = "host";
const livePanel = el("live-panel");
for (const button of document.querySelectorAll("[data-kind]")) {
  button.setAttribute("aria-pressed", String(button.dataset.kind === kind));
}
let period = "day";
let source = "";
let sourceLabel = "";
let request = 0;
let focusDestinations = false;
const tableControls = new Map();
const ipDetails = new Map();
const tableCollator = new Intl.Collator(locale, {numeric: true, sensitivity: "base"});

function updateTable(id) {
  const body = el(id);
  const table = body.closest("table");
  let control = tableControls.get(id);
  if (!control) {
    const input = document.createElement("input");
    input.type = "search";
    input.className = "table-filter";
    input.placeholder = t("Filter deze tabel…");
    input.setAttribute("aria-label", t("Filter ") + ({
      rows: t("verkeer"), "destination-rows": t("bestemmingen"), "comparison-rows": t("vergelijking"),
    })[id]);
    table.parentElement.before(input);
    control = {input, views: new Map(), headings: [...table.querySelectorAll("th")]};
    tableControls.set(id, control);
    input.addEventListener("input", () => {
      control.state.query = input.value;
      updateTable(id);
    });
    control.headings.forEach((heading, column) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "sort-header";
      button.textContent = heading.textContent;
      heading.replaceChildren(button);
      button.addEventListener("click", () => {
        const state = control.state;
        state.direction = state.column === column ? -state.direction
          : column >= control.headings.length - 3 ? -1 : 1;
        state.column = column;
        updateTable(id);
      });
    });
  }
  if (!control.views.has(kind)) {
    control.views.set(kind, {query: "", column: control.headings.length - 1, direction: -1});
  }
  const state = control.views.get(kind);
  control.state = state;
  if (control.input.value !== state.query) control.input.value = state.query;
  control.input.hidden = body.rows.length === 0;
  const tokens = state.query.toLocaleLowerCase(locale).trim().split(/\s+/).filter(Boolean);
  const rows = [...body.rows];
  rows.sort((left, right) => {
    const a = left.cells[state.column];
    const b = right.cells[state.column];
    const an = a.dataset.sortNumber;
    const bn = b.dataset.sortNumber;
    if (an === undefined && bn !== undefined) return 1;
    if (an !== undefined && bn === undefined) return -1;
    const order = an !== undefined ? Number(an) - Number(bn) : tableCollator.compare(a.textContent, b.textContent);
    return state.direction * order;
  });
  for (const row of rows) {
    const searchable = (row.textContent + " " + (row.dataset.search || "")).toLocaleLowerCase(locale);
    row.hidden = !tokens.every(token => searchable.includes(token));
    body.append(row);
  }
  control.headings.forEach((heading, column) => {
    if (column === state.column) heading.setAttribute("aria-sort", state.direction === 1 ? "ascending" : "descending");
    else heading.removeAttribute("aria-sort");
  });
}

function countCells(row, rx, tx, available = true) {
  for (const value of [rx, tx, rx + tx]) {
    const cell = row.insertCell();
    cell.textContent = available ? bytes(value) : "—";
    if (available) cell.dataset.sortNumber = value;
  }
}

function addDnsName(cell, name) {
  if (!name) return;
  const label = document.createElement("span");
  label.className = "ip-result";
  label.textContent = name;
  label.title = t("Naam uit het DNS-log van AdGuard Home");
  cell.append(label);
}

function addRouterHost(cell, host) {
  if (!host) return;
  const label = document.createElement("span");
  label.className = "ip-result";
  label.textContent = [host.name || t("Apparaat zonder naam"), host.mac].filter(Boolean).join(" · ");
  label.title = t("Huidige apparaatkoppeling uit OpenWrt");
  cell.append(label);
}

function addIpLookup(cell, ip, stored) {
  if (!ip) return;
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "IPinfo";
  button.className = "ip-lookup";
  button.setAttribute("aria-label", t("Zoek netwerk en domein op voor ") + ip);
  const result = document.createElement("span");
  result.className = "ip-result";
  result.setAttribute("role", "status");
  const render = () => {
    const details = stored || ipDetails.get(ip);
    button.hidden = Boolean(details && !details.pending && !details.error &&
      (details.asn || details.as_name || details.as_domain));
    button.disabled = details?.pending === true;
    result.textContent = details?.pending ? t("Netwerk opzoeken…")
      : details?.error || (details && [details.asn, details.as_name, details.as_domain].filter(Boolean).join(" · "))
        || (details ? t("Geen netwerkgegevens gevonden.") : "");
    if (details && !details.pending) {
      const link = document.createElement("a");
      link.href = "https://ipinfo.io/" + encodeURIComponent(ip);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = t("Bekijk op IPinfo");
      result.append(" ", link);
    }
    cell.parentElement.dataset.search = ip + " " + result.textContent;
  };
  button.addEventListener("click", async () => {
    if (!stored && (!ipDetails.has(ip) || ipDetails.get(ip).error)) {
      ipDetails.set(ip, {pending: true});
      render();
      try {
        const response = await fetch("./api/ipinfo?" + new URLSearchParams({ip}));
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ? t(data.error) : t("IPinfo ophalen mislukt."));
        if (data.asn || data.as_name || data.as_domain) ipDetails.set(ip, data);
        else ipDetails.set(ip, {error: t("Geen netwerkgegevens gevonden.")});
      } catch (error) {
        ipDetails.set(ip, {error: error.message});
      }
    }
    for (const id of ["rows", "destination-rows"]) {
      for (const refresh of el(id).querySelectorAll(".ip-lookup")) {
        if (refresh.dataset.ip === ip) refresh.refreshIpDetails();
      }
      if (tableControls.has(id)) updateTable(id);
    }
  });
  button.dataset.ip = ip;
  button.refreshIpDetails = render;
  cell.append(button, result);
  render();
}

function bytes(value) {
  let index = 0;
  const units = ["B", "kB", "MB", "GB", "TB", "PB"];
  while (value >= 1000 && index < units.length - 1) {
    value /= 1000;
    index += 1;
  }
  return format.format(value) + " " + units[index];
}

function timeline(data) {
  const values = new Map(data.buckets.map(row => [row.bucket, row]));
  const router = new Map((data.router_buckets || []).map(row => [row.bucket, row]));
  const modem = new Map((data.modem_buckets || []).map(row => [row.bucket, row]));
  const slots = [];
  if (period === "day") {
    for (let hour = 0; hour < 24; hour++) {
      const label = String(hour).padStart(2, "0");
      slots.push([data.start + "T" + label, hour % 3 === 0 ? label + ":00" : ""]);
    }
  } else if (period === "year") {
    months.forEach((month, index) => {
      slots.push([data.start.slice(0, 4) + "-" + String(index + 1).padStart(2, "0"), month]);
    });
  } else {
    const cursor = new Date(data.start + "T00:00:00Z");
    for (let index = 0; cursor.toISOString().slice(0, 10) <= data.end; index++) {
      const key = cursor.toISOString().slice(0, 10);
      slots.push([key, period === "week" || index % 3 === 0 ? key.slice(8) : ""]);
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  }
  const sources = [["", values, kind === "compare" ? t("HA-server") : ""]];
  if (kind === "compare") sources.push(["modem-", router, data.router_label], ["cellular-", modem, t(data.modem_label)]);
  const readings = sources.flatMap(([, series]) => [...series.values()]);
  const step = Math.max(1, ...readings.flatMap(row => [row.rx, row.tx])) / 5;
  const above = Math.max(1, Math.ceil(Math.max(...readings.map(row => row.rx)) / step));
  const below = Math.max(1, Math.ceil(Math.max(...readings.map(row => row.tx)) / step));
  const width = slots.length * 10;
  const y = value => 240 * (above - value / step) / (above + below);
  const graph = svg("svg", {viewBox: "0 0 " + width + " 240", preserveAspectRatio: "none", "aria-hidden": "true"});
  const axis = [];
  for (let tick = above; tick >= -below; tick--) {
    const value = tick * step;
    const label = document.createElement("span");
    label.textContent = (tick < 0 ? "−" : "") + bytes(Math.abs(value));
    label.style.top = (100 * y(value) / 240) + "%";
    axis.push(label);
    if (tick) graph.append(svg("line", {x1: 0, x2: width, y1: y(value), y2: y(value), class: "plot-grid"}));
  }
  el("axis").replaceChildren(...axis);
  const zero = y(0);
  const seriesOutlines = [];
  for (const [prefix, series] of sources) {
    for (const [direction, sign] of [["rx", 1], ["tx", -1]]) {
      const areas = [];
      const outlines = [];
      let run = [];
      // Close each uninterrupted run at zero so missing measurements stay open.
      const finish = () => {
        if (!run.length) return;
        const [firstX, firstY] = run[0];
        const [lastX, lastY] = run[run.length - 1];
        const profile = "M" + (firstX - 5) + "," + firstY + " L" + run.join(" ") + " " + (lastX + 5) + "," + lastY;
        outlines.push(profile);
        areas.push(profile + " V" + zero + " H" + (firstX - 5) + " Z");
        run = [];
      };
      slots.forEach(([key], index) => {
        const row = series.get(key);
        if (row) run.push([index * 10 + 5, y(sign * row[direction])]);
        else finish();
      });
      finish();
      const color = prefix + direction;
      graph.append(svg("path", {d: areas.join(" "), class: "plot-area " + color}));
      seriesOutlines.push(svg("path", {d: outlines.join(" "), class: "plot-outline " + color}));
    }
  }
  graph.append(...seriesOutlines);
  graph.append(svg("line", {x1: 0, x2: width, y1: zero, y2: zero, class: "plot-zero"}));
  const cursor = svg("line", {y1: 0, y2: 240, class: "plot-cursor", visibility: "hidden"});
  graph.append(cursor);
  const details = el("chart-details");
  const clear = () => {
    details.textContent = t("Wijs een tijdvak aan voor de waarden.");
    cursor.setAttribute("visibility", "hidden");
  };
  clear();
  const ticks = document.createElement("div");
  ticks.className = "plot-ticks";
  const targets = document.createElement("div");
  targets.className = "plot-targets";
  slots.forEach(([key, tick], index) => {
    const summary = sources.flatMap(([, series, label]) => {
      const row = series.get(key);
      return row ? [(label ? label + " " : "") + t("Download") + " " + bytes(row.rx) + " / " + t("Upload") + " " + bytes(row.tx)] : [];
    });
    const caption = key.replace("T", " ") + (period === "day" ? ":00" : "") + " · " +
      (summary.join(" · ") || t("Geen meting"));
    const target = document.createElement("button");
    target.type = "button";
    target.setAttribute("aria-label", caption);
    if (!summary.length) target.tabIndex = -1;
    const show = () => {
      const x = index * 10 + 5;
      cursor.setAttribute("x1", x);
      cursor.setAttribute("x2", x);
      cursor.setAttribute("visibility", "visible");
      details.textContent = caption;
    };
    for (const event of ["focus", "pointerenter", "click"]) target.addEventListener(event, show);
    target.addEventListener("blur", clear);
    target.addEventListener("pointerleave", () => { if (document.activeElement !== target) clear(); });
    targets.append(target);
    const label = document.createElement("span");
    label.textContent = tick;
    ticks.append(label);
  });
  el("chart").replaceChildren(graph, targets, ticks);
}

function table(rows, shared = []) {
  const body = el("rows");
  body.replaceChildren();
  for (const row of rows) {
    const tr = body.insertRow();
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = row.label;
    button.title = row.source;
    button.setAttribute("aria-pressed", String(row.source === source));
    button.addEventListener("click", () => {
      source = row.source;
      sourceLabel = row.label;
      focusDestinations = kind === "app";
      refresh();
      if (kind === "app") el("chart-title").scrollIntoView({block: "nearest"});
    });
    tr.dataset.search = row.source;
    const cell = tr.insertCell();
    cell.append(button);
    addRouterHost(cell, row.router_host);
    addDnsName(cell, row.dns_name);
    addIpLookup(cell, row.lookup_ip, row.ipinfo);
    countCells(tr, row.rx, row.tx);
  }
  const measured = new Set(rows.map(row => row.source));
  for (const name of shared) {
    if (measured.has(name)) continue;
    const row = body.insertRow();
    row.dataset.search = name;
    const cell = row.insertCell();
    const label = document.createElement("strong");
    label.textContent = /(?:^|_)ha_bandwidth$/.test(name) ? "HA-Bandwidth" : name;
    label.title = name;
    const detail = document.createElement("div");
    detail.textContent = t("Gedeeld netwerk · geen aparte tellers");
    cell.append(label, detail);
    countCells(row, 0, 0, false);
  }
  updateTable("rows");
}

function showDestinations(data) {
  const section = el("destinations");
  section.hidden = kind !== "host" && (kind !== "app" || !source);
  if (section.hidden) {
    focusDestinations = false;
    return;
  }
  const title = el("destinations-title");
  title.textContent = kind === "host" ? t("Grootste bronnen en bestemmingen van de server") : t("Bestemmingen · ") + sourceLabel;
  const rows = data.destinations;
  const body = el("destination-rows");
  body.replaceChildren();
  el("destinations-table").hidden = rows.length === 0;
  let note = t("Waargenomen IP-verkeer. TLS geeft een zichtbare domeinnaam aan. DNS is een aanwijzing.");
  if (rows.length === 0) {
    const enabled = kind === "host" ? data.status.peers_enabled : data.status.app_destinations_enabled;
    note = enabled === false
      ? t("De bestemmingsmeting staat uit.")
      : kind === "host"
        ? t("Nog geen bronnen of bestemmingen gemeten voor deze periode. De serverdetails beginnen bij versie 0.5.0.")
        : t("Geen bestemmingen gemeten voor deze app en periode.");
  } else {
    if (kind === "host") note += t(" Bij download zie je het bron-IP. Bij upload zie je het doel-IP.");
    if (rows.some(row => row.router_host)) note += t(" Apparaatnamen en MAC-adressen komen uit de huidige OpenWrt-lijst.");
    if (rows.some(row => row.evidence === "AdGuard Home")) note += t(" Namen met AdGuard Home komen uit het DNS-log; een adres kan op meer namen horen, de recentste wordt getoond.");
    if (data.destinations_truncated) note += t(" De tabel toont de 100 grootste regels.");
  }
  el("destinations-note").textContent = note;
  for (const row of rows) {
    const tr = body.insertRow();
    const domain = row.domain ? row.domain + " (" + row.evidence + ")" : "";
    const name = row.router_host?.name || "";
    tr.insertCell().textContent = [domain, name].filter(Boolean).join(" · ") || "—";
    const ipCell = tr.insertCell();
    ipCell.textContent = row.ip || t("Overige verbindingen");
    if (row.router_host?.mac) {
      const mac = document.createElement("span");
      mac.className = "ip-result";
      mac.textContent = row.router_host.mac;
      ipCell.append(mac);
    }
    addIpLookup(ipCell, row.lookup_ip, row.ipinfo);
    tr.insertCell().textContent = t(row.scope);
    tr.insertCell().textContent = row.protocol || "—";
    const port = tr.insertCell();
    port.textContent = row.port >= 0 ? row.port : "—";
    if (row.port >= 0) port.dataset.sortNumber = row.port;
    countCells(tr, row.rx, row.tx);
  }
  updateTable("destination-rows");
  if (focusDestinations) {
    focusDestinations = false;
    title.focus({preventScroll: true});
  }
}

function showComparison(data) {
  const body = el("comparison-rows");
  body.replaceChildren();
  el("router-download-legend").textContent = data.router_label + " " + t("Download");
  el("router-upload-legend").textContent = data.router_label + " " + t("Upload");
  el("cellular-download-legend").textContent = t(data.modem_label) + " " + t("Download");
  el("cellular-upload-legend").textContent = t(data.modem_label) + " " + t("Upload");
  for (const [label, values] of [["HA-server", data.buckets], [data.router_label, data.router_buckets], [t(data.modem_label), data.modem_buckets]]) {
    const row = body.insertRow();
    row.insertCell().textContent = label;
    const rx = values.reduce((total, item) => total + item.rx, 0);
    const tx = values.reduce((total, item) => total + item.tx, 0);
    countCells(row, rx, tx, values.length > 0);
  }
  updateTable("comparison-rows");
  const device = data.status.router_device ? t("OpenWrt-interface actief: ") + data.status.router_device + "." : "";
  const routerStatus = data.status.router_error || (data.status.router_configured
    ? device : t("OpenWrt is niet ingesteld."));
  const modemStatus = data.status.modem_error || (!data.status.modem_configured
    ? t("Vul modem_download_entity en modem_upload_entity in bij Configuratie.")
    : data.status.modem_phase ? t(data.modem_label) + ": " + t(data.status.modem_phase) + "."
      : data.modem_buckets.length ? "" : t("Nog geen modemmetingen voor deze periode."));
  el("modem-status").textContent = [routerStatus, modemStatus].filter(Boolean).join(" · ");
}

const map = el("topology-map");
const viewport = el("topology-viewport");
const positions = new Map();
const pointers = new Map();
const collapsedGroups = new Set();
let graphData, gesture, selectedDevice;
let nodes = [], edges = [];
let camera = {x: 480, y: 220, scale: 1};
let refit = true;

function svg(tag, attributes = {}) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

function paintMap() {
  viewport.setAttribute("transform", `translate(${camera.x} ${camera.y}) scale(${camera.scale})`);
  for (const {element, point} of nodes) element.setAttribute("transform", `translate(${point.x} ${point.y})`);
  for (const {line, from, to} of edges) {
    line.setAttribute("x1", from.x);
    line.setAttribute("y1", from.y);
    line.setAttribute("x2", to.x);
    line.setAttribute("y2", to.y);
  }
}

function zoomMap(factor, from, to = from) {
  const scale = Math.max(.12, Math.min(6, camera.scale * factor));
  const ratio = scale / camera.scale;
  camera = {x: to.x - (from.x - camera.x) * ratio, y: to.y - (from.y - camera.y) * ratio, scale};
  paintMap();
}

function fitMap() {
  if (!nodes.length) return;
  const xs = nodes.map(({point}) => point.x), ys = nodes.map(({point}) => point.y);
  const left = Math.min(...xs) - 35, right = Math.max(...xs) + 175;
  const top = Math.min(...ys) - 40, bottom = Math.max(...ys) + 45;
  const scale = Math.min(1.4, 900 / (right - left), 415 / (bottom - top));
  camera = {x: 480 - (left + right) * scale / 2, y: 240 - (top + bottom) * scale / 2, scale};
  paintMap();
}

function mapPoint(event) {
  return new DOMPoint(event.clientX, event.clientY).matrixTransform(map.getScreenCTM().inverse());
}

map.addEventListener("wheel", event => {
  event.preventDefault();
  zoomMap(Math.exp(-Math.max(-150, Math.min(150, event.deltaY)) * .003), mapPoint(event));
}, {passive: false});
map.addEventListener("pointerdown", event => {
  if (event.button !== 0) return;
  const point = mapPoint(event);
  if (!pointers.size) gesture = {id: event.target.closest("[data-node]")?.dataset.node, start: point, moved: false};
  else gesture.moved = true;
  pointers.set(event.pointerId, point);
  map.setPointerCapture(event.pointerId);
});
map.addEventListener("pointermove", event => {
  const last = pointers.get(event.pointerId);
  if (!last) return;
  const point = mapPoint(event);
  if (pointers.size === 2) {
    const other = [...pointers].find(([id]) => id !== event.pointerId)[1];
    const distance = Math.hypot(last.x - other.x, last.y - other.y);
    const middle = p => ({x: (p.x + other.x) / 2, y: (p.y + other.y) / 2});
    if (distance) zoomMap(Math.hypot(point.x - other.x, point.y - other.y) / distance, middle(last), middle(point));
  } else if (pointers.size === 1) {
    const {start} = gesture;
    if (gesture.moved || Math.hypot(point.x - start.x, point.y - start.y) > 4) {
      gesture.moved = true;
      const node = positions.get(gesture.id);
      if (node) {
        node.x += (point.x - last.x) / camera.scale;
        node.y += (point.y - last.y) / camera.scale;
      } else {
        camera.x += point.x - last.x;
        camera.y += point.y - last.y;
      }
      paintMap();
    }
  }
  pointers.set(event.pointerId, point);
});
function finishMapGesture(event) {
  if (!pointers.delete(event.pointerId)) return;
  if (pointers.size) {
    gesture.id = "";
    return;
  }
  const {id, moved} = gesture;
  gesture = null;
  if (!moved && event.type === "pointerup") nodes.find(node => node.id === id)?.action?.();
}
for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) map.addEventListener(type, finishMapGesture);
el("topology-zoom-in").onclick = () => zoomMap(1.25, {x: 480, y: 240});
el("topology-zoom-out").onclick = () => zoomMap(.8, {x: 480, y: 240});
el("topology-fit").onclick = fitMap;
el("topology-search").addEventListener("input", () => {
  refit = true;
  if (graphData) showTopology(graphData);
});

function showTopology(data) {
  el("topology-panel").hidden = kind !== "device";
  if (kind !== "device") return;
  graphData = data;
  if (pointers.size) return;

  const modem = data.upstream_modem;
  const modemIp = (modem?.ip || "").replace(/^https?:\/\//i, "").replace(/\/$/, "");
  const measured = new Map(data.rows.map(row => [row.source, row]));
  const devices = new Map(data.topology.map(device => [device.source, device]));
  for (const row of data.rows) {
    if (!devices.has(row.source)) devices.set(row.source, {source: row.source, name: row.label, ips: [], ssid: ""});
  }
  if (modem?.name && modemIp) {
    for (const [id, device] of devices) {
      if (id === modemIp || device.ips.includes(modemIp)) devices.delete(id);
    }
  }
  const search = el("topology-search").value.trim().toLocaleLowerCase(locale);
  const groups = new Map();
  for (const device of devices.values()) {
    if (search && ![device.name, device.source, device.ssid, device.connection, device.port, ...device.ips].join(" ").toLocaleLowerCase(locale).includes(search)) continue;
    const name = device.connection ? device.connection + " (OpenWrt)" : t("Aansluiting niet gemeten");
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(device);
  }
  el("topology-note").textContent = "Verbindingen zonder gemeten aansluiting zijn logisch weergegeven, niet fysiek bevestigd. · " + devices.size
    ? devices.size + t(" apparaten · Sleep een knooppunt of de achtergrond. Zoom met het muiswiel of twee vingers.")
    : t("Nog geen apparaten beschikbaar.");
  el("topology-cloud").hidden = !devices.size;
  el("topology-search").hidden = !devices.size;
  el("topology-no-match").hidden = groups.size > 0;
  map.toggleAttribute("hidden", !groups.size);

  const focused = document.activeElement?.dataset.node;
  const edgeLayer = svg("g", {"aria-hidden": "true"});
  const nodeLayer = svg("g");
  viewport.replaceChildren(edgeLayer, nodeLayer);
  nodes = [];
  edges = [];

  function select(id) {
    selectedDevice = id;
    const device = devices.get(id), row = measured.get(id);
    el("topology-detail").hidden = !device;
    for (const node of nodes) {
      if (node.type === "client") node.element.setAttribute("aria-pressed", String(node.id === "device:" + id));
    }
    if (!device) return;
    el("topology-device-name").textContent = device.name || device.ips[0] || id;
    el("topology-device-address").textContent = [...new Set([...device.ips, id])].join(" · ") + (device.connection ? " · " + [device.connection, device.ssid, device.port].filter(Boolean).join(" · ") : "");
    el("topology-device-traffic").textContent = row
      ? t("Download") + " " + bytes(row.rx) + " · " + t("Upload") + " " + bytes(row.tx) : t("Geen meting in deze periode.");
    const button = el("topology-graph");
    button.hidden = !row;
    button.onclick = row ? () => {
      source = id;
      sourceLabel = row.label;
      refresh();
      el("chart-title").scrollIntoView({block: "nearest"});
    } : null;
  }

  function add(id, name, type, x, y, parent, action) {
    if (!positions.has(id)) positions.set(id, {x, y});
    const point = positions.get(id);
    if (parent) {
      const line = svg("line", {class: "map-edge map-edge-" + type});
      edgeLayer.append(line);
      edges.push({line, from: parent, to: point});
    }
    const element = svg("g", {class: "map-node map-" + type, "data-node": id, "aria-label": name});
    if (action) {
      element.setAttribute("role", "button");
      element.setAttribute("tabindex", "0");
      element.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          action();
        }
      });
    }
    const title = svg("title");
    title.textContent = name;
    const marker = type === "client" ? svg("circle", {r: 8}) : svg("rect", {x: -12, y: -12, width: 24, height: 24, rx: 6});
    const label = svg("text", {x: 17, y: 4});
    label.textContent = name.length > 24 ? name.slice(0, 23) + "…" : name;
    element.append(title, marker, label);
    nodeLayer.append(element);
    nodes.push({id, type, element, point, action});
    return point;
  }

  if (groups.size) {
    const internet = add("internet", "Internet", "internet", 0, modem?.name ? -165 : -105);
    const upstream = modem?.name
      ? add("upstream-modem", [modem.name, modem.ip].filter(Boolean).join(" · "), "router", 0, -80, internet)
      : internet;
    const router = add("router", "OpenWrt", "router", 0, 0, upstream);
    const branches = [...groups].sort(([a], [b]) => tableCollator.compare(a, b));
    const sector = 2 * Math.PI / branches.length;
    branches.forEach(([name, clients], index) => {
      const id = "group:" + name;
      const open = Boolean(search) || !collapsedGroups.has(id);
      const center = Math.PI / 2 + index * sector;
      const radius = branches.length === 1 ? 105 : 195;
      const group = add(id, name + " (" + clients.length + ")", "group",
        Math.cos(center) * radius, Math.sin(center) * radius, router, search ? null : () => {
          if (collapsedGroups.has(id)) collapsedGroups.delete(id);
          else collapsedGroups.add(id);
          refit = true;
          showTopology(graphData);
        });
      if (!search) nodes.at(-1).element.setAttribute("aria-expanded", String(open));
      if (!open) return;
      clients.sort((a, b) => tableCollator.compare(a.name || a.source, b.name || b.source));
      let offset = 0;
      for (let ring = 0; offset < clients.length; ring++) {
        const distance = 330 + ring * 125;
        const span = sector * .82;
        const count = Math.min(clients.length - offset, Math.max(1, Math.floor(span * distance / 185)));
        for (let i = 0; i < count; i++) {
          const client = clients[offset + i];
          const angle = center + span * ((i + .5) / count - .5);
          add("device:" + client.source, client.name || client.ips[0] || client.source, "client",
            Math.cos(angle) * distance, Math.sin(angle) * distance, group, () => select(client.source));
        }
        offset += count;
      }
    });
  }
  select(selectedDevice);
  if (refit && nodes.length) {
    fitMap();
    refit = false;
  } else paintMap();
  if (focused) nodes.find(node => node.id === focused)?.element.focus({preventScroll: true});
}

const previousPeriods = {day: "gisteren", week: "vorige week", month: "vorige maand", year: "vorig jaar"};
const percentFormat = new Intl.NumberFormat(locale, {maximumFractionDigits: 0});

function showDelta(id, current, before, previous) {
  const target = el(id);
  target.replaceChildren();
  if (!previous?.comparable || !(before > 0)) return;
  const label = t(previousPeriods[period]);
  const percent = (current - before) / before * 100;
  const suffix = previous.partial ? t(" tot hetzelfde moment") : "";
  if (Math.abs(percent) < 1) {
    target.textContent = t("Gelijk aan {period}", {period: label}) + suffix;
    return;
  }
  const change = (percent > 0 ? "+" : "−") + percentFormat.format(Math.abs(percent)) + "%";
  target.textContent = t("{change} t.o.v. {period}", {change, period: label}) + suffix;
}

const budgetStates = {ok: "Binnen budget", warning: "Bijna op", exceeded: "Budget overschreden"};

async function loadBudget() {
  const panel = el("budget");
  if (kind !== "budget") return;
  const current = request;
  try {
    const response = await fetch(embeddedCard ? "./api/budget" : "./api/budget?details=1");
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    if (current !== request || kind !== "budget") return;
    if (!data.enabled) {
      el("budget-details").hidden = true;
      // In een eigen kaart is een lege plek verwarrend; leg daar uit hoe je het budget aanzet.
      panel.hidden = embeddedCard !== "budget";
      panel.dataset.state = "off";
      el("budget-title").textContent = t("Databudget");
      el("budget-state").textContent = t("Uitgeschakeld");
      el("budget-progress").hidden = true;
      el("budget-used").textContent = t("Stel een limiet in op de pagina Instellingen om je databundel te volgen.");
      for (const id of ["budget-cycle", "budget-projection", "budget-note"]) el(id).textContent = "";
      return;
    }
    el("budget-progress").hidden = false;
    panel.dataset.state = data.state;
    el("budget-title").textContent = t("Databudget") + " · " + data.source_label;
    el("budget-state").textContent = t(budgetStates[data.state]);
    el("budget-progress").value = Math.min(100, data.percent);
    el("budget-used").textContent = t("{used} van {limit} gebruikt ({percent}%)",
      {used: bytes(data.used), limit: bytes(data.limit), percent: format.format(data.percent)});
    const range = {start: dateFormat.format(new Date(data.cycle_start)), end: dateFormat.format(new Date(data.cycle_end))};
    el("budget-cycle").textContent = t("Cyclus {start} tot en met {end}", range) + " · " +
      (data.days_left === 1 ? t("Nieuwe cyclus morgen") : t("Nieuwe cyclus over {days} dagen", {days: data.days_left}));
    const signedBytes = amount => (amount >= 0 ? "+" : "−") + bytes(Math.abs(amount));
    el("budget-note").textContent = data.offset
      ? t("Gecorrigeerd met de stand van je provider ({offset}).", {offset: signedBytes(data.offset)}) : "";
    el("budget-projection").textContent = !data.measured
      ? t("Nog geen metingen van deze bron in deze cyclus. Controleer de bron onder Configuratie.")
      : data.projected === null ? ""
      : t("Verwachting einde cyclus: {projected} ({percent}%)",
          {projected: bytes(data.projected), percent: format.format(data.projected_percent)});
    if (!embeddedCard) renderBudgetDetails(data);
    panel.hidden = false;
  } catch {
    if (current !== request || kind !== "budget") return;
    panel.hidden = false;
    panel.dataset.state = "off";
    el("budget-title").textContent = t("Databudget");
    el("budget-state").textContent = "";
    el("budget-progress").hidden = true;
    el("budget-details").hidden = true;
    el("budget-used").textContent = t("Databudget ophalen mislukt.");
    for (const id of ["budget-cycle", "budget-projection", "budget-note"]) el(id).textContent = "";
  }
}

function renderBudgetDetails(data) {
  const daily = data.daily ?? [];
  const rx = daily.reduce((total, row) => total + row.rx, 0);
  const tx = daily.reduce((total, row) => total + row.tx, 0);
  const summary = [
    ["Bron", data.source_label], ["Bundellimiet", bytes(data.limit)],
    ["Resterend", bytes(data.remaining)], ["Waarschuwingsgrens", percent(data.warn_percent)],
    ["Gemeten verkeer", bytes(data.counted)], ["Correctie", data.offset ? signedAmount(data.offset) : bytes(0)],
    ["Download in deze cyclus", daily.length ? bytes(rx) : "—"],
    ["Upload in deze cyclus", daily.length ? bytes(tx) : "—"],
  ];
  el("budget-summary").replaceChildren(...summary.flatMap(([label, value]) => {
    const term = document.createElement("dt");
    term.textContent = t(label);
    const definition = document.createElement("dd");
    definition.textContent = value;
    return [term, definition];
  }));
  const dateLabel = day => dateFormat.format(new Date(day));
  el("budget-daily-rows").replaceChildren(...(daily.length ? [...daily].reverse().map(row =>
    diagnosticRow([dateLabel(row.day), bytes(row.rx), bytes(row.tx), bytes(row.rx + row.tx)]))
    : [diagnosticRow([t("Nog geen metingen in deze periode."), "—", "—", "—"])]));
  const measured = new Map(daily.map(row => [row.day, row]));
  const days = [];
  if (daily.length) {
    for (let day = new Date(data.cycle_start); day <= new Date(daily.at(-1).day) && days.length < 32;
      day.setUTCDate(day.getUTCDate() + 1)) {
      days.push(day.toISOString().slice(0, 10));
    }
  }
  const lines = [["traffic_down", "rx"], ["traffic_up", "tx"]].map(([id, field]) =>
    ({id, values: days.map(day => measured.get(day)?.[field] ?? null)}));
  stabilityChart("budget-daily", "Dagverbruik deze cyclus", lines, days.map(dateLabel),
    value => Number.isFinite(value) ? bytes(value) : "—", chartPeak(lines));
  el("budget-details").hidden = false;
}

function trafficSparkline(id, buckets, field, color, label) {
  const values = buckets.map(row => row[field]);
  const peak = Math.max(0, ...values);
  const target = el(id);
  target.replaceChildren();
  if (values.length < 2 || !peak) return;
  const graph = svg("svg", {viewBox: "0 0 240 60", preserveAspectRatio: "none", role: "img", "aria-label": t(label)});
  const line = values.map((value, index) => {
    const x = index * 240 / (values.length - 1);
    const y = 57 - value * 50 / peak;
    return x.toFixed(2) + " " + y.toFixed(2);
  }).join(" L");
  graph.append(svg("path", {d: "M" + line + " L240 60 H0 Z", fill: color, opacity: ".14"}));
  graph.append(svg("path", {d: "M" + line, fill: "none", stroke: color, "stroke-width": 2, "vector-effect": "non-scaling-stroke"}));
  target.append(graph);
}

function show(data) {
  const status = data.status;
  el("status").textContent = status.updated
    ? (status.interface || t("Interface onbekend")) + t(" · laatste meetronde ") +
      new Date(status.updated).toLocaleTimeString(locale, {timeZone: status.zone}) +
      (data.first ? t(" · historie vanaf ") + data.first.slice(0, 10) : "")
    : t("Wachten op de eerste meetronde");
  const warnings = [...(status.errors || [])];
  if (["host", "peer", "app"].includes(kind) && status.host_hints_error) {
    warnings.push(t("OpenWrt-apparaatnamen niet beschikbaar. ") + status.host_hints_error);
  }
  if (kind === "device") {
    if (status.device_error) warnings.push(status.device_error);
    else if (status.device_configured === false) warnings.push(t("Stel OpenWrt in onder HA-Bandwidth → Configuratie."));
  }
  if (kind === "peer" && status.peers_enabled === false) warnings.push(t("IP-meting staat uit."));
  el("warnings").hidden = warnings.length === 0;
  el("warnings").textContent = warnings.join(" · ");
  el("range").textContent = data.start === data.end ? dateFormat.format(new Date(data.start))
    : dateFormat.formatRange(new Date(data.start), new Date(data.end));
  const comparing = kind === "compare";
  el("comparison").hidden = !comparing;
  el("comparison-legend").hidden = !comparing;
  el("legend").hidden = comparing;
  el("totals").hidden = comparing;
  el("ranking-panel").hidden = comparing;
  if (comparing) showComparison(data);
  const rx = data.buckets.reduce((total, row) => total + row.rx, 0);
  const tx = data.buckets.reduce((total, row) => total + row.tx, 0);
  const hasData = data.buckets.length > 0 || Boolean(data.router_buckets?.length || data.modem_buckets?.length);
  el("download").textContent = hasData ? bytes(rx) : "—";
  el("upload").textContent = hasData ? bytes(tx) : "—";
  el("total").textContent = hasData ? bytes(rx + tx) : "—";
  if (document.querySelector("main.app-shell")) {
    const downloadShare = rx + tx > 0 ? rx * 100 / (rx + tx) : 0;
    el("traffic-mix").hidden = rx + tx <= 0;
    el("traffic-mix-download").style.width = downloadShare + "%";
    el("traffic-mix-rx").textContent = t("Download") + " " + format.format(downloadShare) + "%";
    el("traffic-mix-tx").textContent = t("Upload") + " " + format.format(100 - downloadShare) + "%";
    trafficSparkline("download-sparkline", data.buckets, "rx", "var(--rx)", "Download");
    trafficSparkline("upload-sparkline", data.buckets, "tx", "var(--tx)", "Upload");
  }
  const previous = comparing || !hasData ? null : data.previous;
  showDelta("download-delta", rx, previous?.rx, previous);
  showDelta("upload-delta", tx, previous?.tx, previous);
  showDelta("total-delta", rx + tx, previous ? previous.rx + previous.tx : 0, previous);
  el("chart-title").textContent = sourceLabel || t("Verkeer over tijd");
  el("clear").hidden = !source;
  el("empty").hidden = hasData;
  el("chart").parentElement.hidden = !hasData;
  el("chart-details").hidden = !hasData;
  if (hasData) timeline(data);
  if (!comparing) table(data.rows, kind === "app" ? status.shared : undefined);
  showDestinations(data);
  showTopology(data);
  el("shared-section").hidden = kind !== "app" || !(status.shared?.length || status.unavailable?.length);
  el("shared").textContent = status.shared?.join(", ") || "";
  el("unavailable").textContent = status.unavailable?.length
    ? t("Actief zonder bruikbare tellers: ") + status.unavailable.join(", ") : "";
}

const scheduledBackups = document.createElement("section");
scheduledBackups.setAttribute("aria-label", t("Automatische back-ups"));
el("backup-panel").append(scheduledBackups);

function renderScheduledBackups(data) {
  const title = document.createElement("h3");
  title.textContent = t("Automatische back-ups");
  const schedule = document.createElement("p");
  const backups = data.scheduled || [];
  schedule.textContent = data.mode === "home_assistant" ? t("Gebruik Home Assistant voor automatische back-ups. Controleer of HA-Bandwidth is opgenomen. Bestaande lokale back-ups blijven beschikbaar.") : t("Dinsdag t/m zondag een dagback-up, maandag een weekback-up. {count} van {limit} opgeslagen.", {count: backups.length, limit: data.limit});
  const list = document.createElement("ul");
  for (const name of backups) {
    const item = document.createElement("li");
    const date = dateFormat.format(new Date(name.slice(0, 10)));
    const label = (name.endsWith("-weekly.sqlite3") ? t("Weekback-up") : t("Dagback-up")) + " " + date;
    item.append(label + " ");
    for (const [action, caption] of [["restore", t("Terugzetten")], ["delete", t("Verwijderen")]]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = caption;
      button.setAttribute("aria-label", caption + " " + label);
      button.onclick = async () => {
        const question = action === "restore"
          ? t("Deze back-up terugzetten? De huidige meetgegevens worden vervangen.")
          : t("Deze back-up definitief verwijderen?");
        if (!window.confirm(label + "\n\n" + question)) return;
        button.disabled = true;
        const status = el("backup-status");
        try {
          const response = await fetch("./api/backup/scheduled/" + action + "/" + encodeURIComponent(name), {
            method: "POST",
            headers: {"X-HA-Bandwidth-Restore": "1"},
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(result.error ? t(result.error) : "HTTP " + response.status);
          if (action === "restore") ipDetails.clear();
          status.textContent = action === "restore" ? t("De meetgegevens zijn teruggezet.") : t("Back-up verwijderd.");
          await backupStatus();
        } catch (error) {
          status.textContent = error.message;
        } finally {
          button.disabled = false;
        }
      };
      item.append(button, " ");
    }
    list.append(item);
  }
  scheduledBackups.replaceChildren(title, schedule, list);
}

async function backupStatus() {
  try {
    const response = await fetch("./api/backup/status");
    if (!response.ok) return;
    const data = await response.json();
    el("previous-backup").hidden = !data.previous;
    renderScheduledBackups(data);
  } catch {
    // Back-up download and restore remain available if this check fails.
  }
}

for (const action of ["prepare","remove"]) {
  el("migration-"+action).addEventListener("click", async () => {
    if (!window.confirm(action === "prepare" ? "Meetgegevens lokaal delen met Control Center?" : "Alleen de overdrachtskopie verwijderen?")) return;
    const status=el("migration-status");
    el("migration-prepare").disabled=el("migration-remove").disabled=true;
    try {
      const response=await fetch("./api/migration/"+action,{method:"POST",headers:{"X-HA-Bandwidth-Migration":"1"}});
      if(!response.ok)throw Error();
      const result=await response.json();
      status.textContent=action==="prepare"?"Lokale kopie gereed: "+bytes(result.bytes):"Overdrachtskopie verwijderd.";
    } catch { status.textContent="Lokale overdracht mislukt."; }
    finally { el("migration-prepare").disabled=el("migration-remove").disabled=false; }
  });
}
el("restore-form").addEventListener("submit", async event => {
  event.preventDefault();
  const file = el("restore-file").files[0];
  if (!file || !el("restore-confirm").checked) return;
  const status = el("backup-status");
  if (file.size > 256 * 1024 * 1024) {
    status.textContent = t("Het bestand is groter dan 256 MiB.");
    return;
  }
  const button = el("restore-button");
  button.disabled = true;
  status.textContent = t("Back-up terugzetten…");
  try {
    const response = await fetch("./api/backup/restore", {
      method: "POST",
      headers: {"Content-Type": "application/octet-stream", "X-HA-Bandwidth-Restore": "1"},
      body: file,
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error ? t(result.error) : "HTTP " + response.status);
    ipDetails.clear();
    event.target.reset();
    status.textContent = t("De meetgegevens zijn teruggezet.");
    await backupStatus();
  } catch (error) {
    status.textContent = t("Terugzetten mislukt. ") + error.message;
  } finally {
    button.disabled = false;
  }
});

const stabilityPanel = el("stability-panel");
const stabilityHistory = el("stability-history");
const stabilityStatus = el("stability-status");
const stabilityStart = el("stability-start");
const stabilityTime = new Intl.DateTimeFormat(locale, {dateStyle: "medium", timeStyle: "medium"});
const stabilityAdvice = {
  possible_bufferbloat: "Mogelijke bufferbloat: internetlatentie stijgt tijdens dataverkeer; dit is geen bewijs van verzadiging.",
  nextdns_system: "NextDNS via HTTPS werkt rechtstreeks, terwijl DNS via Home Assistant hapert. Controleer of OpenWrt of AdGuard Home het juiste NextDNS-profiel doorgeeft.",
  nextdns_doh: "De DNS van Home Assistant reageerde, maar de rechtstreekse NextDNS-test via HTTPS mislukte. Controleer het profiel-ID en toegang tot dns.nextdns.io op poort 443.",
  nextdns_dot: "NextDNS via HTTPS werkt, terwijl TLS hapert. Gebruik je DNS-over-TLS, controleer dan poort 853 en je OpenWrt- of firewallregels.",
  router_missing: "Geen antwoorden van de router gemeten. Controleer het OpenWrt-adres of de standaardgateway en kijk of de router ping toestaat.",
  lan_unstable: "De meting naar de router vertoont verlies of pieken. Controleer de kabel en switchpoort van Home Assistant. Gebruikt Home Assistant wifi of mesh, test dan ook via een kabel.",
  icmp_unavailable: "Een TCP-verbinding lukte, terwijl beide internetdoelen geen pingantwoord gaven. ICMP kan onderweg worden gefilterd.",
  internet_unreachable: "Geen van beide internetdoelen was via ping of TCP bereikbaar tijdens de test. Controleer de WAN-status van OpenWrt, de modemverbinding en de logboeken rond dit tijdstip.",
  wan_unstable: "Beide internetdoelen vertonen verlies of pieken. Vergelijk met de routermeting en kijk in Live of upload of download rond die tijd piekte. Blijven de afwijkingen terugkomen terwijl de router stabiel meet, controleer dan de modem- en WAN-logboeken.",
  one_target: "De twee internetdoelen geven verschillende resultaten. Herhaal de test om te zien of steeds hetzelfde doel afwijkt.",
  dns_failed: "Internet via IP was bereikbaar, terwijl een of meer DNS-opvragingen mislukten. Controleer welke DNS-server Home Assistant gebruikt. Gebruikt die AdGuard Home, kijk dan naar mislukte queries en upstream-fouten.",
  dns_and_internet: "Een of meer DNS-opvragingen mislukten. Controleer eerst de bereikbaarheid van internet en herhaal daarna de test.",
  dns_slow: "DNS reageerde traag tijdens deze meting. Controleer de responstijden van je DNS-server en eventuele upstream-servers.",
  stable: "Tijdens deze meting zijn geen duidelijke afwijkingen gevonden. Herhaal de uitgebreide test op het moment dat je de storing merkt.",
};
let stabilityRuns = [];
let stabilityBusy = false;
let nextdnsProfile;
let nextdnsIpv4 = {};
let lastAutomaticCheck = 0;
const stabilityFreshness = 300000;
const nextdnsInput = el("stability-nextdns");
const ipv4Inputs = {
  ipv4_primary: el("stability-ipv4-primary"), ipv4_secondary: el("stability-ipv4-secondary"),
};
const stabilityNames = {router: t("Router of gateway"), cloudflare: "Cloudflare", quad9: "Quad9"};
const stabilityColors = {
  modem_rssi: "#76bbff", modem_rsrp: "#65e1ad", modem_nr_rsrp: "#f4be68",
  modem_rsrq: "#76bbff", modem_sinr: "#65e1ad", modem_nr_rsrq: "#f4be68",
  cpu_pct: "#76bbff", memory_pct: "#65e1ad", conntrack_pct: "#f4be68",
  storage_available_bytes: "#65e1ad", storage_used_bytes: "#f4be68", database_bytes: "#76bbff",
  memory_available: "#65e1ad", router_ping_ms: "#76bbff", dns_ms: "#ce9bff", internet_tcp_ms: "#f4be68",
  insert_failed: "#ff906b", drop: "#76bbff", early_drop: "#f4be68", netlink_drops: "#ce9bff",
  wifi_clients: "#76bbff", wifi_weak: "#ff906b", load_one: "#ce9bff",
  wifi_2g: "#76bbff", wifi_5g: "#f4be68", wifi_6g: "#65e1ad", wifi_unknown: "#ce9bff",
  router: "#65e1ad", cloudflare: "#76bbff", quad9: "#f4be68",
  doh: "#ce9bff", dot: "#ff96c1", ipv4_primary: "#ff8e76", ipv4_secondary: "#9ad8ef",
  ipv6_primary: "#cae578", ipv6_secondary: "#f4dad0",
  background_events: "#ff906b", traffic_down: "#76bbff", traffic_up: "#65e1ad",
};
const nextdnsNames = {
  doh: "DNS-over-HTTPS", dot: "DNS-over-TLS", ipv6_primary: "IPv6 · 1", ipv6_secondary: "IPv6 · 2",
  ipv4_primary: "IPv4", ipv4_secondary: "IPv4",
};
const dnsChartNames = {doh: "DoH", dot: "DoT", ipv4_primary: "IPv4 1", ipv4_secondary: "IPv4 2",
  ipv6_primary: "IPv6 1", ipv6_secondary: "IPv6 2"};
const diagnosticNames = {modem_rssi: "RSSI", modem_rsrp: "RSRP", modem_nr_rsrp: "5G NSA RSRP",
  modem_rsrq: "RSRQ", modem_sinr: "SINR", modem_nr_rsrq: "5G NSA RSRQ", cpu_pct: "CPU", memory_pct: "Geheugen", conntrack_pct: "Conntrack",
  storage_available_bytes: "Beschikbaar", storage_used_bytes: "In gebruik", database_bytes: "Databasegrootte",
  memory_available: "Beschikbaar geheugen", router_ping_ms: "Routerping", dns_ms: "Systeem-DNS", internet_tcp_ms: "Internet (TCP 443)",
  insert_failed: "Mislukte toevoegingen", drop: "Drops", early_drop: "Vroegtijdige drops", netlink_drops: "Netfilter-netlinkdrops",
  wifi_2g: "2,4 GHz", wifi_5g: "5 GHz", wifi_6g: "6 GHz", wifi_unknown: "Band onbekend",
  wifi_clients: "Wifi en mesh", wifi_weak: "Zwak signaal", load_one: "Systeembelasting", background_events: "Afwijking", traffic_down: "Download", traffic_up: "Upload"};
const stabilityLabel = id => stabilityNames[id] ?? (diagnosticNames[id] ? t(diagnosticNames[id]) : "NextDNS " + dnsChartNames[id]);
const chartModels = new Map();
const chartVisibility = new Map();
const chartPeak = series => {
  const peak = Math.max(1, ...series.flatMap(line => line.values));
  const step = 10 ** Math.floor(Math.log10(peak));
  return Math.ceil(peak / step) * step;
};
const visibleTargets = run => run?.targets?.filter(target => Object.hasOwn(stabilityNames, target.id)) ?? [];
const milliseconds = value => value == null ? "—" : t("{value} ms", {value: format.format(value)});
const percent = value => value == null ? "—" : t("{value}%", {value: format.format(value)});

function renderCurrentStability(run) {
  const last = run?.finished_at ? t("Laatst gemeten om {time}", {time: stabilityTime.format(new Date(run.finished_at))})
    : t("Er is nog geen meting beschikbaar.");
  el("stability-current-time").textContent = last;
  const advice = run?.advice ?? [];
  const local = run?.targets?.find(target => target.id === "router")?.ping;
  const wan = visibleTargets(run).filter(target => target.id !== "router");
  const internetDetails = wan.map(target => stabilityNames[target.id] + " " + percent(target.ping?.loss_pct)).join(" · ");
  const dns = run?.dns;
  const doh = run?.nextdns?.find(result => result.method === "doh");
  const ipv4 = run?.nextdns?.filter(result => result.method in ipv4Inputs) ?? [];
  const attention = "Aandacht nodig";
  const ok = "Stabiel";
  const unknown = "Onvoldoende gegevens";
  const answers = result => result ? t("{received}/{sent} geslaagd", result) + " · " + milliseconds(result.avg_ms) : "";
  const cards = [
    ["Lokaal netwerk", local ? (local.received ? advice.includes("lan_unstable") ? attention : ok : unknown) : unknown,
      local ? t("{loss} verlies · {latency} gemiddeld", {loss: percent(local.loss_pct), latency: milliseconds(local.avg_ms)}) : ""],
    ["Internet", wan.length < 2 ? unknown : advice.includes("internet_unreachable") ? "Onbereikbaar"
      : advice.some(code => ["one_target", "wan_unstable", "icmp_unavailable"].includes(code)) ? attention : ok, internetDetails],
    ["DNS via Home Assistant", !dns ? unknown : dns.received < dns.sent || advice.includes("dns_slow") ? attention : ok, answers(dns)],
  ];
  if (nextdnsProfile || Object.keys(nextdnsIpv4).length || doh || ipv4.length) {
    const checks = [...(doh ? [doh] : []), ...ipv4];
    const details = checks.map(result => (result === doh ? "HTTPS" : result.address) + " · " + answers(result));
    cards.push(["NextDNS", !checks.length ? unknown : checks.every(result => result.received === result.sent)
      ? ok : attention, details.join(" / ")]);
  }
  el("stability-overview").replaceChildren(...cards.map(([label, status, detail]) => {
    const card = document.createElement("article");
    const heading = document.createElement("h4");
    const state = document.createElement("strong");
    const value = document.createElement("p");
    heading.textContent = t(label);
    state.textContent = t(status);
    state.className = status === ok ? "stability-state-good" : status === unknown ? "" : "stability-state-warn";
    value.textContent = detail;
    value.hidden = !detail;
    card.append(heading, state, value);
    return card;
  }));
}

function stabilityChart(id, heading, series, labels, unit, scale, timeline, minimum = 0) {
  const container = el(id);
  const available = series.filter(line => line.values.some(Number.isFinite));
  chartModels.delete(id);
  if (!available.length) {
    container.textContent = t((id.startsWith("health-") || id === "budget-daily") ? "Geen metingen voor deze periode." : "Start een nieuwe test voor de pinggrafiek.");
    return;
  }
  const healthChart = id.startsWith("health-");
  const width = 460;
  const height = healthChart ? 192 : 160;
  const left = 55, right = width - 12, top = 10, bottom = height - 28;
  const last = Math.max(1, labels.length - 1);
  const y = value => bottom - (value - minimum) / (scale - minimum) * (bottom - top);
  const x = index => left + index / last * (right - left);
  const samplePosition = (line, index) => timeline
    ? (line.offsets?.[index] ?? index * timeline.interval) / timeline.duration
    : index / last;
  chartModels.set(id, {available, labels, unit, timeline, width, left, right, top, bottom, samplePosition});
  const graph = svg("svg", {viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": t(heading)});
  for (const value of [minimum, (minimum + scale) / 2, scale]) {
    graph.append(svg("line", {x1: left, x2: right, y1: y(value), y2: y(value), stroke: "currentColor", opacity: ".25"}));
    const axis = svg("text", {x: left - 5, y: y(value) + 4, "text-anchor": "end", "font-size": 11, fill: "currentColor"});
    axis.textContent = unit(value);
    graph.append(axis);
  }
  const ends = [[labels[0], left, "start"]];
  if (labels.length > 1) ends.push([labels.at(-1), right, "end"]);
  for (const [label, position, anchor] of ends) {
    const axis = svg("text", {x: position, y: height - 6, "text-anchor": anchor, "font-size": 11, fill: "currentColor"});
    axis.textContent = label;
    graph.append(axis);
  }
  const legend = document.createElement("div");
  legend.className = "stability-chart-key";
  for (const line of available) {
    const {id: target, values, offsets} = line;
    const color = stabilityColors[target];
    const group = svg("g", {"data-stability-series": target});
    let path = "";
    let fill = "";
    let areaStart;
    const finishArea = () => {
      if (areaStart === undefined) return;
      fill += " V" + bottom + " H" + areaStart + " Z";
      areaStart = undefined;
    };
    values.forEach((value, index) => {
      if (!Number.isFinite(value)) {
        if (healthChart) finishArea();
        return;
      }
      const seconds = offsets?.[index] ?? index * (timeline?.interval ?? 1);
      const px = timeline ? left + samplePosition(line, index) * (right - left) : x(index), py = y(value);
      if (target !== "background_events") {
        path += (Number.isFinite(values[index - 1]) ? " L" : " M") + px + " " + py;
        if (healthChart) {
          if (areaStart === undefined) {
            areaStart = px;
            fill += " M" + px + " " + bottom;
          }
          fill += " L" + px + " " + py;
        }
        if (values.length > (healthChart ? 20 : 100) &&
            (Number.isFinite(values[index - 1]) || Number.isFinite(values[index + 1]))) return;
      }
      const point = svg("circle", {cx: px, cy: py, r: 2.5, fill: color});
      const tooltip = svg("title");
      const label = timeline ? format.format(seconds) + " s" : labels[index];
      tooltip.textContent = stabilityLabel(target) + " · " + label + " · " + unit(value);
      point.append(tooltip);
      group.append(point);
    });
    if (path) group.prepend(svg("path", {d: path, fill: "none", stroke: color,
      "stroke-width": healthChart ? 2.4 : 1.6, class: healthChart ? "health-chart-line" : ""}));
    if (healthChart && fill) {
      finishArea();
      group.prepend(svg("path", {d: fill, fill: color, class: "health-chart-area"}));
    }
    graph.append(group);
    const key = document.createElement("span");
    key.style.setProperty("--series-color", color);
    key.textContent = stabilityLabel(target);
    legend.append(key);
  }
  container.replaceChildren(graph, legend);
}

function renderStabilityCharts(run) {
  const interval = run.sample_interval ?? 1;
  const ping = visibleTargets(run).map(target => ({id: target.id, values: target.ping?.samples_ms ?? []}));
  const nextdns = (run.nextdns ?? []).filter(result => Object.hasOwn(dnsChartNames, result.method));
  const dns = nextdns.map(result => ({id: result.method, values: (result.samples ?? []).map(point => point.ms),
    offsets: (result.samples ?? []).map(point => point.elapsed_s)}));
  const latency = [...ping, ...dns];
  const count = Math.max(0, ...ping.map(line => line.values.length));
  const duration = Math.max(interval, (count - 1) * interval, ...dns.flatMap(line => line.offsets));
  const offsets = ["0 s", format.format(duration) + " s"];
  const timeline = {interval, duration, startedAt: run.started_at};
  stabilityChart("stability-latency-chart", "Vertraging tijdens deze test", latency,
    offsets, milliseconds, chartPeak(latency), timeline);
  const variations = latency.map(({id, values, offsets: sampleOffsets}) => ({id, offsets: sampleOffsets, values: values.map((value, index) =>
    Number.isFinite(value) && Number.isFinite(values[index - 1]) ? Math.abs(value - values[index - 1]) : null)}));
  stabilityChart("stability-jitter-chart", "Jitter tijdens deze test", variations,
    offsets, milliseconds, chartPeak(variations), timeline);
  if (count) {
    const note = document.createElement("small");
    note.textContent = t("Punten zonder antwoord blijven leeg in de pinggrafiek.");
    el("stability-latency-chart").append(note);
  }
  const history = [...stabilityRuns].reverse();
  const loss = Object.keys(stabilityNames).map(id => ({id, values: history.map(entry =>
    entry.targets.find(target => target.id === id)?.ping?.loss_pct ?? null)}));
  function dnsHistory(entries, extract) {
    return Object.keys(dnsChartNames).map(id => ({id, values: entries.map(entry => {
      const result = entry.nextdns?.find(item => item.method === id);
      return result ? (extract(result, entry) ?? null) : null;
    })}));
  }
  loss.push(...dnsHistory(history, result => result.sent > 0 ? (result.sent - result.received) * 100 / result.sent : null));
  const time = new Intl.DateTimeFormat(locale, {dateStyle: "short", timeStyle: "short"});
  stabilityChart("stability-loss-chart", "Verlies over tijd", loss,
    history.map(entry => time.format(new Date(entry.started_at))), percent, 100);
  const comparable = history.filter(entry => (entry.sample_interval ?? 1) === interval);
  const jitterHistory = Object.keys(stabilityNames).map(id => ({id, values: comparable.map(entry =>
    entry.targets.find(target => target.id === id)?.ping?.jitter_ms ?? null)}));
  jitterHistory.push(...dnsHistory(comparable, (result, entry) => entry.mode === run.mode ? result.jitter_ms : null));
  stabilityChart("stability-jitter-history", "Gemiddelde jitter over tijd", jitterHistory,
    comparable.map(entry => time.format(new Date(entry.started_at))), milliseconds, chartPeak(jitterHistory));
  el("stability-jitter-history-note").textContent = t("Meetinterval voor deze vergelijking: {interval} s.",
    {interval: format.format(interval)});
}

function renderStability() {
  const run = stabilityRuns.find(item => item.started_at === stabilityHistory.value);
  el("stability-results").hidden = !run;
  if (!run) return;
  const duration = milliseconds;
  const rows = visibleTargets(run).map(({id, address, ping, tcp}) => {
    const row = document.createElement("tr");
    const label = document.createElement("th");
    label.scope = "row";
    label.textContent = address ? stabilityNames[id] + " · " + address : stabilityNames[id];
    row.append(label);
    for (const value of [
      ping ? ping.received + "/" + ping.sent : "—",
      ping ? t("{value}%", {value: format.format(ping.loss_pct)}) : "—",
      ping?.max_loss_burst ?? "-", duration(ping?.avg_ms), duration(ping?.p95_ms), duration(ping?.max_ms),
      duration(ping?.jitter_ms), duration(ping?.jitter_p95_ms),
      tcp === undefined ? "—" : t(tcp ? "Bereikbaar" : "Geen TCP-verbinding"),
    ]) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    return row;
  });
  el("stability-rows").replaceChildren(...rows);
  const legacyWan = run.targets.some(target => !Object.hasOwn(stabilityNames, target.id));
  el("stability-advice").replaceChildren(...run.advice.filter(code => !legacyWan ||
    !["one_target", "wan_unstable", "icmp_unavailable", "internet_unreachable"].includes(code)).map(code => {
    const item = document.createElement("li");
    item.textContent = stabilityAdvice[code] ? t(stabilityAdvice[code]) : code;
    return item;
  }));
  const dns = run.dns;
  el("stability-dns").textContent = t("DNS via Home Assistant · {received}/{sent} geslaagd · gemiddeld {average} · piek {peak}", {
    received: dns.received, sent: dns.sent, average: duration(dns.avg_ms), peak: duration(dns.max_ms),
  });
  renderStabilityCharts(run);
  renderLoadedLatency(run);
  if (expandedChart.open) copyExpandedChart();
  const nextdns = run.nextdns ?? [];
  el("stability-nextdns-results").hidden = !nextdns.length;
  const ipv6 = nextdns.filter(result => result.method.startsWith("ipv6_"));
  el("stability-ipv6-note").hidden = ipv6.length !== 2 || ipv6.some(result => result.received > 0);
  el("stability-nextdns-rows").replaceChildren(...nextdns.map(result => {
    const row = document.createElement("tr");
    const label = [nextdnsNames[result.method], result.address].filter(Boolean).join(" · ");
    for (const value of [label, result.received + "/" + result.sent,
      duration(result.avg_ms), duration(result.max_ms)]) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    return row;
  }));
}

function diagnosticRow(cells) {
  const row = document.createElement("tr");
  for (const value of cells) {
    const cell = document.createElement("td");
    cell.textContent = value;
    row.append(cell);
  }
  return row;
}

function renderLoadedLatency(run) {
  const phases = run.under_load;
  el("stability-load-result").hidden = !phases;
  if (!phases) return;
  const showRate = phase => phase.mbps == null ? "–" : format.format(phase.mbps) + " Mbit/s";
  el("stability-load-rates").textContent = t("Gemeten belasting: download {down} · upload {up}.", {
    down: showRate(phases.download), up: showRate(phases.upload),
  });
  el("stability-load-rows").replaceChildren(...visibleTargets(run).map(target => {
    const idle = target.ping?.p95_ms;
    function phaseLabel(phase) {
      const loaded = phase.targets[target.id]?.p95_ms;
      if (idle == null || loaded == null) return milliseconds(loaded);
      const difference = loaded - idle;
      return milliseconds(loaded) + " (" + (difference > 0 ? "+" : "") + milliseconds(difference) + ")";
    }
    return diagnosticRow([stabilityLabel(target.id), milliseconds(idle), phaseLabel(phases.download), phaseLabel(phases.upload)]);
  }));
}

const wifiClients = el("stability-wifi-client");
let wifiDevices = [];
let diagnosticsRequestedAt = 0;
const diagnosticTime = new Intl.DateTimeFormat(locale, {dateStyle: "short", timeStyle: "medium"});
const formatRate = value => value == null ? "–" : format.format(value) + " Mbit/s";

function renderWifiClient() {
  const selected = wifiDevices.find(device => device.mac === wifiClients.value);
  const fields = el("stability-wifi-info");
  const changes = el("stability-wifi-changes");
  fields.replaceChildren();
  changes.replaceChildren();
  if (!selected) return;
  const radio = selected.radio;
  for (const [label, value] of [
    ["Verbinding", [selected.connection, selected.port, selected.ssid].filter(Boolean).join(" · ")],
    ["Signaalsterkte", radio.signal == null ? "–" : radio.signal + " dBm"],
    ["Ruis", radio.noise == null ? "–" : radio.noise + " dBm"],
    ["Hertransmissies sinds vorige meting", selected.tx_retries ?? "–"],
    ["Mislukte verzendingen sinds vorige meting", selected.tx_failed ?? "–"],
  ]) {
    const term = document.createElement("dt"), detail = document.createElement("dd");
    term.textContent = t(label);
    detail.textContent = value;
    fields.append(term, detail);
  }
  for (const event of [...selected.changes].reverse()) {
    const item = document.createElement("li");
    item.textContent = diagnosticTime.format(new Date(event.time)) + " · " + event.from + " → " + event.to;
    changes.append(item);
  }
  if (!selected.changes.length) {
    const item = document.createElement("li");
    item.textContent = t("Geen wisselingen waargenomen.");
    changes.append(item);
  }
}

wifiClients.addEventListener("change", renderWifiClient);
el("stability-mode").addEventListener("change", event => {
  el("stability-load-note").hidden = event.currentTarget.value !== "loaded";
});

function renderBackground(records) {
  const entries = [...records].reverse();
  const dates = entries.map(entry => diagnosticTime.format(new Date(entry.started_at)));
  const first = Date.parse(entries[0]?.started_at);
  const offsets = entries.map(entry => (Date.parse(entry.started_at) - first) / 1000);
  const timeline = {startedAt: entries[0]?.started_at, duration: Math.max(1, ...offsets), interval: 1};
  const seriesByTarget = field => Object.keys(stabilityNames).map(id => ({id, offsets,
    values: entries.map(entry => entry.targets[id]?.[field] ?? null)}));
  const ping = seriesByTarget("p95_ms");
  const isOutlier = entry => entry.advice?.some(code => code !== "stable");
  ping.push({id: "background_events", offsets, values: entries.map(entry =>
    isOutlier(entry) ? Math.max(0, ...Object.values(entry.targets).map(ping => ping.p95_ms ?? 0)) : null)});
  stabilityChart("stability-background-ping", "P95-ping over 24 uur", ping, dates, milliseconds, chartPeak(ping), timeline);
  const jitter = seriesByTarget("jitter_ms");
  stabilityChart("stability-background-jitter", "Jitter over 24 uur", jitter, dates, milliseconds, chartPeak(jitter), timeline);
  stabilityChart("stability-background-loss", "Pakketverlies over 24 uur", seriesByTarget("loss_pct"), dates, percent, 100, timeline);
  const traffic = [["traffic_down", "rx_bps"], ["traffic_up", "tx_bps"]].map(([id, field]) => ({
    id, offsets, values: entries.map(entry => entry.traffic?.[field] == null ? null : entry.traffic[field] / 1e6),
  }));
  stabilityChart("stability-background-traffic", "Download en upload over 24 uur", traffic, dates, formatRate, chartPeak(traffic), timeline);
  const sources = {openwrt: "OpenWrt WAN", modem: "Zyxel", host: "Home Assistant"};
  const events = records.filter(isOutlier).slice(0, 15).map(entry => diagnosticRow([
    diagnosticTime.format(new Date(entry.started_at)),
    entry.advice.filter(code => code !== "stable").map(code => t(stabilityAdvice[code] ?? code)).join(" "),
    entry.traffic ? formatRate(entry.traffic.rx_bps / 1e6) + " / " + formatRate(entry.traffic.tx_bps / 1e6) +
      " · " + (sources[entry.traffic.kind] ?? entry.traffic.kind) + " · " + diagnosticTime.format(new Date(entry.traffic.updated)) : "–",
  ]));
  el("stability-background-events").replaceChildren(...(events.length ? events : [
    diagnosticRow([t(records.length ? "Geen afwijkingen gemeten." : "Wachten op de eerste achtergrondmeting."), "-", "-"]),
  ]));
}

async function loadNetworkDiagnostics() {
  if (Date.now() - diagnosticsRequestedAt < 30000) return;
  diagnosticsRequestedAt = Date.now();
  try {
    const response = await fetch("./api/network-diagnostics");
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    renderBackground(data.background ?? []);
    const chosen = wifiClients.value;
    wifiDevices = data.wifi?.devices ?? [];
    wifiClients.replaceChildren(...wifiDevices.map(device => {
      const option = document.createElement("option");
      option.value = device.mac;
      option.textContent = device.name;
      option.selected = device.mac === chosen;
      return option;
    }));
    wifiClients.disabled = !wifiDevices.length;
    el("stability-wifi-status").textContent = t(!data.openwrt_configured ? "Stel OpenWrt in om wifi en mesh te meten."
      : !wifiDevices.length ? "OpenWrt heeft nog geen wifi- of mesh-apparaten gerapporteerd."
      : "OpenWrt toont de aansluitingen die de gekoppelde router kan waarnemen.");
    renderWifiClient();
  } catch {
    el("stability-wifi-status").textContent = t("Netwerkmetingen ophalen mislukt.");
  }
}

stabilityHistory.addEventListener("change", renderStability);
const expandedChart = el("stability-chart-dialog");
let chartTrigger;

function copyExpandedChart() {
  const id = chartTrigger.dataset.expandChart;
  const source = el(id);
  const content = el("stability-chart-content");
  const model = chartModels.get(id);
  el("stability-chart-title").textContent = chartTrigger.closest("figure").querySelector("figcaption").textContent;
  content.replaceChildren(...Array.from(source.childNodes, node => node.cloneNode(true)));
  if (!model) return;
  const {available, labels, unit, timeline, width, left, right, top, bottom, samplePosition} = model;
  const graph = content.querySelector("svg");
  const legend = content.querySelector(".stability-chart-key");
  const cursor = svg("line", {y1: top, y2: bottom, stroke: "currentColor", "stroke-dasharray": "3 3", "pointer-events": "none"});
  graph.append(cursor);
  const slider = document.createElement("input");
  slider.type = "range";
  slider.setAttribute("aria-label", t("Meetpunt kiezen"));
  const readout = document.createElement("ul");
  readout.className = "stability-readout";
  const hidden = chartVisibility.get(id) ?? new Set();
  chartVisibility.set(id, hidden);
  const points = [...new Set(available.flatMap(line => line.values.flatMap((value, index) =>
    Number.isFinite(value) ? [samplePosition(line, index)] : [])))].sort((a, b) => a - b);
  slider.max = String(points.length - 1);
  slider.value = slider.max;
  const clock = new Intl.DateTimeFormat(locale, {dateStyle: "short", timeStyle: "medium"});

  function showPoint(position) {
    const screenX = left + position * (right - left);
    cursor.setAttribute("x1", screenX);
    cursor.setAttribute("x2", screenX);
    readout.replaceChildren(...available.filter(line => !hidden.has(line.id)).map(line => {
      let closest = 0;
      for (let i = 1; i < line.values.length; i++) {
        if (Math.abs(samplePosition(line, i) - position) < Math.abs(samplePosition(line, closest) - position)) closest = i;
      }
      const elapsed = line.offsets?.[closest] ?? closest * (timeline?.interval ?? 1);
      const stamp = timeline ? Date.parse(timeline.startedAt) + elapsed * 1000 : NaN;
      const label = timeline ? (Number.isFinite(stamp) ? clock.format(stamp) + " · " : "") + format.format(elapsed) + " s"
        : labels[closest];
      const item = document.createElement("li");
      item.textContent = stabilityLabel(line.id) + " · " + label + " · " + unit(line.values[closest]);
      return item;
    }));
  }

  legend.replaceChildren(...available.map(line => {
    const button = document.createElement("button");
    const group = [...graph.querySelectorAll("[data-stability-series]")].find(node => node.dataset.stabilitySeries === line.id);
    button.type = "button";
    button.textContent = stabilityLabel(line.id);
    button.style.borderColor = stabilityColors[line.id];
    const refresh = () => {
      button.setAttribute("aria-pressed", String(!hidden.has(line.id)));
      group.style.display = hidden.has(line.id) ? "none" : "";
    };
    button.addEventListener("click", () => {
      if (hidden.has(line.id)) hidden.delete(line.id);
      else hidden.add(line.id);
      refresh();
      showPoint(points[+slider.value]);
    });
    refresh();
    return button;
  }));
  graph.addEventListener("pointermove", event => {
    const box = graph.getBoundingClientRect();
    if (!box.width) return;
    const position = ((event.clientX - box.left) * width / box.width - left) / (right - left);
    const nearest = points.reduce((best, value, i) => Math.abs(value - position) < Math.abs(points[best] - position) ? i : best, 0);
    slider.value = String(nearest);
    showPoint(points[nearest]);
  });
  slider.addEventListener("input", () => showPoint(points[+slider.value]));
  content.append(slider, readout);
  showPoint(points[+slider.value]);
}

for (const button of document.querySelectorAll("[data-expand-chart]")) {
  button.closest("figure").addEventListener("click", () => {
    chartTrigger = button;
    copyExpandedChart();
    if (!expandedChart.open) expandedChart.showModal();
  });
}
el("stability-chart-close").addEventListener("click", () => expandedChart.close());
expandedChart.addEventListener("close", () => chartTrigger?.focus());
renderCurrentStability(null);

function syncNextdnsSettings(data, saved = false) {
  const profile = data.nextdns_profile ?? "";
  const ipv4 = data.nextdns_ipv4 ?? {};
  const changed = nextdnsProfile !== profile;
  let changedAddresses = false;
  if (saved || (changed && document.activeElement !== nextdnsInput)) nextdnsInput.value = profile;
  for (const [method, input] of Object.entries(ipv4Inputs)) {
    const addressChanged = nextdnsIpv4[method] !== ipv4[method];
    if (saved || (addressChanged && document.activeElement !== input)) input.value = ipv4[method] ?? "";
    if (addressChanged) changedAddresses = true;
  }
  nextdnsProfile = profile;
  nextdnsIpv4 = ipv4;
  if (changed || changedAddresses) renderCurrentStability(stabilityRuns[0]);
}

function setStabilityRunning(running) {
  stabilityStart.disabled = running;
  el("stability-animation").hidden = !running;
}

el("stability-nextdns-form").addEventListener("submit", async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector("button");
  const status = el("stability-nextdns-status");
  button.disabled = true;
  try {
    const response = await fetch("./api/settings/nextdns", {
      method: "POST", headers: {"Content-Type": "application/json", "X-HA-Bandwidth-Settings": "1"},
      body: JSON.stringify({profile: nextdnsInput.value.trim(),
        ipv4: Object.fromEntries(Object.entries(ipv4Inputs).map(([method, input]) => [method, input.value.trim()]))}),
    });
    const data = await response.json();
    if (!response.ok) {
      status.textContent = t(data.error || "NextDNS-instelling opslaan mislukt.");
      return;
    }
    syncNextdnsSettings(data, true);
    status.textContent = t("Opgeslagen. Start een test om het profiel te controleren.");
  } catch {
    status.textContent = t("NextDNS-instelling opslaan mislukt.");
  } finally {
    button.disabled = false;
  }
});

async function loadStability() {
  if (dashboardPage.hidden || stabilityPanel.hidden || document.hidden || stabilityBusy) return;
  stabilityBusy = true;
  void loadNetworkDiagnostics();
  let refreshCurrent = false;
  try {
    const response = await fetch("./api/network-stability");
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    syncNextdnsSettings(data);
    const selected = stabilityHistory.value;
    if (JSON.stringify(data.history) !== JSON.stringify(stabilityRuns)) {
      const followLatest = selected === stabilityRuns[0]?.started_at;
      stabilityRuns = data.history;
      stabilityHistory.replaceChildren(...stabilityRuns.map(run => {
        const option = document.createElement("option");
        option.value = run.started_at;
        option.textContent = stabilityTime.format(new Date(run.started_at));
        option.selected = !followLatest && run.started_at === selected;
        return option;
      }));
      renderStability();
      renderCurrentStability(stabilityRuns[0]);
    }
    setStabilityRunning(Boolean(data.active));
    stabilityStatus.textContent = data.active ? t("Netwerktest loopt…")
      : data.error ? t("De netwerktest of het opslaan van het resultaat is mislukt. Bekijk het app-logboek.")
      : stabilityRuns.length ? "" : t("Nog geen netwerktest uitgevoerd.");
    const finished = Date.parse(stabilityRuns[0]?.finished_at);
    const timestamp = Date.now();
    refreshCurrent = !data.active && timestamp - lastAutomaticCheck >= stabilityFreshness
      && (!Number.isFinite(finished) || timestamp - finished >= stabilityFreshness);
    if (refreshCurrent) lastAutomaticCheck = timestamp;
  } catch {
    stabilityStatus.textContent = t("Netwerkmetingen ophalen mislukt.");
    setStabilityRunning(false);
  } finally {
    stabilityBusy = false;
  }
  if (refreshCurrent) await startStability("current");
}

el("stability-form").addEventListener("submit", async event => {
  event.preventDefault();
  await startStability(el("stability-mode").value);
});

async function startStability(duration) {
  if (stabilityBusy || stabilityStart.disabled) return;
  setStabilityRunning(true);
  stabilityStatus.textContent = t("Netwerktest loopt.");
  stabilityBusy = true;
  try {
    const mode = new URLSearchParams({mode: duration});
    const response = await fetch("./api/network-stability?" + mode, {
      method: "POST", headers: {"X-HA-Bandwidth-Stability": "1"},
    });
    if (!response.ok && response.status !== 409) throw new Error("HTTP " + response.status);
    stabilityBusy = false;
    await loadStability();
  } catch {
    stabilityStatus.textContent = t("Netwerktest starten mislukt.");
    setStabilityRunning(false);
  } finally {
    stabilityBusy = false;
  }
}

const healthPanel = el("health-panel");
const healthHours = el("health-hours");
const healthMetrics = [
  ["cpu_pct", "CPU", 80, 95, "Controleer welke processen op de router veel CPU gebruiken."],
  ["memory_pct", "Geheugen", 80, 90, "Controleer welke processen op de router veel geheugen gebruiken."],
  ["conntrack_pct", "Conntrack", 75, 90, "Controleer welke apparaten veel verbindingen openen."],
  ["storage_pct", "Routeropslag", 80, 90, "Controleer de vrije ruimte op de router."],
];
let healthRequest = 0;
const connectivityChecks = [
  ["router_ping", "Routerping", "Router reageert niet op ping", "router_ping_ms"],
  ["internet_tcp", "Internet (TCP 443)", "Internetdoelen niet bereikbaar via TCP 443", "internet_tcp_ms"],
  ["dns", "Systeem-DNS", "Systeem-DNS geeft geen antwoord", "dns_ms"],
  ["graph_https", "Microsoft Graph HTTPS", "Microsoft Graph HTTPS unavailable", "graph_https_ms"],
  ["onedrive_https", "OneDrive HTTPS", "OneDrive HTTPS unavailable", "onedrive_https_ms"],
];
const routerLogLabels = {
  memory: "Geheugentekort (OOM)", nlbwmon: "nlbwmon-fout", conntrack: "Conntrack-fout",
  netlink: "Netlink-bufferwaarschuwing", wifi: "Wifi-melding", mesh: "Mesh-verbinding verbroken",
  wan: "WAN-melding", kernel: "Kernelwaarschuwing",
};

function healthAlerts(row) {
  const alerts = new Map();
  if (row.reachable === false) alerts.set("OpenWrt-uitlezing mislukt", "danger");
  if (row.netlink_drops > 0) alerts.set("Netfilter-netlinkdrops gemeten", "warning");
  if (row.nlbwmon_running === false) alerts.set("nlbwmon draait niet", "danger");
  for (const [field, , warning] of connectivityChecks) {
    if (row.connectivity?.[field] === false) alerts.set(warning, "warning");
  }
  for (const [field, label, warn, critical] of healthMetrics) {
    if (Number.isFinite(row[field]) && row[field] >= warn) {
      alerts.set(label + " · hoge belasting", row[field] >= critical ? "danger" : "warning");
    }
  }
  return alerts;
}

function renderRouterHealth(samples) {
  const latest = samples.at(-1);
  const stale = Date.now() / 1000 - latest.timestamp > 150;
  const unknown = t("Onbekend");
  const count = value => Number.isFinite(value) ? format.format(value) : unknown;
  const state = (value, yes, no) => value === true ? t(yes) : value === false ? t(no) : unknown;
  const mib = value => Number.isFinite(value) ? format.format(value / 1048576) + " MiB" : unknown;
  const storageDetail = Number.isFinite(latest.storage_available_bytes) && Number.isFinite(latest.storage_total_bytes)
    ? t("{free} vrij van {total}", {free: mib(latest.storage_available_bytes), total: mib(latest.storage_total_bytes)}) : "";
  const tcpCard = (label, key) => {
    const delta = latest.router_tcp_changes?.[key];
    const total = latest.router_tcp?.[key];
    const detail = Number.isFinite(delta) ? "Router-local TCP only"
      : Number.isFinite(total) ? "Router TCP · totaal sinds herstart"
        : latest.errors?.tcp_stats ?? "Wachten op de eerste TCP-meting.";
    return [label, count(delta ?? total), "", detail];
  };
  const primaryMetrics = [
    ["OpenWrt-uitlezing", state(latest.reachable, "Beschikbaar", "Mislukt"),
      latest.reachable === false ? "danger" : "", latest.reachable === false ? "Controleer de routerverbinding en het OpenWrt-logboek." : ""],
    ...healthMetrics.map(([field, label, warn, critical, advice]) => {
      const value = latest[field];
      const severity = value >= critical ? "danger" : value >= warn ? "warning" : "";
      const detail = field === "conntrack_pct" && Number.isFinite(latest.conntrack_count)
        ? count(latest.conntrack_count) + " / " + count(latest.conntrack_max) : field === "storage_pct" ? storageDetail : field === "memory_pct" && Number.isFinite(latest.memory?.available)
          ? mib(latest.memory.available) + " " + t("beschikbaar") : "";
      return [label, Number.isFinite(value) ? percent(value) : unknown, severity,
        [detail, severity ? t(advice) : ""].filter(Boolean).join(" · ")];
    }),
    ["WAN", state(latest.wan_up, "Beschikbaar", "Mislukt"), latest.wan_up === false ? "danger" : "", latest.wan_device],
  ];
  const otherMetrics = [
    ...connectivityChecks.map(([field, label, warning, timing]) => {
      const status = latest.connectivity?.[field];
      const time = latest.connectivity?.[timing];
      const targets = {cloudflare: "Cloudflare", quad9: "Quad9"};
      const detail = field === "internet_tcp" && Number.isFinite(time)
        ? targets[latest.connectivity?.internet_target] ?? "" : "";
      const value = status === false ? t("Mislukt") : Number.isFinite(time) ? milliseconds(time) : unknown;
      return [label, value, status === false ? "warning" : "", status === false ? warning : detail];
    }),
    ["Wifi- en mesh-apparaten", count(latest.wifi_clients), latest.wifi_weak ? "warning" : "",
      Number.isFinite(latest.wifi_weak) ? count(latest.wifi_weak) + " / " + count(latest.wifi_signal_count) + " " + t("met signaal van −75 dBm of zwakker") : ""],
    ["WAN RX errors", count(latest.wan_changes?.rx_errors), latest.wan_changes?.rx_errors > 0 ? "warning" : ""],
    ["WAN TX errors", count(latest.wan_changes?.tx_errors), latest.wan_changes?.tx_errors > 0 ? "warning" : ""],
    ["WAN RX drops", count(latest.wan_changes?.rx_dropped), ""],
    ["WAN TX drops", count(latest.wan_changes?.tx_dropped), ""],
    tcpCard("Router TCP retransmissions", "RetransSegs"),
    tcpCard("Router TCP resets", "EstabResets"),
    ["nlbwmon", state(latest.nlbwmon_running, "Actief", "Gestopt"), latest.nlbwmon_running === false ? "danger" : "",
      latest.nlbwmon_running === false ? "Controleer de service en de logs op je router." : ""],
  ];
  function metricReading(value, severity) {
    const reading = document.createElement("strong");
    reading.textContent = stale ? unknown : value;
    if (!stale && severity) {
      reading.className = "health-" + severity;
      const badge = document.createElement("span");
      badge.className = "health-metric-state";
      badge.textContent = t(severity === "danger" ? "Kritiek" : "Waarschuwing");
      reading.append(badge);
    }
    return reading;
  }

  el("health-primary-metrics").replaceChildren(...primaryMetrics.map(([label, value, severity, detail]) => {
    const card = document.createElement("article");
    const heading = document.createElement("h4");
    heading.textContent = t(label);
    card.append(heading, metricReading(value, severity));
    if (!stale && detail) {
      const note = document.createElement("small");
      note.textContent = t(detail);
      card.append(note);
    }
    return card;
  }));
  el("health-other-metrics").replaceChildren(...otherMetrics.map(([label, value, severity, detail]) => {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = t(label);
    description.append(metricReading(value, severity));
    if (!stale && detail) {
      const note = document.createElement("small");
      note.textContent = t(detail);
      description.append(note);
    }
    row.append(term, description);
    return row;
  }));
  el("health-status").textContent = (stale ? t("De laatst ontvangen meting is verouderd.") + " " : "")
    + stabilityTime.format(new Date(latest.timestamp * 1000));

  const entries = [];
  let previous;
  let bootTime;
  const events = [];
  for (const row of samples) {
    if (previous && row.timestamp - previous.timestamp > 150) {
      entries.push({timestamp: previous.timestamp + 60});
      events.push([row.timestamp, "Meetgat", "warning"]);
    }
    if (row.wan_up === false && previous?.wan_up !== false) events.push([row.timestamp, "WAN unavailable", "danger"]);
    if (row.wan_up === true && previous?.wan_up === false) events.push([row.timestamp, "WAN restored", "warning"]);
    if (row.log_gap) events.push([row.timestamp, "Mogelijk gat in routerlogs", "warning"]);
    if (row.errors?.log && !previous?.errors?.log) {
      events.push([row.timestamp, "Routerlog kon niet worden uitgelezen", "warning"]);
    }
    for (const [key, label] of Object.entries(routerLogLabels)) {
      if (row.log_events?.[key] > 0) {
        events.push([row.timestamp, t(label) + " × " + count(row.log_events[key]),
          key === "memory" || key === "conntrack" ? "danger" : "warning"]);
      }
    }
    const alerts = healthAlerts(row);
    const priorAlerts = previous ? healthAlerts(previous) : new Map();
    for (const [name, severity] of alerts) {
      if (priorAlerts.get(name) !== severity) events.push([row.timestamp, name, severity]);
    }
    if (Number.isFinite(row.uptime)) {
      const currentBoot = row.timestamp - row.uptime;
      if (bootTime !== undefined && currentBoot > bootTime + 15) {
        events.push([row.timestamp, "Router opnieuw gestart", "warning"]);
      }
      bootTime = currentBoot;
    }
    entries.push(row);
    previous = row;
  }

  const labels = entries.map(row => diagnosticTime.format(new Date(row.timestamp * 1000)));
  const offsets = entries.map(row => row.timestamp - entries[0].timestamp);
  const timeline = {startedAt: new Date(entries[0].timestamp * 1000).toISOString(),
    duration: Math.max(1, offsets.at(-1)), interval: 60};
  const metricValue = {
    load_one: row => row.load?.[0],
    memory_available: row => row.memory?.available,
    router_ping_ms: row => row.connectivity?.router_ping_ms,
    dns_ms: row => row.connectivity?.dns_ms,
    internet_tcp_ms: row => row.connectivity?.internet_tcp_ms,
    insert_failed: row => row.conntrack_changes?.insert_failed,
    drop: row => row.conntrack_changes?.drop,
    early_drop: row => row.conntrack_changes?.early_drop,
  };
  const series = fields => fields.map(id => ({id, offsets, values: entries.map(row =>
    (metricValue[id] ? metricValue[id](row) : row[id]) ?? null)}));
  for (const [key, title, fields, unit, fixedScale] of [
    ["resources", "CPU, geheugen en conntrack", ["cpu_pct", "memory_pct", "conntrack_pct"], percent, 100],
    ["wifi", "Wifi- en mesh-apparaten", ["wifi_clients", "wifi_weak"], count],
    ["memory", "Beschikbaar geheugen", ["memory_available"], mib],
    ["latency", "Vertraging router, internet en DNS", ["router_ping_ms", "internet_tcp_ms", "dns_ms"], milliseconds],
    ["conntrack", "Conntrack- en netlinkdrops per meting", ["insert_failed", "drop", "early_drop", "netlink_drops"], count],
    ["load", "Systeembelasting (1 minuut)", ["load_one"], count],
    ["storage", "Vrije en gebruikte routeropslag (/)", ["storage_available_bytes", "storage_used_bytes"], mib],
    ["database", "Grootte nlbwmon-database", ["database_bytes"], value => Number.isFinite(value) ? bytes(value) : unknown],
  ]) {
    const lines = series(fields);
    stabilityChart("health-" + key, title, lines, labels, unit, fixedScale ?? chartPeak(lines), timeline);
  }

  const storageSamples = samples.filter(row => Number.isFinite(row.storage_available_bytes));
  const firstStorage = storageSamples[0];
  const lastStorage = storageSamples.at(-1);
  const elapsedHours = (lastStorage?.timestamp - firstStorage?.timestamp) / 3600;
  let storageChange = t("Verandering zichtbaar vanaf twee opslagmetingen.");
  if (elapsedHours > 0) {
    const delta = lastStorage.storage_available_bytes - firstStorage.storage_available_bytes;
    const change = new Intl.NumberFormat(locale, {signDisplay: "exceptZero", maximumFractionDigits: 2});
    const signedMib = value => change.format(value / 1048576) + " MiB";
    storageChange = t("{change} vrije ruimte over {duration}", {
      change: signedMib(delta),
      duration: elapsedHours < 1 ? format.format(elapsedHours * 60) + " min" : format.format(elapsedHours) + " u",
    });
    if (elapsedHours >= 1) {
      storageChange += " · " + t("Gemiddeld {change}/dag", {change: signedMib(delta * 24 / elapsedHours)});
    }
  }
  el("health-storage-change").textContent = storageChange;

  const diagnostics = [
    ["Router", latest.board?.model],
    ["OpenWrt-versie", latest.board?.release ?? latest.board?.version],
    ["Uptime", Number.isFinite(latest.uptime) ? count(Math.floor(latest.uptime / 60)) + " min" : null],
    ["Netlinkbuffer", Number.isFinite(latest.netlink_buffer) ? bytes(latest.netlink_buffer) : null],
    ["Databasemap", latest.database_directory],
    ["Filesystem", latest.database_filesystem],
    ["Opslag", state(latest.storage_temporary, "Tijdelijk pad", "Controleer of de map op blijvende opslag staat")],
    ["Databasegrootte", Number.isFinite(latest.database_bytes) ? bytes(latest.database_bytes) : null],
    ["Meetperiodes", Array.isArray(latest.periods) ? latest.periods.join(", ") : null],
    ["nlbwmon-meldingen in de laatste 50 logregels", Number.isFinite(latest.log_matches) ? count(latest.log_matches) : null],
    ["Diagnostiek bijgewerkt", Number.isFinite(latest.diagnostics_at)
      ? stabilityTime.format(new Date(latest.diagnostics_at * 1000)) : null],
  ];
  el("health-diagnostics").replaceChildren(...diagnostics.flatMap(([label, value]) => {
    const term = document.createElement("dt");
    term.textContent = t(label);
    const definition = document.createElement("dd");
    definition.textContent = typeof value === "string" && value ? t(value) : unknown;
    if (label === "Opslag" && latest.storage_temporary === true ||
        label === "nlbwmon-meldingen in de laatste 50 logregels" && latest.log_matches > 0) {
      definition.className = "health-warning";
    }
    return [term, definition];
  }));
  function item(text, severity) {
    const row = document.createElement("li");
    row.textContent = text;
    if (severity) row.className = "health-" + severity;
    return row;
  }
  const wifiRows = stale ? [] : latest.wifi_groups ?? [];
  const bands = { "2g": "2,4 GHz", "5g": "5 GHz", "6g": "6 GHz" };
  el("health-wifi-groups").replaceChildren(...(wifiRows.length ? wifiRows.map(row => diagnosticRow([
    row.name + (row.mesh ? " · mesh" : ""), bands[row.band] ?? "—", count(row.clients),
    row.signals ? count(row.weak) + " / " + count(row.signals) : "—",
    Number.isFinite(row.tx_retries) ? count(row.tx_retries) : "—",
    Number.isFinite(row.tx_failed) ? count(row.tx_failed) : "—", count(row.moves),
  ])) : [diagnosticRow([t("Geen actuele radiometingen."), "—", "—", "—", "—", "—", "—"])]));
  el("health-log-status").textContent = latest.errors?.log ? t("Routerlog kon niet worden uitgelezen.")
    : latest.log_events ? t("Routermeldingen worden getoond op het moment van uitlezen.")
    : t("Wachten op de eerste routerlogmeting.");
  const occurrences = events.slice(-40).reverse().map(([timestamp, name, severity]) =>
    {
      const entry = item(stabilityTime.format(new Date(timestamp * 1000)) + " · " + t(name), severity);
      const records = samples.find(row => row.timestamp === timestamp)?.log_details;
      if (Array.isArray(records) && records.length) {
        const details = document.createElement("details");
        const summary = document.createElement("summary");
        summary.textContent = t("Routerlog");
        details.append(summary);
        for (const record of records) {
          const line = document.createElement("div");
          line.textContent = record.device_name ? record.device_name + " · " + record.message : record.message;
          line.style.overflowWrap = "anywhere";
          details.append(line);
        }
        entry.append(details);
      }
      return entry;
    });
  el("health-events").replaceChildren(...(occurrences.length ? occurrences : [item(t("Geen afwijkingen gemeten."))]));
  const errors = Object.entries({...latest.diagnostics_errors, ...latest.errors}).map(([key, error]) => `${key}: ${error}`);
  el("health-errors").replaceChildren(...(errors.length ? errors.map(error => item(error)) :
    [item(t("Geen uitleesfouten gemeld."))]));
}

const healthDevice = el("health-device");
const modemInterface = el("modem-health-interface");
let modemSamples = [];

function renderModemHealth(samples) {
  const latest = samples.at(-1);
  const stale = Date.now() / 1000 - latest.timestamp > 150;
  const radio = !stale && !latest.error ? latest.radio ?? {} : {};
  const numberWithUnit = (value, unit = "") => Number.isFinite(value)
    ? format.format(value) + (unit ? " " + unit : "") : "—";
  const labels = [
    ["Uitlezing", stale ? "Verouderd" : latest.error ? "Mislukt" : "Beschikbaar"],
    ["Databron", latest.mode === "zyxel" ? "Zyxel direct" : "Home Assistant"],
    ["Mobiele verbinding", radio.status === "Up" ? "Verbonden" : radio.status === "Down" ? "Verbroken" : radio.status],
    ["Technologie", radio.technology], ["Band", radio.band],
    ["RSRP", numberWithUnit(radio.rsrp, "dBm")], ["RSRQ", numberWithUnit(radio.rsrq, "dB")],
    ["SINR", numberWithUnit(radio.sinr, "dB")],
  ];
  el("modem-health-overview").replaceChildren(...labels.map(([label, value]) => {
    const card = document.createElement("article");
    const title = document.createElement("small");
    title.textContent = t(label);
    const reading = document.createElement("strong");
    reading.textContent = value ? t(value) : "—";
    if (value === "Mislukt" || value === "Verbroken") reading.className = "health-danger";
    card.append(title, reading);
    return card;
  }));
  el("health-status").textContent = stabilityTime.format(new Date(latest.timestamp * 1000))
    + (latest.error ? " · " + latest.error : "");
  el("modem-radio-status").textContent = Object.keys(radio).length ? "" : t(
    latest.mode === "zyxel" ? "Momenteel geen modemsignaalgegevens beschikbaar."
      : "Via Home Assistant-sensoren zijn alleen de ingestelde WAN-tellers beschikbaar.");
  const details = [
    ["RSSI", numberWithUnit(radio.rssi, "dBm")], ["Cel-ID", numberWithUnit(radio.cell_id)],
    ["Fysieke cel-ID (PCI)", numberWithUnit(radio.pci)], ["Kanaal (RFCN)", numberWithUnit(radio.channel)],
    ["Kanaalbreedte downlink", numberWithUnit(radio.downlink_mhz, "MHz")],
    ["Kanaalbreedte uplink", numberWithUnit(radio.uplink_mhz, "MHz")],
    ["Modulefirmware", radio.module_firmware],
    ...[["CQI", "cqi"], ["MCS", "mcs"], ["RI", "ri"], ["PMI", "pmi"],
      ["RSCP", "rscp"], ["Ec/No", "ecno"]].map(([label, key]) => [label, numberWithUnit(radio[key])]),
    ["Roaming ingeschakeld", typeof radio.roaming_enabled === "boolean" ? t(radio.roaming_enabled ? "Ja" : "Nee") : null],
    ["IP-passthrough", typeof radio.passthrough === "boolean" ? t(radio.passthrough ? "Ja" : "Nee") : null],
    ["5G NSA-band", radio.nsa?.band], ["5G NSA PCI", numberWithUnit(radio.nsa?.pci)],
    ["5G NSA-kanaal", numberWithUnit(radio.nsa?.channel)],
    ["5G NSA RSSI", numberWithUnit(radio.nsa?.rssi, "dBm")],
    ["5G NSA RSRP", numberWithUnit(radio.nsa?.rsrp, "dBm")],
    ["5G NSA RSRQ", numberWithUnit(radio.nsa?.rsrq, "dB")],
  ];
  el("modem-radio-details").replaceChildren(...details.filter(([, value]) => value && value !== "—").flatMap(([label, value]) => {
    const term = document.createElement("dt");
    term.textContent = t(label);
    const definition = document.createElement("dd");
    definition.textContent = value;
    return [term, definition];
  }));
  const wan = stale || latest.error ? [] : latest.wan;
  el("modem-health-wan").replaceChildren(...(wan?.length ? wan.map(row => diagnosticRow([
    row.name, bytes(row.rx), bytes(row.tx),
    ...["PacketsReceived", "PacketsSent", "ErrorsReceived", "ErrorsSent", "DiscardPacketsReceived",
      "DiscardPacketsSent"].map(key => numberWithUnit(row[key])),
  ])) : [diagnosticRow([t("Geen actuele WAN-tellers."), ...Array(8).fill("—")])]));
  const interfaces = new Map(samples.flatMap(sample => (sample.wan ?? []).map(row => [row.id, row.name])));
  const selected = modemInterface.value;
  modemInterface.replaceChildren(...Array.from(interfaces, ([id, name]) => {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = name;
    return option;
  }));
  if (interfaces.has(selected)) modemInterface.value = selected;
  modemInterface.disabled = !interfaces.size;
  renderModemCharts(samples);
}

function renderModemCharts(samples) {
  const entries = [];
  for (const row of samples) {
    const previous = entries.at(-1);
    if (previous && row.timestamp - previous.timestamp > 150) entries.push({timestamp: previous.timestamp + 60});
    entries.push(row);
  }
  const labels = entries.map(row => diagnosticTime.format(new Date(row.timestamp * 1000)));
  const offsets = entries.map(row => row.timestamp - entries[0].timestamp);
  const timeline = {startedAt: new Date(entries[0].timestamp * 1000).toISOString(),
    duration: Math.max(1, offsets.at(-1)), interval: 60};
  const radio = [
    ["strength", "Signaalsterkte (dBm)", "dBm", -150, 0,
      {modem_rssi: row => row.radio?.rssi, modem_rsrp: row => row.radio?.rsrp,
        modem_nr_rsrp: row => row.radio?.nsa?.rsrp}],
    ["quality", "Signaalkwaliteit (dB)", "dB", -40, 50,
      {modem_rsrq: row => row.radio?.rsrq, modem_sinr: row => row.radio?.sinr,
        modem_nr_rsrq: row => row.radio?.nsa?.rsrq}],
  ];
  for (const [id, title, unit, minimum, maximum, metrics] of radio) {
    const series = Object.entries(metrics).map(([id, read]) => ({id, offsets, values: entries.map(row => read(row) ?? null)}));
    const values = series.flatMap(line => line.values.filter(Number.isFinite));
    const low = Math.min(minimum, ...values);
    const high = Math.max(maximum, ...values);
    stabilityChart("health-modem-" + id, title, series, labels,
      value => Number.isFinite(value) ? format.format(value) + " " + unit : "—", high, timeline, low);
  }
  const selected = entries.map(row => row.wan?.find(item => item.id === modemInterface.value));
  const speeds = [["traffic_down", "rx"], ["traffic_up", "tx"]].map(([id, field]) => ({
    id, offsets, values: selected.map((row, index) => {
      const current = row?.[field];
      const previous = selected[index - 1]?.[field];
      const elapsed = offsets[index] - offsets[index - 1];
      return Number.isFinite(current) && Number.isFinite(previous) && current >= previous && elapsed > 0
        ? (current - previous) * 8 / elapsed / 1e6 : null;
    }),
  }));
  stabilityChart("health-modem-traffic", "Download- en uploadsnelheid", speeds, labels,
    value => Number.isFinite(value) ? format.format(value) + " Mbit/s" : "—", chartPeak(speeds), timeline);
}

const wifiHealthPeriod = el("wifi-health-period");
let wifiHealthRequest = 0;
const wifiBands = {"2g": "2,4 GHz", "5g": "5 GHz", "6g": "6 GHz", unknown: "Band onbekend"};
const wifiMetricLabels = {cpu_pct: ["CPU", "%"], memory_pct: ["Geheugen", "%"],
  jitter_ms: ["Routerjitter", "ms"], loss_pct: ["Pakketverlies naar router", "%"]};

function renderWifiHealth(data) {
  const count = value => format.format(value);
  const localTime = new Intl.DateTimeFormat(locale, {timeZone: data.display_zone,
    month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "shortOffset"});
  const time = timestamp => localTime.format(new Date(timestamp * 1000));
  const coverage = data.coverage;
  const notices = [data.display_zone];
  if (data.log_error) notices.push(data.log_error);
  if (data.successful_reads === 0) notices.push(t("Geen routerlogs ontvangen in deze periode."));
  else if (!data.top.length) notices.push(t("Geen onderbrekingen gevonden in de ontvangen logs."));
  if (coverage.incomplete_hours) {
    notices.push(t("Uren met onvolledige logdekking") + " " + count(coverage.incomplete_hours));
  }
  if (coverage.unavailable_samples) {
    notices.push(t("Metingen zonder beschikbaar wifi-log") + " " + count(coverage.unavailable_samples));
  }
  if (coverage.undated_messages) {
    notices.push(t("Logregels zonder betrouwbare tijd") + " " + count(coverage.undated_messages));
  }
  if (coverage.clock_warnings) {
    notices.push(t("Metingen met ontbrekende klok, afwijkende tijdzone of klokverschil")
      + " " + count(coverage.clock_warnings));
  }
  if (data.timezone) {
    const {offset_minutes: offset, skew_seconds: skew, estimated} = data.timezone;
    const sign = offset < 0 ? "−" : "+";
    const absolute = Math.abs(offset);
    const zone = "UTC" + sign + String(Math.floor(absolute / 60)).padStart(2, "0")
      + ":" + String(absolute % 60).padStart(2, "0");
    notices.push(t("Router") + " " + zone + (estimated ? " (" + t("geschat") + ")" : ""));
    if (Math.abs(skew) > 60) notices.push(t("Klokverschil") + " " + skew + " s");
  }
  el("wifi-health-status").textContent = notices.join(" · ");

  const series = Object.keys(wifiBands).map(band => ({
    id: "wifi_" + band, values: data.hours.map(hour => hour[band]),
  }));
  stabilityChart("health-wifi-interruptions", "Wifi-onderbrekingen per uur", series,
    data.hours.map(hour => time(hour.timestamp)), value => value == null ? "—" : count(value), Math.max(2, Math.ceil(chartPeak(series) / 2) * 2));

  const deviceRows = devices => devices.map(row => diagnosticRow([
    row.name === row.mac ? row.mac : row.name + " · " + row.mac,
    count(row.problem), count(row.unknown), count(row.inactive),
  ]));
  el("wifi-health-top").replaceChildren(...(data.top.length ? deviceRows(data.top) :
    [diagnosticRow([t("Geen onderbrekingen geregistreerd."), "—", "—", "—"])]));
  el("wifi-health-devices").replaceChildren(...(data.devices.length ? deviceRows(data.devices) :
    [diagnosticRow([t("Geen apparaten waargenomen."), "—", "—", "—"])]));
  const value = (reading, unit) => Number.isFinite(reading) ? reading.toLocaleString(locale) + " " + unit : "—";
  const cohort = (reading, unit, size) => size ? value(reading, unit) + " (" + count(size) + ")" : "—";
  el("wifi-health-metrics").replaceChildren(...Object.entries(wifiMetricLabels).map(([key, [label, unit]]) => {
    const row = data.metrics[key];
    return diagnosticRow([t(label), cohort(row.during, unit, row.during_count), cohort(row.other, unit, row.other_count)]);
  }));
  const kinds = {problem: "Verbindingsprobleem", unknown: "Oorzaak onbekend", inactive: "Inactiviteit"};
  el("wifi-health-events").replaceChildren(...(data.events.length ? data.events.map(event => diagnosticRow([
    event.undated ? t("Tijd onbekend") : time(event.timestamp),
    event.name === event.mac ? event.mac : event.name + " · " + event.mac,
    event.interface + " · " + t(wifiBands[event.band ?? "unknown"]), t(kinds[event.kind]), count(event.messages),
    ...Object.entries(wifiMetricLabels).map(([key, [, unit]]) => value(event.metrics?.[key], unit)),
  ])) : [diagnosticRow([t("Geen gebeurtenissen geregistreerd."), "—", "—", "—", "—", "—", "—", "—", "—"])]));
}

async function loadWifiHealth() {
  const id = ++wifiHealthRequest;
  const results = el("wifi-health-results");
  if (results.hidden) el("wifi-health-status").textContent = t("Wifi-geschiedenis wordt opgehaald.");
  const current = () => id === wifiHealthRequest && kind === "health" && healthDevice.value !== "modem";
  try {
    const response = await fetch("./api/wifi-health?hours=" + wifiHealthPeriod.value);
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    if (!current()) return;
    renderWifiHealth(data);
    results.hidden = false;
  } catch {
    if (current()) el("wifi-health-status").textContent = t("Wifi-geschiedenis ophalen mislukt.");
  }
}

wifiHealthPeriod.addEventListener("change", () => {
  el("wifi-health-results").hidden = true;
  loadWifiHealth();
});
async function loadRouterHealth() {
  const id = ++healthRequest;
  const modem = healthDevice.value === "modem";
  const routerResults = el("health-results");
  const modemResults = el("modem-health-results");
  const results = modem ? modemResults : routerResults;
  (modem ? routerResults : modemResults).hidden = true;
  try {
    const response = await fetch((modem ? "./api/modem-health?hours=" : "./api/router-health?hours=") + healthHours.value);
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    if (id !== healthRequest || kind !== "health") return;
    el("health-period").hidden = !data.configured;
    results.hidden = !data.configured || !data.samples.length;
    if (results.hidden) {
      el("health-status").textContent = t(data.configured ? "Nog geen metingen in deze periode." :
        modem ? "Stel een modem of WAN-sensoren in om metingen te zien." : "Stel OpenWrt in om routergezondheid te meten.");
      return;
    }
    if (modem) {
      modemSamples = data.samples;
      renderModemHealth(modemSamples);
    } else {
      renderRouterHealth(data.samples);
      loadWifiHealth();
    }
  } catch {
    if (id !== healthRequest || kind !== "health") return;
    results.hidden = true;
    el("health-status").textContent = t(modem ? "Modemmetingen ophalen mislukt." : "Routermetingen ophalen mislukt.");
  }
}

healthHours.addEventListener("change", loadRouterHealth);
healthDevice.addEventListener("change", loadRouterHealth);
modemInterface.addEventListener("change", () => renderModemCharts(modemSamples));

let databaseBusy = false;
async function loadDatabaseCenter() {
  if (databaseBusy) return;
  databaseBusy = true;
  const status = el("database-status"), results = el("database-results");
  el("database-refresh").disabled = true;
  status.textContent = "Databaseanalyse wordt uitgevoerd…";
  try {
    const response = await fetch("./api/database-analysis");
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    const size = value => Number.isFinite(value) ? bytes(value) : "Onbekend";
    const count = value => Number.isFinite(value) ? format.format(value) : "Onbekend";
    results.replaceChildren();
    function line(parent, tag, value) {
      const node = document.createElement(tag);
      node.textContent = value;
      parent.append(node);
      return node;
    }
    function table(title, headers, rows) {
      line(results, "h3", title);
      const wrapper = document.createElement("div");
      wrapper.className = "table-responsive";
      results.append(wrapper);
      const grid = document.createElement("table");
      grid.className = "table";
      wrapper.append(grid);
      const head = grid.createTHead().insertRow();
      for (const header of headers) line(head, "th", header).scope = "col";
      const body = grid.createTBody();
      for (const row of rows) {
        const tr = body.insertRow();
        for (const value of row) line(tr, "td", String(value));
      }
    }
    const storage = data.storage || {};
    table("Opslagoverzicht", ["Onderdeel", "Omvang"], [
      ["Actieve database", size(data.files_bytes?.database)],
      ["WAL", size(storage.files_bytes?.wal ?? data.files_bytes?.["-wal"])],
      ["Vrije databasepagina's", size(data.freelist_bytes)],
      ["Lokale back-ups", size(storage.scheduled_backup_bytes)],
      ["Aantal lokale back-ups", count(storage.scheduled_backup_count)],
    ]);
    table("Tabellen en indexen", ["Tabel", "Records", "Omvang"], (data.tables || []).map(row =>
      [row.table, count(row.rows), size(row.allocated_bytes)]));
    table("Back-upgeschiedenis", ["Datum", "Type", "Omvang"], (storage.scheduled_backups || []).map(row =>
      [row.date, row.kind, size(row.bytes)]));
    table("Samenvoegen verkeershistorie (voorvertoning)", ["Uurdetail bewaren", "Minder records", "Besparing"], (data.rollup_preview || []).map(row =>
      [row.retain_hourly_days + " dagen", count(row.rows_saved), row.row_reduction_percent + "% van oude records"]));
    line(results, "p", "Dagtotalen blijven gelijk; uurpieken niet. Dit is geen automatische optimalisatie.");
    const preview = data.optimization_preview || {};
    table("Verliesvrije compressietest (steekproef)", ["Tabel", "Records", "Origineel", "Gecomprimeerd"], ["router_health", "modem_health"].filter(key => preview[key]).map(key =>
      [key, count(preview[key].sample_rows), size(preview[key].raw_payload_bytes), size(preview[key].compressed_payload_bytes)]));
    status.textContent = data.status === "ok" ? "Analyse voltooid: " + data.measured_at : "Gedeeltelijke analyse; sommige gegevens ontbreken.";
  } catch {
    status.textContent = "Databaseanalyse mislukt. Probeer opnieuw.";
  } finally {
    databaseBusy = false;
    el("database-refresh").disabled = false;
  }
}
el("database-refresh").addEventListener("click", loadDatabaseCenter);

async function load() {
  const id = ++request;
  const activeSource = document.querySelector('[data-kind="' + kind + '"]');
  el("overview-title").textContent = kind === "host" ? t("Dashboard") : activeSource?.textContent.trim() || t("Dashboard");
  const database = kind === "database";
  el("database-panel").hidden = !database;
  const enteringDatabase = database && !el("database-results").hasChildNodes();
  const backup = kind === "backup";
  el("backup-panel").hidden = !backup;
  const live = kind === "live";
  const enteringLive = live && livePanel.hidden;
  livePanel.hidden = !live;
  const stability = kind === "stability";
  stabilityPanel.hidden = !stability;
  const health = kind === "health";
  healthPanel.hidden = !health;
  const budget = kind === "budget";
  el("measurement-panel").hidden = database || backup || live || stability || health || budget;
  if (!budget) el("budget").hidden = true;
  el("status").hidden = database || live || stability || health || budget;
  if (database) {
    if (enteringDatabase) await loadDatabaseCenter();
    return;
  }
  if (budget) {
    await loadBudget();
    return;
  }
  if (health) {
    await loadRouterHealth();
    return;
  }
  if (stability) {
    await loadStability();
    return;
  }
  if (live) {
    if (enteringLive) loadLive();
    return;
  }
  if (backup) {
    await backupStatus();
    return;
  }
  const params = new URLSearchParams({kind, period, source});
  if (el("date").value) params.set("date", el("date").value);
  // Los op tegen het adres van de app, niet tegen de pagina: in een Home Assistant-kaart zijn die verschillend.
  el("export-csv").href = new URL("./api/export.csv?" + params, pageUrl).href;
  el("explanation").textContent = views[kind][0];
  el("ranking").textContent = views[kind][1];
  try {
    const response = await fetch("./api/traffic?" + params);
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    if (id === request) show(data);
  } catch (error) {
    if (id !== request) return;
    el("warnings").hidden = false;
    el("warnings").textContent = t("Dashboard kon de metingen niet ophalen (") + error.message + ").";
    el("destinations").hidden = true;
  }
}

for (const [key, change] of [
  ["kind", value => { kind = value; source = ""; sourceLabel = ""; selectPage(false); }],
  ["period", value => { period = value; }],
]) {
  const buttons = document.querySelectorAll("[data-" + key + "]");
  for (const button of buttons) {
    button.addEventListener("click", () => {
      change(button.dataset[key]);
      for (const item of buttons) item.setAttribute("aria-pressed", String(item === button));
      refresh();
    });
  }
}
const retention = {state: null};

function retentionInRange() {
  const input = el("retention-days");
  const {min, max} = retention.state;
  const days = Number(input.value);
  return input.value.trim() !== "" && Number.isInteger(days) && days >= min && days <= max;
}

function retentionValid() {
  const valid = retentionInRange();
  el("retention-days").setAttribute("aria-invalid", String(!valid));
  return valid;
}

// Alleen een geldige verlaging die bestaande metingen kost, vraagt om bevestiging.
function retentionWouldDelete() {
  if (!retention.state || !retentionInRange()) return false;
  const days = Number(el("retention-days").value);
  return days < retention.state.retention_days && days < retention.state.stored_days;
}

function showRetention(state) {
  retention.state = state;
  const input = el("retention-days");
  input.min = state.min;
  input.max = state.max;
  input.value = state.retention_days;
  input.setAttribute("aria-invalid", "false");
  el("retention-hint").textContent = t("Nu {days} dagen. Er zijn metingen van {stored} dagen. Kies {min} tot en met {max} dagen.",
    {days: state.retention_days, stored: state.stored_days, min: state.min, max: state.max}) +
    (state.from_settings_page ? t(" Deze waarde is op deze pagina ingesteld en gaat voor op de optie in Configuratie ({configured} dagen).", {configured: state.configured}) : "");
  updateRetentionConfirm();
}

function updateRetentionConfirm() {
  const row = el("retention-confirm-row");
  const deleting = retentionWouldDelete();
  row.hidden = !deleting;
  if (!deleting) el("retention-confirm").checked = false;
  el("retention-confirm-text").textContent = deleting
    ? t("Ik wil metingen ouder dan {days} dagen definitief verwijderen. Dit gebeurt bij de eerstvolgende opruiming, na middernacht of bij een herstart van de app.", {days: el("retention-days").value})
    : "";
}

async function loadRetention() {
  if (embeddedCard) return;
  try {
    const response = await fetch("./api/settings");
    if (!response.ok) throw new Error("HTTP " + response.status);
    showRetention(await response.json());
  } catch {
    el("retention-card").hidden = true;
  }
}

el("retention-days").addEventListener("input", () => {
  el("retention-status").textContent = "";
  if (retention.state) updateRetentionConfirm();
});

el("retention-form").addEventListener("submit", async event => {
  event.preventDefault();
  const status = el("retention-status");
  if (!retention.state) return;
  if (!retentionValid()) {
    status.textContent = t("Kies een heel aantal dagen van {min} tot en met {max}.", retention.state);
    return;
  }
  if (retentionWouldDelete() && !el("retention-confirm").checked) {
    status.textContent = t("Bevestig eerst dat je oudere metingen wilt verwijderen.");
    return;
  }
  el("retention-save").disabled = true;
  try {
    const response = await fetch("./api/settings", {
      method: "POST",
      headers: {"Content-Type": "application/json", "X-HA-Bandwidth-Settings": "1"},
      body: JSON.stringify({retention_days: Number(el("retention-days").value), confirm: el("retention-confirm").checked}),
    });
    const data = await response.json();
    if (!response.ok) throw new Error("HTTP " + response.status);
    showRetention(data);
    status.textContent = data.retention_days < data.stored_days
      ? t("Opgeslagen. Oudere metingen worden bij de eerstvolgende opruiming verwijderd.")
      : t("Opgeslagen. Er worden geen metingen verwijderd.");
  } catch {
    status.textContent = t("Opslaan is mislukt. Probeer het opnieuw.");
  } finally {
    el("retention-save").disabled = false;
  }
});

loadRetention();

const adguard = {state: null};

function adguardError(state) {
  const code = state.error_code;
  if (code === "auth") return t("AdGuard Home accepteert de ingestelde inloggegevens niet.");
  if (code === "unreachable") return t("AdGuard Home is niet bereikbaar.");
  if (code === "http") return t("AdGuard Home gaf een foutmelding terug (HTTP {code}).", {code: (state.error.match(/\d+/) || [""])[0]});
  if (code === "too_large") return t("AdGuard Home gaf een te groot antwoord.");
  if (code === "bad_response") return t("AdGuard Home gaf een onverwacht antwoord.");
  if (code === "address") return t("Het adres moet er zo uitzien: http://192.168.1.2:3000, zonder pad of inloggegevens.");
  return state.error;
}

function adguardMessage(state) {
  if (!state.url) return t("AdGuard Home staat uit. Vul een adres in om namen bij IP-adressen te tonen.");
  if (state.error) return t("Niet verbonden: {reason}", {reason: adguardError(state)});
  if (!state.enabled || !state.updated) return t("Verbinden met AdGuard Home…");
  const time = new Date(state.updated).toLocaleTimeString(locale, {hour: "2-digit", minute: "2-digit"});
  if (!state.entries) return t("Verbonden, maar er zijn nog geen namen gevonden. Controleer of het querylog in AdGuard Home aan staat en wacht tot er verkeer is.");
  return t("Verbonden. {entries} adressen met een naam, laatst gelezen om {time}. Je ziet de namen in de lijst met IP-adressen en in de bestemmingstabel.", {entries: state.entries, time});
}

function showAdguard(state) {
  adguard.state = state;
  el("adguard-url").value = state.url;
  el("adguard-username").value = state.username;
  el("adguard-password").value = "";
  el("adguard-password").placeholder = state.has_password ? t("(ongewijzigd)") : "";
  el("adguard-clear-row").hidden = !state.has_password;
  el("adguard-clear").checked = false;
  el("adguard-connection").textContent = adguardMessage(state);
}

async function loadAdguard() {
  if (embeddedCard) return;
  try {
    const response = await fetch("./api/settings/adguard");
    if (!response.ok) throw new Error("HTTP " + response.status);
    showAdguard(await response.json());
  } catch {
    el("adguard-card").hidden = true;
  }
}

el("adguard-form").addEventListener("input", () => { el("adguard-status").textContent = ""; });
el("adguard-form").addEventListener("submit", async event => {
  event.preventDefault();
  const status = el("adguard-status");
  const body = {url: el("adguard-url").value.trim(), username: el("adguard-username").value.trim()};
  if (el("adguard-password").value) body.password = el("adguard-password").value;
  else if (el("adguard-clear").checked) body.password = "";
  el("adguard-save").disabled = true;
  el("adguard-connection").textContent = body.url ? t("Verbinden met AdGuard Home…") : "";
  try {
    const response = await fetch("./api/settings/adguard", {
      method: "POST",
      headers: {"Content-Type": "application/json", "X-HA-Bandwidth-Settings": "1"},
      body: JSON.stringify(body),
    });
    if (response.status === 400) {
      const data = await response.json().catch(() => ({}));
      status.textContent = t(data.error || "Opslaan is mislukt. Probeer het opnieuw.");
      el("adguard-connection").textContent = adguard.state ? adguardMessage(adguard.state) : "";
      return;
    }
    if (!response.ok) throw new Error("HTTP " + response.status);
    showAdguard(await response.json());
    status.textContent = t("Opgeslagen.");
    if (typeof refresh === "function") refresh();
  } catch {
    status.textContent = t("Opslaan is mislukt. Probeer het opnieuw.");
    el("adguard-connection").textContent = adguard.state ? adguardMessage(adguard.state) : "";
  } finally {
    el("adguard-save").disabled = false;
  }
});
loadAdguard();

const hourly = {state: null, affected: 0};

function showHourly(state) {
  hourly.state = state;
  hourly.affected = 0;
  const input = el("hourly-days");
  input.min = 0;
  input.max = state.max;
  input.value = String(state.hourly_days);
  input.setAttribute("aria-invalid", "false");
  el("hourly-hint").textContent = state.hourly_days
    ? t("Uurdetail van dagen ouder dan {days} dagen wordt samengevat. Dat gebeurt bij de eerstvolgende opruiming. Nog samen te vatten: {pending} dagen.", {days: state.hourly_days, pending: state.pending_days})
    : t("Het uurdetail wordt altijd bewaard.");
  showHourlyConfirm(0);
}

function showHourlyConfirm(count) {
  hourly.affected = count;
  el("hourly-confirm-row").hidden = !count;
  if (!count) el("hourly-confirm").checked = false;
  el("hourly-confirm-text").textContent = count ? t("Ik wil het uurdetail van {count} dagen definitief samenvatten tot dagtotalen.", {count}) : "";
}

async function loadHourly() {
  if (embeddedCard) return;
  try {
    const response = await fetch("./api/settings/hourly");
    if (!response.ok) throw new Error("HTTP " + response.status);
    showHourly(await response.json());
  } catch {
    el("hourly-card").hidden = true;
  }
}

el("hourly-days").addEventListener("input", () => {
  el("hourly-status").textContent = "";
  showHourlyConfirm(0);
});
el("hourly-form").addEventListener("submit", async event => {
  event.preventDefault();
  const status = el("hourly-status");
  if (!hourly.state) return;
  const raw = el("hourly-days").value.trim();
  const days = Number(raw);
  const valid = raw !== "" && Number.isInteger(days) && (days === 0 || (days >= hourly.state.min && days <= hourly.state.max));
  el("hourly-days").setAttribute("aria-invalid", String(!valid));
  if (!valid) {
    status.textContent = t("Kies 0 of een heel aantal dagen van {min} tot en met {max}.", hourly.state);
    return;
  }
  if (hourly.affected && !el("hourly-confirm").checked) {
    status.textContent = t("Bevestig eerst dat je het uurdetail wilt samenvatten.");
    return;
  }
  el("hourly-save").disabled = true;
  try {
    const response = await fetch("./api/settings/hourly", {
      method: "POST",
      headers: {"Content-Type": "application/json", "X-HA-Bandwidth-Settings": "1"},
      body: JSON.stringify({hourly_days: days, confirm: el("hourly-confirm").checked}),
    });
    const data = await response.json();
    if (response.status === 409 && data.affected_days) {
      showHourlyConfirm(data.affected_days);
      return;
    }
    if (!response.ok) throw new Error("HTTP " + response.status);
    showHourly(data);
    status.textContent = data.hourly_days ? t("Opgeslagen. Oude dagen worden bij de eerstvolgende opruiming samengevat.")
      : t("Opgeslagen. Het uurdetail wordt altijd bewaard.");
  } catch {
    status.textContent = t("Opslaan is mislukt. Probeer het opnieuw.");
  } finally {
    el("hourly-save").disabled = false;
  }
});
loadHourly();

function showBudgetConfig(state) {
  el("budget-link").hidden = !(state.limit_gb > 0);
  if (!(state.limit_gb > 0) && kind === "budget" && !embeddedCard) {
    kind = "host";
    el("budget-link").setAttribute("aria-pressed", "false");
    dashboardLink.setAttribute("aria-pressed", "true");
    refresh();
  }
  el("budget-limit").value = String(state.limit_gb);
  el("budget-source").value = state.source;
  el("budget-reset-day").value = String(state.reset_day);
  el("budget-warn").value = String(state.warn_percent);
}

async function loadBudgetConfig() {
  if (embeddedCard) return;
  try {
    const response = await fetch("./api/settings/budget");
    if (!response.ok) throw new Error("HTTP " + response.status);
    showBudgetConfig(await response.json());
  } catch {
    el("budget-settings-card").hidden = true;
  }
}

el("budget-config-form").addEventListener("input", () => { el("budget-config-status").textContent = ""; });
el("budget-config-form").addEventListener("submit", async event => {
  event.preventDefault();
  const status = el("budget-config-status");
  const limit = el("budget-limit").value.trim() === "" ? NaN : Number(el("budget-limit").value);
  const day = Number(el("budget-reset-day").value);
  const warn = Number(el("budget-warn").value);
  if (!Number.isFinite(limit) || limit < 0 || limit > 1000000) {
    status.textContent = t("Vul een limiet in van 0 tot en met 1.000.000 gigabyte.");
    return;
  }
  if (el("budget-reset-day").value.trim() === "" || !Number.isInteger(day) || day < 1 || day > 28) {
    status.textContent = t("Kies een dag van 1 tot en met 28.");
    return;
  }
  if (el("budget-warn").value.trim() === "" || !Number.isInteger(warn) || warn < 1 || warn > 99) {
    status.textContent = t("Kies een percentage van 1 tot en met 99.");
    return;
  }
  el("budget-config-save").disabled = true;
  try {
    const response = await fetch("./api/settings/budget-config", {
      method: "POST",
      headers: {"Content-Type": "application/json", "X-HA-Bandwidth-Settings": "1"},
      body: JSON.stringify({limit_gb: limit, source: el("budget-source").value, reset_day: day, warn_percent: warn}),
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    showBudgetConfig(data);
    status.textContent = data.limit_gb > 0 ? t("Opgeslagen. Het databudget is bijgewerkt.") : t("Opgeslagen. Het databudget staat uit.");
    loadBudget();
    loadCalibration();
  } catch {
    status.textContent = t("Opslaan is mislukt. Probeer het opnieuw.");
  } finally {
    el("budget-config-save").disabled = false;
  }
});
loadBudgetConfig();

const calibration = {status: null};
const signedAmount = amount => (amount >= 0 ? "+" : "−") + bytes(Math.abs(amount));

function showCalibration(status) {
  const card = el("calibration-card");
  calibration.status = status;
  card.hidden = !status?.enabled;
  if (card.hidden) return;
  const range = {start: dateFormat.format(new Date(status.cycle_start)), end: dateFormat.format(new Date(status.cycle_end))};
  el("calibration-hint").textContent =
    t("De app telde {counted} in deze cyclus ({start} tot en met {end}).", {counted: bytes(status.counted), ...range}) +
    (status.offset ? t(" Nu geldt een correctie van {offset}. Die vervalt aan het einde van de cyclus.", {offset: signedAmount(status.offset)}) : "");
  el("calibration-clear").hidden = !status.offset;
}

async function loadCalibration() {
  if (embeddedCard) return;
  try {
    const response = await fetch("./api/budget");
    if (!response.ok) throw new Error("HTTP " + response.status);
    showCalibration(await response.json());
  } catch {
    el("calibration-card").hidden = true;
  }
}

async function saveCalibration(usedGb) {
  const status = el("calibration-status");
  el("calibration-save").disabled = el("calibration-clear").disabled = true;
  try {
    const response = await fetch("./api/settings/budget", {
      method: "POST",
      headers: {"Content-Type": "application/json", "X-HA-Bandwidth-Settings": "1"},
      body: JSON.stringify({used_gb: usedGb}),
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    showCalibration(data);
    status.textContent = usedGb === null ? t("Correctie gewist.")
      : t("Opgeslagen. De budgetbalk gebruikt nu {used}.", {used: bytes(data.used)});
    el("calibration-used").value = "";
    loadBudget();
  } catch {
    status.textContent = t("Opslaan is mislukt. Probeer het opnieuw.");
  } finally {
    el("calibration-save").disabled = el("calibration-clear").disabled = false;
  }
}

el("calibration-used").addEventListener("input", () => {
  el("calibration-status").textContent = "";
  el("calibration-used").setAttribute("aria-invalid", "false");
});
el("calibration-form").addEventListener("submit", event => {
  event.preventDefault();
  const input = el("calibration-used");
  const value = Number(input.value);
  const valid = input.value.trim() !== "" && Number.isFinite(value) && value >= 0 && value <= 1000000;
  input.setAttribute("aria-invalid", String(!valid));
  if (!valid) {
    el("calibration-status").textContent = t("Vul een getal van 0 of hoger in.");
    return;
  }
  saveCalibration(value);
});
el("calibration-clear").addEventListener("click", () => saveCalibration(null));
loadCalibration();

const setupDialog = el("ha-setup-dialog");
const setupMessages = {
  ready: "Gereed", missing: "Ontbreekt", pending: "Nog niet gereed",
  disabled: "Uitgeschakeld", unknown: "Niet te controleren",
};
const setupChecks = [
  ["broker", "MQTT-broker", "Installeer en start Mosquitto broker in de appstore, of start je bestaande MQTT-broker die bij Supervisor is geregistreerd.", "/hassio/store", "Open appstore"],
  ["integration", "MQTT-integratie", "Open Apparaten en diensten. Kies Configureren bij de gevonden MQTT-integratie, of kies Integratie toevoegen en zoek naar MQTT.", "/config/integrations", "Open Apparaten en diensten"],
  ["publisher", "Publicatie vanuit HA-Bandwidth", "Wacht ongeveer een minuut nadat de broker is gestart. Controleer het HA-Bandwidth-logboek als dit zo blijft."],
  ["entities", "HA-Bandwidth-entiteiten", "Controleer of MQTT verbonden is met dezelfde broker en of MQTT Discovery aanstaat. Als je de sensoren hebt hernoemd, kijk dan bij het apparaat HA-Bandwidth.", "/config/integrations", "Open Apparaten en diensten"],
];
let checkingSetup = false;

async function checkHASetup(showAlways = false) {
  if (showAlways && !setupDialog.open) setupDialog.showModal();
  if (checkingSetup) return;
  checkingSetup = true;
  const status = el("ha-setup-status");
  const steps = el("ha-setup-steps");
  const retry = el("retry-ha-setup");
  status.textContent = t("Installatie wordt gecontroleerd…");
  steps.replaceChildren();
  retry.disabled = true;
  try {
    const response = await fetch("./api/ha-setup", {signal: AbortSignal.timeout(15000)});
    if (!response.ok) throw new Error("HTTP " + response.status);
    const result = await response.json();
    const ready = setupChecks.every(([key]) => result[key] === "ready");
    status.textContent = t(ready ? "Alle controles zijn geslaagd." : "Volg de onderstaande stappen en controleer daarna opnieuw.");
    for (const [key, title, guidance, href, linkText] of setupChecks) {
      const value = result[key];
      const item = document.createElement("li");
      const heading = document.createElement("strong");
      heading.textContent = t(title) + " · " + t(setupMessages[value] || setupMessages.unknown);
      item.append(heading);
      if (value !== "ready") {
        const detail = document.createElement("p");
        detail.textContent = t(value === "unknown"
          ? "Home Assistant of Supervisor gaf geen bruikbaar antwoord. Probeer het opnieuw zodra Home Assistant volledig is gestart."
          : value === "disabled"
            ? "Zet publish_to_ha aan onder HA-Bandwidth → Configuratie en herstart de app."
            : guidance);
        item.append(detail);
        if (href && value !== "unknown") {
          const link = document.createElement("a");
          link.href = href;
          link.target = "_blank";
          link.rel = "noopener";
          link.textContent = t(linkText);
          item.append(link);
        }
      }
      steps.append(item);
    }
    if (!ready && !setupDialog.open && !showAlways) setupDialog.showModal();
  } catch {
    status.textContent = t("De installatiecheck kon niet worden geladen. Probeer het opnieuw.");
    if (!setupDialog.open && !showAlways) setupDialog.showModal();
  } finally {
    retry.disabled = false;
    checkingSetup = false;
  }
}

el("check-ha-setup").addEventListener("click", () => checkHASetup(true));
el("retry-ha-setup").addEventListener("click", () => checkHASetup(true));
if (!shared && !embeddedCard) {
  let checked = false;
  try {
    checked = sessionStorage.getItem("ha-bandwidth.setup-checked") === "1";
    sessionStorage.setItem("ha-bandwidth.setup-checked", "1");
  } catch {
    // The check still runs when browser storage is blocked.
  }
  if (!checked) checkHASetup();
}

el("download-ha-dashboard").addEventListener("click", async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    const response = await fetch("./lovelace.json");
    if (!response.ok) throw new Error("HTTP " + response.status);
    const ingress = new URL("./", window.location.href).pathname.replace(/\/$/, "");
    const content = (await response.text()).replaceAll("__HA_BANDWIDTH_INGRESS__", ingress);
    const blob = new Blob([content], {type: "application/json"});
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "ha-bandwidth-dashboard.yaml";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  } catch {
    window.alert(t("Dashboard downloaden mislukt."));
  } finally {
    button.disabled = false;
  }
});

el("date").addEventListener("change", refresh);
el("today").addEventListener("click", () => { el("date").value = ""; refresh(); });
el("clear").addEventListener("click", () => { source = ""; sourceLabel = ""; refresh(); });
function refresh() {
  if (shared) shared.update({period, source, sourceLabel, date: el("date").value});
  else load();
}


/* Standalone navigation uses the existing controls, preserving all view handlers. */
if (!embeddedCard && !shared && document.defaultView) {
  const root = document.querySelector("main");
  const nav = el("dashboard-nav");
  const sources = dashboardPage.querySelector("nav");
  const labels = {
    nl:["Menu","Meer","Thema","Licht","Donker","Systeem"],
    en:["Menu","More","Theme","Light","Dark","System"],
    es:["Menú","Más","Tema","Claro","Oscuro","Sistema"],
    de:["Menü","Mehr","Design","Hell","Dunkel","System"]
  }[language];
  const toolbar = document.createElement("div");
  toolbar.className = "shell-toolbar";
  const theme = document.createElement("select");
  theme.className = "theme-select";
  theme.setAttribute("aria-label",labels[2]);
  ["auto","light","dark"].forEach((value,i)=>{
    const option = document.createElement("option");
    option.value=value; option.textContent=labels[[5,3,4][i]]; theme.append(option);
  });
  const storage = document.defaultView;
  try { theme.value=storage.localStorage.getItem("ha-bandwidth.theme") || "dark"; } catch {}
  if (!theme.value) theme.value="dark";
  function applyTheme(){
    document.body.dataset.theme=theme.value;
    document.documentElement.setAttribute("data-bs-theme",theme.value==="auto"?(storage.matchMedia?.("(prefers-color-scheme: dark)").matches?"dark":"light"):theme.value);
    try { storage.localStorage.setItem("ha-bandwidth.theme",theme.value); } catch {}
  }
  theme.addEventListener("change",applyTheme);
  applyTheme();
  storage.matchMedia?.("(prefers-color-scheme: dark)").addEventListener?.("change",applyTheme);
  const header = root.querySelector("header");
  const brand = header.querySelector("h1");
  toolbar.append(theme, header.querySelector(".language-bar"));
  header.append(toolbar);
  el("overview-title").after(el("status"));
  root.classList.add("app-shell");
  sources.classList.add("source-navigation");
  nav.insertBefore(sources,settingsLink);
  const mobile = document.createElement("nav");
  mobile.className="mobile-navigation";
  mobile.setAttribute("aria-label",labels[0]);
  for (const [key, label] of [["host", "Start"], ["device", "Apparaten"], ["live", "Live"], ["stability", "Netwerk"]]) {
    const original = nav.querySelector('[data-kind="' + key + '"]');
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = t(label);
    button.dataset.mobileKind = key;
    button.classList.add("btn");
    button.addEventListener("click", () => original.click());
    mobile.append(button);
  }
  const more=document.createElement("button");
  more.classList.add("btn");more.type="button";more.textContent=labels[1];
  const mobileMenu = document.createElement("dialog");
  mobileMenu.id = "mobile-menu";
  mobileMenu.setAttribute("aria-label", labels[0]);
  const closeMenu = document.createElement("button");
  closeMenu.type = "button";
  closeMenu.className = "btn mobile-menu-close";
  closeMenu.textContent = t("Sluiten");
  mobileMenu.append(closeMenu);
  const navPosition = document.createComment("dashboard navigation");
  nav.before(navPosition);
  root.append(mobileMenu);
  more.setAttribute("aria-controls","mobile-menu");
  more.setAttribute("aria-haspopup","dialog");
  more.setAttribute("aria-expanded","false");
  const restoreNav = () => {
    navPosition.after(nav);
    more.setAttribute("aria-expanded", "false");
  };
  const dismissMenu = () => {
    mobileMenu.close();
    restoreNav();
  };
  more.addEventListener("click", () => {
    mobileMenu.append(nav);
    mobileMenu.showModal();
    mobileMenu.scrollTop = 0;
    more.setAttribute("aria-expanded", "true");
  });
  closeMenu.addEventListener("click", dismissMenu);
  mobileMenu.addEventListener("cancel", event => {
    event.preventDefault();
    dismissMenu();
  });
  storage.matchMedia?.("(min-width:1000px)").addEventListener?.("change", event => {
    if (event.matches && mobileMenu.open) dismissMenu();
  });
  mobile.append(more);
  header.after(mobile);
  function syncNav(){
    const settings=!settingsPage.hidden;
    for(const button of mobile.querySelectorAll("[data-mobile-kind]")){
      button.setAttribute("aria-pressed",String(!settings && nav.querySelector('[data-kind="'+button.dataset.mobileKind+'"]').getAttribute("aria-pressed")==="true"));
    }
  }
  nav.addEventListener("click",event=>{
    if(event.target.closest("button")){
      if (mobileMenu.open) dismissMenu();
      syncNav();
      root.scrollIntoView?.({block: "start", behavior: "instant"});
    }
  });
  syncNav();
  const iconNames={host:"dashboard",app:"apps",peer:"world",device:"devices",compare:"arrows-exchange",live:"activity",stability:"network",health:"activity",budget:"database",backup:"database"};
  fetch("./tabler-icons.json").then(response=>{if(!response.ok)throw Error("Icons unavailable");return response.json();}).then(icons=>{
    const add=(button,name)=>{
      if(!icons[name])return;
      const svg=new DOMParser().parseFromString(icons[name],"image/svg+xml").documentElement;
      if(svg.localName!=="svg")return;
      svg.setAttribute("aria-hidden","true");svg.setAttribute("focusable","false");
      svg.classList.add("nav-icon");button.prepend(svg);
    };
    add(brand,"activity");add(dashboardLink,"dashboard");add(settingsLink,"settings");add(more,"dots");
    for(const button of sources.querySelectorAll("[data-kind]"))add(button,iconNames[button.dataset.kind]);
    for(const button of mobile.querySelectorAll("[data-mobile-kind]"))add(button,iconNames[button.dataset.mobileKind]);
  }).catch(()=>{ /* Text navigation remains available. */ });
}

let liveBusy = false;
const unsubscribe = shared?.subscribe(state => {
  ({period, source, sourceLabel} = state);
  el("date").value = state.date;
  for (const button of document.querySelectorAll("[data-period]")) {
    button.setAttribute("aria-pressed", String(button.dataset.period === period));
  }
  load();
});
if (!shared) load();

// Independent polling avoids redrawing the topology and losing camera position.
function bitRate(value) {
  if (!Number.isFinite(value) || value < 0) return "—";
  return value >= 1e9 ? (value / 1e9).toFixed(2) + " Gbit/s"
       : value >= 1e6 ? (value / 1e6).toFixed(2) + " Mbit/s"
       : value >= 1e3 ? (value / 1e3).toFixed(1) + " kbit/s" : value + " bit/s";
}
let renderedAlerts;
async function loadLive() {
  if (livePanel.hidden || liveBusy) return;
  liveBusy = true;
  try {
    const response = await fetch("./api/live");
    if (!response.ok) throw new Error("HTTP " + response.status);
    const data = await response.json();
    const age = data.updated ? Math.max(0, (Date.now() - Date.parse(data.updated)) / 1000) : Infinity;
    el("live-freshness").textContent = Number.isFinite(age)
      ? (age > 90 ? "Verouderde meting · " : "Laatste meting · ") + Math.round(age) + " s geleden"
      : "Wachten op tweede meetronde";
    const sources = age <= 90 ? (data.sources || []) : [];
    const wan = sources.find(s => s.kind === "openwrt")
      || sources.find(s => s.kind === "modem");
    const statusList = el("live-source-status");
    statusList.replaceChildren();
    const names = { host: "Server", app: "Docker-apps", device: "OpenWrt-apparaten",
      openwrt: "OpenWrt WAN", modem: "Zyxel WAN" };
    for (const [kind, status] of Object.entries(data.quality || {})) {
      const row = document.createElement("li");
      const lastRead = status.last_read ? new Date(status.last_read) : null;
      const stale = lastRead && Date.now() - lastRead.getTime() > 90000;
      const state = stale ? "Verouderd" : {
        measured: "Actueel", baseline: "Wacht op volgende tellerstand", missing: "Geen meting"
      }[status.state];
      row.textContent = names[kind] + " · " + state +
        (lastRead ? " · " + lastRead.toLocaleString(locale) : "") +
        (wan?.kind === kind ? " · bron van de WAN-snelheid hierboven" : "");
      statusList.append(row);
    }
    el("live-rx").textContent = wan ? bitRate(wan.rx_bps) : "—";
    el("live-tx").textContent = wan ? bitRate(wan.tx_bps) : "—";
    const leaders = sources.filter(s => s.kind === "device" || s.kind === "app")
      .sort((a,b) => (b.rx_bps+b.tx_bps)-(a.rx_bps+a.tx_bps)).slice(0,10);
    const body = el("live-leaders");
    body.replaceChildren();
    for (const item of leaders) {
      const tr = document.createElement("tr");
      for (const value of [item.label || item.source, bitRate(item.rx_bps), bitRate(item.tx_bps)]) {
        const td = document.createElement("td");
        td.textContent = value;
        tr.append(td);
      }
      body.append(tr);
    }
    if (!leaders.length) {
      const tr = document.createElement("tr"), td = document.createElement("td");
      td.colSpan = 3;
      td.textContent = "Nog geen apparaat- of appmetingen beschikbaar.";
      tr.append(td);
      body.append(tr);
    }
    const alerts = el("live-alerts");
    const recent = (data.alerts || []).slice(0, 20);
    const alertKey = JSON.stringify(recent);
    if (alertKey === renderedAlerts) return;
    const openAlerts = new Set([...alerts.querySelectorAll("details[open]")].map(row => row.dataset.key));
    renderedAlerts = alertKey;
    alerts.replaceChildren();
    if (!recent.length) alerts.textContent = "Nog geen afwijkingen vastgesteld (minimaal acht eerdere meetrondes nodig).";
    for (const item of recent) {
      const row = document.createElement("details");
      row.className = "live-alert";
      row.dataset.key = JSON.stringify([item.timestamp, item.kind, item.source]);
      row.open = openAlerts.has(row.dataset.key);
      const summary = document.createElement("summary");
      summary.textContent = new Date(item.timestamp).toLocaleString(locale) + " · " +
        (item.label || item.source) + ": " + bitRate(item.bps) +
        " (normaal circa " + bitRate(item.baseline_bps) + ")";
      row.append(summary);
      if (item.interval_start) {
        const interval = document.createElement("p");
        interval.textContent = "Meetvenster: " + new Date(item.interval_start).toLocaleString(locale) +
          " tot " + new Date(item.timestamp).toLocaleString(locale) +
          ". Dit verkeer is tegelijk gemeten en kan overlappen.";
        row.append(interval);
      }
      for (const [kind, title] of [["app", "Apps"], ["device", "Apparaten"]]) {
        const heading = document.createElement("h4");
        heading.textContent = title;
        row.append(heading);
        const list = document.createElement("ul");
        const leaders = item.leaders?.[kind] || [];
        if (!leaders.length) {
          const entry = document.createElement("li");
          entry.textContent = "Geen metingen in dit tijdvak.";
          list.append(entry);
        }
        for (const leader of leaders) {
          const entry = document.createElement("li");
          entry.textContent = (leader.label || leader.source) + " · ↓ " +
            bitRate(leader.rx_bps) + " · ↑ " + bitRate(leader.tx_bps);
          list.append(entry);
        }
        row.append(list);
      }
      alerts.append(row);
    }
  } catch (error) {
    el("live-freshness").textContent = "Livestatus niet bereikbaar";
    for (const id of ["live-rx", "live-tx"]) el(id).textContent = "-";
    for (const id of ["live-source-status", "live-leaders"]) el(id).replaceChildren();
  } finally { liveBusy = false; }
}
const liveTimer = setInterval(loadLive, 5000);
const stabilityTimer = setInterval(loadStability, 2500);

const timer = setInterval(load, 30000);
return () => {
  clearInterval(timer);
  clearInterval(liveTimer);
  clearInterval(stabilityTimer);
  unsubscribe?.();
};
}

if (document.querySelector("main #download-ha-dashboard")) {
  mountDashboard(document, window.fetch.bind(window), new URL(window.location.href));
}

