import { configureEnvironment } from '@oceaniclab/shared';

// Load environment variables from the shared configuration
configureEnvironment('worker');

import express, { Request, Response } from "express";
import { createTaskRouter } from "./taskRouter";
import {
  Logger,
  TaskType,
  TaskData,
} from "@oceaniclab/shared";
import { createDependencies } from "./dependencies";

// This type is now for the parsed payload, not the direct request body
type TaskPayload = {
  taskId: string;
  taskType: TaskType;
  payload: TaskData;
  userId: string;
};

const app = express();
const PORT = process.env.WORKER_PORT || process.env.PORT || 8081;

// --- DEBUG LOGGING ---
Logger.info("--- Worker Service Starting ---");
Logger.info(`Attempting to listen on PORT: ${PORT}`);
Logger.info("-----------------------------");
// --- END DEBUG LOGGING ---

// Use express.raw() to robustly handle webhooks from Cloud Tasks.
// This captures the request body as a buffer, regardless of Content-Type.
app.use(express.raw({ type: "*/*", limit: "50mb" }));

let taskRouter: ReturnType<typeof createTaskRouter>;

// The main endpoint for receiving tasks from Cloud Tasks.
// Changed to '/' to match your WORKER_URL and ngrok logs.
app.post("/", (req: Request, res: Response) => {
  // With the new startup logic, if the server is running, costs are loaded.
  // The check `areTaskCostsLoaded()` is no longer necessary here.
  try {
    // The body from Cloud Tasks is a Buffer, so we convert it to a string and parse it.
    const bodyString = req.body.toString();
    const { taskId, taskType, payload, userId }: TaskPayload =
      JSON.parse(bodyString);

    Logger.info(`Received new task ${taskId} of type ${taskType}`, { userId });

    // Acknowledge receipt immediately to prevent Cloud Tasks from retrying.
    // A 200 response is fine and can be more descriptive than 204.
    res.status(200).send(`Task ${taskId} accepted.`);

    // Process the task in the background (fire and forget).
    taskRouter({ taskId, taskType, payload, userId }).catch((err) => {
      Logger.error(`Unhandled error processing task ${taskId}:`, err);
      // The taskRouter itself is responsible for marking the task as failed in the DB.
      // This catch is a final safety net.
    });
  } catch (error) {
    Logger.error(
      "Failed to parse or start processing incoming task request:",
      new Error(
        `Error: ${error instanceof Error ? error.message : "Unknown parsing error"
        }, Body: ${req.body.toString()}`
      )
    );
    // Respond with an error so Cloud Tasks knows to retry the task.
    res.status(500).send("Bad Request: Could not parse task payload.");
  }
});

// Health check endpoint
app.get("/health", (_req: Request, res: Response) => {
  // If this endpoint is reachable, the service is considered healthy.
  res.status(200).json({ status: "ok" });
});

const startServer = async () => {
  try {
    const dependencies = createDependencies();
    taskRouter = createTaskRouter(dependencies.supabase);

    app.listen(PORT, () => {
      Logger.info(`Worker Service listening on port ${PORT}`);
    });
  } catch (error: unknown) {
    const err = error instanceof Error ? error : new Error(String(error));
    // The error message from initializeTaskCosts will be logged here.
    Logger.error("Failed to start worker service:", err);
    process.exit(1); // Exit the process if initialization fails.
  }
};

startServer();