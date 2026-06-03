import { Request, Response, NextFunction } from "express";
import {
  createTask,
  Logger,
  TaskStatus,
  SupabaseClientType,
  ApiError,
  ErrorCodes,
} from "@oceaniclab/shared";

/**
 * A generic handler for the entire task creation lifecycle.
 * It handles file processing (Base64), database insertion, and task queuing.
 */
export const handleTaskCreation = async (
  req: Request,
  res: Response,
  next: NextFunction,
  taskType: string,
  supabase: SupabaseClientType
) => {
  Logger.info(
    `[TaskCreation] Received request for taskType: ${taskType}. Inspecting body:`,
    req.body
  );
  const userId = req.user.id;

  try {
    // ETAPA 1 y 2: Verificaciones previas en paralelo
    Logger.info(
      `[TaskCreation] Performing pre-flight checks for user ${userId}`
    );

    const calculatedCost = req.body.cost ?? 0; // Get cost from request or default to 0

    const dbPromises = [
      supabase
        .from("tasks")
        .select("id", { count: "exact", head: true })
        .in("status", ["PENDING", "PROCESSING"]), // 1. System Overload Check
      supabase
        .from("tasks")
        .select("id", { count: "exact", head: true })
        .eq("status", "PENDING"), // 4. Queue Position Check
      supabase
        .from("profiles")
        .select("purchased_credits, subscription_credits")
        .eq("id", userId)
        .single(), // 5. User Credits Check
    ];

    // Conditional pre-flight check for Stability AI balance, based on model provider
    const modelProvider = req.body.model?.provider;

    const [dbResults] = await Promise.all([Promise.all(dbPromises)]);

    const [
      { count: totalActiveTasks, error: totalCountError },
      { count: pendingTasksCount, error: queueCountError },
      { data: profile, error: profileError },
    ] = dbResults;

    // --- Procesar resultados de las verificaciones ---

    if (totalCountError)
      throw new ApiError(
        500,
        ErrorCodes.DATABASE_ERROR,
        "Failed to count total active tasks.",
        { ...totalCountError }
      );

    // Handle Profile Error
    let userProfile = profile;
    if (profileError) {
      // Check if it's a "Row not found" error (PGRST116)
      if (profileError.code === 'PGRST116') {
        Logger.warn(`[TaskCreation] Profile not found for user ${userId}. Proceeding with default (0 credits).`);
        userProfile = { purchased_credits: 0, subscription_credits: 0 };
      } else {
        // Log the full error for debugging
        Logger.error(`[TaskCreation] Failed to fetch profile for user ${userId}:`, profileError);
        throw new ApiError(
          500,
          ErrorCodes.DATABASE_ERROR,
          "Failed to fetch user profile.",
          { ...profileError }
        );
      }
    }

    if (queueCountError)
      Logger.error("Error counting pending tasks:", queueCountError);



    if (totalActiveTasks && totalActiveTasks > 100) {
      Logger.warn(
        `[TaskCreation] System overloaded. Total active tasks: ${totalActiveTasks}`
      );
      return next(
        new ApiError(
          429,
          ErrorCodes.SYSTEM_OVERLOADED,
          "El sistema está temporalmente sobrecargado. Por favor, inténtalo de nuevo en unos minutos."
        )
      );
    }

    const queuePosition = (pendingTasksCount ?? 0) + 1;

    // Allow client-generated ID for optimistic UI consistency
    const providedId = req.body.id;
    const taskData = { ...req.body, initial_queue_position: queuePosition };
    // Remove ID from task_data to avoid duplication/confusion inside the JSONB
    delete taskData.id;

    Logger.info(`[TaskCreation] Final taskData to be enqueued for task:`, taskData);

    // 4. Create task record in our database
    const insertPayload: any = {
        user_id: userId,
        status: TaskStatus.Pending,
        task_type: taskType,
        task_data: taskData,
        cost: calculatedCost,
    };

    if (providedId) {
        insertPayload.id = providedId;
        Logger.info(`[TaskCreation] Using client-provided ID: ${providedId}`);
    }

    const { data: task, error: dbError } = await supabase
      .from("tasks")
      .insert(insertPayload)
      .select("id")
      .single();

    if (dbError || !task) {
      return next(
        new ApiError(
          500,
          ErrorCodes.DATABASE_ERROR,
          "Failed to create task record in database.",
          { ...dbError }
        )
      );
    }

    // 5. Debit credits (Atomic Operation)
    if (calculatedCost > 0) {
        // Pre-check balance locally to avoid unnecessary DB calls if obviously insufficient
        const userProfile = profile as { purchased_credits: number; subscription_credits: number };
        const totalCredits = (userProfile?.purchased_credits ?? 0) + (userProfile?.subscription_credits ?? 0);
        
        if (totalCredits < calculatedCost) {
             // Mark task as failed immediately
             await supabase.from('tasks').update({ status: TaskStatus.Failed, error_message: 'Insufficient credits.' }).eq('id', task.id);
             return next(new ApiError(402, ErrorCodes.INSUFFICIENT_CREDITS, 'Not enough credits to perform this action.'));
        }

        const { error: debitError } = await supabase.rpc('atomic_debit', { 
            p_user_id: userId, 
            p_cost: calculatedCost,
            p_task_id: task.id 
        });

        if (debitError) {
            Logger.error(`[TaskCreation] Atomic debit failed for user ${userId}`, debitError);
            // Mark task as failed immediately
            await supabase.from('tasks').update({ status: TaskStatus.Failed, error_message: 'Failed to process payment.' }).eq('id', task.id);
            return next(new ApiError(500, ErrorCodes.DATABASE_ERROR, 'Failed to debit credits.'));
        }
        
        Logger.info(`[TaskCreation] Successfully debited ${calculatedCost} credits from user ${userId} for task ${task.id}`);
    }

    // 6. Enqueue task for the worker
    await createTask(task.id, taskType, userId, taskData);

    // 6. Respond to the client with task info (as per Plan v3.0)
    // ✅ FIX: Return full task object for frontend synchronization
    res.status(202).json({
      id: task.id, // ✅ Frontend expects 'id' field
      taskId: task.id, // Keep for backwards compatibility
      status: TaskStatus.Pending,
      cost: calculatedCost,
      results: null,
      hasQueue: queuePosition > 1,
      queuePosition: queuePosition,
    });
  } catch (error) {
    const errorMessage = `Task creation failed for ${taskType} for user ${userId}.`;
    if (error instanceof Error) {
      Logger.error(errorMessage, error);
    } else {
      Logger.error(errorMessage, new Error(JSON.stringify(error)));
    }

    if (error instanceof ApiError) {
      return next(error);
    }

    next(
      new ApiError(
        500,
        ErrorCodes.TASK_ENQUEUE_FAILED,
        "Failed to create the task."
      )
    );
  }
};
