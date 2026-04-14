import { io } from 'socket.io-client';

const URL = 'http://localhost:5000';

const socket = io(URL, {
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
});

export default socket;
