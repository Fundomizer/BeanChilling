import { type NavigateFunction } from "react-router-dom";
import { apiFetch } from "./client_services";
import { clearSession } from "./session_services";

export interface AdminUser {
    first_name: string;
    last_name: string;
    email: string;
}

export interface LoginResponse {
    user: AdminUser;
    access_token: string;
    refresh_token: string;
}

export function loginAdmin(email: string, password: string) {
    return apiFetch<{ user: AdminUser; access_token: string; refresh_token: string }>(
        "/admin/auth/login",
        { method: "POST", body: JSON.stringify({ email, password }) },
        { auth: false }
    );
}

export function logoutAdmin(navigate: NavigateFunction) {
    clearSession();
    navigate("/", { replace: true });
}