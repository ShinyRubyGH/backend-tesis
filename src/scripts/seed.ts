import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:1234@localhost:5432/parking_db';
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Creando usuarios por defecto...');
  const salt = await bcrypt.genSalt(10);
  const password = await bcrypt.hash('123456', salt);

  // Admin
  await prisma.user.upsert({
    where: { email: 'admin@tesis.com' },
    update: {},
    create: {
      email: 'admin@tesis.com',
      password,
      role: 'ADMIN',
    },
  });
  console.log('✔ Usuario ADMIN creado: admin@tesis.com (Pass: 123456)');

  // Operator
  await prisma.user.upsert({
    where: { email: 'operador@tesis.com' },
    update: {},
    create: {
      email: 'operador@tesis.com',
      password,
      role: 'OPERATOR',
    },
  });
  console.log('✔ Usuario OPERADOR creado: operador@tesis.com (Pass: 123456)');

  // Kiosk TV
  await prisma.user.upsert({
    where: { email: 'tv@tesis.com' },
    update: {},
    create: {
      email: 'tv@tesis.com',
      password,
      role: 'KIOSK_TV',
    },
  });
  console.log('✔ Usuario KIOSK creado: tv@tesis.com (Pass: 123456)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
