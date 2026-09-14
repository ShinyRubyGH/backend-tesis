import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';

export class SocketService {
  private static io: Server;

  /**
   * Inicializa el servidor de WebSockets
   */
  public static init(server: HttpServer): void {
    SocketService.io = new Server(server, {
      cors: {
        origin: '*', // En producción, cambiar por el dominio real de tu Angular
        methods: ['GET', 'POST']
      }
    });

    SocketService.io.on('connection', (socket: Socket) => {
      console.log(`[Socket.io] Nuevo cliente conectado: ${socket.id}`);

      // Permitir al cliente suscribirse a un estacionamiento específico (Fase 4 - Salas)
      socket.on('joinRoom', (roomName: string) => {
        socket.join(roomName);
        console.log(`[Socket.io] Cliente ${socket.id} se unió a la sala: ${roomName}`);
      });

      socket.on('leaveRoom', (roomName: string) => {
        socket.leave(roomName);
        console.log(`[Socket.io] Cliente ${socket.id} abandonó la sala: ${roomName}`);
      });

      socket.on('disconnect', () => {
        console.log(`[Socket.io] Cliente desconectado: ${socket.id}`);
      });
    });

    console.log('[Socket.io] Servidor de WebSockets inicializado');
  }

  /**
   * Emite un evento a todos los clientes conectados (Global)
   */
  public static emit(event: string, data: any): void {
    if (SocketService.io) {
      SocketService.io.emit(event, data);
    }
  }

  /**
   * Emite un evento solo a los clientes de una sala específica
   */
  public static emitToRoom(room: string, event: string, data: any): void {
    if (SocketService.io) {
      SocketService.io.to(room).emit(event, data);
    }
  }
}
