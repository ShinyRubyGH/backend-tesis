# Backend - Gestión de Estacionamientos (Tesis)

Este es el servidor central desarrollado en **Node.js, Express y TypeScript**. Actúa como el intermediario principal entre la aplicación Frontend (Ionic Angular), la base de datos (PostgreSQL) y el microservicio de Inteligencia Artificial (Python/YOLO) que analiza las imágenes.

---

## 📋 Requisitos Previos

Para que este proyecto funcione correctamente en cualquier equipo, asegúrate de tener instalados:

1. **Node.js** (Se recomienda versión 20 o superior).
2. **PostgreSQL** instalado y ejecutándose localmente (o en la nube).
3. **El Microservicio de IA en Python** funcionando (por defecto, debe estar corriendo en el puerto `5000`).

---

## ⚙️ Archivos Necesarios (.env)

Antes de ejecutar el proyecto, es **OBLIGATORIO** crear un archivo llamado `.env` en la raíz de esta carpeta (`backend_tesis/.env`). Este archivo no se sube a GitHub por seguridad, pero debe contener las siguientes variables:

```env
# URL de conexión a tu base de datos de PostgreSQL
# Cambia 'postgres' y '1234' por tu usuario y contraseña.
DATABASE_URL="postgresql://postgres:1234@localhost:5432/parking_db"

# URL donde está corriendo tu microservicio de IA en Python
MICROSERVICE_URL="http://localhost:5000/analyze"

# Puerto en el que correrá este backend (Por defecto 3000)
PORT=3000
```

---

## 🚀 Instalación y Configuración

Sigue estos pasos en tu terminal estando dentro de la carpeta `backend_tesis`:

1. **Instalar Dependencias**
   Descarga e instala todos los módulos necesarios definidos en el `package.json`:
   ```bash
   npm install
   ```

2. **Migrar la Base de Datos**
   Este comando leerá el archivo `prisma/schema.prisma` y construirá automáticamente las tablas necesarias (`ParkingSpace` y `ParkingHistory`) dentro de tu base de datos PostgreSQL:
   ```bash
   npx prisma migrate dev
   ```

3. **Generar Cliente de Prisma**
   *(Por lo general el comando anterior lo hace automático, pero si tienes problemas, ejecútalo)*
   ```bash
   npx prisma generate
   ```

---

## ▶️ ¿Cómo correr el código?

### Modo Desarrollo (Recomendado)
Para arrancar el servidor con recarga automática (ideal si estás programando o haciendo pruebas):
```bash
npm run dev
```

### Modo Producción
Si deseas compilar el código TypeScript a JavaScript puro y ejecutarlo:
```bash
npm run build
npm start
```

---

## 🌐 Endpoints y Pruebas (Swagger)

Una vez que el servidor diga **"Servidor escuchando en el puerto 3000"**, puedes probar todas las funcionalidades usando la interfaz gráfica de Swagger.

Abre tu navegador y entra a:
👉 **http://localhost:3000/api-docs**

### Endpoints principales:
- **`POST /api/parking/upload`**: Recibe una imagen, consulta a la IA, calcula la lógica de seguimiento (Tracking / IoU) y actualiza la Base de Datos.
- **`POST /api/parking/analyze-only`**: Útil para hacer pruebas en frío sin afectar ni guardar nada en tu base de datos.
- **`GET /api/parking/status`**: Devuelve los cajones actuales y su estado (usado por el Home del Frontend).
- **`GET /api/parking/export`**: Devuelve el historial para construir los gráficos de ocupación.
