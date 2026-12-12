-- ========================================================
-- Script de Base de Datos para el Sistema de Acceso
-- Compatible con MySQL / MariaDB (XAMPP, WAMP, LAMP)
-- ========================================================

CREATE DATABASE IF NOT EXISTS sistema_usuarios
CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE sistema_usuarios;

-- Tabla de Usuarios
CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    usuario VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    telefono VARCHAR(25) DEFAULT NULL,
    password VARCHAR(255) NOT NULL,
    rol VARCHAR(50) DEFAULT 'Usuario',
    fecha_registro DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Limpiar datos previos si existen
TRUNCATE TABLE usuarios;

-- Inserción de usuarios de prueba (Contraseñas con hash bcrypt de '123456')
-- Hash generado con password_hash('123456', PASSWORD_BCRYPT)
INSERT INTO usuarios (id, nombre, usuario, email, telefono, password, rol, fecha_registro) VALUES
(1, 'Administrador del Sistema', 'admin', 'admin@sistema.com', '+54 11 9876-5432', '$2y$10$GT2Ija.tRRlxosA1TUaVueeDku52jP.6X.9/Vz7U045Tj5HXjaWEu', 'Administrador', NOW()),
(2, 'Juan Pérez Rodríguez', 'juanp', 'juan.perez@correo.com', '+54 11 1234-5678', '$2y$10$GT2Ija.tRRlxosA1TUaVueeDku52jP.6X.9/Vz7U045Tj5HXjaWEu', 'Usuario', NOW()),
(3, 'María González López', 'maria', 'maria.gonzalez@correo.com', '+54 11 5555-8888', '$2y$10$GT2Ija.tRRlxosA1TUaVueeDku52jP.6X.9/Vz7U045Tj5HXjaWEu', 'Usuario', NOW());

-- Nota: Todas las contraseñas de prueba son: 123456
