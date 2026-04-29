FROM docker.mnserviceproviders.com/sample-app-nginx-1.27.4:1.0.0

ENV APP_FOLDER=/usr/share/nginx/html

RUN mkdir -p /var/log/nginx && \
    touch /var/log/nginx/error.log

WORKDIR ${APP_FOLDER}

COPY src/ /tmp_html
# COPY src_dependencies/testing /tmp_html/
COPY envs/env_01.build /tmp_html/env.js

COPY src_dependencies/vsftpd.conf /vsftpd.conf

# === IMPLEMENTATION START: Add this line to copy the Nginx config ===
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
# === IMPLEMENTATION END ===

COPY docker/launch.sh /launch.sh
RUN chmod +x /launch.sh

EXPOSE 80 22 21 21376-21380

ENTRYPOINT ["/launch.sh"]

