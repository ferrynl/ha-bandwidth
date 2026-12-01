FROM node:22-alpine AS ui-assets
WORKDIR /ui
RUN apk add --no-cache curl
RUN npm install --ignore-scripts --no-audit --no-fund --save-exact @tabler/core@1.4.0 @tabler/icons@3.34.1
RUN cp node_modules/@tabler/core/dist/css/tabler.min.css /ui/tabler.css && curl -fsSL https://raw.githubusercontent.com/tabler/tabler/v1.4.0/LICENSE -o /ui/TABLER-LICENSE && curl -fsSL https://raw.githubusercontent.com/tabler/tabler-icons/v3.34.1/LICENSE -o /ui/TABLER-ICONS-LICENSE

RUN node -e 'const fs=require("fs"); const names=["dashboard","server","apps","world","devices","arrows-exchange","activity","network","database","settings","menu-2","dots"]; const icons=Object.fromEntries(names.map(n=>[n,fs.readFileSync("node_modules/@tabler/icons/icons/outline/"+n+".svg","utf8")])); fs.writeFileSync("/ui/tabler-icons.json",JSON.stringify(icons))'
FROM python:3.13-alpine
RUN apk add --no-cache curl iproute2 iputils-ping tzdata \
    && apk add --no-cache --virtual .zyxel-build git build-base \
    && pip install --no-cache-dir 'paho-mqtt==2.1.0' 'websocket-client==1.9.0' 'nr7101 @ git+https://github.com/zulufoxtrot/nr7101.git@v2.0.2' \
    && apk del .zyxel-build
WORKDIR /app
COPY config.yaml monitor.py migrations.py app_settings.py rollup.py adguard.py budget.py periods.py topology.py ipinfo.py csv_export.py live_monitor.py network_stability.py nextdns_probe.py ha_mqtt.py ha_dashboard.py lovelace.json lovelace-legacy.json lovelace-card.js destinations.py modem.py openwrt.py storage_backup.py dashboard.html dashboard.js dashboard.css ./
COPY --from=ui-assets /ui/tabler.css /ui/TABLER-LICENSE /ui/TABLER-ICONS-LICENSE /ui/tabler-icons.json /app/
ENV PYTHONUNBUFFERED=1
# Bewust geen USER: de app schrijft in /data (eigendom van root, door de Supervisor aangemaakt) en de add-on
# draait met host_network en NET_RAW om het netwerkverkeer te meten. Een andere gebruiker zou dat niet kunnen.
# nosemgrep: dockerfile.security.missing-user.missing-user
CMD ["python", "monitor.py"]
