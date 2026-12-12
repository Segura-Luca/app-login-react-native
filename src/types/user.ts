export interface UserData {
  id: number | string;
  nombre: string;
  usuario: string;
  email: string;
  telefono?: string;
  rol?: string;
  password?: string;
  fecha_registro?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  usuario?: UserData;
  usuarios?: UserData[];
}

export interface LoginResponse {
  success: boolean;
  message: string;
  usuario?: UserData;
}
