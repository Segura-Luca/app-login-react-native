/**
 * Backend Node.js (Express + MySQL) para la app de login en React Native.
 *
 * Expone la MISMA API que el backend PHP (carpeta ../backend), con las mismas
 * rutas y respuestas, así la app funciona con cualquiera de los dos sin cambios:
 *   POST /login.php      → { usuario, password }
 *   POST /register.php   → { nombre, usuario, email, telefono, password }
 *   GET  /users.php      → lista (o ?id=N para uno)
 *   PUT  /users.php      → editar (o POST con action=update)
 *   DELETE /users.php?id=N → eliminar (o POST con action=delete)
 *
 * Las contraseñas se guardan con bcrypt (compatible con password_hash de PHP).
 */
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const PORT = Number(process.env.PORT) || 8000;

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'sistema_usuarios',
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
});

const PUBLIC_FIELDS = 'id, nombre, usuario, email, telefono, rol, fecha_registro';

// PHP genera hashes "$2y$"; bcryptjs entiende "$2a$/$2b$" (mismo algoritmo).
const toNodeHash = (hash) => String(hash).replace(/^\$2y\$/, '$2a$');
const toPhpHash = (hash) => hash.replace(/^\$2[ab]\$/, '$2y$');
const hashPassword = async (plain) => toPhpHash(await bcrypt.hash(plain, 10));

// Express 4 no captura errores de funciones async: los pasamos a next().
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const text = (value) => (typeof value === 'string' ? value.trim() : '');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (_req, res) => {
  res.json({ success: true, message: 'API de autenticación activa' });
});

// ── Login ──────────────────────────────────────────────────────────────
app.post('/login.php', asyncHandler(async (req, res) => {
  const usuario = text(req.body.usuario);
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!usuario || !password) {
    return res.status(400).json({ success: false, message: 'El usuario y la contraseña son obligatorios.' });
  }

  const [rows] = await pool.execute(
    `SELECT ${PUBLIC_FIELDS}, password FROM usuarios WHERE usuario = ? OR email = ? LIMIT 1`,
    [usuario, usuario]
  );
  const user = rows[0];
  const ok = user && (await bcrypt.compare(password, toNodeHash(user.password)));

  if (!ok) {
    return res.status(401).json({ success: false, message: 'Usuario o contraseña incorrectos.' });
  }

  delete user.password;
  res.json({ success: true, message: 'Acceso autorizado. ¡Bienvenido(a)!', usuario: user });
}));

// ── Registro ───────────────────────────────────────────────────────────
app.post('/register.php', asyncHandler(async (req, res) => {
  const nombre = text(req.body.nombre);
  const usuario = text(req.body.usuario);
  const email = text(req.body.email);
  const telefono = text(req.body.telefono);
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!nombre || !usuario || !email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Los campos Nombre, Usuario, Correo y Contraseña son obligatorios.',
    });
  }

  const [exists] = await pool.execute('SELECT id FROM usuarios WHERE usuario = ? OR email = ? LIMIT 1', [usuario, email]);
  if (exists.length) {
    return res.status(409).json({
      success: false,
      message: 'El nombre de usuario o correo electrónico ya se encuentra registrado.',
    });
  }

  // Toda cuenta nueva nace como "Usuario"; solo un administrador puede cambiar el rol.
  const [result] = await pool.execute(
    'INSERT INTO usuarios (nombre, usuario, email, telefono, password, rol, fecha_registro) VALUES (?, ?, ?, ?, ?, ?, NOW())',
    [nombre, usuario, email, telefono, await hashPassword(password), 'Usuario']
  );
  const [rows] = await pool.execute(`SELECT ${PUBLIC_FIELDS} FROM usuarios WHERE id = ?`, [result.insertId]);

  res.json({
    success: true,
    message: 'Cuenta creada exitosamente en la base de datos. ¡Ya puedes iniciar sesión!',
    usuario: rows[0],
  });
}));

// ── Usuarios: listar / ver ─────────────────────────────────────────────
app.get('/users.php', asyncHandler(async (req, res) => {
  if (req.query.id !== undefined) {
    const [rows] = await pool.execute(`SELECT ${PUBLIC_FIELDS} FROM usuarios WHERE id = ?`, [Number(req.query.id)]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Usuario no encontrado' });
    return res.json({ success: true, usuario: rows[0] });
  }
  const [rows] = await pool.query(`SELECT ${PUBLIC_FIELDS} FROM usuarios ORDER BY id ASC`);
  res.json({ success: true, usuarios: rows });
}));

// ── Usuarios: editar / eliminar ────────────────────────────────────────
async function updateUser(req, res) {
  const id = Number(req.body.id) || 0;
  const nombre = text(req.body.nombre);
  const usuario = text(req.body.usuario);
  const email = text(req.body.email);
  const telefono = text(req.body.telefono);
  const rol = text(req.body.rol);
  const password = typeof req.body.password === 'string' && req.body.password ? req.body.password : null;

  if (id <= 0 || !nombre || !usuario || !email) {
    return res.status(400).json({ success: false, message: 'ID, Nombre, Usuario y Correo son obligatorios.' });
  }

  const [taken] = await pool.execute(
    'SELECT id FROM usuarios WHERE (usuario = ? OR email = ?) AND id != ? LIMIT 1',
    [usuario, email, id]
  );
  if (taken.length) {
    return res.status(409).json({ success: false, message: 'El nombre de usuario o correo ya está en uso por otra cuenta.' });
  }

  const fields = ['nombre = ?', 'usuario = ?', 'email = ?', 'telefono = ?'];
  const values = [nombre, usuario, email, telefono];
  if (rol) { fields.push('rol = ?'); values.push(rol); }
  if (password) { fields.push('password = ?'); values.push(await hashPassword(password)); }
  values.push(id);

  await pool.execute(`UPDATE usuarios SET ${fields.join(', ')} WHERE id = ?`, values);
  const [rows] = await pool.execute(`SELECT ${PUBLIC_FIELDS} FROM usuarios WHERE id = ?`, [id]);

  res.json({ success: true, message: 'Datos actualizados exitosamente en la base de datos.', usuario: rows[0] });
}

async function deleteUser(req, res) {
  const id = Number(req.query.id ?? req.body?.id) || 0;
  if (id <= 0) {
    return res.status(400).json({ success: false, message: 'ID de usuario inválido para eliminar.' });
  }
  await pool.execute('DELETE FROM usuarios WHERE id = ?', [id]);
  res.json({ success: true, message: 'Usuario eliminado correctamente de la base de datos.' });
}

app.put('/users.php', asyncHandler(updateUser));
app.delete('/users.php', asyncHandler(deleteUser));
app.post('/users.php', asyncHandler(async (req, res) => {
  if (req.body?.action === 'update') return updateUser(req, res);
  if (req.body?.action === 'delete') return deleteUser(req, res);
  res.status(405).json({ success: false, message: 'Método no soportado.' });
}));

// Errores de base de datos u otros inesperados (Express 4 no captura promesas solo).
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ success: false, message: 'Error en la base de datos: ' + err.message });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`API escuchando en http://localhost:${PORT}`);
});
