import { api } from "./client";
import { clearAuthToken, setAuthToken } from "../utils/cookie";
import type { AuthUser, LoginRequest, LoginResponse } from "../types/models";

export async function login(payload: LoginRequest): Promise<string> {
  const { data } = await api.post<LoginResponse>("/auth/login", payload);
  const token = data.accessToken ?? data.access_token ?? data.token;

  if (!token) {
    throw new Error("Token topilmadi");
  }

  setAuthToken(token, 7);

  if (data.user) {
    sessionStorage.setItem("auth_user", JSON.stringify(data.user));
  }

  return token;
}

export async function getMe(): Promise<AuthUser> {
  const { data } = await api.get<AuthUser>("/auth/me");
  if (data) {
    sessionStorage.setItem("auth_user", JSON.stringify(data));
  }
  return data;
}

export function logout(): void {
  clearAuthToken();
  sessionStorage.removeItem("auth_user");
}