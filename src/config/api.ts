import { Platform } from 'react-native';

export const DEFAULT_HOST_IP = '192.168.1.4';

/**
 * URL base según la plataforma:
 * - Web: http://localhost:8000
 * - Dispositivo físico (Expo Go): http://192.168.1.4:8000
 */
export const getDefaultBaseUrl = (): string => {
  if (Platform.OS === 'web') {
    return 'http://localhost:8000';
  }
  return `http://${DEFAULT_HOST_IP}:8000`;
};

export const getDefaultApiUrl = (): string => {
  return `${getDefaultBaseUrl()}/login.php`;
};

export const getRegisterUrl = (baseOrLoginUrl?: string): string => {
  if (!baseOrLoginUrl) return `${getDefaultBaseUrl()}/register.php`;
  return baseOrLoginUrl.replace(/login\.php(\?.*)?$/i, 'register.php');
};

export const getUsersUrl = (baseOrLoginUrl?: string): string => {
  if (!baseOrLoginUrl) return `${getDefaultBaseUrl()}/users.php`;
  return baseOrLoginUrl.replace(/login\.php(\?.*)?$/i, 'users.php');
};
