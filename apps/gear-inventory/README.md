# Field Kit

Field Kit is a small, frontend-focused inventory and packing-list app for
camping gear and Ren Faire essentials.

## What it does

- Add, edit, categorize, pack, and remove items.
- Filter the list to show everything, items still to pack, or packed gear.
- Save inventory in browser local storage. The app needs no account or backend.
- Surface storage errors and let you clear unreadable saved data before starting over.
- Offer optional packing suggestions through a browser-native on-device AI model.
- Provide deterministic packing suggestions whenever browser AI is unavailable.

## Run locally

From the repository root:

```sh
npm ci --prefix site
node site/node_modules/vite/bin/vite.js apps/gear-inventory --config site/vite.config.ts --host 127.0.0.1
```

If your terminal is already in the `apps/` directory, use:

```powershell
npm ci --prefix ..\site
node ..\site\node_modules\vite\bin\vite.js gear-inventory --config ..\site\vite.config.ts --host 127.0.0.1
```

Open the local URL printed by Vite. Inventory data stays in that browser's local
storage and is not synced between devices.

## Technology

React, TypeScript, Vite, and browser local storage.
