import { createContext, useContext } from "react";
import { reaction } from "mobx";
import { AuthStore } from "./AuthStore";
import { MeterStore } from "./MeterStore";

export class RootStore {
  authStore: AuthStore;
  meterStore: MeterStore;

  constructor() {
    this.authStore = new AuthStore();
    this.meterStore = new MeterStore();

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
}

export const rootStore = new RootStore();
const StoreContext = createContext<RootStore>(rootStore);

export const useStores = () => useContext(StoreContext);
