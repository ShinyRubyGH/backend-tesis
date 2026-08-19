import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';

/**
 * Servicio para comunicarse con el microservicio de IA.
 */
export class AiService {
  private apiUrl: string;

  constructor() {
    this.apiUrl = process.env.AI_MICROSERVICE_URL || 'http://localhost:5000/predict';
  }

  /**
   * Envía una imagen al microservicio de IA para su análisis.
   * @param imagePath Ruta local de la imagen a analizar.
   * @returns Un objeto indicando si el estacionamiento está ocupado y el nivel de confianza.
   */
  public async analyzeParkingImage(imagePath: string): Promise<{ 
    isOccupied: boolean; 
    confidence: number;
    freeSpaces: number;
    occupiedSpaces: number;
    totalSpaces: number;
    detections: any[];
  }> {
    try {
      // Mock de la llamada si no está configurado el microservicio (para pruebas locales iniciales)
      // En producción o con el microservicio listo, se descomenta la parte de Axios.
      
      console.log(`[IA Service] Analizando imagen en: ${imagePath}`);
      
      // CÓDIGO REAL PARA LLAMAR AL MICROSERVICIO EN PYTHON (FastAPI)
      const form = new FormData();
      form.append('file', fs.createReadStream(imagePath)); // 'file' coincide con FastAPI

      const response = await axios.post(this.apiUrl, form, {
        headers: {
          ...form.getHeaders(),
        },
      });

      // Extraemos datos de la respuesta del microservicio
      const data = response.data;
      
      // Si el estacionamiento completo está ocupado (0 libres) o si quieres usar un promedio de confianza
      // Aquí puedes ajustar la lógica de negocio dependiendo de si analizas "un cajón" o "todo el estacionamiento"
      const isOccupied = data.summary.is_fully_occupied; 
      const freeSpaces = data.summary.free_spaces;
      const occupiedSpaces = data.summary.occupied_spaces;
      const totalSpaces = data.summary.total_spaces;
      
      // Tomamos la confianza promedio si hay detecciones
      let confidence = 0;
      if (data.detections && data.detections.length > 0) {
         confidence = data.detections.reduce((acc: number, det: any) => acc + det.confidence, 0) / data.detections.length;
      }

      return {
        isOccupied,
        confidence,
        freeSpaces,
        occupiedSpaces,
        totalSpaces,
        detections: data.detections || []
      };
    } catch (error) {
      console.error('[IA Service] Error al analizar la imagen:', error);
      throw new Error('No se pudo analizar la imagen con el modelo de IA.');
    }
  }
}
