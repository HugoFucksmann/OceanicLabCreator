# Shared Package Documentation

## Overview

The **Shared** package is a central repository for code that is shared across multiple services in the OceanicLab Creator backend monorepo (e.g., `api-service`, `worker-service`). Its purpose is to reduce code duplication, ensure consistency, and simplify dependency management.

## Core Contents

### `config/`

-   **`costs.ts`**: Defines the credit costs for various AI models and tasks.
-   **`index.ts`**: Exports environment variables and other configuration settings.

### `lib/`

-   **`supabaseClient.ts`**: Configures and exports a singleton Supabase client.
-   **`cloudTasksClient.ts`**: Configures and exports a client for Google Cloud Tasks.
-   **`gcsClient.ts`**: Provides utility functions for interacting with Google Cloud Storage (e.g., uploading files, generating signed URLs).
-   **`logger.ts`**: A standardized logger for consistent logging across all services.

### `models/`

-   **`task.model.ts`**: Defines the data model and types related to the `Task` entity.

### `types/`

-   Contains shared TypeScript interfaces and type definitions used across the backend.

### `constants.ts`

-   A collection of shared constants, such as supported file types, error codes, and application-wide settings.

## How to Use

This package is intended to be imported by other services within the monorepo. When adding new code, consider if it will be needed by more than one service. If so, it's a good candidate for inclusion in the `shared` package.

Example import:

```typescript
import { Logger, getSupabaseClient, Task } from '@oceaniclab/shared';
```
