import React, { useState, useEffect } from 'react';
import { socket } from '../utils/socket';
import '../DocenteView.css';

function DocenteView() {
  const [notificacion, setNotificacion] = useState({ texto: '', tipo: '', timestamp: null });
  const [equiposOcupados, setEquiposOcupados] = useState(new Map());
  const [historial, setHistorial] = useState([]);
  const [vistaActiva, setVistaActiva] = useState('equipos'); // 'equipos' o 'historial'
  const [filtroLaboratorio, setFiltroLaboratorio] = useState('todos');
  const [busqueda, setBusqueda] = useState('');

  // Obtener lista única de laboratorios para el filtro
  const laboratorios = ['todos', ...new Set(historial.map(r => r.laboratorio))];

  // Filtrar el historial según los criterios seleccionados
  const historialFiltrado = historial.filter(registro => {
    const cumpleLaboratorio = filtroLaboratorio === 'todos' || registro.laboratorio === filtroLaboratorio;
    const cumpleBusqueda = !busqueda || 
      Object.values(registro).some(valor => 
        String(valor).toLowerCase().includes(busqueda.toLowerCase())
      );
    return cumpleLaboratorio && cumpleBusqueda;
  });

  useEffect(() => {
    // Obtener el estado actual al cargar
    const obtenerEstadoInicial = async () => {
      try {
        const response = await fetch('http://localhost:3000/api/equipos/estado', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include' // Incluir credenciales si es necesario
        });
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        // Convertir el array de equipos ocupados a un Map
        const equiposMap = new Map();
        (data.equiposOcupados || []).forEach(equipo => {
          const clave = `${equipo.laboratorio}-${equipo.equipo}`;
          equiposMap.set(clave, equipo);
        });
        setEquiposOcupados(equiposMap);
        setHistorial(data.historial || []);
      } catch (error) {
        console.error('Error al obtener el estado inicial:', error);
        // Mostrar un mensaje de error al usuario
        setNotificacion({
          mensaje: 'Error al conectar con el servidor. Asegúrate de que el servidor esté en ejecución.',
          tipo: 'error',
          timestamp: new Date().toISOString()
        });
      }
    };

    obtenerEstadoInicial();
  }, []);

  useEffect(() => {
    if (notificacion.texto) {
      const timer = setTimeout(() => {
        setNotificacion({ texto: '', tipo: '', timestamp: null });
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [notificacion]);

  // Escuchar actualizaciones en tiempo real
  const handleEquipoRegistrado = (data) => {
    // Mostrar notificación
    setNotificacion({
      texto: `Nuevo registro: ${data.nombreEstudiante} en ${data.equipo}`,
      tipo: 'success',
      timestamp: new Date().toISOString()
    });

    // Actualizar estado de equipos ocupados
    setEquiposOcupados(prev => {
      const nuevoEstado = new Map(prev);
      const clave = `${data.laboratorio}-${data.equipo}`;
      nuevoEstado.set(clave, data);
      return nuevoEstado;
    });
    
    // Actualizar historial
    setHistorial(prev => [data, ...prev]);
  };

  const handleEquipoLiberado = ({ laboratorio, equipo }) => {
    const clave = `${laboratorio}-${equipo}`;
    
    // Actualizar estado de equipos ocupados
    setEquiposOcupados(prev => {
      const nuevoEstado = new Map(prev);
      nuevoEstado.delete(clave);
      return nuevoEstado;
    });
    
    // Mostrar notificación
    setNotificacion({
      texto: `Equipo ${equipo} liberado en ${laboratorio}`,
      tipo: 'success',
      timestamp: new Date().toISOString()
    });
  };

  useEffect(() => {
    socket.on('equipo:registrado', handleEquipoRegistrado);
    socket.on('equipo:liberado', handleEquipoLiberado);

    return () => {
      socket.off('equipo:registrado', handleEquipoRegistrado);
      socket.off('equipo:liberado', handleEquipoLiberado);
    };
  }, []);

  const liberarEquipo = (equipo) => {
    if (window.confirm(`¿Está seguro de liberar el equipo ${equipo.equipo} en ${equipo.laboratorio}?`)) {
      socket.emit('equipo:liberar', {
        laboratorio: equipo.laboratorio,
        equipo: equipo.equipo
      });
    }
  };

  const formatearFecha = (fechaISO) => {
    const fecha = new Date(fechaISO);
    return fecha.toLocaleString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  // Función para exportar el historial a CSV
  const exportarACSV = () => {
    if (historialFiltrado.length === 0) return;
    
    // Crear encabezados
    const headers = ['Hora', 'Laboratorio', 'Equipo', 'Estudiante', 'Código'];
    
    // Crear filas de datos
    const filas = historialFiltrado.map(registro => [
      formatearFecha(registro.timestamp),
      `"${registro.laboratorio}"`,
      `"${registro.equipo}"`,
      `"${registro.nombreEstudiante}"`,
      `"${registro.codigo}"`
    ].join(','));
    
    // Crear contenido CSV
    const contenidoCSV = [headers.join(','), ...filas].join('\n');
    
    // Crear y descargar archivo
    const blob = new Blob(["\uFEFF" + contenidoCSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `historial_equipos_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
  };

  return (
    <div className="docente-view">
      <h2>Panel de Control - Docente</h2>
      
      {/* Notificación flotante */}
      {notificacion.texto && (
        <div className={`notificacion-flotante ${notificacion.tipo}`}>
          <div className="notificacion-contenido">
            <div className="notificacion-icono">
              {notificacion.tipo === 'error' ? '⚠️' : 
               notificacion.tipo === 'success' ? '✓' : 'ℹ️'}
            </div>
            <div className="notificacion-texto">
              <p>{notificacion.texto}</p>
              <small>{new Date(notificacion.timestamp).toLocaleTimeString()}</small>
            </div>
          </div>
          <button 
            className="cerrar-notificacion"
            onClick={() => setNotificacion({ texto: '', tipo: '', timestamp: null })}
            aria-label="Cerrar notificación"
          >
            &times;
          </button>
        </div>
      )}

      <div className="vista-selector">
        <button 
          className={`vista-boton ${vistaActiva === 'equipos' ? 'activo' : ''}`}
          onClick={() => setVistaActiva('equipos')}
        >
          Equipos Ocupados
        </button>
        <button 
          className={`vista-boton ${vistaActiva === 'historial' ? 'activo' : ''}`}
          onClick={() => setVistaActiva('historial')}
        >
          Historial de Registros
        </button>
      </div>

      <div className="dashboard">
        {vistaActiva === 'equipos' ? (
          <>
            <div className="dashboard-header">
              <h3>Equipos Ocupados: {equiposOcupados.size}</h3>
              <div className="resumen-equipos">
                {['Lab 1', 'Lab 2', 'Lab 3'].map(lab => {
                  const count = Array.from(equiposOcupados.values()).filter(
                    e => e.laboratorio === lab
                  ).length;
                  return (
                    <span key={lab} className="resumen-item">
                      {lab}: {count}
                    </span>
                  );
                })}
              </div>
            </div>
            
            {Array.from(equiposOcupados.values()).length === 0 ? (
              <p className="sin-registros">No hay equipos ocupados en este momento.</p>
            ) : (
              <div className="equipos-lista">
                {Array.from(equiposOcupados.values()).map((equipo, index) => (
                  <div key={`${equipo.laboratorio}-${equipo.equipo}-${index}`} className="equipo-tarjeta">
                    <div className="equipo-info">
                      <div className="equipo-header">
                        <h4>{equipo.equipo}</h4>
                        <span className={`estado-badge ${equipo.estado || 'ocupado'}`}>
                          {equipo.estado || 'Ocupado'}
                        </span>
                      </div>
                      <p className="laboratorio">{equipo.laboratorio}</p>
                      <p className="estudiante">{equipo.nombreEstudiante}</p>
                      <p className="codigo">Código: {equipo.codigo}</p>
                      <p className="tiempo">
                        <i className="icono-reloj">🕒</i> 
                        {formatearFecha(equipo.timestamp)}
                      </p>
                      <p className="tiempo-transcurrido">
                        {calcularTiempoTranscurrido(equipo.timestamp)}
                      </p>
                    </div>
                    <button 
                      className="liberar-btn"
                      onClick={() => liberarEquipo(equipo)}
                      title="Liberar equipo"
                    >
                      <span className="icono-liberar">🚪</span> Liberar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="historial-header">
              <h3>Historial de Registros</h3>
              <div className="filtros-historial">
                <div className="filtro-grupo">
                  <label htmlFor="filtro-laboratorio">Laboratorio:</label>
                  <select 
                    id="filtro-laboratorio"
                    value={filtroLaboratorio}
                    onChange={(e) => setFiltroLaboratorio(e.target.value)}
                  >
                    <option value="todos">Todos los laboratorios</option>
                    {laboratorios
                      .filter(lab => lab !== 'todos')
                      .map(lab => (
                        <option key={lab} value={lab}>{lab}</option>
                      ))}
                  </select>
                </div>
                <div className="filtro-grupo">
                  <label htmlFor="busqueda">Buscar:</label>
                  <input
                    type="text"
                    id="busqueda"
                    placeholder="Equipo, estudiante o código..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                  />
                </div>
                <button 
                  className="exportar-btn"
                  onClick={exportarACSV}
                  disabled={historialFiltrado.length === 0}
                  title="Exportar a CSV"
                >
                  📥 Exportar
                </button>
              </div>
            </div>
            
            {historialFiltrado.length === 0 ? (
              <p className="sin-registros">No se encontraron registros con los filtros seleccionados.</p>
            ) : (
              <div className="historial-tabla-container">
                <table className="historial-tabla">
                  <thead>
                    <tr>
                      <th>Hora</th>
                      <th>Laboratorio</th>
                      <th>Equipo</th>
                      <th>Estudiante</th>
                      <th>Código</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historialFiltrado.map((registro, index) => {
                      const estaOcupado = Array.from(equiposOcupados.values()).some(eq => 
                        eq.equipo === registro.equipo && eq.laboratorio === registro.laboratorio
                      );
                      
                      return (
                        <tr 
                          key={`hist-${index}`}
                          className={estaOcupado ? 'fila-activa' : ''}
                        >
                          <td>{formatearFecha(registro.timestamp)}</td>
                          <td>{registro.laboratorio}</td>
                          <td>{registro.equipo}</td>
                          <td>{registro.nombreEstudiante}</td>
                          <td>{registro.codigo}</td>
                          <td>
                            {estaOcupado && (
                              <button 
                                className="accion-btn liberar"
                                onClick={() => liberarEquipo(registro)}
                                title="Liberar equipo"
                              >
                                🚪
                              </button>
                            )}
                            <button 
                              className="accion-btn"
                              onClick={() => {
                                // Copiar al portapapeles
                                const texto = `Equipo: ${registro.equipo}\n` +
                                  `Laboratorio: ${registro.laboratorio}\n` +
                                  `Estudiante: ${registro.nombreEstudiante}\n` +
                                  `Código: ${registro.codigo}\n` +
                                  `Hora: ${formatearFecha(registro.timestamp)}`;
                                navigator.clipboard.writeText(texto);
                                
                                // Mostrar notificación
                                setNotificacion({
                                  mensaje: 'Información copiada al portapapeles',
                                  timestamp: new Date().toISOString()
                                });
                                
                                setTimeout(() => setNotificacion(null), 2000);
                              }}
                              title="Copiar información"
                            >
                              📋
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                
                <div className="paginacion">
                  <span>
                    Mostrando {historialFiltrado.length} de {historial.length} registros
                  </span>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// Función auxiliar para calcular el tiempo transcurrido
function calcularTiempoTranscurrido(fechaISO) {
  const ahora = new Date();
  const fecha = new Date(fechaISO);
  const segundos = Math.floor((ahora - fecha) / 1000);
  
  const minutos = Math.floor(segundos / 60);
  const horas = Math.floor(minutos / 60);
  const dias = Math.floor(horas / 24);
  
  if (dias > 0) {
    return `Hace ${dias} día${dias > 1 ? 's' : ''}`;
  } else if (horas > 0) {
    return `Hace ${horas} hora${horas > 1 ? 's' : ''}`;
  } else if (minutos > 0) {
    return `Hace ${minutos} minuto${minutos > 1 ? 's' : ''}`;
  } else {
    return 'Hace unos segundos';
  }
}

export default DocenteView;
