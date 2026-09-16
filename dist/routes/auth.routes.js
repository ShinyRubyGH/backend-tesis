"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = require("../controllers/auth.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const validate_middleware_1 = require("../middlewares/validate.middleware");
const zod_1 = require("zod");
const router = (0, express_1.Router)();
const controller = new auth_controller_1.AuthController();
const registerSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email('Debe ser un email válido'),
        password: zod_1.z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
        role: zod_1.z.enum(['ADMIN', 'OPERATOR', 'KIOSK_TV']).optional()
    })
});
const loginSchema = zod_1.z.object({
    body: zod_1.z.object({
        email: zod_1.z.string().email('Debe ser un email válido'),
        password: zod_1.z.string().min(1, 'La contraseña es obligatoria')
    })
});
/**
 * @swagger
 * tags:
 *   name: Autenticación
 *   description: Gestión de usuarios y acceso
 */
/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: (SOLO ADMIN) Registra un nuevo usuario en el sistema
 *     tags: [Autenticación]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [ADMIN, OPERATOR, KIOSK_TV]
 *     responses:
 *       201:
 *         description: Usuario creado exitosamente
 *       401:
 *         description: No autorizado
 *       403:
 *         description: Prohibido (No eres Admin)
 */
router.post('/register', auth_middleware_1.authenticateToken, (0, auth_middleware_1.requireRole)(['ADMIN']), (0, validate_middleware_1.validateSchema)(registerSchema), controller.register.bind(controller));
/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Inicia sesión y obtiene un JWT
 *     tags: [Autenticación]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login exitoso con token devuelto
 */
router.post('/login', (0, validate_middleware_1.validateSchema)(loginSchema), controller.login.bind(controller));
exports.default = router;
