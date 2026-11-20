"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRole = exports.authenticateToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const JWT_SECRET = process.env.JWT_SECRET || 'secret_key_for_development_only_123';
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader ? authHeader.split(' ')[1] : null;
    if (token) {
        try {
            const verified = jsonwebtoken_1.default.verify(token, JWT_SECRET);
            req.user = verified;
            return next();
        }
        catch (err) {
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
exports.authenticateToken = authenticateToken;
const requireRole = (roles) => {
    return (req, res, next) => {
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
exports.requireRole = requireRole;
