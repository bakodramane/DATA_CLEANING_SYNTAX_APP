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

The app checks for a new version when it is opened. When it finds one, it
downloads it whole and then replaces the old one, so a page never mixes the two.

**An open tab reloads by itself when a new version takes over, and work that has
not been saved or downloaded is lost.** This includes a tab left open while the
app is opened in another tab. The app does not yet save work in the browser. Save
the project file and download your outputs before leaving a session.

Occasionally the new version takes over without a reload; the tab then shows the
old version until it is next loaded. The build identifier at the foot of the page
says which version is shown.

## Offline Tests

`npm run test:offline` visits the production build once, then closes the page,
stops the server and cuts the network. It checks that the app opens again, that
every built file is held, and that import (CSV demo, XLSX, SAV), rules, syntax
and downloads work in English and French. A control with the service worker
blocked fails to open. A last test publishes a second build and checks that it
replaces the first. They run in Chromium only.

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
