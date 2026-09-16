#!/bin/sh
set -e

# Default the listen port if not provided — nginx needs a concrete value.
: "${PORT:=80}"
export PORT

# Render the nginx config with the runtime PORT.
# Restricted to ${PORT} so nginx variables like $uri are left untouched.
envsubst '${PORT}' < /etc/nginx/conf.d/default.conf.template > /etc/nginx/conf.d/default.conf

envsubst < /usr/share/nginx/html/env-config.js.template > /usr/share/nginx/html/env-config.js
exec nginx -g "daemon off;"
