<div align="center">
  <h1>🔬 Sistema de Gestión de Laboratorios</h1>
  <p>
    Aplicación web para la gestión de equipos de laboratorio con autenticación de usuarios y seguimiento en tiempo real.
  </p>
  
  ![GitHub last commit](https://img.shields.io/github/last-commit/yourusername/sistema-laboratorios/main?style=flat-square)
  ![GitHub repo size](https://img.shields.io/github/repo-size/yourusername/sistema-laboratorios?style=flat-square)
  ![GitHub](https://img.shields.io/github/license/yourusername/sistema-laboratorios?style=flat-square)
  
  [![Node.js](https://img.shields.io/badge/Node.js-16.x-339933?logo=node.js&style=flat-square)](https://nodejs.org/)
  [![React](https://img.shields.io/badge/React-18.x-61DAFB?logo=react&style=flat-square)](https://reactjs.org/)
  [![Socket.IO](https://img.shields.io/badge/Socket.IO-4.x-010101?logo=socket.io&style=flat-square)](https://socket.io/)
  
  [Ver Demo](#-demo) | [Características](#-características) | [Instalación](#-instalación) | [Uso](#-uso) | [Estructura del Proyecto](#-estructura-del-proyecto) | [Contribuir](#-contribuir) | [Licencia](#-licencia)
</div>

## 📋 Tabla de Contenidos
- [Demo](#-demo)
- [Características](#-características)
- [Tecnologías](#-tecnologías)
- [Requisitos del Sistema](#-requisitos-del-sistema)
- [Instalación](#-instalación)
- [Configuración](#-configuración)
- [Uso](#-uso)
- [Estructura del Proyecto](#-estructura-del-proyecto)
- [Despliegue](#-despliegue)
- [Contribuir](#-contribuir)
- [Licencia](#-licencia)
- [Contacto](#-contacto)

## 🚀 Demo
[Enlace a la demo en vivo](https://tudemo.com) *(próximamente)*

![Captura de pantalla](frontend/public/screenshot.png)

## ✨ Características
- **Autenticación de usuarios** (Estudiantes y Docentes)
- **Registro en tiempo real** de uso de equipos
- **Panel de control para docentes** con vista general
- **Notificaciones en tiempo real** usando Socket.IO
- **Exportación de datos** a CSV
- **Interfaz intuitiva y responsiva**
- **Sistema de búsqueda y filtrado** avanzado

## 🛠 Tecnologías
- **Frontend**:
  - React.js 18
  - React Router DOM
  - Socket.IO Client
  - Tailwind CSS
  - Axios
  
- **Backend**:
  - Node.js
  - Express.js
  - Socket.IO
  - MongoDB (con Mongoose)
  - JWT para autenticación

## 💻 Requisitos del Sistema
- Node.js 16.x o superior
- npm 8.x o superior
- MongoDB 5.0 o superior
- Navegador web moderno (Chrome, Firefox, Edge, Safari)

## 🚀 Instalación

### 1. Clonar el repositorio
```bash
git clone https://github.com/tu-usuario/sistema-laboratorios.git
cd sistema-laboratorios
```

### 2. Instalar dependencias del backend
```bash
cd backend
npm install
```

### 3. Instalar dependencias del frontend
```bash
cd ../frontend
npm install
```

### 4. Configuración

#### Backend
Crea un archivo `.env` en la carpeta `backend` con las siguientes variables:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/laboratorios
JWT_SECRET=tu_clave_secreta_aqui
NODE_ENV=development
```

#### Frontend
Crea un archivo `.env` en la carpeta `frontend` con:

```env
REACT_APP_API_URL=http://localhost:3000
REACT_APP_SOCKET_URL=http://localhost:3000
```

## 🏃‍♂️ Uso

### 1. Iniciar el servidor de base de datos
Asegúrate de tener MongoDB ejecutándose localmente.

### 2. Iniciar el backend
```bash
cd backend
npm run dev
```

### 3. Iniciar el frontend
En una nueva terminal:
```bash
cd frontend
npm start
```

La aplicación estará disponible en:
- Frontend: http://localhost:5173
- Backend API: http://localhost:3000

## 📁 Estructura del Proyecto
```
sistema-laboratorios/
├── backend/               # Código del servidor
│   ├── config/           # Configuraciones
│   ├── controllers/      # Controladores
│   ├── models/           # Modelos de MongoDB
│   ├── routes/           # Rutas de la API
│   ├── socket/           # Lógica de Socket.IO
│   ├── utils/            # Utilidades
│   ├── .env.example      # Variables de entorno de ejemplo
│   └── server.js         # Punto de entrada del servidor
│
├── frontend/             # Aplicación React
│   ├── public/           # Archivos estáticos
│   └── src/
│       ├── components/   # Componentes de React
│       ├── context/      # Contextos de React
│       ├── pages/        # Páginas de la aplicación
│       ├── services/     # Servicios API
│       ├── utils/        # Utilidades
│       └── App.jsx       # Componente principal
│
├── .gitignore           # Archivos ignorados por Git
└── README.md            # Este archivo
```

## 🌐 Despliegue

### Desplegar en Vercel (Frontend)
```bash
# Instalar Vercel CLI si no lo tienes
npm install -g vercel

# Desplegar
cd frontend
vercel
```

### Desplegar Backend en Render
1. Crea una nueva instancia de Web Service en Render
2. Conecta tu repositorio de GitHub
3. Configura las variables de entorno
4. Especifica el comando de inicio: `npm start`

## 🤝 Contribuir
¡Las contribuciones son bienvenidas! Por favor sigue estos pasos:

1. Haz un Fork del proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Haz commit de tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Haz push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia
Este proyecto está bajo la Licencia MIT. Ver el archivo `LICENSE` para más detalles.

## 📧 Contacto
Tu Nombre - [@tuusuario](https://twitter.com/edisonara) - edisonara@email.com

Enlace del Proyecto: [https://github.com/edisonara/sistema-laboratorios](https://github.com/edisonara/sistema-laboratorios)

---
<div align="center">
  Hecho con ❤️ por Edison Arambulo
</div>