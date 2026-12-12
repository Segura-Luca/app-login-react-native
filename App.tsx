import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { UserData } from './src/types/user';
import { LoginScreen } from './src/screens/LoginScreen';
import { WelcomeScreen } from './src/screens/WelcomeScreen';
import { RegisterScreen } from './src/screens/RegisterScreen';
import { getDefaultApiUrl } from './src/config/api';

export default function App() {
  // Control de navegación / paginación: 'login' | 'register' | 'welcome'
  const [currentScreen, setCurrentScreen] = useState<'login' | 'register' | 'welcome'>('login');

  // Estado que almacena la información del usuario autenticado
  const [currentUser, setCurrentUser] = useState<UserData | null>(null);

  // Configuración global de URL de la API y Modo Sin Base de Datos
  const [apiUrl, setApiUrl] = useState<string>(getDefaultApiUrl());
  const [mockMode, setMockMode] = useState<boolean>(false);

  // Base de datos en memoria para el Modo Simulación (permite crear, editar, eliminar sin MySQL)
  const [mockUsers, setMockUsers] = useState<Record<string, { pass: string; user: UserData }>>({
    admin: {
      pass: '123456',
      user: {
        id: 1,
        nombre: 'Administrador del Sistema',
        usuario: 'admin',
        email: 'admin@sistema.com',
        telefono: '+54 11 9876-5432',
        rol: 'Administrador',
        fecha_registro: '2026-10-18',
      },
    },
    juanp: {
      pass: '123456',
      user: {
        id: 2,
        nombre: 'Juan Pérez Rodríguez',
        usuario: 'juanp',
        email: 'juan.perez@correo.com',
        telefono: '+54 11 1234-5678',
        rol: 'Usuario',
        fecha_registro: '2026-10-18',
      },
    },
  });

  // Manejador del login exitoso
  const handleLoginSuccess = (user: UserData) => {
    setCurrentUser(user);
    setCurrentScreen('welcome');
  };

  // Manejador del cierre de sesión
  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentScreen('login');
  };

  // Manejador de agregar nuevo usuario registrado
  const handleAddMockUser = (user: UserData, pass: string) => {
    setMockUsers((prev) => ({
      ...prev,
      [user.usuario.toLowerCase()]: { pass, user },
    }));
  };

  // Manejador de actualización de usuario (Admin o propio usuario)
  const handleMockUpdateUser = (updated: UserData) => {
    setMockUsers((prev) => {
      const copy = { ...prev };
      // Buscar la clave correspondiente al ID
      for (const key of Object.keys(copy)) {
        if (copy[key].user.id === updated.id) {
          copy[key] = { ...copy[key], user: updated };
          break;
        }
      }
      return copy;
    });

    if (currentUser && currentUser.id === updated.id) {
      setCurrentUser(updated);
    }
  };

  // Manejador de eliminación de usuario (Admin o propio usuario)
  const handleMockDeleteUser = (userId: number | string) => {
    setMockUsers((prev) => {
      const copy = { ...prev };
      for (const key of Object.keys(copy)) {
        if (copy[key].user.id === userId) {
          delete copy[key];
          break;
        }
      }
      return copy;
    });

    if (currentUser && currentUser.id === userId) {
      handleLogout();
    }
  };

  const mockUsersList = Object.values(mockUsers).map((entry) => entry.user);

  return (
    <View style={styles.container}>
      <StatusBar style="auto" />

      {/* 
        PAGINACIÓN / CONTROL DE PANTALLAS:
        1. 'register' -> Formulario para crear nueva cuenta
        2. 'login'    -> Formulario principal de acceso
        3. 'welcome'  -> Pantalla de bienvenida con datos pasados por PROPS:
                         <WelcomeScreen user={currentUser} ... />
      */}
      {currentScreen === 'register' && (
        <RegisterScreen
          apiUrl={apiUrl}
          mockMode={mockMode}
          onNavigateToLogin={() => setCurrentScreen('login')}
          onRegisterSuccess={(newUser) => {
            setCurrentScreen('login');
          }}
          onAddMockUser={handleAddMockUser}
        />
      )}

      {currentScreen === 'login' && (
        <LoginScreen
          apiUrl={apiUrl}
          setApiUrl={setApiUrl}
          mockMode={mockMode}
          setMockMode={setMockMode}
          mockUsers={mockUsers}
          onNavigateToRegister={() => setCurrentScreen('register')}
          onLoginSuccess={handleLoginSuccess}
        />
      )}

      {currentScreen === 'welcome' && currentUser !== null && (
        <WelcomeScreen
          user={currentUser}
          onLogout={handleLogout}
          onUpdateCurrentUser={(updated) => setCurrentUser(updated)}
          apiUrl={apiUrl}
          mockMode={mockMode}
          mockUsersList={mockUsersList}
          onMockUpdateUser={handleMockUpdateUser}
          onMockDeleteUser={handleMockDeleteUser}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
});
