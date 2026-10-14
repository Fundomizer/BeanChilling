import { type NavigateFunction } from "react-router-dom";
import { apiFetch } from "./client";
import { clearSession } from "./session";

export function loginAdmin(email: string, password: string) {
    return apiFetch<{ user: unknown; access_token: string; refresh_token: string }>(
        "/admin/auth/login",
        { method: "POST", body: JSON.stringify({ email, password }) },
        { auth: false }
    );
}

export function logoutAdmin(navigate: NavigateFunction) {
    clearSession();
    navigate("/", { replace: true });
}