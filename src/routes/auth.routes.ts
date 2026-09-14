import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authenticateToken, requireRole } from '../middlewares/auth.middleware';
import { validateSchema } from '../middlewares/validate.middleware';
import { z } from 'zod';

const router = Router();
const controller = new AuthController();

const registerSchema = z.object({
  body: z.object({
    email: z.string().email('Debe ser un email válido'),
    password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
    role: z.enum(['ADMIN', 'OPERATOR', 'KIOSK_TV']).optional()
  })
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Debe ser un email válido'),
    password: z.string().min(1, 'La contraseña es obligatoria')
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
router.post('/register', authenticateToken, requireRole(['ADMIN']), validateSchema(registerSchema), controller.register.bind(controller));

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
router.post('/login', validateSchema(loginSchema), controller.login.bind(controller));

export default router;
