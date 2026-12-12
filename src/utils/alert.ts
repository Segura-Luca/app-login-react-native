import { Alert, AlertButton, Platform } from 'react-native';

/**
 * Igual que Alert.alert, pero también funciona en la versión web.
 * En react-native-web Alert.alert no hace nada, así que en web usamos
 * window.alert / window.confirm (este último cuando hay un botón "cancel").
 */
export function showAlert(title: string, message?: string, buttons?: AlertButton[]): void {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }

  const text = message ? `${title}\n\n${message}` : title;
  const cancel = buttons?.find((b) => b.style === 'cancel');
  const action = buttons?.find((b) => b.style !== 'cancel');

  if (cancel && action) {
    if (window.confirm(text)) action.onPress?.();
    else cancel.onPress?.();
    return;
  }

  window.alert(text);
  action?.onPress?.();
}
