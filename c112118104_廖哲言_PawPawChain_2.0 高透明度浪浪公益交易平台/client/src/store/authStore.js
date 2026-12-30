import { create } from "zustand";
import i18n from "../i18n";
import { api } from "../lib/api";

export const useAuthStore = create((set, get) => ({
  user: JSON.parse(localStorage.getItem("pawpaw-user") ?? "null"),
  token: localStorage.getItem("pawpaw-token"),
  loading: false,
  error: "",
  setSession: ({ user, token }) => {
    localStorage.setItem("pawpaw-user", JSON.stringify(user));
    localStorage.setItem("pawpaw-token", token);
    set({ user, token, error: "" });
  },
  login: async (payload) => {
    set({ loading: true, error: "" });
    try {
      const response = await api.post("/auth/login", payload);
      get().setSession(response.data);
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message ?? i18n.t("auth.loginFailed");
      set({ error: message });
      throw new Error(message);
    } finally {
      set({ loading: false });
    }
  },
  register: async (payload) => {
    set({ loading: true, error: "" });
    try {
      const response = await api.post("/auth/register", payload);
      get().setSession(response.data);
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message ?? i18n.t("auth.registerFailed");
      set({ error: message });
      throw new Error(message);
    } finally {
      set({ loading: false });
    }
  },
  xamanLogin: async () => {
    set({ loading: true, error: "" });
    try {
      const payload = await api.post("/auth/xaman/request");
      const verified = await api.post("/auth/xaman/verify", { uuid: payload.data.uuid });
      get().setSession(verified.data);
      return { payload: payload.data, session: verified.data };
    } catch (error) {
      const message = error.response?.data?.message ?? i18n.t("auth.xamanFailed");
      set({ error: message });
      throw new Error(message);
    } finally {
      set({ loading: false });
    }
  },
  bindWallet: async (walletAddress) => {
    const response = await api.post("/auth/wallet/bind", { walletAddress });
    const token = get().token;
    get().setSession({ user: response.data.user, token });
  },
  updateProfile: async (payload) => {
    const response = await api.patch("/auth/profile", payload);
    const token = get().token;
    get().setSession({ user: response.data.user, token });
    return response.data.user;
  },
  logout: () => {
    localStorage.removeItem("pawpaw-user");
    localStorage.removeItem("pawpaw-token");
    set({ user: null, token: null, error: "" });
  }
}));
