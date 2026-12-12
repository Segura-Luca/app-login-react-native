import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { UserData, LoginResponse } from '../types/user';

export interface LoginScreenProps {
  onLoginSuccess: (user: UserData) => void;
  onNavigateToRegister: () => void;
  apiUrl: string;
  setApiUrl: (url: string) => void;
  mockMode: boolean;
  setMockMode: (mode: boolean) => void;
  mockUsers: Record<string, { pass: string; user: UserData }>;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
  onNavigateToRegister,
  apiUrl,
  setApiUrl,
  mockMode,
  setMockMode,
  mockUsers,
}) => {
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modal para cambiar URL de API
  const [tempUrl, setTempUrl] = useState<string>(apiUrl);
  const [showConfigModal, setShowConfigModal] = useState(false);

  const handleLogin = async () => {
    // Validación básica de campos
    if (!usuario.trim() || !password.trim()) {
      setErrorMessage('Por favor ingrese su usuario y contraseña.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    // Si el modo de simulación (sin base de datos) está activo
    if (mockMode) {
      setTimeout(() => {
        setLoading(false);
        const searchKey = usuario.trim().toLowerCase();
        // Buscar por usuario o por email
        const foundEntry = Object.values(mockUsers).find(
          (u) =>
            u.user.usuario.toLowerCase() === searchKey ||
            u.user.email.toLowerCase() === searchKey
        );

        if (foundEntry && foundEntry.pass === password) {
          onLoginSuccess(foundEntry.user);
        } else {
          setErrorMessage('Usuario o contraseña incorrectos (Modo Simulación).');
        }
      }, 600);
      return;
    }

    try {
      // Petición al BackEnd (PHP, Node.js o Python)
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

      const response = await fetch(apiUrl.trim(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          usuario: usuario.trim(),
          password: password,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data: LoginResponse = await response.json();

      if (data.success && data.usuario) {
        // Éxito: Se pasa el usuario hacia la pantalla de bienvenida mediante el callback
        onLoginSuccess(data.usuario);
      } else {
        setErrorMessage(data.message || 'Credenciales inválidas.');
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        setErrorMessage('Tiempo de espera agotado. Verifique que el servidor backend esté corriendo.');
      } else {
        setErrorMessage(
          `Error al conectar con el servidor:\n${error.message || 'Verifique la URL del backend y su conexión.'}`
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemo = (user: string, pass: string) => {
    setUsuario(user);
    setPassword(pass);
    setErrorMessage(null);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Botones superiores: Modo y Configuración de URL */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={[styles.mockModeBtn, mockMode && styles.mockModeBtnActive]}
            onPress={() => {
              setMockMode(!mockMode);
              setErrorMessage(null);
            }}
          >
            <Ionicons
              name={mockMode ? 'flash' : 'flash-outline'}
              size={16}
              color={mockMode ? '#15803D' : '#64748B'}
            />
            <Text style={[styles.mockModeText, mockMode && styles.mockModeTextActive]}>
              {mockMode ? 'Modo: Sin Base de Datos' : 'Modo: Con Base de Datos'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.configBtn}
            onPress={() => {
              setTempUrl(apiUrl);
              setShowConfigModal(true);
            }}
          >
            <Ionicons name="settings-outline" size={16} color="#64748B" />
            <Text style={styles.configBtnText}>Configurar API</Text>
          </TouchableOpacity>
        </View>

        {/* Encabezado e Icono */}
        <View style={styles.header}>
          <View style={styles.logoBadge}>
            <Ionicons name="lock-closed" size={38} color="#4F46E5" />
          </View>
          <Text style={styles.title}>Acceso de Usuarios</Text>
          <Text style={styles.subtitle}>Inicie sesión para acceder al sistema</Text>
        </View>

        {/* Formulario */}
        <View style={styles.card}>
          {/* Banner de Modo Simulación */}
          {mockMode && (
            <View style={styles.mockBanner}>
              <Ionicons name="checkmark-circle" size={18} color="#16A34A" />
              <Text style={styles.mockBannerText}>
                Modo Sin Base de Datos activo. ¡Puedes probar el inicio de sesión y la navegación por Props de inmediato!
              </Text>
            </View>
          )}

          {/* Mensaje de Error */}
          {errorMessage && (
            <View style={styles.errorBox}>
              <View style={styles.errorHeader}>
                <Ionicons name="alert-circle" size={20} color="#DC2626" />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
              {!mockMode && (
                <TouchableOpacity
                  style={styles.enableMockBtn}
                  onPress={() => {
                    setMockMode(true);
                    setErrorMessage(null);
                    handleFillDemo('admin', '123456');
                  }}
                >
                  <Ionicons name="flash" size={14} color="#FFFFFF" />
                  <Text style={styles.enableMockBtnText}>
                    Activar Modo Simulación (Sin BD) y probar ahora
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Campo Usuario */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Usuario o Correo</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="person-outline" size={20} color="#94A3B8" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Ej. admin o usuario1"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                autoCorrect={false}
                value={usuario}
                onChangeText={(text) => {
                  setUsuario(text);
                  if (errorMessage) setErrorMessage(null);
                }}
              />
            </View>
          </View>

          {/* Campo Contraseña */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Contraseña</Text>
            <View style={styles.inputContainer}>
              <Ionicons
                name="key-outline"
                size={20}
                color="#94A3B8"
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (errorMessage) setErrorMessage(null);
                }}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeIcon}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color="#94A3B8"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Botón de Ingreso */}
          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <View style={styles.submitBtnContent}>
                <Text style={styles.submitButtonText}>Ingresar</Text>
                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
              </View>
            )}
          </TouchableOpacity>

          {/* Enlace para Crear Nueva Cuenta */}
          <TouchableOpacity
            style={styles.registerLink}
            onPress={onNavigateToRegister}
            activeOpacity={0.7}
          >
            <Text style={styles.registerLinkText}>
              ¿No tienes una cuenta? <Text style={styles.registerLinkBold}>Crear cuenta aquí</Text>
            </Text>
          </TouchableOpacity>

          {/* Cuentas de Prueba / Atajos rápidos */}
          <View style={styles.demoSection}>
            <Text style={styles.demoTitle}>💡 Usuarios precargados:</Text>
            <View style={styles.demoBadgesRow}>
              <TouchableOpacity
                style={styles.demoBadge}
                onPress={() => handleFillDemo('admin', '123456')}
              >
                <Text style={styles.demoBadgeText}>Admin (admin / 123456)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.demoBadge}
                onPress={() => handleFillDemo('juanp', '123456')}
              >
                <Text style={styles.demoBadgeText}>Juan (juanp / 123456)</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Modal de Configuración de API */}
        <Modal
          visible={showConfigModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowConfigModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Ionicons name="server-outline" size={24} color="#4F46E5" />
                <Text style={styles.modalTitle}>Configurar URL de la API</Text>
              </View>
              <Text style={styles.modalDesc}>
                Indique la dirección donde está corriendo el servidor backend (PHP o Node.js):
              </Text>

              <TextInput
                style={styles.modalInput}
                value={tempUrl}
                onChangeText={setTempUrl}
                autoCapitalize="none"
                autoCorrect={false}
              />

              <View style={styles.presetsRow}>
                <TouchableOpacity
                  style={styles.presetBtn}
                  onPress={() => setTempUrl('http://192.168.1.4:8000/login.php')}
                >
                  <Text style={styles.presetBtnText}>PHP CLI (8000)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.presetBtn}
                  onPress={() => setTempUrl('http://192.168.1.4/api/login.php')}
                >
                  <Text style={styles.presetBtnText}>XAMPP Apache</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.presetBtn}
                  onPress={() => setTempUrl('http://192.168.1.4:3000/api/login')}
                >
                  <Text style={styles.presetBtnText}>Node.js (3000)</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setShowConfigModal(false)}
                >
                  <Text style={styles.modalCancelText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalSaveBtn}
                  onPress={() => {
                    setApiUrl(tempUrl);
                    setShowConfigModal(false);
                  }}
                >
                  <Text style={styles.modalSaveText}>Guardar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  mockModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  mockModeBtnActive: {
    backgroundColor: '#DCFCE7',
    borderColor: '#86EFAC',
  },
  mockModeText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  mockModeTextActive: {
    color: '#15803D',
    fontWeight: '700',
  },
  configBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  configBtnText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  mockBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    padding: 10,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  mockBannerText: {
    flex: 1,
    fontSize: 12,
    color: '#166534',
    fontWeight: '500',
  },
  header: {
    alignItems: 'center',
    marginBottom: 26,
  },
  logoBadge: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#C7D2FE',
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#B91C1C',
    fontWeight: '500',
  },
  enableMockBtn: {
    marginTop: 10,
    backgroundColor: '#16A34A',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  enableMockBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  inputGroup: {
    marginBottom: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 50,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: '100%',
    color: '#0F172A',
    fontSize: 15,
  },
  eyeIcon: {
    padding: 6,
  },
  submitButton: {
    backgroundColor: '#4F46E5',
    borderRadius: 14,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3,
  },
  submitButtonDisabled: {
    backgroundColor: '#93C5FD',
  },
  submitBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  registerLink: {
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 4,
  },
  registerLinkText: {
    fontSize: 13,
    color: '#64748B',
  },
  registerLinkBold: {
    color: '#4F46E5',
    fontWeight: '700',
  },
  demoSection: {
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  demoTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 8,
  },
  demoBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  demoBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  demoBadgeText: {
    fontSize: 11,
    color: '#334155',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    maxWidth: 420,
    borderRadius: 20,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalDesc: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 14,
  },
  modalInput: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
    marginBottom: 12,
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 18,
  },
  presetBtn: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  presetBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4F46E5',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalCancelBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  modalCancelText: {
    color: '#64748B',
    fontWeight: '600',
  },
  modalSaveBtn: {
    backgroundColor: '#4F46E5',
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 8,
  },
  modalSaveText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
