import cron from 'node-cron';
import fs from 'fs';
import path from 'path';

export class CronService {
  /**
   * Inicia todas las tareas programadas (Cron Jobs)
   */
  public startJobs(): void {
    this.scheduleImageCleanup();
  }

  /**
   * Tarea: Limpieza de Disco Duro
   * Se ejecuta todos los días a las 3:00 AM ('0 3 * * *')
   * Borra las imágenes en 'uploads/' que tengan más de 48 horas.
   */
  private scheduleImageCleanup(): void {
    cron.schedule('0 3 * * *', () => {
      console.log('[CronJob] Iniciando limpieza de imágenes antiguas (3:00 AM)...');
      const uploadsDir = path.join(__dirname, '../../uploads');
      const EXPIRATION_HOURS = 48;
      const now = Date.now();

      if (!fs.existsSync(uploadsDir)) {
        return;
      }

      fs.readdir(uploadsDir, (err, files) => {
        if (err) {
          console.error('[CronJob] Error leyendo el directorio de uploads:', err);
          return;
        }

        let deletedCount = 0;

        files.forEach((file) => {
          const filePath = path.join(uploadsDir, file);
          fs.stat(filePath, (err, stats) => {
            if (err) return;

            // Ignorar carpetas y el archivo .gitkeep (si existe)
            if (stats.isFile() && file !== '.gitkeep') {
              const fileAgeInMs = now - stats.mtimeMs;
              const fileAgeInHours = fileAgeInMs / (1000 * 60 * 60);

              if (fileAgeInHours > EXPIRATION_HOURS) {
                fs.unlink(filePath, (err) => {
                  if (err) {
                    console.error(`[CronJob] No se pudo borrar ${file}:`, err);
                  } else {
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
