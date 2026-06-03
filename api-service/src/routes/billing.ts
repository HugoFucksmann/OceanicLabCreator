import { Router, Request, Response, NextFunction } from 'express';
import { SupabaseClientType, ApiError, ErrorCodes } from '@oceaniclab/shared';

const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) => 
    (req: Request, res: Response, next: NextFunction) => {
        return Promise.resolve(fn(req, res, next)).catch(next);
};

export default (supabase: SupabaseClientType): Router => {
  const router = Router();

  /**
   * GET /billing/subscription
   * Obtiene la suscripción activa del usuario actual.
   */
  router.get(
    '/subscription',
    asyncHandler(async (req: Request, res: Response) => {
      const userId = req.user.id;

      const { data, error } = await supabase
        .from('subscriptions')
        .select(`
          *,
          plan:plans(*)
        `)
        .eq('user_id', userId)
        .eq('status', 'active')
        .is('deleted_at', null)
        .single();

      if (error) {
        // Si no tiene suscripción, devolver 404
        if (error.code === 'PGRST116') {
          return res.status(404).json({ 
            error: 'No active subscription found',
            code: 'NO_SUBSCRIPTION' 
          });
        }
        throw new ApiError(
          500,
          ErrorCodes.DATABASE_ERROR,
          'Failed to fetch subscription',
          { error }
        );
      }

      res.status(200).json(data);
    })
  );

  /**
   * GET /billing/transactions
   * Obtiene el historial de transacciones de créditos del usuario.
   */
  router.get(
    '/transactions',
    asyncHandler(async (req: Request, res: Response) => {
      const userId = req.user.id;
      const page = parseInt(req.query.page as string) || 1;
      const limit = Math.min(parseInt(req.query.limit as string) || 10, 50); // Max 50

      const from = (page - 1) * limit;
      const to = from + limit - 1;

      const { data, error, count } = await supabase
        .from('credit_ledger')
        .select('*', { count: 'exact' })
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .range(from, to);

      if (error) {
        throw new ApiError(
          500,
          ErrorCodes.DATABASE_ERROR,
          'Failed to fetch transactions',
          { error }
        );
      }

      res.status(200).json({
        data,
        pagination: {
          page,
          limit,
          total: count || 0,
          totalPages: Math.ceil((count || 0) / limit),
        },
      });
    })
  );

  /**
   * POST /billing/subscription/cancel
   * Cancela la suscripción activa del usuario (soft delete).
   */
  router.post(
    '/subscription/cancel',
    asyncHandler(async (req: Request, res: Response) => {
      const userId = req.user.id;

      // Primero verificar que tenga una suscripción activa
      const { data: existingSub, error: fetchError } = await supabase
        .from('subscriptions')
        .select('id, provider_subscription_id, provider')
        .eq('user_id', userId)
        .eq('status', 'active')
        .is('deleted_at', null)
        .single();

      if (fetchError || !existingSub) {
        throw new ApiError(
          404,
          ErrorCodes.NOT_FOUND,
          'No active subscription found to cancel'
        );
      }

      // Soft delete: marcar como cancelada
      const { error: updateError } = await supabase
        .from('subscriptions')
        .update({
          status: 'cancelled',
          deleted_at: new Date().toISOString(),
        })
        .eq('id', existingSub.id);

      if (updateError) {
        throw new ApiError(
          500,
          ErrorCodes.DATABASE_ERROR,
          'Failed to cancel subscription',
          { error: updateError }
        );
      }

      // TODO: Aquí se debería llamar al provider (MercadoPago/Paddle) 
      // para cancelar la suscripción en su sistema también.
      // Por ahora solo cancelamos en nuestra DB.

      res.status(200).json({
        success: true,
        message: 'Subscription cancelled successfully',
      });
    })
  );

  return router;
};
