import { httpClient } from "@/lib/http-client";
import type { AdminUser, AuthApi } from "./index";

interface LoginResponse {
  token: string;
  data: { user: AdminUser };
}

export const httpAuthApi: AuthApi = {
  async login(username, password) {
    const res = await httpClient<LoginResponse>("/admin/login", {
      method: "POST",
      body: { username, password },
      skipAuth: true,
    });
    return { token: res.token, user: res.data.user };
  },

  async logout() {
    // The API has no logout endpoint; clear token client-side only.
  },

  async verifyToken(token) {
    // No /auth/verify endpoint exists; treat any non-empty token as valid.
    return token.length > 0;
  },
};
