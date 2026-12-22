# Contributing to WeekToDo

Thanks for checking out WeekToDo! We'd love for you to contribute. Whether you're a first-time open source contributor or an experienced developer, there are ways you can help make WeekToDo great!

## Contributing Code

One of the best ways is to grab a [bug report](https://github.com/manuelernestog/weektodo/issues?q=is%3Aopen+is%3Aissue+label%3Abug) or [feature suggestion](https://github.com/manuelernestog/weektodo/issues?q=is%3Aissue+is%3Aopen+label%3Afeature) that has been marked `accepted` and dig in.

Please be wary of working on issues *not* marked as `accepted`. Just because someone has created an issue doesn't mean we'll accept a pull request for it. See [Where to Contribute](#where-to-contribute) below for more information.

### Pull requests

When you create a pull request you waive any patent or copyright claims you might have to the code you're contributing. (For example, you can't submit a PR and then sue WeekToDo for using your code.)

## Filing Issues

If you have a bug to report or a feature to suggest, you may do so on our [issues page](https://github.com/manuelernestog/weektodo/issues). Please carefully follow all instructions in the template for the given type of issue you're reporting.

We also ask that you search for existing issues, *including closed ones!* We're in the process of migrating. If someone has already reported a bug or
requested the feature you have in mind,  **vote for it** at the top.

For bugs, please verify that you're running the latest version of WeekToDo. If you file an issue without providing detail, we may close it without comment.

# Build and Run From Source

If you want to understand how WeekToDo works or want to debug an issue, you'll want to get the source, build it, and run it locally.

## Installing Prerequisites

You'll need git, [Node.js](https://nodejs.org/en/) 22.13 or newer (v24 LTS recommended) and [Yarn 1 (classic)](https://classic.yarnpkg.com/). You do not need to install Electron manually: it is a project dev dependency and `yarn install` downloads it automatically.

```bash
git clone https://github.com/Jaacker1/weektodo.git
cd weektodo
yarn install
yarn dev # run the web version at http://localhost:8080
yarn electron:dev # run the native (Electron) version
yarn test # run the test suite
yarn test:watch # run tests in watch mode
yarn test:coverage # run tests with coverage
yarn lint # run ESLint
yarn build # build the web version into dist/
yarn preview # serve the production web build from dist/
yarn test:e2e # build the Electron app and run the Playwright smoke tests
yarn electron:build # package the desktop app into dist_electron/
```

> `yarn electron:dev` needs a graphical session and cannot start while another WeekToDo instance is already running (the app uses a single-instance lock).

### Docker

To run the development web version with Docker (Compose v2), use `docker compose up --build` and open http://localhost:8080. To stop it, run `docker compose down`.

### Schema changes and migrations

Configuration lives in `localStorage` and is upgraded by `src/migrations/migrations.js`.
On startup, `src/App.vue` compares `src/version.json` with the stored `config.version` and
calls `migrations.migrate()` when they differ.

When you add, remove, or rename a config key:

1. Update the defaults in `src/repositories/configRepository.js`.
2. Add a migration function in `src/migrations/migrations.js` that detects the old state
   (for example, with a key-presence check or range check), fills in defaults, and persists
   the config through `configRepository.update(config)`. Never throw or `return` early from a
   migration: every migration function runs on every upgrade.
3. Call the new function from `migrate()`.
4. Bump `src/version.json` (and `package.json` `version`) so existing installs run the migration.

Migrations must be idempotent and safe to run on any older version. For IndexedDB schema
changes, bump `DB_VERSION` in `src/repositories/dbRepository.js` and handle the new stores or
data transformations inside `request.onupgradeneeded`.

# Where to Contribute

Check out our [issues page](https://github.com/manuelernestog/weektodo/issues) for all potential areas for contributions. Note that just because a topic exists does not mean we will accept a contribution to the app. There are several reasons we may not accepts a pull requests, like:

- **Maintainability** - We're _extremely_ wary of adding options and preferences for niche behaviors. Our general rule is that the code complexity of adding a preference isn't worth it unless the user base is fairly evenly divided about the desired behavior.

- **User experience** - We want to deliver a lightweight and smooth app, so UX and performance matter a lot. Please try to keep the design lines that are used in the application.

In short, if the issue you want to work on is not labelled with `accepted`, you can start a conversation about whether an external contribution will be considered.

# Code of Conduct

In order to keep the conversation clear and transparent, please limit discussion to English and keep things on topic with the issue. Be considerate to others and try to be courteous and professional at all times.

Please note that this project is released with a Contributor Code of Conduct. By participating in this project you agree to abide by its terms.

[![Contributor Covenant](https://img.shields.io/badge/Contributor%20Covenant-v2.0%20adopted-ff69b4.svg)](code_of_conduct.md)
