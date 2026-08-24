"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const adapter_pg_1 = require("@prisma/adapter-pg");
const pg_1 = require("pg");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:1234@localhost:5432/parking_db';
const pool = new pg_1.Pool({ connectionString });
const adapter = new adapter_pg_1.PrismaPg(pool);
const prisma = new client_1.PrismaClient({ adapter });
async function main() {
    console.log('Creando usuarios por defecto...');
    const salt = await bcryptjs_1.default.genSalt(10);
    const password = await bcryptjs_1.default.hash('123456', salt);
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
