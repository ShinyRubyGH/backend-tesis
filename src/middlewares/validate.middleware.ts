import { Request, Response, NextFunction } from 'express';
import { ZodTypeAny, ZodError } from 'zod';

export const validateSchema = (schema: ZodTypeAny) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error: any) {
      if (error instanceof ZodError || error?.name === 'ZodError') {
        const issues = (error as any).issues || (error as any).errors || [];
        res.status(400).json({
          error: 'Datos inválidos o incompletos',
          details: issues.map((err: any) => ({
            field: Array.isArray(err.path) ? err.path.join('.') : '',
            message: err.message
          }))
        });
        return;
      }
      next(error);
    }
  };
};
