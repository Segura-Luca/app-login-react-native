# 📱 Acceso de Usuarios · React Native + Expo

App móvil de autenticación y gestión de usuarios con roles. Funciona en Android, iOS (Expo Go) y en el navegador.

**Stack:** React Native 0.86 · Expo SDK 57 · TypeScript · MySQL / MariaDB · Backend en Node.js (Express + bcrypt) o en PHP (PDO)

## Funcionalidades

- **Login** con usuario o correo y contraseña, con opción de mostrar/ocultar la contraseña.
- **Registro**: nombre, alias, correo, teléfono y contraseña. Toda cuenta nueva se crea con rol *Usuario*.
- **Pantalla de bienvenida** con los datos del usuario (pasados por props), y opciones para **editar sus datos** o **eliminar su cuenta**.
- **Panel de administración** (rol *Administrador*): lista de usuarios para editar sus datos, rol o contraseña, o eliminarlos.
- **Modo sin base de datos** para probar la app sin levantar el backend.
- **Configuración de la URL de la API** desde la propia app, para usarla desde el celular en la red local.
- Contraseñas guardadas con **bcrypt** y consultas parametrizadas.

## Estructura

```
App.tsx                  navegación entre pantallas y estado de sesión
src/
├── screens/             LoginScreen · RegisterScreen · WelcomeScreen
├── config/api.ts        URLs de la API según la plataforma
├── types/user.ts        tipos compartidos
└── utils/alert.ts       alertas que funcionan también en web
backend-nodejs/          API en Express (recomendada)
backend/                 la misma API en PHP + database.sql
```

## Cómo correrlo

Requisitos: Node.js 20+ y MySQL o MariaDB.

**1. Base de datos.** Crea `sistema_usuarios` con 3 usuarios de prueba (contraseña `123456`; `admin` es administrador):

```bash
mysql -u root -p < backend/database.sql
```

**2. Backend.** Elegí uno de los dos; ambos exponen la misma API en el puerto 8000:

```bash
# Node.js
cd backend-nodejs
npm install
DB_USER=root DB_PASSWORD=tu_clave npm start

# o PHP 8+
cd backend
php -S 0.0.0.0:8000
```

Variables del backend Node: `PORT`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`.

**3. App:**

```bash
npm install
npm run web        # en el navegador
npm start          # escaneá el QR con Expo Go
```

En el celular, tocá **Configurar API** y poné la IP de tu PC (por ejemplo `http://192.168.1.10:8000/login.php`).

## API

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/login.php` | `{ usuario, password }` |
| POST | `/register.php` | `{ nombre, usuario, email, telefono, password }` |
| GET | `/users.php` | Lista de usuarios (o `?id=N`) |
| PUT | `/users.php` | Editar usuario (`{ id, nombre, usuario, email, telefono, rol?, password? }`) |
| DELETE | `/users.php?id=N` | Eliminar usuario |

> **Nota:** es un proyecto educativo. La API no usa tokens de sesión, así que no está lista para producción. El siguiente paso sería agregar JWT y validar el rol en el servidor.

---

Hecho por Luca Segura en 2026, como trabajo práctico de React Native.
