<?php
/**
 * API de Login en PHP para React Native - Expo
 * Recibe: JSON { "usuario": "...", "password": "..." }
 * Devuelve: JSON { "success": true|false, "message": "...", "usuario": {...} }
 */

// Cabeceras HTTP para permitir peticiones desde React Native / Expo y navegadores (CORS)
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

// Manejo de petición preflight (OPTIONS)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Solo permitir método POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'message' => 'Método no permitido. Solo se acepta POST.'
    ]);
    exit;
}

// Incluir la conexión PDO a MySQL
require_once __DIR__ . '/config.php';

// Leer el cuerpo de la petición (JSON)
$inputRaw = file_get_contents('php://input');
$data = json_decode($inputRaw, true);

// También verificar si los datos llegaron por $_POST tradicional
$usuarioInput = isset($data['usuario']) ? trim($data['usuario']) : (isset($_POST['usuario']) ? trim($_POST['usuario']) : '');
$passwordInput = isset($data['password']) ? $data['password'] : (isset($_POST['password']) ? $_POST['password'] : '');

// Validar que ambos campos estén presentes
if (empty($usuarioInput) || empty($passwordInput)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'El usuario y la contraseña son obligatorios.'
    ]);
    exit;
}

// Si la base de datos MySQL no está encendida o no se pudo conectar, permitir modo demostración
if ($pdo === null) {
    $demoUsers = [
        'admin' => [
            'id' => 1,
            'nombre' => 'Administrador (Demo sin BD)',
            'usuario' => 'admin',
            'email' => 'admin@sistema.com',
            'rol' => 'Administrador',
            'fecha_registro' => date('Y-m-d')
        ],
        'juanp' => [
            'id' => 2,
            'nombre' => 'Juan Pérez (Demo sin BD)',
            'usuario' => 'juanp',
            'email' => 'juan.perez@correo.com',
            'rol' => 'Desarrollador',
            'fecha_registro' => date('Y-m-d')
        ]
    ];

    $userKey = strtolower($usuarioInput);
    if (isset($demoUsers[$userKey]) && $passwordInput === '123456') {
        echo json_encode([
            'success' => true,
            'message' => 'Acceso autorizado (Modo demostración: MySQL apagado). ¡Bienvenido(a)!',
            'usuario' => $demoUsers[$userKey]
        ]);
        exit;
    } else {
        http_response_code(401);
        echo json_encode([
            'success' => false,
            'message' => 'Credenciales inválidas. En modo sin BD use: admin / 123456'
        ]);
        exit;
    }
}

try {
    // Buscar el usuario por su 'usuario' o por su 'email'
    $stmt = $pdo->prepare("SELECT id, nombre, usuario, email, telefono, password, rol, fecha_registro FROM usuarios WHERE usuario = :user OR email = :user LIMIT 1");
    $stmt->execute(['user' => $usuarioInput]);
    $user = $stmt->fetch();

    if ($user) {
        // Verificar si la contraseña coincide (soporta hash bcrypt y texto plano para pruebas didácticas)
        $passwordMatches = false;

        if (password_verify($passwordInput, $user['password'])) {
            $passwordMatches = true;
        } elseif ($passwordInput === $user['password']) {
            $passwordMatches = true;
        }

        if ($passwordMatches) {
            // Eliminar la contraseña antes de devolver los datos del usuario
            unset($user['password']);

            echo json_encode([
                'success' => true,
                'message' => 'Acceso autorizado. ¡Bienvenido(a)!',
                'usuario' => [
                    'id'             => (int)$user['id'],
                    'nombre'         => $user['nombre'],
                    'usuario'        => $user['usuario'],
                    'email'          => $user['email'],
                    'telefono'       => $user['telefono'] ?? '',
                    'rol'            => $user['rol'] ?? 'Usuario',
                    'fecha_registro' => $user['fecha_registro'] ?? date('Y-m-d')
                ]
            ]);
            exit;
        }
    }

    // Si no existe o la contraseña no coincide
    http_response_code(401);
    echo json_encode([
        'success' => false,
        'message' => 'Usuario o contraseña incorrectos.'
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error en la consulta: ' . $e->getMessage()
    ]);
}
