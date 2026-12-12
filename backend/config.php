<?php
/**
 * Configuración de Conexión a la Base de Datos MySQL
 * Compatible con XAMPP, WAMP o LAMP
 */

$host = '127.0.0.1';        // Servidor de base de datos
$port = 3306;               // Puerto de MySQL
$db   = 'sistema_usuarios';  // Nombre de la base de datos
$user = 'root';             // Usuario por defecto en XAMPP/WAMP
$pass = '';                 // Contraseña (vacía por defecto en XAMPP/WAMP)
$charset = 'utf8mb4';

$dsn = "mysql:host=$host;port=$port;dbname=$db;charset=$charset";
$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
];

$pdo = null;
$dbConnectionError = null;

try {
    $pdo = new PDO($dsn, $user, $pass, $options);
} catch (PDOException $e) {
    // Guardamos el error para permitir modo demostración si MySQL no está encendido
    $pdo = null;
    $dbConnectionError = $e->getMessage();
}
