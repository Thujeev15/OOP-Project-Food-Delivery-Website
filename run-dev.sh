#!/bin/zsh

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
MONGO_DBPATH="$ROOT_DIR/mongo-data"
MONGO_LOG="/tmp/food-delivery-mongod.log"
BACKEND_DIR="$ROOT_DIR/backend"

start_mongo() {
  if lsof -iTCP:27017 -sTCP:LISTEN >/dev/null 2>&1; then
    echo "MongoDB already listening on 27017"
    return
  fi

  echo "Starting MongoDB on 127.0.0.1:27017"
  nohup mongod --dbpath "$MONGO_DBPATH" --port 27017 --bind_ip 127.0.0.1 >/tmp/food-delivery-mongod.log 2>&1 &

  for _ in {1..30}; do
    if lsof -iTCP:27017 -sTCP:LISTEN >/dev/null 2>&1; then
      echo "MongoDB is ready"
      return
    fi
    sleep 1
  done

  echo "MongoDB did not become ready. Check $MONGO_LOG"
  exit 1
}

start_backend() {
  if lsof -iTCP:8080 -sTCP:LISTEN >/dev/null 2>&1; then
    echo "Backend already listening on 8080"
    return
  fi

  echo "Starting backend on 127.0.0.1:8080"
  nohup bash -lc "cd '$BACKEND_DIR' && mvn spring-boot:run" >/tmp/food-delivery-backend.log 2>&1 &
}

start_mongo
start_backend

echo
echo "Services started:"
echo "- App:       http://localhost:8080"
echo
echo "Logs: /tmp/food-delivery-mongod.log, /tmp/food-delivery-backend.log"