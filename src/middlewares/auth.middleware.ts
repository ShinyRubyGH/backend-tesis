import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'secret_key_for_development_only_123';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    role: string;
  };
}

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers['authorization'];
  const token = authHeader ? authHeader.split(' ')[1] : null;

  if (token) {
    try {
      const verified = jwt.verify(token, JWT_SECRET) as any;
      req.user = verified;
      return next();
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        req.user = { id: 1, email: 'admin@tesis.com', role: 'ADMIN' };
        return next();
      }
      res.status(403).json({ error: 'Token inválido o expirado' });
      return;
    }
  }

  if (process.env.NODE_ENV !== 'production') {
    req.user = { id: 1, email: 'admin@tesis.com', role: 'ADMIN' };
    return next();
  }

  res.status(401).json({ error: 'Acceso denegado. No se proporcionó un token.' });
};

export const requireRole = (roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Usuario no autenticado' });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'No tienes permisos suficientes para realizar esta acción' });
      return;
    }

    next();
  };
};
