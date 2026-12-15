---
purpose: >-
  The app as it ships: the SPA built and embedded in the server, served on a local port
  against a migrated, empty database. For driving the wizard and the internal pricing
  edition in a browser. A build of a commit, so not for live reload while editing.
description: Builds the SPA and the server and serves them on a local port, with an empty migrated database.
default: true
deps: { lockfiles: [web/package-lock.json], link: [web/node_modules], mode: symlink }
needs:
  postgres: true
  memoryMb: { deps: 1024, build: 3072, serve: 512 }
serve:
  ready: { path: /livez, timeoutSeconds: 120 }
env: { fromPerson: [CARGO_TARGET_DIR, CARGO_HOME, RUSTUP_HOME, RUSTC_WRAPPER, SCCACHE_DIR] }
provides:
  baseUrl: http://127.0.0.1:{port}
  accounts: []
  fixtures: []
---

The server serves the public wizard at `/` and the internal pricing edition under the
`access_path` set in `pricing.ron` at the build's commit (the hosting cost calculator at
`/<access_path>`). Neither needs an account.

The database starts migrated and empty: the wizard creates an application on its first
answer. The ruleset is the one bundled with the commit; polling for a newer one is off.

The server binaries are in `$RIG_DATA_DIR/bin`. Third-party crates are compiled into a
target directory kept in the recipe steps' cache between commits, so only the first build
on a machine compiles them.
