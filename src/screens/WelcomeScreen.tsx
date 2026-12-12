import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  TextInput,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { showAlert } from '../utils/alert';
import { Ionicons } from '@expo/vector-icons';
import { UserData, ApiResponse } from '../types/user';
import { getUsersUrl } from '../config/api';

export interface WelcomeScreenProps {
  user: UserData;
  onLogout: () => void;
  onUpdateCurrentUser: (updated: UserData) => void;
  apiUrl: string;
  mockMode: boolean;
  mockUsersList?: UserData[];
  onMockUpdateUser?: (updated: UserData) => void;
  onMockDeleteUser?: (id: number | string) => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  user,
  onLogout,
  onUpdateCurrentUser,
  apiUrl,
  mockMode,
  mockUsersList = [],
  onMockUpdateUser,
  onMockDeleteUser,
}) => {
  const isAdmin = user.rol?.toLowerCase() === 'administrador';

  // Lista de usuarios (para el Admin)
  const [usersList, setUsersList] = useState<UserData[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Estados para modal de edición (del propio usuario o administrado)
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTargetUser, setEditingTargetUser] = useState<UserData | null>(null);
  const [editNombre, setEditNombre] = useState('');
  const [editUsuario, setEditUsuario] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editTelefono, setEditTelefono] = useState('');
  const [editRol, setEditRol] = useState<'Usuario' | 'Administrador'>('Usuario');
  const [editPassword, setEditPassword] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Cargar usuarios si es administrador
  const fetchUsers = async () => {
    if (!isAdmin) return;

    if (mockMode) {
      setUsersList(mockUsersList);
      return;
    }

    setLoadingUsers(true);
    try {
      const endpoint = getUsersUrl(apiUrl);
      const res = await fetch(endpoint);
      const data: ApiResponse = await res.json();
      if (data.success && data.usuarios) {
        setUsersList(data.usuarios);
      } else {
        setUsersList(mockUsersList);
      }
    } catch {
      setUsersList(mockUsersList);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [isAdmin, mockMode, mockUsersList.length]);

  // Abrir modal de edición
  const handleOpenEdit = (target: UserData) => {
    setEditingTargetUser(target);
    setEditNombre(target.nombre);
    setEditUsuario(target.usuario);
    setEditEmail(target.email);
    setEditTelefono(target.telefono || '');
    setEditRol((target.rol?.toLowerCase() === 'administrador' ? 'Administrador' : 'Usuario'));
    setEditPassword('');
    setEditError(null);
    setShowEditModal(true);
  };

  // Guardar cambios del usuario editado
  const handleSaveEdit = async () => {
    if (!editingTargetUser) return;

    if (!editNombre.trim() || !editUsuario.trim() || !editEmail.trim()) {
      setEditError('Nombre, Usuario y Correo son obligatorios.');
      return;
    }

    setSavingEdit(true);
    setEditError(null);

    const finalRol = isAdmin ? editRol : (editingTargetUser.rol || 'Usuario');

    const updatedData: UserData = {
      ...editingTargetUser,
      nombre: editNombre.trim(),
      usuario: editUsuario.trim(),
      email: editEmail.trim(),
      telefono: editTelefono.trim(),
      rol: finalRol,
    };

    // Si es modo simulación
    if (mockMode) {
      setTimeout(() => {
        setSavingEdit(false);
        if (onMockUpdateUser) {
          onMockUpdateUser(updatedData);
        }
        if (editingTargetUser.id === user.id) {
          onUpdateCurrentUser(updatedData);
        }
        setShowEditModal(false);
        showAlert('¡Actualizado!', 'Los datos personales han sido actualizados con éxito.');
      }, 500);
      return;
    }

    // Modo Base de Datos MySQL
    try {
      const endpoint = getUsersUrl(apiUrl);
      const res = await fetch(endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          id: editingTargetUser.id,
          nombre: editNombre.trim(),
          usuario: editUsuario.trim(),
          email: editEmail.trim(),
          telefono: editTelefono.trim(),
          rol: isAdmin ? editRol : undefined,
          password: editPassword.trim() ? editPassword : undefined,
        }),
      });

      const data: ApiResponse = await res.json();
      if (data.success) {
        const resultUser = data.usuario || updatedData;
        if (editingTargetUser.id === user.id) {
          onUpdateCurrentUser(resultUser);
        }
        setShowEditModal(false);
        fetchUsers();
        showAlert('¡Éxito!', 'Los datos han sido guardados en la base de datos MySQL.');
      } else {
        setEditError(data.message || 'Error al guardar cambios.');
      }
    } catch (err: any) {
      setEditError(`Error de conexión: ${err.message || 'Verifique el backend'}`);
    } finally {
      setSavingEdit(false);
    }
  };

  // Eliminar usuario
  const handleDeleteUser = (targetId: number | string, isSelf: boolean) => {
    showAlert(
      isSelf ? '¿Eliminar tu cuenta?' : '¿Eliminar este usuario?',
      isSelf
        ? 'Se borrarán tus datos de forma permanente y saldrás del sistema.'
        : 'Esta cuenta será removida de la base de datos de usuarios.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sí, Eliminar',
          style: 'destructive',
          onPress: async () => {
            if (mockMode) {
              if (onMockDeleteUser) onMockDeleteUser(targetId);
              if (isSelf) {
                showAlert('Cuenta Eliminada', 'Tu cuenta ha sido eliminada con éxito.', [
                  { text: 'OK', onPress: onLogout },
                ]);
              } else {
                showAlert('Usuario Eliminado', 'El usuario fue eliminado del sistema.');
              }
              return;
            }

            try {
              const endpoint = `${getUsersUrl(apiUrl)}?id=${targetId}`;
              const res = await fetch(endpoint, { method: 'DELETE' });
              const data: ApiResponse = await res.json();

              if (data.success) {
                if (isSelf) {
                  showAlert('Cuenta Eliminada', 'Tu cuenta ha sido eliminada de MySQL.', [
                    { text: 'OK', onPress: onLogout },
                  ]);
                } else {
                  showAlert('Usuario Eliminado', 'Usuario removido de la base de datos.');
                  fetchUsers();
                }
              } else {
                showAlert('Error', data.message || 'No se pudo eliminar el usuario.');
              }
            } catch (err: any) {
              showAlert('Error', `Error de red: ${err.message}`);
            }
          },
        },
      ]
    );
  };

  const initials = user.nombre
    ? user.nombre
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scrollContainer} bounces={false}>
        {/* Cabecera superior decorativa */}
        <View style={styles.headerBackground}>
          <View style={styles.topBar}>
            <View style={styles.brandRow}>
              <Ionicons name="shield-checkmark" size={24} color="#FFFFFF" />
              <Text style={styles.brandText}>Portal del Sistema</Text>
            </View>
            <TouchableOpacity
              style={styles.headerLogoutBtn}
              onPress={onLogout}
              activeOpacity={0.8}
            >
              <Ionicons name="log-out-outline" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Avatar del Usuario */}
          <View style={styles.avatarWrapper}>
            <View style={styles.avatarContainer}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={styles.statusBadge}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>Sesión Activa</Text>
            </View>
          </View>

          <Text style={styles.welcomeTitle}>¡Bienvenido(a)!</Text>
          <Text style={styles.userName}>{user.nombre}</Text>
          <View style={styles.roleBadgeContainer}>
            <Text style={styles.userRoleTag}>
              {user.rol ? user.rol.toUpperCase() : 'USUARIO'}
            </Text>
            {isAdmin && (
              <View style={styles.adminChip}>
                <Ionicons name="key" size={12} color="#FDE047" />
                <Text style={styles.adminChipText}>Privilegios Administrador</Text>
              </View>
            )}
          </View>
        </View>

        {/* Contenido Principal */}
        <View style={styles.contentContainer}>
          {/* Tarjeta de Datos Personales del Usuario Actual */}
          <View style={styles.infoCard}>
            <View style={styles.cardHeader}>
              <Ionicons name="person-circle-outline" size={22} color="#4F46E5" />
              <Text style={styles.cardTitle}>Mis Datos Personales</Text>
            </View>
            <Text style={styles.propsNotice}>
              📌 Datos recibidos dinámicamente mediante <Text style={styles.boldText}>Props</Text>
            </Text>

            <View style={styles.divider} />

            <View style={styles.infoRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="key-outline" size={18} color="#4F46E5" />
              </View>
              <View style={styles.infoTexts}>
                <Text style={styles.infoLabel}>ID de Usuario</Text>
                <Text style={styles.infoValue}>#{user.id}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="at-outline" size={18} color="#4F46E5" />
              </View>
              <View style={styles.infoTexts}>
                <Text style={styles.infoLabel}>Usuario / Alias</Text>
                <Text style={styles.infoValue}>@{user.usuario}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="mail-outline" size={18} color="#4F46E5" />
              </View>
              <View style={styles.infoTexts}>
                <Text style={styles.infoLabel}>Correo Electrónico</Text>
                <Text style={styles.infoValue}>{user.email}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="call-outline" size={18} color="#4F46E5" />
              </View>
              <View style={styles.infoTexts}>
                <Text style={styles.infoLabel}>Teléfono</Text>
                <Text style={styles.infoValue}>{user.telefono || 'No especificado'}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="shield-outline" size={18} color="#4F46E5" />
              </View>
              <View style={styles.infoTexts}>
                <Text style={styles.infoLabel}>Rol Asignado</Text>
                <Text style={styles.infoValue}>{user.rol || 'Usuario'}</Text>
              </View>
            </View>

            {/* Botones de Acción de Datos Personales: Editar y Eliminar */}
            <View style={styles.profileActionButtons}>
              <TouchableOpacity
                style={styles.editMyDataBtn}
                onPress={() => handleOpenEdit(user)}
              >
                <Ionicons name="create-outline" size={18} color="#FFFFFF" />
                <Text style={styles.editMyDataBtnText}>Editar mis datos</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.deleteMyDataBtn}
                onPress={() => handleDeleteUser(user.id, true)}
              >
                <Ionicons name="trash-outline" size={18} color="#DC2626" />
                <Text style={styles.deleteMyDataBtnText}>Eliminar mi cuenta</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ============================================================= */}
          {/* SECCIÓN ADMINISTRADOR: GESTIÓN DE USUARIOS ORDINARIOS        */}
          {/* ============================================================= */}
          {isAdmin && (
            <View style={styles.adminCard}>
              <View style={styles.adminHeaderRow}>
                <View style={styles.adminTitleRow}>
                  <Ionicons name="people" size={24} color="#F59E0B" />
                  <View>
                    <Text style={styles.adminSectionTitle}>Gestión de Usuarios</Text>
                    <Text style={styles.adminSectionSubtitle}>
                      Editar y eliminar perfiles de usuarios ordinarios
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.refreshBtn}
                  onPress={fetchUsers}
                  disabled={loadingUsers}
                >
                  <Ionicons
                    name="refresh"
                    size={18}
                    color="#4F46E5"
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.divider} />

              {loadingUsers ? (
                <ActivityIndicator size="small" color="#4F46E5" style={{ marginVertical: 20 }} />
              ) : usersList.length === 0 ? (
                <Text style={styles.emptyUsersText}>No hay otros usuarios registrados.</Text>
              ) : (
                usersList.map((item) => {
                  const isOrdinary = item.rol?.toLowerCase() !== 'administrador';
                  const isCurrentSelf = item.id === user.id;

                  return (
                    <View key={item.id.toString()} style={styles.userListItem}>
                      <View style={styles.userItemHeader}>
                        <View style={styles.userItemInfo}>
                          <Text style={styles.userItemName}>{item.nombre}</Text>
                          <Text style={styles.userItemMeta}>
                            @{item.usuario} • {item.email}
                          </Text>
                          {item.telefono ? (
                            <Text style={styles.userItemPhone}>📞 {item.telefono}</Text>
                          ) : null}
                        </View>
                        <View
                          style={[
                            styles.roleTag,
                            isOrdinary ? styles.roleTagOrdinary : styles.roleTagAdmin,
                          ]}
                        >
                          <Text
                            style={[
                              styles.roleTagText,
                              isOrdinary ? styles.roleTagTextOrdinary : styles.roleTagTextAdmin,
                            ]}
                          >
                            {item.rol || 'Usuario'}
                          </Text>
                        </View>
                      </View>

                      {/* Botones del Admin para Editar y Eliminar al usuario */}
                      <View style={styles.userItemActions}>
                        <TouchableOpacity
                          style={styles.userItemEditBtn}
                          onPress={() => handleOpenEdit(item)}
                        >
                          <Ionicons name="pencil" size={14} color="#4F46E5" />
                          <Text style={styles.userItemEditBtnText}>
                            {isCurrentSelf ? 'Editar mi perfil' : 'Editar Usuario'}
                          </Text>
                        </TouchableOpacity>

                        {!isCurrentSelf && (
                          <TouchableOpacity
                            style={styles.userItemDeleteBtn}
                            onPress={() => handleDeleteUser(item.id, false)}
                          >
                            <Ionicons name="trash" size={14} color="#DC2626" />
                            <Text style={styles.userItemDeleteBtnText}>Eliminar</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          )}

          {/* Botón de Cerrar Sesión */}
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={onLogout}
            activeOpacity={0.85}
          >
            <Ionicons name="log-out" size={20} color="#FFFFFF" style={styles.logoutIcon} />
            <Text style={styles.logoutButtonText}>Cerrar Sesión</Text>
          </TouchableOpacity>
        </View>

        {/* Modal de Edición de Usuario */}
        <Modal
          visible={showEditModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowEditModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <Ionicons name="create" size={24} color="#4F46E5" />
                <Text style={styles.modalTitle}>
                  {editingTargetUser?.id === user.id ? 'Editar Mis Datos' : 'Editar Usuario'}
                </Text>
              </View>

              {editError && (
                <View style={styles.modalErrorBox}>
                  <Text style={styles.modalErrorText}>{editError}</Text>
                </View>
              )}

              <ScrollView style={{ maxHeight: 380 }}>
                {/* Nombre */}
                <View style={styles.modalField}>
                  <Text style={styles.modalLabel}>Nombre Completo</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={editNombre}
                    onChangeText={setEditNombre}
                  />
                </View>

                {/* Usuario */}
                <View style={styles.modalField}>
                  <Text style={styles.modalLabel}>Usuario / Alias</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={editUsuario}
                    autoCapitalize="none"
                    onChangeText={setEditUsuario}
                  />
                </View>

                {/* Email */}
                <View style={styles.modalField}>
                  <Text style={styles.modalLabel}>Correo Electrónico</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={editEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    onChangeText={setEditEmail}
                  />
                </View>

                {/* Teléfono */}
                <View style={styles.modalField}>
                  <Text style={styles.modalLabel}>Teléfono</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={editTelefono}
                    keyboardType="phone-pad"
                    onChangeText={setEditTelefono}
                  />
                </View>

                {/* Rol (Solo el Admin puede cambiar el rol) */}
                {isAdmin && (
                  <View style={styles.modalField}>
                    <Text style={styles.modalLabel}>Rol de Usuario</Text>
                    <View style={styles.modalRoleRow}>
                      <TouchableOpacity
                        style={[
                          styles.modalRoleBtn,
                          editRol === 'Usuario' && styles.modalRoleBtnActive,
                        ]}
                        onPress={() => setEditRol('Usuario')}
                      >
                        <Text
                          style={[
                            styles.modalRoleText,
                            editRol === 'Usuario' && styles.modalRoleTextActive,
                          ]}
                        >
                          Usuario
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.modalRoleBtn,
                          editRol === 'Administrador' && styles.modalRoleBtnActive,
                        ]}
                        onPress={() => setEditRol('Administrador')}
                      >
                        <Text
                          style={[
                            styles.modalRoleText,
                            editRol === 'Administrador' && styles.modalRoleTextActive,
                          ]}
                        >
                          Administrador
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* Nueva Contraseña (Opcional) */}
                <View style={styles.modalField}>
                  <Text style={styles.modalLabel}>Nueva Contraseña (Dejar en blanco si no cambia)</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="••••••••"
                    secureTextEntry
                    value={editPassword}
                    onChangeText={setEditPassword}
                  />
                </View>
              </ScrollView>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setShowEditModal(false)}
                >
                  <Text style={styles.modalCancelText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalSaveBtn, savingEdit && { backgroundColor: '#A5B4FC' }]}
                  onPress={handleSaveEdit}
                  disabled={savingEdit}
                >
                  {savingEdit ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.modalSaveText}>Guardar Cambios</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContainer: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  headerBackground: {
    backgroundColor: '#4F46E5',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 35,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    alignItems: 'center',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 8,
  },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
    letterSpacing: 0.5,
  },
  headerLogoutBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 8,
    borderRadius: 12,
  },
  avatarWrapper: {
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarContainer: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: '800',
    color: '#4F46E5',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    marginTop: -10,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#16A34A',
    marginRight: 5,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 6,
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#E0E7FF',
    marginTop: 2,
  },
  roleBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  userRoleTag: {
    fontSize: 11,
    fontWeight: '700',
    color: '#C7D2FE',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    letterSpacing: 1,
  },
  adminChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.25)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(253, 224, 71, 0.4)',
  },
  adminChipText: {
    fontSize: 10,
    color: '#FEF08A',
    fontWeight: '700',
  },
  contentContainer: {
    paddingHorizontal: 20,
    marginTop: -15,
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    marginBottom: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
  propsNotice: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },
  boldText: {
    fontWeight: '700',
    color: '#4F46E5',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 14,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 6,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  infoTexts: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '600',
    marginTop: 1,
  },
  profileActionButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  editMyDataBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  editMyDataBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  deleteMyDataBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEE2E2',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    gap: 6,
  },
  deleteMyDataBtnText: {
    color: '#DC2626',
    fontWeight: '700',
    fontSize: 13,
  },
  // Panel de Administrador
  adminCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    marginBottom: 20,
    borderWidth: 1.5,
    borderColor: '#FEF3C7',
  },
  adminHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  adminTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  adminSectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#B45309',
  },
  adminSectionSubtitle: {
    fontSize: 11,
    color: '#78350F',
  },
  refreshBtn: {
    backgroundColor: '#EEF2FF',
    padding: 8,
    borderRadius: 10,
  },
  emptyUsersText: {
    textAlign: 'center',
    color: '#64748B',
    fontSize: 13,
    marginVertical: 12,
  },
  userListItem: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  userItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  userItemInfo: {
    flex: 1,
    marginRight: 8,
  },
  userItemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  userItemMeta: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  userItemPhone: {
    fontSize: 11,
    color: '#4F46E5',
    marginTop: 2,
  },
  roleTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  roleTagOrdinary: {
    backgroundColor: '#E2E8F0',
  },
  roleTagAdmin: {
    backgroundColor: '#FEF3C7',
  },
  roleTagText: {
    fontSize: 10,
    fontWeight: '700',
  },
  roleTagTextOrdinary: {
    color: '#475569',
  },
  roleTagTextAdmin: {
    color: '#B45309',
  },
  userItemActions: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'flex-end',
  },
  userItemEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EEF2FF',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  userItemEditBtnText: {
    fontSize: 11,
    color: '#4F46E5',
    fontWeight: '700',
  },
  userItemDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEE2E2',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  userItemDeleteBtnText: {
    fontSize: 11,
    color: '#DC2626',
    fontWeight: '700',
  },
  logoutButton: {
    backgroundColor: '#EF4444',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  logoutIcon: {
    marginRight: 8,
  },
  logoutButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  // Modal de edición
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    maxWidth: 420,
    borderRadius: 22,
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
    gap: 8,
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalErrorBox: {
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    padding: 8,
    marginBottom: 10,
  },
  modalErrorText: {
    color: '#DC2626',
    fontSize: 12,
  },
  modalField: {
    marginBottom: 12,
  },
  modalLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 4,
  },
  modalInput: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  modalRoleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modalRoleBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  modalRoleBtnActive: {
    borderColor: '#4F46E5',
    backgroundColor: '#EEF2FF',
  },
  modalRoleText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  modalRoleTextActive: {
    color: '#4F46E5',
    fontWeight: '700',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  modalCancelText: {
    color: '#64748B',
    fontWeight: '600',
  },
  modalSaveBtn: {
    backgroundColor: '#4F46E5',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  modalSaveText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
