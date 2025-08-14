import { useState, useEffect, useRef, useCallback } from 'react';
import { socket, cleanup as cleanupSocket } from '../utils/socket';
import './EstudianteView.css';

function EstudianteView() {
  const [formData, setFormData] = useState({
    nombre: '',
    codigo: '',
    equipo: 'PC-01',
    laboratorio: 'Lab 1'
  });
  const [mensaje, setMensaje] = useState({ texto: '', tipo: '' });
  const [errores, setErrores] = useState({});
  const [registroExitoso, setRegistroExitoso] = useState(false);
  const [equiposOcupados, setEquiposOcupados] = useState([]);

  // Estado para el estado de conexión
  const [socketConnected, setSocketConnected] = useState(socket.connected);
  const socketRef = useRef(socket);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Manejador para el estado inicial
  const handleEstadoActual = useCallback((data) => {
    console.log('Recibido estado actual:', data);
    setEquiposOcupados(data.equiposOcupados || []);
  }, []);

  // Manejador para cuando se registra un nuevo equipo
  const handleEquipoRegistrado = useCallback((data) => {
    console.log('Equipo registrado:', data);
    setEquiposOcupados(prev => [...prev, data]);
    
    // Mostrar mensaje de éxito
    if (data.exito) {
      setMensaje({ 
        texto: `¡Registro exitoso! Has ocupado el equipo ${data.equipo}`, 
        tipo: 'success' 
      });
      setRegistroExitoso(true);
    }
  }, []);

  // Manejador para cuando se libera un equipo
  const handleEquipoLiberado = useCallback((data) => {
    console.log('Equipo liberado:', data);
    setEquiposOcupados(prev => 
      prev.filter(eq => !(eq.equipo === data.equipo && eq.laboratorio === data.laboratorio))
    );
  }, []);

  // Configurar los listeners del socket
  useEffect(() => {
    console.log('Configurando listeners de Socket.IO...');
    
    // Manejadores de eventos del socket
    const onConnect = () => {
      console.log('✅ Conectado al servidor Socket.IO');
      setSocketConnected(true);
      setMensaje(prev => ({
        ...prev,
        texto: 'Conectado al servidor',
        tipo: 'info'
      }));
      
      // Solicitar el estado actual después de conectar
      socket.emit('solicitar:estado');
    };
    
    const onDisconnect = (reason) => {
      console.log('🔌 Desconectado del servidor Socket.IO:', reason);
      setSocketConnected(false);
      
      if (reason === 'io server disconnect') {
        console.log('El servidor cerró la conexión. Intentando reconectar...');
        socket.connect();
      }
    };
    
    const onConnectError = (error) => {
      console.error('❌ Error de conexión Socket.IO:', error);
      setSocketConnected(false);
      setMensaje({ 
        texto: 'Error de conexión con el servidor. Intentando reconectar...', 
        tipo: 'error' 
      });
    };

    // Configurar listeners de eventos
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('estado:actual', handleEstadoActual);
    socket.on('equipo:registrado', handleEquipoRegistrado);
    socket.on('equipo:liberado', handleEquipoLiberado);
    
    // Conectar el socket si no está conectado
    if (!socket.connected) {
      console.log('Conectando al servidor Socket.IO...');
      socket.connect();
    } else {
      // Si ya está conectado, solicitar el estado actual
      console.log('Socket ya conectado, solicitando estado...');
      socket.emit('solicitar:estado');
    }
    
    // Limpiar listeners al desmontar
    return () => {
      console.log('Limpiando listeners de Socket.IO...');
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('estado:actual', handleEstadoActual);
      socket.off('equipo:registrado', handleEquipoRegistrado);
      socket.off('equipo:liberado', handleEquipoLiberado);
    };
  }, [handleEstadoActual, handleEquipoLiberado, handleEquipoRegistrado]);

  const validateField = (name, value) => {
    const errors = {};
    
    if (name === 'nombre' && (!value || value.trim().length < 3)) {
      errors.nombre = 'El nombre debe tener al menos 3 caracteres';
    }
    
    if (name === 'codigo' && (!value || !/^\d{8,10}$/.test(value))) {
      errors.codigo = 'El código debe tener entre 8 y 10 dígitos';
    }
    
    if (name === 'equipo' && !value) {
      errors.equipo = 'Seleccione un equipo';
    }
    
    if (name === 'laboratorio' && !value) {
      errors.laboratorio = 'Seleccione un laboratorio';
    }
    
    return errors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Validar campo individual
    const fieldErrors = validateField(name, value);
    setErrores(prev => ({
      ...prev,
      [name]: fieldErrors[name]
    }));
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    const fieldErrors = validateField(name, value);
    setErrores(prev => ({
      ...prev,
      [name]: fieldErrors[name]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validar campos
    const errors = {};
    if (!formData.nombre || formData.nombre.trim().length < 3) {
      errors.nombre = 'El nombre debe tener al menos 3 caracteres';
    }
    
    if (!formData.codigo || !/^\d{8,10}$/.test(formData.codigo)) {
      errors.codigo = 'El código debe tener entre 8 y 10 dígitos';
    }
    
    if (!formData.equipo) {
      errors.equipo = 'Seleccione un equipo';
    }
    
    if (!formData.laboratorio) {
      errors.laboratorio = 'Seleccione un laboratorio';
    }
    
    setErrores(errors);
    
    if (Object.keys(errors).length > 0) {
      setMensaje({ 
        texto: 'Por favor, corrija los errores en el formulario', 
        tipo: 'error' 
      });
      return;
    }
    
    // Evitar múltiples envíos
    if (isSubmitting) {
      console.log('Ya hay un envío en proceso');
      return;
    }
    
    setIsSubmitting(true);
    setMensaje({ 
      texto: 'Procesando solicitud...', 
      tipo: 'info' 
    });
    
    try {
      // Verificar conexión del socket
      if (!socket.connected) {
        console.log('El socket no está conectado, intentando conectar...');
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => {
            reject(new Error('No se pudo conectar con el servidor. Por favor, intente de nuevo más tarde.'));
          }, 10000);
          
          const onConnect = () => {
            clearTimeout(timeout);
            socket.off('connect', onConnect);
            socket.off('connect_error', onConnectError);
            resolve();
          };
          
          const onConnectError = (err) => {
            clearTimeout(timeout);
            socket.off('connect', onConnect);
            socket.off('connect_error', onConnectError);
            reject(err || new Error('Error al conectar con el servidor'));
          };
          
          socket.once('connect', onConnect);
          socket.once('connect_error', onConnectError);
          
          socket.connect();
        });
      }
      
      // Si llegamos aquí, estamos conectados
      setMensaje({ texto: 'Registrando equipo...', tipo: 'info' });
      
      // Crear el objeto de datos
      const registroData = {
        nombreEstudiante: formData.nombre.trim(),
        codigo: formData.codigo.trim(),
        equipo: formData.equipo,
        laboratorio: formData.laboratorio,
        timestamp: new Date().toISOString()
      };
      
      console.log('Enviando datos al servidor:', registroData);
      
      // Enviar el registro con timeout
      const response = await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('El servidor está tardando demasiado en responder. Por favor, intente de nuevo.'));
        }, 30000); // 30 segundos de espera para la respuesta
        
        console.log('Emitiendo evento equipo:registrar...');
        
        socket.emit('equipo:registrar', registroData, (response) => {
          clearTimeout(timeout);
          
          console.log('Respuesta del servidor (callback):', response);
          
          if (!response) {
            return reject(new Error('No se recibió respuesta del servidor'));
          }
          
          if (response.exito) {
            resolve(response);
          } else {
            const errorMsg = response.mensaje || 'Error al registrar el equipo';
            const error = new Error(errorMsg);
            if (response.errores) {
              error.errores = response.errores;
            }
            reject(error);
          }
        });
      });
      
      // Si llegamos aquí, el registro fue exitoso
      console.log('Registro exitoso:', response);
      
      // Limpiar el formulario
      setFormData(prev => ({
        ...prev,
        nombre: '',
        codigo: ''
      }));
      
      // Mostrar mensaje de éxito
      setMensaje({ 
        texto: `¡Registro exitoso! Has ocupado el equipo ${formData.equipo}`, 
        tipo: 'success' 
      });
      
      // Limpiar mensaje después de 5 segundos
      const successTimer = setTimeout(() => {
        setMensaje(prev => ({
          ...prev,
          texto: '',
          tipo: ''
        }));
      }, 5000);
      
      // Limpiar el temporizador al desmontar el componente
      return () => clearTimeout(successTimer);
      
    } catch (error) {
      console.error('Error al registrar el equipo:', error);
      
      // Manejar diferentes tipos de errores
      let errorMessage = 'Error al procesar la solicitud. Por favor, intente nuevamente.';
      
      if (error.message) {
        if (error.message.includes('tiempo') || error.message.includes('timeout')) {
          errorMessage = 'El servidor está tardando demasiado en responder. Por favor, intente nuevamente.';
        } else if (error.message.includes('cors') || error.message.includes('CORS')) {
          errorMessage = 'Error de configuración del servidor. Por favor, informe al administrador.';
        } else if (error.message.toLowerCase().includes('código') || error.message.toLowerCase().includes('código')) {
          errorMessage = error.message;
        } else if (error.errores) {
          // Si hay errores de validación del servidor
          setErrores(error.errores);
          errorMessage = 'Por favor, corrija los errores en el formulario.';
        } else {
          // Usar el mensaje de error del servidor si está disponible
          errorMessage = error.message || 'Error desconocido al procesar la solicitud';
        }
      }
      
      // Mostrar el mensaje de error al usuario
      setMensaje({
        texto: errorMessage,
        tipo: 'error'
      });
      
      // Intentar reconectar si hay un problema de conexión
      if (!socket.connected) {
        console.log('Intentando reconectar el socket después de un error...');
        socket.connect();
      }
    } finally {
      // Restablecer el estado de envío
      setIsSubmitting(false);
    }
  };

  // Filtrar equipos disponibles basados en el laboratorio seleccionado
  const getEquiposDisponibles = () => {
    const equiposLab = Array.from({ length: 20 }, (_, i) => `PC-${String(i + 1).padStart(2, '0')}`);
    const ocupadosEnLab = equiposOcupados
      .filter(eq => eq.laboratorio === formData.laboratorio)
      .map(eq => eq.equipo);
    
    return equiposLab.filter(pc => !ocupadosEnLab.includes(pc));
  };

  const equiposDisponibles = getEquiposDisponibles();
  const equipoSeleccionadoDisponible = equiposDisponibles.includes(formData.equipo);
  
  // Si el equipo seleccionado no está disponible, seleccionar el primero disponible
  useEffect(() => {
    if (!equipoSeleccionadoDisponible && equiposDisponibles.length > 0) {
      setFormData(prev => ({
        ...prev,
        equipo: equiposDisponibles[0]
      }));
    }
  }, [equiposDisponibles, equipoSeleccionadoDisponible]);

  return (
    <div className="estudiante-view">
      <h2>Registro de Equipo</h2>
      
      {mensaje.texto && (
        <div className={`alert alert-${mensaje.tipo} ${mensaje.tipo === 'error' ? 'alert-danger' : mensaje.tipo === 'success' ? 'alert-success' : 'alert-info'}`}>
          <div className="alert-content">
            {mensaje.tipo === 'error' && <span className="alert-icon">⚠️</span>}
            {mensaje.tipo === 'success' && <span className="alert-icon">✓</span>}
            {mensaje.tipo === 'info' && <span className="alert-icon">ℹ️</span>}
            <span>{mensaje.texto}</span>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="nombre">Nombre Completo:</label>
          <input
            type="text"
            id="nombre"
            name="nombre"
            value={formData.nombre}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="Ingrese su nombre completo"
            disabled={registroExitoso}
            className={errores.nombre ? 'error' : ''}
          />
          {errores.nombre && <span className="error-message">{errores.nombre}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="codigo">Código de Estudiante:</label>
          <input
            type="text"
            id="codigo"
            name="codigo"
            value={formData.codigo}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="Ingrese su código de estudiante"
            disabled={registroExitoso}
            className={errores.codigo ? 'error' : ''}
          />
          {errores.codigo && <span className="error-message">{errores.codigo}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="laboratorio">Laboratorio:</label>
          <select
            id="laboratorio"
            name="laboratorio"
            value={formData.laboratorio}
            onChange={handleChange}
            disabled={registroExitoso}
            className={errores.laboratorio ? 'error' : ''}
          >
            <option value="Lab 1">Laboratorio 1</option>
            <option value="Lab 2">Laboratorio 2</option>
            <option value="Lab 3">Laboratorio 3</option>
          </select>
          {errores.laboratorio && <span className="error-message">{errores.laboratorio}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="equipo">Número de Equipo:</label>
          <select
            id="equipo"
            name="equipo"
            value={formData.equipo}
            onChange={handleChange}
            disabled={registroExitoso || equiposDisponibles.length === 0}
            className={errores.equipo ? 'error' : ''}
          >
            {equiposDisponibles.length > 0 ? (
              equiposDisponibles.map(pc => (
                <option key={pc} value={pc}>{pc}</option>
              ))
            ) : (
              <option>No hay equipos disponibles</option>
            )}
          </select>
          {errores.equipo && <span className="error-message">{errores.equipo}</span>}
          {equiposDisponibles.length === 0 && (
            <p className="info-message">No hay equipos disponibles en este laboratorio</p>
          )}
        </div>

        <button 
          type="submit" 
          disabled={registroExitoso || equiposDisponibles.length === 0}
        >
          {registroExitoso ? 'Registrado' : 'Registrar Equipo'}
        </button>
      </form>
    </div>
  );
}

export default EstudianteView;
