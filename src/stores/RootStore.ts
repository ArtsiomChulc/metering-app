// src/stores/RootStore.ts
import { createContext, useContext } from "react";
import { makeAutoObservable, reaction } from "mobx";
import { AuthStore } from "./AuthStore";
import { MeterStore } from "./MeterStore";
import { supabase } from "../lib/supabase.ts";

export class RootStore {
  authStore: AuthStore;
  meterStore: MeterStore;

  constructor() {
    this.authStore = new AuthStore();
    this.meterStore = new MeterStore();
    makeAutoObservable(this);

    reaction(
      () => this.authStore.session,
      async (session) => {
        if (session) {
          this.meterStore.isLoading = true;
          await supabase.rpc("claim_pending_invitations");
          this.meterStore.fetchLocations();
          this.meterStore.fetchOrganizations();
          this.meterStore.fetchMembers();
        } else {
          this.meterStore.locations = [];
          this.meterStore.members = [];
          this.meterStore.currentOrgId = null;
          this.meterStore.isLoading = false;
        }
      },
      { fireImmediately: true },
    );
  }

  get isSuperAdmin(): boolean {
    return (
      this.authStore.session?.user?.app_metadata?.role ===
      "super_admin"
    );
  }

  // Email текущего авторизованного пользователя
  get currentUserEmail(): string | null {
    return this.authStore.session?.user?.email ?? null;
  }

  // Роль текущего пользователя в организации ('owner' | 'member' | null)
  get currentUserRole():
    "super_admin" | "owner" | "member" | null {
    if (this.isSuperAdmin) return "super_admin";

    const userId = this.authStore.session?.user?.id;
    const email = this.currentUserEmail?.toLowerCase();
    if (!userId && !email) return null;

    const member = this.meterStore.members.find(
      (m) =>
        (userId && m.user_id === userId) ||
        (email && m.invited_email.toLowerCase() === email),
    );

    return member?.role ?? null;
  }
}

export const rootStore = new RootStore();
const StoreContext = createContext<RootStore>(rootStore);

export const useStores = () => useContext(StoreContext);
