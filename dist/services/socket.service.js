"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SocketService = void 0;
const socket_io_1 = require("socket.io");
class SocketService {
    static io;
    /**
     * Inicializa el servidor de WebSockets
     */
    static init(server) {
        SocketService.io = new socket_io_1.Server(server, {
            cors: {
                origin: '*', // En producción, cambiar por el dominio real de tu Angular
                methods: ['GET', 'POST']
            }
        });
        SocketService.io.on('connection', (socket) => {
            console.log(`[Socket.io] Nuevo cliente conectado: ${socket.id}`);
            // Permitir al cliente suscribirse a un estacionamiento específico (Fase 4 - Salas)
            socket.on('joinRoom', (roomName) => {
                socket.join(roomName);
                console.log(`[Socket.io] Cliente ${socket.id} se unió a la sala: ${roomName}`);
            });
            socket.on('leaveRoom', (roomName) => {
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
    static emit(event, data) {
        if (SocketService.io) {
            SocketService.io.emit(event, data);
        }
    }
    /**
     * Emite un evento solo a los clientes de una sala específica
     */
    static emitToRoom(room, event, data) {
        if (SocketService.io) {
            SocketService.io.to(room).emit(event, data);
        }
    }
}
exports.SocketService = SocketService;
