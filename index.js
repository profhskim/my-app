const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

// 기본 경로 설정
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Socket.io 연결 이벤트 처리
io.on('connection', (socket) => {
    const shortId = socket.id.substring(0, 5); // 식별을 위한 ID 일부
    console.log('A user connected:', socket.id);

    // 현재 접속자 수 계산 및 전체 공지
    io.emit('user count', io.sockets.sockets.size);

    // 접속한 본인을 제외한 모든 클라이언트에게 입장 메시지 전송
    socket.broadcast.emit('chat message', `${shortId}님이 입장했습니다.`);

    // 특정 방에 참여
    socket.on('join room', (roomName) => {
        socket.join(roomName);
        console.log(`${shortId}님이 ${roomName} 방에 입장했습니다.`);
        
        // 해당 방에 있는 사람들에게만 알림
        socket.to(roomName).emit('chat message', `${shortId}님이 ${roomName} 방에 입장했습니다.`);
    });

    // 클라이언트로부터 메시지 수신 (방 이름 포함)
    socket.on('chat message', (data) => {
        const { room, msg } = data;
        console.log(`[${room}] Message:`, msg);
        
        if (room) {
            // 특정 방에만 메시지 전송
            io.to(room).emit('chat message', `${shortId}: ${msg}`);
        } else {
            // 방이 지정되지 않은 경우 전체 전송
            io.emit('chat message', `${shortId}: ${msg}`);
        }
    });

    // 사용자가 입력 중일 때 발생
    socket.on('typing', (data) => {
        // 본인을 제외한 다른 사람들에게 '입력 중' 상태 전달
        socket.broadcast.emit('typing', {
            id: shortId,
            isTyping: data.isTyping
        });
    });

    // 연결 종료 이벤트 처리
    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
        // 접속자 수 업데이트 공지
        io.emit('user count', io.sockets.sockets.size);
    });
});

server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
