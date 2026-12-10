import { api } from "./client";
import type { LoginRequest, LoginResponse } from "../types/models";

export async function login(payload: LoginRequest): Promise<string> {
  const { data } = await api.post<LoginResponse>("/auth/login", payload);
  const token = data.accessToken ?? data.access_token ?? data.token;

  if (!token) {
    throw new Error("Token topilmadi");
  }

  localStorage.setItem("access_token", token);
  return token;
}

export async function getMe() {
  const { data } = await api.get("/auth/me");
  return data;
}

export function logout(): void {
  localStorage.removeItem("access_token");
}