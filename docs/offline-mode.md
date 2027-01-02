# Offline Mode

The application is a static Progressive Web App. It does not require a backend
server for the core workflow.

## What Works Offline

After the first successful online load, the following features continue to work
without internet access:

- load the built-in demo household survey dictionary;
- paste a CSV dictionary;
- upload a local CSV, XLSX, DDI XML, Stata DTA, or SPSS SAV metadata file;
- review and correct variable types and roles;
- review recommended and blocked cleaning rules;
- generate a Cleaning Plan;
- preview SPSS v18, Stata v14, R, and Python syntax;
- download Cleaning Plan JSON, scripts, and the summary report.

## First Load Requirement

The browser needs one successful online load to install the service worker and
cache the app shell. After that, the service worker can serve the cached app
shell during offline reloads.

## Installation

In a supported browser:

1. Open the app while online.
2. Use the browser install action, often shown in the address bar or browser
   menu.
3. Reopen the installed app later, including when offline.

Browser install prompts vary. Some browsers show an install icon in the address
bar; others expose installation through a menu.

## What Is Cached

The production service worker caches the built app shell and static assets
emitted by Vite, including HTML, JavaScript, CSS, icons, manifest files, and
other bundled assets needed to reopen the app.

## What Is Not Cached

The service worker is not designed to cache user-uploaded dictionaries,
generated Cleaning Plans, generated scripts, or summary reports as network
responses. Downloads are created locally in the browser from the current
in-memory workflow.

## User Data Handling

Uploaded dictionaries, package files, and generated outputs stay in the
browser. The app does not upload user dictionaries, SPSS/Stata files, Cleaning
Plans, generated scripts, or summary reports to a server. The project has no
backend, authentication, telemetry, analytics, cloud storage, or remote logging.

## Offline Indicator Limitations

The app shows an Online/Offline indicator based on the browser's online status
events. Browser offline status can be imperfect. For example, stopping a local
preview server may prove that the cached app shell reloads, while the browser
still reports the device as online.

## Updates

The app checks for a new version when it is opened. When it finds one, it downloads it whole and
then **waits**. A message says that a new version is ready, with **Update now** and **Later**. The
app never reloads by itself, in any tab.

- **Update now** first writes the autosave copy, then switches version and reloads that tab, which
  offers to restore the work. If autosave does not hold everything and a file does not either, the
  app says so and offers to save the project file first.
- **Later** keeps the old version. The message returns when the page is next loaded.
- Other open tabs are not reloaded. They are told that the app was updated, keep working (they have
  loaded every file they use) and offer **Reload now**.

### Coming from version 0.9.0

Version 0.9.0 installed a worker that updated by itself. The first version with this change does
not: its worker waits. A tab of 0.9.0 is not reloaded and shows no message, because its code has
none. It keeps 0.9.0 until **every** tab and window of the app is closed; the next opening uses the
new version. Reloading one tab is not enough. The build identifier at the foot of the page says
which version is shown. 0.9.0 keeps no copy of work, so work in such a tab must be downloaded
before it is closed. This was tested with a build that registers its worker as 0.9.0 does, not with
the published 0.9.0.

## Work Stored In The Browser

See [Autosave and recovery](project-file.md#autosave-and-recovery) for what is stored, where, for
how long and how to delete it.

## Offline Tests

`npm run test:offline` visits the production build once, then closes the page, stops the server and
cuts the network. It checks that the app opens again, that every built file is held, and that
import (CSV demo, XLSX, SAV), rules, syntax and downloads work in English and French. A control with
the service worker blocked fails to open. Two update tests publish a second build: one checks that
it waits in two tabs, can be postponed or accepted, and replaces the first whole; the other that a
tab of an auto-updating build is not reloaded. They run in Chromium only.

## Optional Online Updates

The current release includes only a safe placeholder for future optional
template or rule-pack updates. It does not fetch remote packs, use the GitHub
API, send telemetry, or upload user data. When offline, the app reports that
optional updates are unavailable while core local features continue to work.

## Network Restrictions

The app sends nothing and asks for nothing outside its own origin. Production
builds carry a Content Security Policy in a `meta` tag, because GitHub Pages
sets no headers. It allows scripts, styles, images, fonts, connections, the
manifest and the service worker from the app's own origin only, and no objects,
no `<base>` address and no form submission. The development server has no
policy.

A policy in a `meta` tag cannot:

- stop the page being shown in a frame (`frame-ancestors` is ignored there);
- restrict navigation, such as a link or a script that opens another address;
- report violations to a server (`report-uri`), which this app would not use;
- `sandbox` the page;
- restrict the service worker, which takes its policy from the response headers
  of its own script file. The worker only caches the app's own files.

`npm run test:production` builds the app, serves it at `/` and under a sub-path,
runs the workflow in English and French and fails on any request or WebSocket to
another origin. It also checks that the policy blocks a request, an image, a
script, a beacon and a WebSocket to another origin, and that the built files
name no address the app loads. The browser does not report WebSockets opened by
a service worker; the built worker opens none.

## Static Hosting Notes

The production build is emitted to `dist/`. The default Vite base path is
relative (`./`) for static hosting and GitHub Pages subpaths. If a deployment
workflow needs an explicit GitHub Pages base path, set `VITE_BASE_PATH` before
building:

```powershell
$env:VITE_BASE_PATH='/DATA_CLEANING_SYNTAX_APP/'
npm run build
```

## Limitations

- SPSS `.sav` and Stata `.dta` package files may contain confidential
  microdata; use exported metadata dictionaries when confidentiality rules
  prohibit opening full data files.
- SPSS/Stata direct metadata import is conservative and may return a CSV/Excel
  dictionary fallback warning for unsupported structures.
- No AI-assisted codebook interpretation.
- No backend, authentication, cloud storage, telemetry, or analytics.
- No execution of generated SPSS, Stata, R, or Python scripts.
- Browser support for install prompts and offline indicators varies by
  platform.
