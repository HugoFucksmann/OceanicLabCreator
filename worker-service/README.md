# Worker Service Documentation

## Overview

The **Worker Service** is a private background processing service for the OceanicLab Creator backend. Its sole responsibility is to process long-running, resource-intensive jobs that are enqueued by the `api-service`. It is designed to be invoked by the `api-service` through a direct HTTP request.

It is built with Node.js, Express, and TypeScript.

## Core Responsibilities

-   **Job Consumption**: Listens for incoming HTTP POST requests from the `api-service`.
-   **Job Processing**: Executes the logic for a given job (e.g., calling a third-party AI API for image generation).
-   **State Management**: Updates the status of jobs in the Supabase database (e.g., from `pending` to `processing`, and finally to `completed` or `failed`).
-   **Result Storage**: Uploads the results of a job (like a generated image) to a temporary Google Cloud Storage bucket.

## Project Structure

```
worker-service/
├── src/
│   ├── index.ts          # Main server entry point, handles incoming tasks.
│   ├── taskRouter.ts     # Routes tasks to the appropriate handler.
│   ├── dependencies.ts   # Handles dependency injection.
│   ├── lib/              # Clients for external services (Stability, Pollo, GCS).
│   ├── tasks/            # Logic for each type of task.
│   └── tests/            # Unit and integration tests.
├── .env.example          # Example environment variables.
├── package.json          # Project dependencies and scripts.
└── tsconfig.json         # TypeScript compiler options.
```

## Environment Variables

The service requires a `.env` file with the variables defined in `.env.example`. Key variables include:

-   `WORKER_PORT`: The port on which the server will run.
-   `SUPABASE_URL`: The URL of your Supabase project.
-   `SUPABASE_SERVICE_ROLE_KEY`: The service role key for your Supabase project.
-   `STABILITY_API_KEY`: Your Stability AI API key.
-   `POLLO_API_KEY`: Your Pollo AI API key.
-   And other variables for connecting to Google Cloud.

## Workflow

1.  **Invocation**: The `api-service` sends an HTTP POST request to the worker's public URL. The request body contains the `taskId`, `taskType`, `payload`, and `userId`.
2.  **Acknowledgement**: The worker immediately acknowledges receipt of the task with an HTTP `200 OK` to the `api-service`.
3.  **Processing**:
    -   The worker processes the task in the background.
    -   It updates the job's status to `processing` in the `tasks` table in Supabase.
    -   It calls the appropriate external AI service (e.g., Stability AI, Pollo AI).
    -   For asynchronous jobs, it may create system tasks to poll for results.
4.  **Completion/Failure**:
    -   After the task is complete, the generated asset is uploaded to a temporary Google Cloud Storage bucket.
    -   The job's status in Supabase is updated to `completed`, and the path to the asset in GCS is stored.
    -   If any step fails, the status is updated to `failed`, and error details are logged.

## How to Run Locally

1.  Install dependencies: `pnpm install`
2.  Create a `.env` file based on `.env.example`.
3.  Start the development server: `pnpm run dev`
4.  **Expose to the internet**: If you need to test webhooks from external services like Pollo AI, you must expose your local server to the internet. Use a tool like [ngrok](https://ngrok.com/) for this.