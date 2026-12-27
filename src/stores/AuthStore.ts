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
        email: email.trim(),
        password,
      });
    if (error) {
      runInAction(() => {
        this.error = "Неверный email или пароль";
      });
      throw error;
    }
  }

  async activateInvitedUser(
    email: string,
    password: string,
  ) {
    this.clearMessages();
    const cleanEmail = email.trim().toLowerCase();

    // Проверяем, есть ли активное приглашение для этого email
    const { data: isInvited, error: rpcError } =
      await supabase.rpc("check_email_invited", {
        target_email: cleanEmail,
      });

    if (rpcError || !isInvited) {
      runInAction(() => {
        this.error =
          "Для этого email нет активного приглашения. Обратитесь к администратору вашей организации или войдите, если уже задавали пароль.";
      });
      throw new Error("Not invited");
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          registration_type: "invited",
        },
      },
    });

    if (error) {
      runInAction(() => {
        this.error = error.message;
      });
      throw error;
    }

    if (!data.session) {
      runInAction(() => {
        this.infoMessage =
          "Доступ активирован! Проверьте почту и перейдите по ссылке для подтверждения.";
      });
    }
  }

  async registerNewOrganization(
    email: string,
    password: string,
    organizationName: string,
  ) {
    this.clearMessages();
    const cleanEmail = email.trim().toLowerCase();
    const cleanOrg = organizationName.trim();

    if (!cleanOrg) {
      runInAction(() => {
        this.error = "Введите название организации";
      });
      throw new Error("Organization name is required");
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          registration_type: "new_org",
          organization_name: cleanOrg,
        },
      },
    });

    if (error) {
      runInAction(() => {
        this.error = error.message;
      });
      throw error;
    }

    if (!data.session) {
      runInAction(() => {
        this.infoMessage =
          "Организация создана! Проверьте почту и подтвердите email для входа.";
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
