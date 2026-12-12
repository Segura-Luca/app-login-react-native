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
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { showAlert } from '../utils/alert';
import { Ionicons } from '@expo/vector-icons';
import { UserData, ApiResponse } from '../types/user';
import { getRegisterUrl } from '../config/api';

export interface RegisterScreenProps {
  onRegisterSuccess: (user: UserData) => void;
  onNavigateToLogin: () => void;
  apiUrl: string;
  mockMode: boolean;
  onAddMockUser?: (user: UserData, pass: string) => void;
}

export const RegisterScreen: React.FC<RegisterScreenProps> = ({
  onRegisterSuccess,
  onNavigateToLogin,
  apiUrl,
  mockMode,
  onAddMockUser,
}) => {
  const [nombre, setNombre] = useState('');
  const [usuario, setUsuario] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleRegister = async () => {
    // Validaciones
    if (!nombre.trim() || !usuario.trim() || !email.trim() || !password.trim()) {
      setErrorMessage('Por favor complete los campos obligatorios (*).');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Las contraseñas no coinciden.');
      return;
    }

    if (password.length < 4) {
      setErrorMessage('La contraseña debe tener al menos 4 caracteres.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    // Si está en Modo Simulación
    if (mockMode) {
      setTimeout(() => {
        setLoading(false);
        const newUser: UserData = {
          id: Math.floor(Math.random() * 900) + 100,
          nombre: nombre.trim(),
          usuario: usuario.trim().toLowerCase(),
          email: email.trim().toLowerCase(),
          telefono: telefono.trim(),
          rol: 'Usuario',
          fecha_registro: new Date().toISOString().split('T')[0],
        };

        if (onAddMockUser) {
          onAddMockUser(newUser, password);
        }

        showAlert(
          '¡Cuenta Creada!',
          `Tu usuario @${newUser.usuario} ha sido registrado como Usuario Ordinario. Ahora puedes iniciar sesión.`,
          [{ text: 'Iniciar Sesión', onPress: onNavigateToLogin }]
        );
      }, 600);
      return;
    }

    try {
      const endpoint = getRegisterUrl(apiUrl);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          nombre: nombre.trim(),
          usuario: usuario.trim(),
          email: email.trim(),
          telefono: telefono.trim(),
          password: password,
          rol: 'Usuario',
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const data: ApiResponse = await response.json();

      if (data.success && data.usuario) {
        showAlert(
          '¡Registro Exitoso!',
          data.message || 'Tu cuenta ha sido creada y guardada en la base de datos MySQL.',
          [{ text: 'Ir al Login', onPress: onNavigateToLogin }]
        );
      } else {
        setErrorMessage(data.message || 'Error al registrar la cuenta.');
      }
    } catch (error: any) {
      setErrorMessage(
        `Error de conexión al registrar:\n${error.message || 'Verifique el servidor backend.'}`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Cabecera */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={onNavigateToLogin}>
            <Ionicons name="arrow-back" size={22} color="#1E293B" />
          </TouchableOpacity>
          <View style={styles.logoBadge}>
            <Ionicons name="person-add" size={32} color="#4F46E5" />
          </View>
          <Text style={styles.title}>Crear Nueva Cuenta</Text>
          <Text style={styles.subtitle}>Completa tus datos para ingresar al sistema</Text>
        </View>

        {/* Tarjeta del Formulario */}
        <View style={styles.card}>
          {mockMode && (
            <View style={styles.mockBadge}>
              <Ionicons name="flash" size={14} color="#15803D" />
              <Text style={styles.mockBadgeText}>
                Modo Sin Base de Datos: El usuario se guardará en memoria para iniciar sesión de inmediato.
              </Text>
            </View>
          )}

          {errorMessage && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={18} color="#DC2626" />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}

          {/* Nombre Completo */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nombre Completo *</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="card-outline" size={18} color="#94A3B8" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Ej. Lucas García"
                placeholderTextColor="#94A3B8"
                value={nombre}
                onChangeText={(t) => {
                  setNombre(t);
                  if (errorMessage) setErrorMessage(null);
                }}
              />
            </View>
          </View>

          {/* Usuario / Alias */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Usuario / Alias *</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="person-outline" size={18} color="#94A3B8" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Ej. lucasg"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                autoCorrect={false}
                value={usuario}
                onChangeText={(t) => {
                  setUsuario(t);
                  if (errorMessage) setErrorMessage(null);
                }}
              />
            </View>
          </View>

          {/* Correo Electrónico */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Correo Electrónico *</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={18} color="#94A3B8" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="lucas@correo.com"
                placeholderTextColor="#94A3B8"
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={(t) => {
                  setEmail(t);
                  if (errorMessage) setErrorMessage(null);
                }}
              />
            </View>
          </View>

          {/* Teléfono */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Teléfono (Opcional)</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="call-outline" size={18} color="#94A3B8" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="+54 11 1234-5678"
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
                value={telefono}
                onChangeText={setTelefono}
              />
            </View>
          </View>

          {/* Aviso de Jerarquía / Rol */}
          <View style={styles.roleNoticeBox}>
            <Ionicons name="information-circle-outline" size={20} color="#4F46E5" />
            <Text style={styles.roleNoticeText}>
              Todas las cuentas se crean como <Text style={styles.roleNoticeBold}>Usuario Ordinario</Text>. La jerarquía solo puede ser asignada o modificada por un Administrador.
            </Text>
          </View>

          {/* Contraseña */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Contraseña *</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={18} color="#94A3B8" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Mínimo 4 caracteres"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={(t) => {
                  setPassword(t);
                  if (errorMessage) setErrorMessage(null);
                }}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeBtn}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color="#94A3B8"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Confirmar Contraseña */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Confirmar Contraseña *</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="checkmark-done-outline" size={18} color="#94A3B8" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Repite la contraseña"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showPassword}
                value={confirmPassword}
                onChangeText={(t) => {
                  setConfirmPassword(t);
                  if (errorMessage) setErrorMessage(null);
                }}
              />
            </View>
          </View>

          {/* Botón de Registrarse */}
          <TouchableOpacity
            style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <View style={styles.submitRow}>
                <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
                <Text style={styles.submitBtnText}>Crear Cuenta y Guardar</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Link a Login */}
          <TouchableOpacity style={styles.loginLink} onPress={onNavigateToLogin}>
            <Text style={styles.loginLinkText}>
              ¿Ya tienes una cuenta? <Text style={styles.loginLinkBold}>Inicia Sesión</Text>
            </Text>
          </TouchableOpacity>
        </View>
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
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  backBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: '#C7D2FE',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: '#64748B',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 20,
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  mockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    padding: 10,
    borderRadius: 10,
    marginBottom: 14,
    gap: 8,
  },
  mockBadgeText: {
    flex: 1,
    fontSize: 11,
    color: '#166534',
    fontWeight: '600',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: '#B91C1C',
    fontWeight: '500',
  },
  inputGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 5,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: '100%',
    color: '#0F172A',
    fontSize: 14,
  },
  eyeBtn: {
    padding: 6,
  },
  roleNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
    gap: 8,
  },
  roleNoticeText: {
    flex: 1,
    fontSize: 12,
    color: '#3730A3',
    lineHeight: 17,
  },
  roleNoticeBold: {
    fontWeight: '700',
    color: '#312E81',
  },
  submitBtn: {
    backgroundColor: '#4F46E5',
    borderRadius: 14,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  submitBtnDisabled: {
    backgroundColor: '#A5B4FC',
  },
  submitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  loginLink: {
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 6,
  },
  loginLinkText: {
    fontSize: 13,
    color: '#64748B',
  },
  loginLinkBold: {
    color: '#4F46E5',
    fontWeight: '700',
  },
});
