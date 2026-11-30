# Adding an App or Site: Sequence

This sequence shows how a contributor adds an app or site and how the Vault catalogs, tests, builds, and deploys it.

## Sequence diagram

```mermaid
sequenceDiagram
    actor Contributor
    participant Apps as apps/{id}/
    participant README as App README
    participant Registry as apps.registry.ts
    participant Workflow as deploy.yml
    participant Tests as Vitest
    participant Build as Vite build
    participant Pages as GitHub Pages
    participant Visitor

    Contributor->>Apps: Create app folder
    Contributor->>README: Write app documentation
    Contributor->>Registry: Add VaultApp entry
    Contributor->>Registry: Set status, metadata, and launch settings

    alt Live URL
        Contributor->>Apps: Deploy static implementation
        Contributor->>Registry: Set liveUrl
    else Local run commands
        Contributor->>Registry: Set localRun commands
    else Not launchable yet
        Contributor->>Registry: Leave liveUrl and localRun unset
    end

    opt Static app on GitHub Pages
        Contributor->>Workflow: Add app assets to artifact copy step
        Workflow->>Build: Copy assets into site/dist/{id}/
    end

    Contributor->>Tests: Add registry, detail, and docs tests
    Contributor->>Tests: Run npm test
    Tests-->>Contributor: Report test results

    Contributor->>Build: Run npm run build
    alt Checks fail
        Build-->>Contributor: Report build or coverage failure
        Contributor->>Registry: Fix implementation or metadata
    else Checks pass
        Contributor->>Workflow: Push changes to main
        Workflow->>Tests: Run npm run test:coverage
        Workflow->>Build: Build site
        Build-->>Workflow: Produce site/dist
        Workflow->>Pages: Upload and deploy artifact
        Pages-->>Visitor: Publish The Vault and app assets
    end
```

## Interaction guide

- The **contributor** creates the app folder and README.
- `apps.registry.ts` is the source of catalog names, descriptions, statuses, launch links, and local-run commands.
- **Vitest** verifies registry-driven routes and focused page behavior.
- **Vite** builds the catalog and bundles app READMEs at build time.
- `deploy.yml` verifies asset paths, runs coverage, copies static app assets, and creates the GitHub Pages artifact.
- **GitHub Pages** serves the Vault and separately deployed static app assets.
- The **visitor** browses the catalog and launches live apps or copies local-run commands.

The Vault UI never executes a separate app implementation or shell command.
