"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CronService = void 0;
const node_cron_1 = __importDefault(require("node-cron"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
class CronService {
    /**
     * Inicia todas las tareas programadas (Cron Jobs)
     */
    startJobs() {
        this.scheduleImageCleanup();
    }
    /**
     * Tarea: Limpieza de Disco Duro
     * Se ejecuta todos los días a las 3:00 AM ('0 3 * * *')
     * Borra las imágenes en 'uploads/' que tengan más de 48 horas.
     */
    scheduleImageCleanup() {
        node_cron_1.default.schedule('0 3 * * *', () => {
            console.log('[CronJob] Iniciando limpieza de imágenes antiguas (3:00 AM)...');
            const uploadsDir = path_1.default.join(__dirname, '../../uploads');
            const EXPIRATION_HOURS = 48;
            const now = Date.now();
            if (!fs_1.default.existsSync(uploadsDir)) {
                return;
            }
            fs_1.default.readdir(uploadsDir, (err, files) => {
                if (err) {
                    console.error('[CronJob] Error leyendo el directorio de uploads:', err);
                    return;
                }
                let deletedCount = 0;
                files.forEach((file) => {
                    const filePath = path_1.default.join(uploadsDir, file);
                    fs_1.default.stat(filePath, (err, stats) => {
                        if (err)
                            return;
                        // Ignorar carpetas y el archivo .gitkeep (si existe)
                        if (stats.isFile() && file !== '.gitkeep') {
                            const fileAgeInMs = now - stats.mtimeMs;
                            const fileAgeInHours = fileAgeInMs / (1000 * 60 * 60);
                            if (fileAgeInHours > EXPIRATION_HOURS) {
                                fs_1.default.unlink(filePath, (err) => {
                                    if (err) {
                                        console.error(`[CronJob] No se pudo borrar ${file}:`, err);
                                    }
                                    else {
                                        deletedCount++;
                                    }
                                });
                            }
                        }
                    });
                });
                // Esperar unos segundos para mostrar el total (ya que fs.unlink es asíncrono)
                setTimeout(() => {
                    console.log(`[CronJob] Limpieza completada. Se eliminaron ${deletedCount} imágenes obsoletas.`);
                }, 5000);
            });
        });
        console.log('[CronJob] Tarea de limpieza de disco programada (Diario a las 3:00 AM)');
    }
}
exports.CronService = CronService;
