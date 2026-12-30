import api from "../../../services/api";
import { extractApiErrorMessage } from "../../../utils/apiError";
import type { AuthResponse, LoginData, User } from "../../../types/auth";

export const login = async (
  credentials: LoginData
): Promise<AuthResponse> => {
  try {
    const { data } = await api.post<AuthResponse>("/auth/login", credentials);
    return data;
  } catch (error: unknown) {
    throw new Error(extractApiErrorMessage(error, "Credenciales incorrectas."));
  }
};

export const getMe = async (): Promise<User> => {
  try {
    const { data } = await api.get<User>("/auth/me");
    return data;
  } catch (error: unknown) {
    throw new Error(extractApiErrorMessage(error, "No se pudo validar la sesión."));
  }
};

export const logoutRequest = async (): Promise<void> => {
  try {
    await api.post("/auth/logout");
  } catch {
    // logout nunca debe bloquear la UI
  }
};
