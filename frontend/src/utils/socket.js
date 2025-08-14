import { io } from 'socket.io-client';

// Configuración del socket
const SOCKET_CONFIG = {
  url: window.location.hostname === 'localhost' 
    ? 'http://localhost:3000' 
    : window.location.origin,
  options: {
    path: '/socket.io',
    withCredentials: true,
    transports: ['websocket', 'polling'],
    autoConnect: false, // Conectar manualmente después de configurar los listeners
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 10000,
    forceNew: true,
    query: {
      clientType: 'web',
      timestamp: Date.now()
    }
  }
};

console.log('🔌 Configuración de Socket.IO:', {
  url: SOCKET_CONFIG.url,
  options: {
    ...SOCKET_CONFIG.options,
    // No mostrar el timestamp en el log para mantenerlo limpio
    query: { clientType: 'web' }
  }
});

// Crear la instancia del socket
const socket = io(SOCKET_CONFIG.url, SOCKET_CONFIG.options);

// Configurar manejadores de eventos
const setupSocketListeners = () => {
  // Evento de conexión exitosa
  const onConnect = () => {
    console.log(`✅ Conectado al servidor Socket.IO. ID: ${socket.id}`);
    console.log('📡 Socket conectado a:', SOCKET_CONFIG.url);
  };

  // Evento de error de conexión
  const onConnectError = (error) => {
    console.error('❌ Error de conexión Socket.IO:', error.message);
    console.log('Detalles del error:', {
      description: error.description,
      context: error.context,
      type: error.type,
      stack: error.stack
    });
  };

  // Evento de desconexión
  const onDisconnect = (reason) => {
    console.log(`🔌 Desconectado del servidor. Razón: ${reason}`);
    if (reason === 'io server disconnect') {
      console.log('🔄 El servidor cerró la conexión. Intentando reconectar...');
      socket.connect();
    }
  };

  // Evento de error
  const onError = (error) => {
    console.error('❌ Error en el socket:', error);
  };

  // Evento de reconexión
  const onReconnect = (attempt) => {
    console.log(`🔄 Reconectando... Intento ${attempt}`);
  };

  // Configurar listeners
  socket.on('connect', onConnect);
  socket.on('connect_error', onConnectError);
  socket.on('disconnect', onDisconnect);
  socket.on('error', onError);
  socket.on('reconnect', onReconnect);

  // Función para limpiar listeners
  return () => {
    socket.off('connect', onConnect);
    socket.off('connect_error', onConnectError);
    socket.off('disconnect', onDisconnect);
    socket.off('error', onError);
    socket.off('reconnect', onReconnect);
  };
};

// Configurar los listeners y conectar
const cleanup = setupSocketListeners();
socket.connect();

// Exportar el socket y la función de limpieza
export { socket, cleanup };

export default socket;
