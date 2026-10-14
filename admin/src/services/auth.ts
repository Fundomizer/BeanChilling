import { apiFetch } from "./client";

export function loginAdmin(email: string, password: string) {
    return apiFetch<{ user: unknown; access_token: string; refresh_token: string }>(
        "/admin/auth/login",
        { method: "POST", body: JSON.stringify({ email, password }) },
    );
}

// TODO remove this function later on
export function testAdmin() {
    return apiFetch<{}>("/admin/auth/ping", { method: "GET" })
}


// TODO implement this alter on
export function logoutAdmin() {
    
}