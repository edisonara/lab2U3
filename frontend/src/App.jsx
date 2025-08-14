import { useState } from 'react';
import EstudianteView from './components/EstudianteView';
import DocenteView from './components/DocenteView';
import './App.css';

function App() {
  const [view, setView] = useState('estudiante');

  return (
    <div className="app">
      <header>
        <h1>Sistema de Laboratorio de TI</h1>
        <div className="view-toggle">
          <button 
            className={view === 'estudiante' ? 'active' : ''} 
            onClick={() => setView('estudiante')}
          >
            Vista Estudiante
          </button>
          <button 
            className={view === 'docente' ? 'active' : ''} 
            onClick={() => setView('docente')}
          >
            Vista Docente
          </button>
        </div>
      </header>
      
      <main>
        {view === 'estudiante' ? <EstudianteView /> : <DocenteView />}
      </main>
    </div>
  );
}

export default App;
