import { createContext, useContext } from "react";
import { reaction, makeAutoObservable } from "mobx";
import { AuthStore } from "./AuthStore";
import { MeterStore } from "./MeterStore";

export class RootStore {
  authStore: AuthStore;
  meterStore: MeterStore;

  constructor() {
    this.authStore = new AuthStore();
    this.meterStore = new MeterStore();
    makeAutoObservable(this);

    // Автоматически загружаем данные при успешной авторизации
    reaction(
      () => this.authStore.session,
      (session) => {
        if (session) {
          this.meterStore.fetchLocations();
          this.meterStore.fetchMembers();
        } else {
          this.meterStore.locations = [];
          this.meterStore.members = [];
          this.meterStore.currentOrgId = null;
        }
      },
      { fireImmediately: true },
    );
  }

  get isOwner(): boolean {
    const userId = this.authStore.session?.user?.id;
    if (!userId) return false;
    const currentMember = this.meterStore.members.find(
      (m) => m.user_id === userId,
    );
    return currentMember?.role === "owner";
  }
}

export const rootStore = new RootStore();
const StoreContext = createContext<RootStore>(rootStore);

export const useStores = () => useContext(StoreContext);
