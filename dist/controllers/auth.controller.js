"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const client_1 = require("@prisma/client");
const adapter_pg_1 = require("@prisma/adapter-pg");
const pg_1 = require("pg");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:1234@localhost:5432/parking_db';
const pool = new pg_1.Pool({ connectionString });
const adapter = new adapter_pg_1.PrismaPg(pool);
const prisma = new client_1.PrismaClient({ adapter });
const JWT_SECRET = process.env.JWT_SECRET || 'secret_key_for_development_only_123';
class AuthController {
    async register(req, res) {
        try {
            const { email, password, role } = req.body;
            if (!email || !password) {
                res.status(400).json({ error: 'Email y contraseña son obligatorios' });
                return;
            }
            // Check if user already exists
            const existingUser = await prisma.user.findUnique({ where: { email } });
            if (existingUser) {
                res.status(400).json({ error: 'El usuario ya existe' });
                return;
            }
            // Hash password
            const salt = await bcryptjs_1.default.genSalt(10);
            const hashedPassword = await bcryptjs_1.default.hash(password, salt);
            // Create user
            const user = await prisma.user.create({
                data: {
                    email,
                    password: hashedPassword,
                    role: role || 'OPERATOR'
                }
            });
            // Registrar en auditoría
            await prisma.auditLog.create({
                data: {
                    userId: user.id,
                    action: 'REGISTER',
                    details: `Usuario registrado con rol ${user.role}`
                }
            });
            res.status(201).json({ message: 'Usuario registrado correctamente', userId: user.id });
        }
        catch (error) {
            console.error('[AuthController] Error en register:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    }
    async login(req, res) {
        try {
            const { email, password } = req.body;
            if (!email || !password) {
                res.status(400).json({ error: 'Email y contraseña son obligatorios' });
                return;
            }
            const user = await prisma.user.findUnique({ where: { email } });
            if (!user) {
                res.status(401).json({ error: 'Credenciales inválidas' });
                return;
            }
            const validPassword = await bcryptjs_1.default.compare(password, user.password);
            if (!validPassword) {
                res.status(401).json({ error: 'Credenciales inválidas' });
                return;
            }
            const token = jsonwebtoken_1.default.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '24h' });
            // Registrar login en auditoría
            await prisma.auditLog.create({
                data: {
                    userId: user.id,
                    action: 'LOGIN',
                    details: 'Inicio de sesión exitoso'
                }
            });
            res.status(200).json({
                message: 'Login exitoso',
                token,
                user: { id: user.id, email: user.email, role: user.role }
            });
        }
        catch (error) {
            console.error('[AuthController] Error en login:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    }
}
exports.AuthController = AuthController;
