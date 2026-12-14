import { makeAutoObservable, runInAction } from "mobx";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

export class AuthStore {
  session: Session | null = null;
  isLoading = true;
  error: string | null = null;
  infoMessage: string | null = null;

  constructor() {
    makeAutoObservable(this);
    this.init();
  }

  private async init() {
    const { data } = await supabase.auth.getSession();
    runInAction(() => {
      this.session = data.session;
      this.isLoading = false;
    });

    supabase.auth.onAuthStateChange((_event, session) => {
      runInAction(() => {
        this.session = session;
        this.isLoading = false;
      });
    });
  }

  clearMessages() {
    this.error = null;
    this.infoMessage = null;
  }

  async signIn(email: string, password: string) {
    this.clearMessages();
    const { error } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });
    if (error) {
      runInAction(() => {
        this.error = "Неверный email или пароль";
      });
      throw error;
    }
  }

  async signUp(email: string, password: string) {
    this.clearMessages();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      runInAction(() => {
        this.error = error.message;
      });
      throw error;
    }

    // Если включено подтверждение почты, session будет null до перехода по ссылке из письма
    if (!data.session) {
      runInAction(() => {
        this.infoMessage =
          "Регистрация почти завершена! Проверьте почту и перейдите по ссылке для подтверждения.";
      });
    }
  }

  async signOut() {
    await supabase.auth.signOut();
    runInAction(() => {
      this.session = null;
    });
  }
}
