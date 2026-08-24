import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:1234@localhost:5432/parking_db';
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const JWT_SECRET = process.env.JWT_SECRET || 'secret_key_for_development_only_123';

export class AuthController {
  
  public async register(req: Request, res: Response): Promise<void> {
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
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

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
    } catch (error: any) {
      console.error('[AuthController] Error en register:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  }

  public async login(req: Request, res: Response): Promise<void> {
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

      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        res.status(401).json({ error: 'Credenciales inválidas' });
        return;
      }

      const token = jwt.sign(
        { id: user.id, role: user.role, email: user.email },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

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
    } catch (error: any) {
      console.error('[AuthController] Error en login:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    }
  }
}
