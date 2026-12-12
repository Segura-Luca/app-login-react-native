<?php
/**
 * API CRUD de Usuarios en PHP
 * GET:    Listar usuarios o ver un usuario (?id=1)
 * PUT:    Editar datos personales de un usuario
 * DELETE: Eliminar un usuario (?id=1 o en JSON {id: 1})
 */

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'];
$inputRaw = file_get_contents('php://input');
$data = json_decode($inputRaw, true);

// -------------------------------------------------------------
// MODO SIMULACIÓN (SI MYSQL NO ESTÁ CONECTADO)
// -------------------------------------------------------------
if ($pdo === null) {
    if ($method === 'GET') {
        echo json_encode([
            'success' => true,
            'message' => 'Lista de usuarios (Modo Simulación)',
            'usuarios' => [
                [
                    'id' => 1,
                    'nombre' => 'Administrador del Sistema',
                    'usuario' => 'admin',
                    'email' => 'admin@sistema.com',
                    'telefono' => '+54 11 9876-5432',
                    'rol' => 'Administrador',
                    'fecha_registro' => '2026-10-18'
                ],
                [
                    'id' => 2,
                    'nombre' => 'Juan Pérez Rodríguez',
                    'usuario' => 'juanp',
                    'email' => 'juan.perez@correo.com',
                    'telefono' => '+54 11 1234-5678',
                    'rol' => 'Usuario',
                    'fecha_registro' => '2026-10-18'
                ],
                [
                    'id' => 3,
                    'nombre' => 'María González López',
                    'usuario' => 'maria',
                    'email' => 'maria.gonzalez@correo.com',
                    'telefono' => '+54 11 5555-8888',
                    'rol' => 'Usuario',
                    'fecha_registro' => '2026-10-18'
                ]
            ]
        ]);
        exit;
    }

    if ($method === 'PUT' || $method === 'POST') {
        echo json_encode([
            'success' => true,
            'message' => 'Datos actualizados con éxito (Modo Simulado)',
            'usuario' => $data
        ]);
        exit;
    }

    if ($method === 'DELETE') {
        echo json_encode([
            'success' => true,
            'message' => 'Usuario eliminado correctamente (Modo Simulado)'
        ]);
        exit;
    }
}

// -------------------------------------------------------------
// OPERACIONES CON MYSQL
// -------------------------------------------------------------
try {
    // 1. GET: Listar todos los usuarios o uno en particular
    if ($method === 'GET') {
        if (isset($_GET['id'])) {
            $stmt = $pdo->prepare("SELECT id, nombre, usuario, email, telefono, rol, fecha_registro FROM usuarios WHERE id = ?");
            $stmt->execute([(int)$_GET['id']]);
            $user = $stmt->fetch();
            if ($user) {
                echo json_encode(['success' => true, 'usuario' => $user]);
            } else {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Usuario no encontrado']);
            }
        } else {
            $stmt = $pdo->query("SELECT id, nombre, usuario, email, telefono, rol, fecha_registro FROM usuarios ORDER BY id ASC");
            $users = $stmt->fetchAll();
            echo json_encode(['success' => true, 'usuarios' => $users]);
        }
        exit;
    }

    // 2. PUT o POST con action=update: Editar datos de usuario
    if ($method === 'PUT' || ($method === 'POST' && isset($data['action']) && $data['action'] === 'update')) {
        $id       = isset($data['id']) ? (int)$data['id'] : 0;
        $nombre   = isset($data['nombre']) ? trim($data['nombre']) : '';
        $usuario  = isset($data['usuario']) ? trim($data['usuario']) : '';
        $email    = isset($data['email']) ? trim($data['email']) : '';
        $telefono = isset($data['telefono']) ? trim($data['telefono']) : '';
        $rol      = isset($data['rol']) ? trim($data['rol']) : '';
        $password = isset($data['password']) && !empty($data['password']) ? $data['password'] : null;

        if ($id <= 0 || empty($nombre) || empty($usuario) || empty($email)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'ID, Nombre, Usuario y Correo son obligatorios.']);
            exit;
        }

        // Validar unicidad de usuario y email en otros registros
        $checkStmt = $pdo->prepare("SELECT id FROM usuarios WHERE (usuario = :user OR email = :email) AND id != :id LIMIT 1");
        $checkStmt->execute(['user' => $usuario, 'email' => $email, 'id' => $id]);
        if ($checkStmt->fetch()) {
            http_response_code(409);
            echo json_encode(['success' => false, 'message' => 'El nombre de usuario o correo ya está en uso por otra cuenta.']);
            exit;
        }

        // Construir consulta según si se envió nueva contraseña o no
        if ($password) {
            $hashed = password_hash($password, PASSWORD_BCRYPT);
            if (!empty($rol)) {
                $updateStmt = $pdo->prepare("UPDATE usuarios SET nombre = ?, usuario = ?, email = ?, telefono = ?, rol = ?, password = ? WHERE id = ?");
                $updateStmt->execute([$nombre, $usuario, $email, $telefono, $rol, $hashed, $id]);
            } else {
                $updateStmt = $pdo->prepare("UPDATE usuarios SET nombre = ?, usuario = ?, email = ?, telefono = ?, password = ? WHERE id = ?");
                $updateStmt->execute([$nombre, $usuario, $email, $telefono, $hashed, $id]);
            }
        } else {
            if (!empty($rol)) {
                $updateStmt = $pdo->prepare("UPDATE usuarios SET nombre = ?, usuario = ?, email = ?, telefono = ?, rol = ? WHERE id = ?");
                $updateStmt->execute([$nombre, $usuario, $email, $telefono, $rol, $id]);
            } else {
                $updateStmt = $pdo->prepare("UPDATE usuarios SET nombre = ?, usuario = ?, email = ?, telefono = ? WHERE id = ?");
                $updateStmt->execute([$nombre, $usuario, $email, $telefono, $id]);
            }
        }

        // Obtener usuario actualizado
        $fetchStmt = $pdo->prepare("SELECT id, nombre, usuario, email, telefono, rol, fecha_registro FROM usuarios WHERE id = ?");
        $fetchStmt->execute([$id]);
        $updatedUser = $fetchStmt->fetch();

        echo json_encode([
            'success' => true,
            'message' => 'Datos actualizados exitosamente en la base de datos.',
            'usuario' => $updatedUser
        ]);
        exit;
    }

    // 3. DELETE o POST con action=delete: Eliminar usuario
    if ($method === 'DELETE' || ($method === 'POST' && isset($data['action']) && $data['action'] === 'delete')) {
        $id = isset($_GET['id']) ? (int)$_GET['id'] : (isset($data['id']) ? (int)$data['id'] : 0);

        if ($id <= 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'ID de usuario inválido para eliminar.']);
            exit;
        }

        $deleteStmt = $pdo->prepare("DELETE FROM usuarios WHERE id = ?");
        $deleteStmt->execute([$id]);

        echo json_encode([
            'success' => true,
            'message' => 'Usuario eliminado correctamente de la base de datos.'
        ]);
        exit;
    }

    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Método no soportado.']);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Error en la base de datos: ' . $e->getMessage()]);
}
