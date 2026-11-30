# Using The Vault

The Vault is a directory for browsing independent projects. From the main page, a visitor can explore each project, read its documentation, open a live app, or copy commands for running a project locally.

## Visitor flowchart

```mermaid
flowchart TD
    A[Visit The Vault] --> B[Browse the project collection]
    B --> C[Choose a project]
    C --> D[View its description and status]
    D --> E{What would you like to do?}
    E -- Learn more --> F[Read the project's documentation]
    E -- Try it --> G{Is it available to launch?}
    G -- Live app --> H[Open the app in a new tab]
    G -- Run locally --> I[Copy the setup commands]
    I --> J[Run the commands on your computer]
    G -- Not available yet --> K[Come back when the project is ready]
```

## What each option means

- **Browse:** The overview page shows the available projects and their current status.
- **Explore:** A project page provides a description, technology details, and documentation links.
- **Read:** Project documentation opens inside The Vault.
- **Launch:** A live project opens in a separate browser tab.
- **Run locally:** The Vault displays commands for you to copy. It does not execute them on your computer.
- **Not available yet:** The project may be planned or in progress and may not have a working launch yet.
