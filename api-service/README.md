# API Service Documentation

## Overview

The **API Service** is the public-facing entry point for the OceanicLab Creator backend. It is responsible for handling user requests, managing authentication, validating inputs, handling business logic like credit management, and enqueuing background jobs for processing by the `worker-service`.

It is built with Node.js, Express, and TypeScript.

## Core Responsibilities

-   **Authentication**: Verifies user identity using JWTs provided by Supabase.
-   **Request Handling**: Exposes a RESTful API for all frontend interactions.
-   **Business Logic**: Manages user credits, subscriptions, and payments.
-   **Job Enqueuing**: Creates and sends tasks to the `worker-service` for asynchronous processing.

## Project Structure

```
api-service/
├── src/
│   ├── index.ts            # Main server entry point, defines all routes.
│   ├── dependencies.ts     # Handles dependency injection.
│   ├── lib/                # Core libraries and clients for external services.
│   ├── middleware/         # Express middleware for auth, validation, etc.
│   ├── routes/             # Route definitions for different API modules.
│   ├── schemas/            # Zod schemas for request validation.
│   ├── tests/              # Unit and integration tests.
│   └── types/              # TypeScript type definitions.
├── .env.example            # Example environment variables.
├── package.json            # Project dependencies and scripts.
├── requests.http           # Sample HTTP requests for testing the API.
└── tsconfig.json           # TypeScript compiler options.
```

## Environment Variables

The service requires a `.env` file with the variables defined in `.env.example`. Key variables include:

-   `PORT`: The port on which the server will run.
-   `SUPABASE_URL`: The URL of your Supabase project.
-   `SUPABASE_SERVICE_ROLE_KEY`: The service role key for your Supabase project.
-   `STRIPE_API_KEY`: Your Stripe secret key.
-   `MP_ACCESS_TOKEN`: Your Mercado Pago access token.
-   And other variables for connecting to Google Cloud, etc.

## API Endpoints

All endpoints are prefixed with `/api/v1`.

### Health Check

-   `GET /health`: A simple endpoint to confirm the API is running.

### Authentication

-   Most endpoints require an `Authorization: Bearer <SUPABASE_JWT>` header.

### Generation

-   `POST /generation/image`: Creates an image generation job.
-   `POST /generation/video`: Creates a video generation job.
-   `POST /generation/3d`: Creates a 3D model generation job.
-   `POST /generation/avatar-manipulation`: Creates an avatar manipulation job.

### Editing

-   `POST /edit/:editType`: Applies a specified edit to an image.

### Tasks & Media

-   `GET /tasks/:taskId`: Retrieves the status and details of a job.
-   `POST /tasks/:taskId/confirm`: Confirms a completed task to save the results permanently.
-   `GET /media/:taskId`: Retrieves the signed URL for a completed media asset.

### Creations

-   `POST /creations/:taskId/save`: Saves a completed creation to permanent storage.

### Payments & Subscriptions

-   `GET /payment/config`: Retrieves public keys for payment providers.
-   `GET /payment/products`: Fetches available plans and credit packs.
-   `POST /payment/create-preference`: Creates a payment preference for Stripe or Mercado Pago.
-   `GET /payment/status/:sessionId`: Checks the status of a payment session.
-   `GET /payment/subscriptions/me`: Retrieves the current user's subscription.
-   `POST /payment/subscriptions/cancel`: Cancels the current user's subscription.

### Webhooks

-   `POST /webhooks/stripe`: Handles incoming webhooks from Stripe.
-   `POST /webhooks/mercadopago`: Handles incoming webhooks from Mercado Pago.

### Admin

-   All `/admin/*` routes are protected by a secret key.
-   Provides endpoints for managing users, tasks, metrics, etc.

### Utils

-   `POST /utils/describe-image`: Uses Gemini to describe an uploaded image.

## How to Run Locally

1.  Install dependencies: `pnpm install`
2.  Create a `.env` file based on `.env.example`.
3.  Start the development server: `pnpm run dev`