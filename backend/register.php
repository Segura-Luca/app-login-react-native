<?php
/**
 * API de Registro de Usuarios en PHP
 * Recibe: JSON { "nombre": "...", "usuario": "...", "email": "...", "telefono": "...", "password": "...", "rol": "..." }
 * Devuelve: JSON { "success": true|false, "message": "...", "usuario": {...} }
 */

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'message' => 'Método no permitido. Solo se acepta POST.'
    ]);
    exit;
}

require_once __DIR__ . '/config.php';

$inputRaw = file_get_contents('php://input');
$data = json_decode($inputRaw, true);

$nombre   = isset($data['nombre']) ? trim($data['nombre']) : '';
$usuario  = isset($data['usuario']) ? trim($data['usuario']) : '';
$email    = isset($data['email']) ? trim($data['email']) : '';
$telefono = isset($data['telefono']) ? trim($data['telefono']) : '';
$password = isset($data['password']) ? $data['password'] : '';
// Todas las cuentas nuevas se crean estrictamente como 'Usuario' (ordinario).
// Solo el Administrador puede cambiar la jerarquía desde el panel de control.
$rol      = 'Usuario';

if (empty($nombre) || empty($usuario) || empty($email) || empty($password)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Los campos Nombre, Usuario, Correo y Contraseña son obligatorios.'
    ]);
    exit;
}

// Modo demostración cuando MySQL no está conectado
if ($pdo === null) {
    echo json_encode([
        'success' => true,
        'message' => 'Cuenta creada exitosamente (Modo Simulación). ¡Ahora puedes iniciar sesión!',
        'usuario' => [
            'id'             => rand(10, 999),
            'nombre'         => $nombre,
            'usuario'        => $usuario,
            'email'          => $email,
            'telefono'       => $telefono,
            'rol'            => $rol,
            'fecha_registro' => date('Y-m-d H:i:s')
        ]
    ]);
    exit;
}

try {
    // Verificar si el usuario o email ya existen
    $checkStmt = $pdo->prepare("SELECT id FROM usuarios WHERE usuario = :user OR email = :email LIMIT 1");
    $checkStmt->execute(['user' => $usuario, 'email' => $email]);
    if ($checkStmt->fetch()) {
        http_response_code(409);
        echo json_encode([
            'success' => false,
            'message' => 'El nombre de usuario o correo electrónico ya se encuentra registrado.'
        ]);
        exit;
    }

    // Hashear contraseña con BCRYPT
    $hashedPassword = password_hash($password, PASSWORD_BCRYPT);

    $insertStmt = $pdo->prepare("
        INSERT INTO usuarios (nombre, usuario, email, telefono, password, rol, fecha_registro)
        VALUES (:nombre, :usuario, :email, :telefono, :password, :rol, NOW())
    ");
    $insertStmt->execute([
        'nombre'   => $nombre,
        'usuario'  => $usuario,
        'email'    => $email,
        'telefono' => $telefono,
        'password' => $hashedPassword,
        'rol'      => $rol
    ]);

    $newId = (int)$pdo->lastInsertId();

    echo json_encode([
        'success' => true,
        'message' => 'Cuenta creada exitosamente en la base de datos. ¡Ya puedes iniciar sesión!',
        'usuario' => [
            'id'             => $newId,
            'nombre'         => $nombre,
            'usuario'        => $usuario,
            'email'          => $email,
            'telefono'       => $telefono,
            'rol'            => $rol,
            'fecha_registro' => date('Y-m-d H:i:s')
        ]
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error al registrar usuario: ' . $e->getMessage()
    ]);
}
