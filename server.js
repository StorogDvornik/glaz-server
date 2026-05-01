const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 8080 });
let waitingClient = null;

wss.on('connection', (ws) => {
  console.log('🔗 Новое соединение');
  
  ws.on('message', (msg) => {
    try {
      const data = JSON.parse(msg);
      
      // Если оба подключились, начинаем обмен
      if (data.type === 'join') {
        if (!waitingClient) {
          waitingClient = ws;
          ws.send(JSON.stringify({ type: 'waiting' }));
        } else {
          ws.send(JSON.stringify({ type: 'ready' }));
          waitingClient.send(JSON.stringify({ type: 'ready' }));
          waitingClient = null;
        }
      } 
      // Ретрансляция сигнальных данных
      else if (waitingClient && waitingClient.readyState === 1) {
        waitingClient.send(msg);
      } else if (ws !== waitingClient && waitingClient) {
        ws.send(msg);
      }
    } catch(e) {}
  });

  ws.on('close', () => {
    if (waitingClient === ws) waitingClient = null;
    // Оповещаем второго о разрыве
    wss.clients.forEach(c => {
      if (c !== ws && c.readyState === 1) c.send(JSON.stringify({ type: 'disconnected' }));
    });
  });
});

console.log('✅ Сервер запущен: ws://0.0.0.0:8080');