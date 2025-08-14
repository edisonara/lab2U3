const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();

// Configuración de CORS para Express
const corsOptions = {
  origin: 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['set-cookie'],
  optionsSuccessStatus: 200
};

app.use(express.json());
app.use(cors(corsOptions));

// Configuración del servidor HTTP
const server = http.createServer(app);

// Configuración de Socket.IO
const io = new Server(server, {
  cors: {
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST', 'OPTIONS'],
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization'],
    transports: ['websocket', 'polling']
  },
  allowEIO3: true,
  pingTimeout: 10000,
  pingInterval: 25000,
  cookie: false,
  serveClient: false,
  allowRequest: (req, callback) => {
    // Aquí puedes agregar lógica de autenticación si es necesario
    callback(null, true);
  }
});

// Configurar cabeceras CORS manualmente
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', 'http://localhost:5173');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Access-Control-Allow-Credentials', 'true');
  
  // Manejar solicitudes OPTIONS
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  next();
});

// Configurar eventos de conexión de Socket.IO
io.engine.on('headers', (headers, req) => {
  headers['Access-Control-Allow-Origin'] = 'http://localhost:5173';
  headers['Access-Control-Allow-Credentials'] = 'true';
  headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
  headers['Access-Control-Allow-Headers'] = 'Origin, X-Requested-With, Content-Type, Accept, Authorization';
});

// Manejar eventos de conexión de Socket.IO
io.engine.on('headers', (headers, request) => {
  headers['Access-Control-Allow-Origin'] = 'http://localhost:5173';
  headers['Access-Control-Allow-Credentials'] = 'true';
  headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
  headers['Access-Control-Allow-Headers'] = 'Origin, X-Requested-With, Content-Type, Accept, Authorization';
});

// Almacén de equipos ocupados
const equiposOcupados = new Map();
// Historial de registros
const historialRegistros = [];

// Función para validar el registro de equipo
const validarRegistro = (data) => {
  const errores = [];
  
  if (!data.nombreEstudiante || data.nombreEstudiante.trim().length < 3) {
    errores.push('El nombre del estudiante es requerido y debe tener al menos 3 caracteres');
  }
  
  if (!data.codigo || !/^\d{8,10}$/.test(data.codigo)) {
    errores.push('El código de estudiante es requerido y debe tener entre 8 y 10 dígitos');
  }
  
  if (!data.equipo || !/^PC-\d{2}$/.test(data.equipo)) {
    errores.push('El número de equipo es inválido');
  }
  
  if (!data.laboratorio) {
    errores.push('El laboratorio es requerido');
  }
  
  // Verificar si el equipo ya está ocupado
  const claveEquipo = `${data.laboratorio}-${data.equipo}`;
  if (equiposOcupados.has(claveEquipo)) {
    errores.push(`El equipo ${data.equipo} en ${data.laboratorio} ya está ocupado`);
  }
  
  return {
    valido: errores.length === 0,
    errores
  };
};

// Ruta para obtener el estado actual de los equipos
app.get('/api/equipos/estado', (req, res) => {
  res.json({
    equiposOcupados: Array.from(equiposOcupados.entries()).map(([clave, valor]) => ({
      ...valor,
      clave
    })),
    historial: historialRegistros
  });
});

