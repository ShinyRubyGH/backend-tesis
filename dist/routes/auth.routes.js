"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = require("../controllers/auth.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const router = (0, express_1.Router)();
const controller = new auth_controller_1.AuthController();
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
router.post('/register', auth_middleware_1.authenticateToken, (0, auth_middleware_1.requireRole)(['ADMIN']), controller.register.bind(controller));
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
router.post('/login', controller.login.bind(controller));
exports.default = router;
