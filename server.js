const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

const rooms = new Map();

io.on('connection', (socket) => {
  socket.on('join-room', ({ room, username }) => {
    socket.join(room);
    if (!rooms.has(room)) rooms.set(room, new Set());
    rooms.get(room).add(socket.id);
    socket.to(room).emit('user-joined', { username });
    io.to(room).emit('room-users', { count: rooms.get(room).size });
  });

  socket.on('chat-message', ({ room, username, message }) => {
    socket.to(room).emit('chat-message', { socketId: socket.id, username, message });
  });

  socket.on('emoji', ({ room, emoji }) => {
    socket.to(room).emit('emoji', { emoji });
  });

  socket.on('video-play', ({ room }) => socket.to(room).emit('video-play'));
  socket.on('video-pause', ({ room }) => socket.to(room).emit('video-pause'));
  socket.on('video-seek', ({ room, time }) => socket.to(room).emit('video-seek', { time }));
  socket.on('video-change', ({ room, url }) => socket.to(room).emit('video-change', { url }));

  socket.on('disconnect', () => {
    for (const [room, users] of rooms.entries()) {
      if (users.has(socket.id)) {
        users.delete(socket.id);
        socket.to(room).emit('user-left', { username: 'میوان' });
        io.to(room).emit('room-users', { count: users.size });
        if (users.size === 0) rooms.delete(room);
      }
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
