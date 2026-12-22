Buenas, Soy Jose Armando Arenales Carreño, este es un proyecto que encontre hace unos dias que me parecio interesante y util, como metodo para mejorar el proyecto
hice que el proyecto se actualize un poco los protocolos ya que antes corrian con nodejs 16, y tambien añadi unos extras como zonas de trabajo, y compatibilidad con
un chatbot.
El link a mi propia version: https://github.com/Jaacker1/weektodo
El link a la version original: https://github.com/manuelernestog/weektodo
Aqui abajo se encuentra el readme Original.


# WeekToDo | FOSS Minimalist Weekly Planner
---
![GitHub all releases](https://img.shields.io/github/downloads/zuntek/weektodoweb/total) 
[![vue3](https://img.shields.io/badge/vue-3.x-brightgreen.svg)](https://vuejs.org/)

WeekToDo is a free minimalist weekly planner app focused on privacy. Schedule your tasks and projects with to do lists and a calendar. Available for Windows, Mac, Linux or online.

![Logo](https://weektodo.me/weektodo-preview.webp)

## Features

- Cross platform
- Light/dark mode toggle
- Custom To-do Lists
- Drag and Drop
- Multi-language
- Sub-tasks
- Markdown Support
- Customizable user interface
- Local Storage
- Task Colors
- Task Time
- Recurring Tasks
- Notifications and reminders

## Roadmap

- Touch mode
- Mobile Version
- Sync across devices
- Workspaces
- Themes

## Sponsors

WeekToDo is an GPL-licensed open source project with its ongoing development made possible entirely by users support and sponsors. If you'd like to join them, please consider [ sponsoring WeekToDo's development](https://weektodo.me/sponsor-us/) or [make the donation](https://weektodo.me/support-us/) you can.

<p align="center">
  <h3 align="center">Diamond Sponsors</h3>
</p>

<p align="center">
  <a target="_blank" href="https://password.link">
  <img alt="Password.link - Securely share sensitive information with one-time links. Send and receive passwords and confidential documents." src="https://weektodo.me/img/sponsors/passwordlink/wide.webp" width="350">
  </a>
</p>

<p align="center">
  <h3 align="center">Silver Sponsors</h3>
</p>

<p align="center">
  <a target="_blank" href="https://www.snapclear.app/">
    <img alt="Snapclear - Remove image backgrounds with a single click for free." src="https://weektodo.me/img/sponsors/snapclear/wide.webp" width="150">
  </a>
  <a target="_blank" href="https://chrome.google.com/webstore/detail/easyfiller-automatic-form/oaphggcbnpminjffkjgldfepehcdjndp?hl=es&authuser=0">
    <img alt="Easyfiller - Fill your forms with a single click for free" src="https://weektodo.me/img/sponsors/easyfiller/wide.webp" width="150">
  </a>
</p>

  
## Installation

### Download installer 

[Windows / Linux / macOS](https://github.com/zuntek/weektodoweb/releases/latest
) 

### External Stores

#### Windows 

[Uptodown](https://weektodo.uptodown.com/windows)

#### macOS 

[Macupdate](https://www.macupdate.com/app/mac/63506/weektodo)

#### Linux 

Snapd can be installed from the command line:

```bash
sudo apt update
sudo apt install snapd
```
To install WeekToDo, simply use the following command:
```bash
sudo snap install weektodo
```    

## Build and Run From Source

If you want to understand how WeekToDo works or want to debug an issue, you'll want to get the source, build it, and run it locally.

### Installing Prerequisites

You'll need git, [Node.js](https://nodejs.org/en/) 22.13 or newer (v24 LTS recommended) and [Yarn 1 (classic)](https://classic.yarnpkg.com/). You do not need to install Electron manually: it is a project dev dependency and `yarn install` downloads it automatically.

```bash
git clone https://github.com/Jaacker1/weektodo.git
cd weektodo
yarn install
yarn dev # run the web version at http://localhost:8080
yarn electron:dev # run the native (Electron) version
yarn test # run the test suite
yarn lint # run ESLint
yarn build # build the web version into dist/
```

Additional scripts:

- `yarn preview` — serve the production web build from `dist/`.
- `yarn test:watch` / `yarn test:coverage` — run the tests in watch mode / with coverage.
- `yarn test:e2e` — build the Electron app and run the Playwright smoke tests.
- `yarn electron:build` — package the desktop app into `dist_electron/`.

> Notes:
> - Use Yarn 1.x (classic); the repository's `yarn.lock` is lockfile v1.
> - `yarn electron:dev` needs a graphical session and cannot start while another WeekToDo instance is already running (the app uses a single-instance lock).
> - On Linux, Electron needs the usual desktop libraries (GTK, NSS, etc.) provided by your distribution.

### Docker

To run the development web version with Docker (Compose v2), use:

```bash
docker compose up --build
```

Then open http://localhost:8080. To stop it, run `docker compose down`.

## Contributing

You can support this project in several ways:

### Donate

https://weektodo.me/support-us

### Share

- [Facebook](https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fweektodo.me%2F)
- [Twitter](https://twitter.com/intent/tweet?url=https%3A%2F%2Fweektodo.me%2F&text=)
- [Linkedin](https://www.linkedin.com/shareArticle?mini=true&url=https%3A%2F%2Fweektodo.me%2F&title=)

### Rate the app

- [ProductHunt](https://www.producthunt.com/posts/weektodo)
- [AlternativeTo](https://alternativeto.net/software/weektodo/about/)
- [SassHub](https://www.saashub.com/weektodo-reviews/new)

### Translations

Currently the system is developed in multiple languages, you can send me a correction of any error or you can add your language if it's not available.

You can find the base file with all the used words in english [here](src/assets/languages/en.json/)

To add a new language, fork the repo and create a Pull Request adding a new file alongside `src/assets/languages/en.json`, named according to the [language code](https://gist.github.com/Josantonius/b455e315bc7f790d14b136d61d9ae469).

If this is too difficult, you can download [en.json](src/assets/languages/en.json), translate it and send the file to contact@weektodo.me
 
## Contributing

Weektodo is open-source. Pull requests and contributions are welcome! There are three ways to contribute: grab a [bug report](https://github.com/manuelernestog/issues?q=is%3Aopen+is%3Aissue+label%3Abug) or [feature suggestion](https://github.com/manuelernestog/issues?q=is%3Aissue+is%3Aopen+label%3Afeature) that has been marked `accepted` and dig in.

Read [CONTRIBUTING.md](/CONTRIBUTING.md) for more information.

## Author

- [Manuel Ernesto Garcia](https://manuelernestogr.bio.link/)

## Contributors

- Logo Rebranding by [hallgraph](https://twitter.com/hallgraph)
- [Translators](https://weektodo.me/about/)

<a href="https://github.com/manuelernestog/weektodo/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=manuelernestog/weektodo" />
</a>



Made with [contrib.rocks](https://contrib.rocks).

  
