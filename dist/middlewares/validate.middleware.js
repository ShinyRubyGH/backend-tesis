"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateSchema = void 0;
const zod_1 = require("zod");
const validateSchema = (schema) => {
    return async (req, res, next) => {
        try {
            await schema.parseAsync({
                body: req.body,
                query: req.query,
                params: req.params,
            });
            next();
        }
        catch (error) {
            if (error instanceof zod_1.ZodError || error?.name === 'ZodError') {
                const issues = error.issues || error.errors || [];
                res.status(400).json({
                    error: 'Datos inválidos o incompletos',
                    details: issues.map((err) => ({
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
exports.validateSchema = validateSchema;