io.on('connection', (socket) => {
  console.log('🔌 Nuevo usuario conectado:', socket.id);
  
  // Log de la dirección IP del cliente
  const clientIp = socket.handshake.address;
  console.log(`📡 Cliente conectado desde: ${clientIp}`);
  
  // Log de headers para depuración
  console.log('📋 Headers de conexión:', socket.handshake.headers);
  
  // Manejar errores de socket
  socket.on('error', (error) => {
    console.error('❌ Error del socket:', error);
  });

  // Enviar estado actual al nuevo cliente
  console.log('📤 Enviando estado actual al cliente...');
  socket.emit('estado:actual', {
    equiposOcupados: Array.from(equiposOcupados.entries()).map(([clave, valor]) => ({
      ...valor,
      clave
    })),
    historial: historialRegistros
  });

  // Manejar solicitud de estado actual
  socket.on('solicitar:estado', (callback) => {
    console.log('Solicitado estado actual por el cliente:', socket.id);
    
    const estadoActual = {
      equiposOcupados: Array.from(equiposOcupados.entries()).map(([clave, valor]) => ({
        ...valor,
        clave
      })),
      historial: historialRegistros
    };
    
    if (typeof callback === 'function') {
      callback(estadoActual);
    } else {
      socket.emit('estado:actual', estadoActual);
    }
  });

  // Escuchar cuando un estudiante intenta registrar un equipo
  socket.on('equipo:registrar', (data, callback) => {
    console.log('📝 Recibido intento de registro:', JSON.stringify(data, null, 2));
    
    // Verificar que el callback sea una función
    if (typeof callback !== 'function') {
      console.error('❌ Error: Callback no es una función');
      return;
    }
    
    // Validar los datos recibidos
    if (!data) {
      const errorMsg = 'Datos de registro no proporcionados';
      console.error(`❌ ${errorMsg}`);
      return callback({
        exito: false,
        mensaje: errorMsg,
        errores: ['No se recibieron datos del formulario']
      });
    }
    
    const validacion = validarRegistro(data);
    
    if (!validacion.valido) {
      console.error('❌ Validación fallida:', validacion.errores);
      return callback({
        exito: false,
        mensaje: 'Error de validación',
        errores: validacion.errores
      });
    }

    // Agregar timestamp
    const registro = {
      ...data,
      timestamp: new Date().toISOString(),
      id: Date.now().toString()
    };
    
    const claveEquipo = `${data.laboratorio}-${data.equipo}`;
    equiposOcupados.set(claveEquipo, registro);
    historialRegistros.unshift(registro);
    
    // Mantener solo los últimos 100 registros en el historial
    if (historialRegistros.length > 100) {
      historialRegistros.pop();
    }
    
    // Notificar a todos los clientes
    io.emit('equipo:registrado', registro);
    
    callback({
      exito: true,
      registro
    });
  });

  // Escuchar cuando se libera un equipo
  socket.on('equipo:liberar', ({ laboratorio, equipo }) => {
    const claveEquipo = `${laboratorio}-${equipo}`;
    if (equiposOcupados.has(claveEquipo)) {
      const registro = equiposOcupados.get(claveEquipo);
      equiposOcupados.delete(claveEquipo);
      
      // Notificar a todos los clientes
      io.emit('equipo:liberado', { laboratorio, equipo, timestamp: new Date().toISOString() });
    }
  });

  socket.on('disconnect', (reason) => {
    console.log(`🔌 Usuario desconectado: ${socket.id} - Razón: ${reason}`);
    
    // Intentar reconectar automáticamente
    if (reason === 'io server disconnect') {
      console.log('🔄 Intentando reconectar automáticamente...');
      socket.connect();
    }
  });
  
  // Manejar errores de conexión
  socket.on('connect_error', (error) => {
    console.error('❌ Error de conexión del socket:', error.message);
    console.error('Detalles del error:', error);
  });
  
  // Manejar reconexión fallida
  socket.on('reconnect_failed', () => {
    console.error('❌ Error: Falló la reconexión con el servidor');
  });
  
  // Manejar reconexión exitosa
  socket.on('reconnect', (attemptNumber) => {
    console.log(`🔄 Reconexión exitosa después de ${attemptNumber} intentos`);
  });
});

const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
  console.log('Configuración de CORS:', corsOptions);
  console.log('Socket.IO configurado con las siguientes opciones:');
  console.log('- Transports:', io.opts.transports);
  console.log('- AllowEIO3:', io.opts.allowEIO3);
  console.log('- Ping Timeout:', io.opts.pingTimeout);
  console.log('- Ping Interval:', io.opts.pingInterval);
});

// Manejar errores del servidor
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`❌ Error: El puerto ${PORT} ya está en uso`);
  } else {
    console.error('❌ Error del servidor:', error);
  }
  process.exit(1);
});

// Manejar cierre del proceso
process.on('SIGINT', () => {
  console.log('\nCerrando servidor...');
  server.close(() => {
    console.log('Servidor cerrado');
    process.exit(0);
  });
});
