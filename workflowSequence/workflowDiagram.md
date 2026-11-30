# Adding an App or Site to the Vault

This workflow describes the steps for adding a new catalog entry and choosing how it can be launched.

## Workflow graph

```mermaid
flowchart TD
    A[Choose app or site id] --> B[Create apps/id/ folder]
    B --> C[Write apps/id/README.md]
    C --> D[Add implementation or static assets]
    D --> E[Register entry in site/src/apps.registry.ts]

    E --> F{Will it have a live URL?}

    F -- Yes --> G[Deploy static app separately]
    G --> H[Set liveUrl to deployed HTTPS URL]

    F -- No --> I{Can it run locally?}
    I -- Yes --> J[Set localRun commands]
    I -- No --> K[Leave liveUrl and localRun empty]

    H --> L[Update .github/workflows/deploy.yml]
    J --> L
    K --> L

    L --> M{Static app under GitHub Pages?}
    M -- Yes --> N[Copy app assets into site/dist/app-id]
    M -- No --> O[Keep deployment separate]

    N --> P[Add tests for registry, details, and docs]
    O --> P
    P --> Q[Run npm test and npm run build]
    Q --> R{Checks pass?}
    R -- No --> E
    R -- Yes --> S[Push to main]
    S --> T[GitHub Actions builds and deploys The Vault]
```

## Step guide

1. Choose a unique, URL-safe app ID.
2. Create `apps/<id>/` and add `README.md` for its documentation.
3. Add the app implementation or static assets inside the app folder.
4. Register the app in `site/src/apps.registry.ts`.
5. Set `status` to `planned`, `in-progress`, or `live`.
6. Set `liveUrl` for a deployed app, or `localRun` for commands a visitor can run locally.
7. Update `.github/workflows/deploy.yml` when static app assets must be included in the Pages artifact.
8. Add detail-page and documentation tests.
9. Run tests and coverage from `site/`.
10. Push to `main` to trigger deployment.

## Launch choices

- **Live:** Set `liveUrl`. The Vault opens it in a new tab.
- **Local:** Set `localRun`. The Vault displays and copies commands but does not execute them.
- **Unavailable:** Leave both unset. The Vault shows “No launch available.”
