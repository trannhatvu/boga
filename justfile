set positional-arguments

default:
    @just --list

# Install every workspace's dependencies.
install:
    npm install

# Run the homepage dev server (game links need a deployed or proxied game).
dev:
    npm run dev -w @boga/home

# Run one game and its server in development.
dev-catan:
    npm run dev -w @boga/catan

dev-bang:
    npm run dev -w @boga/bang

dev-love-letter:
    npm run dev -w @boga/love-letter

dev-rails:
    npm run dev -w @boga/rails

dev-sixnimmt:
    npm run dev -w @boga/sixnimmt

build:
    npm run build

test *args:
    npm test -- "$@"

test-catan *args:
    npm test -w @boga/catan -- "$@"

test-bang *args:
    npm test -w @boga/bang -- "$@"

test-love-letter *args:
    npm test -w @boga/love-letter -- "$@"

test-rails *args:
    npm test -w @boga/rails -- "$@"

test-sixnimmt *args:
    npm test -w @boga/sixnimmt -- "$@"

test-watch-catan *args:
    npm run test:watch -w @boga/catan -- "$@"

build-catan:
    npm run build -w @boga/catan

build-bang:
    npm run build -w @boga/bang

build-love-letter:
    npm run build -w @boga/love-letter

build-rails:
    npm run build -w @boga/rails

build-sixnimmt:
    npm run build -w @boga/sixnimmt

simulate-catan *args:
    npm run simulate -w @boga/catan -- "$@"

simulate-bang *args:
    npm run simulate -w @boga/bang -- "$@"

simulate-love-letter *args:
    npm run simulate -w @boga/love-letter -- "$@"

simulate-rails *args:
    npm run simulate -w @boga/rails -- "$@"

simulate-sixnimmt *args:
    npm run simulate -w @boga/sixnimmt -- "$@"

start-catan:
    npm start -w @boga/catan

start-bang:
    npm start -w @boga/bang

start-love-letter:
    npm start -w @boga/love-letter

start-rails:
    npm start -w @boga/rails

start-sixnimmt:
    npm start -w @boga/sixnimmt

# Build one image with the homepage and every game, and run it on port 80 (BOGA_PORT to change).
deploy-all:
    docker compose up -d --build

# Stop and remove all deployed containers. Volumes (game data) are kept.
down:
    docker compose down --remove-orphans

# Capture documentation screenshots for one or all games.
# Run just local-up first. Example: just screenshots catan or just screenshots.
screenshots *args:
    uv run --with selenium --with pillow python .github/skills/boga-screenshots/scripts/capture_screenshots.py {{args}}

# Docker-free deploy on this machine: one Node process serves the homepage and every game
# on port 8080 (BOGA_LOCAL_PORT to change). Rebuilds only what changed; --force rebuilds all.
local-up *args:
    node scripts/local-deploy.mjs up {{args}}

# Stop the server started by local-up.
local-down:
    node scripts/local-deploy.mjs down
