import { io } from 'socket.io-client';
import { BACKEND_URL } from './config';

// One shared socket connection for the whole app.
let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(BACKEND_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
  }
  return socket;
}
