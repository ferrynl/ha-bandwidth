FROM node:22-alpine AS ui-assets
WORKDIR /ui
RUN npm install --ignore-scripts --no-audit --no-fund --save-exact @tabler/core@1.4.0 @tabler/icons@3.34.1
RUN cp node_modules/@tabler/core/dist/css/tabler.min.css /ui/tabler.css

RUN node -e 'const fs=require("fs"); const names=["dashboard","server","apps","world","devices","arrows-exchange","activity","network","database","settings","menu-2","dots"]; const icons=Object.fromEntries(names.map(n=>[n,fs.readFileSync("node_modules/@tabler/icons/icons/outline/"+n+".svg","utf8")])); fs.writeFileSync("/ui/tabler-icons.json",JSON.stringify(icons))'
FROM python:3.13-alpine
COPY self_traffic.c /tmp/self_traffic.c
RUN apk upgrade --no-cache \
    && apk add --no-cache curl iproute2 iputils-ping tzdata \
    && apk add --no-cache --virtual .zyxel-build git build-base linux-headers \
    && pip install --no-cache-dir 'paho-mqtt==2.1.0' 'websocket-client==1.9.0' 'nr7101 @ git+https://github.com/zulufoxtrot/nr7101.git@v2.0.2' \
    && pip install --no-cache-dir --upgrade 'msgpack>=1.2.3,<2' 'urllib3>=2.8.0,<3' 'setuptools>=78.1.1' \
    && pip check \
    && mkdir -p /app \
    && cc -O2 -Wall -Wextra -Werror -fPIC -shared /tmp/self_traffic.c -o /app/libha_bandwidth_traffic.so \
    && rm /tmp/self_traffic.c \
    && apk del .zyxel-build
# Remove build-only pip and bundled bootstrap wheels, including vendored dependencies.
RUN python -m pip check && python -m pip uninstall -y pip setuptools \
    && python -c "import pathlib, sysconfig, shutil; shutil.rmtree(pathlib.Path(sysconfig.get_path('stdlib')) / 'ensurepip', ignore_errors=True)"
WORKDIR /app
COPY config.yaml monitor.py router_health.py health_codec.py wifi_health.py self_traffic.py migrations.py app_settings.py rollup.py adguard.py budget.py periods.py topology.py ipinfo.py csv_export.py live_monitor.py network_stability.py nextdns_probe.py ha_mqtt.py ha_dashboard.py lovelace.json lovelace-legacy.json lovelace-card.js destinations.py modem.py openwrt.py storage_backup.py migration_handoff.py migration_http.py storage_diagnostics.py database_analysis.py dashboard.html dashboard.js dashboard.css ./
COPY security_center ./security_center
COPY --from=ui-assets /ui/tabler.css /ui/tabler-icons.json /app/
COPY TABLER-LICENSE TABLER-ICONS-LICENSE /app/
ENV PYTHONUNBUFFERED=1
# Bewust geen USER: de app schrijft in /data (eigendom van root, door de Supervisor aangemaakt) en de add-on
# draait met host_network en NET_RAW om het netwerkverkeer te meten. Een andere gebruiker zou dat niet kunnen.
# nosemgrep: dockerfile.security.missing-user.missing-user
CMD ["python", "monitor.py"]
