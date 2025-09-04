import http from 'http';
import { Server } from 'socket.io';
import app from './webapp';
import { prisma } from './lib/prisma';

const server = http.createServer(app as any);
const io = new Server(server, { cors: { origin: '*' } });

io.on('connection', (socket) => {
  socket.on('join', (userId: string) => {
    socket.join(`user:${userId}`);
  });
  socket.on('message', (payload: { recipientId: string; content: string; senderId: string }) => {
    io.to(`user:${payload.recipientId}`).emit('message', payload);
  });
});

const port = Number(process.env.PORT ?? 4000);
server.listen(port, () => {
  console.log(`API + Socket.IO on http://localhost:${port}`);
});

process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

