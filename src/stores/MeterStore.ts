import { makeAutoObservable, runInAction } from "mobx";
import { supabase } from "../lib/supabase";
import type {
  CompletionFilter,
  LocationItem,
  Meter,
  MeterCalcMode,
  MeterType,
  OrgMember,
  ReplaceMeterPayload,
  Organization,
  SnackbarNotification,
  Reading,
  HeatingType,
} from "../types/meters";

export class MeterStore {
  locations: LocationItem[] = [];
  organizations: Organization[] = [];
  selectedOrgFilter = "all";
  searchQuery = "";
  members: OrgMember[] = [];
  superAdmins: Array<{ user_id: string; email: string }> =
    [];
  statusFilter: CompletionFilter = "all";
  currentOrgId: string | null = null;
  selectedMonth: string =
    new Date().toISOString().slice(0, 7) + "-01"; // 'YYYY-MM-01'
  isLoading = true;
  notification: SnackbarNotification = {
    open: false,
    message: "",
    severity: "success",
  };
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  async fetchMembers() {
    const [
      { data: membersData, error: membersErr },
      { data: adminsData },
    ] = await Promise.all([
      supabase
        .from("organization_members")
        .select("*")
        .order("created_at", { ascending: true }),
      supabase.rpc("get_super_admins"),
    ]);

    runInAction(() => {
      if (!membersErr && membersData) {
        this.members = membersData as OrgMember[];
        if (membersData.length > 0) {
          this.currentOrgId =
            membersData[0].organization_id;
        }
      }
      if (adminsData) {
        this.superAdmins = adminsData as Array<{
          user_id: string;
          email: string;
        }>;
      }
    });
  }

  async inviteEmployee(email: string) {
    if (!this.currentOrgId) await this.fetchMembers();

    const targetOrgId = this.targetOrgIdForInvite;
    if (!targetOrgId) {
      throw new Error(
        "Выберите конкретную организацию перед приглашением",
      );
    }

    const { error } = await supabase
      .from("organization_members")
      .insert({
        organization_id: targetOrgId,
        invited_email: email.trim().toLowerCase(),
        role: "member",
      });

    if (error) throw error;
    await this.fetchMembers();
    this.showNotification(
      `Приглашение для ${email.trim().toLowerCase()} добавлено`,
    );
  }

  async removeMember(memberId: string) {
    const { error } = await supabase
      .from("organization_members")
      .delete()
      .eq("id", memberId);

    if (error) throw error;
    await this.fetchMembers();
  }

  // Вычисляем предыдущий месяц в формате 'YYYY-MM-01' без сдвига часовых поясов
  get previousMonth(): string {
    const [year, month] = this.selectedMonth
      .split("-")
      .map(Number);
    const prevDate = new Date(Date.UTC(year, month - 2, 1));
    return prevDate.toISOString().slice(0, 10);
  }

  setMonth(yearMonth: string) {
    // Принимает '2026-12' из <input type="month">
    this.selectedMonth = `${yearMonth}-01`;
    this.fetchLocations();
  }

  setSearchQuery(query: string) {
    this.searchQuery = query;
  }

  setStatusFilter(filter: CompletionFilter) {
    this.statusFilter = filter;
  }

  setOrgFilter(orgId: string) {
    this.selectedOrgFilter = orgId;
  }

  async fetchOrganizations() {
    const { data, error } = await supabase
      .from("organizations")
      .select("id, name")
      .order("name");

    runInAction(() => {
      if (!error && data) {
        this.organizations = data as Organization[];
      }
    });
  }

  // Загрузка всех ТО, счетчиков и показаний за текущий + предыдущий месяц
  async fetchLocations() {
    this.isLoading = true;
    this.error = null;

    const { data, error } = await supabase
      .from("locations")
      .select(
        `
        id,
        organization_id,
        name,
        address,
        allowed_power_kw,
        heating_type,
        boiler_model,
        has_water,
        has_sewage,
        hall_lamps_info,
        ceiling_type,
        amount_inputs,
        input_breaker_1,
        input_breaker_2,
        organizations ( name ),
        meters (
          id,
          location_id,
          type,
          serial_number,
          name,
          multiplier,
          calc_mode,
          installed_month,
          removed_month,
          is_active,
          readings (
            id,
            meter_id,
            period_month,
            previous_value,
            current_value,
            multiplier,
            consumption,
            is_final,
            note,
            updated_by_email,
            updated_at
          )
        )
      `,
      )
      .in("meters.readings.period_month", [
        this.selectedMonth,
        this.previousMonth,
      ])
      .order("name", { ascending: true });

    runInAction(() => {
      if (error) {
        this.error = error.message;
      } else if (data) {
        this.locations = data.map((row) => ({
          ...row,
          organizations: Array.isArray(row.organizations)
            ? (row.organizations[0] ?? null)
            : (row.organizations ?? null),
        })) as unknown as LocationItem[];
      }
      this.isLoading = false;
    });
  }

  // Проверка видимости счетчика в выбранном месяце (учитывает замену/поверку)
  isMeterVisibleInSelectedMonth(meter: Meter): boolean {
    const installed =
      meter.installed_month <= this.selectedMonth;
    const notRemovedBefore =
      !meter.removed_month ||
      meter.removed_month >= this.selectedMonth;
    return installed && notRemovedBefore;
  }

  // Получить стартовое "предыдущее" показание для прибора
  getInitialPreviousValue(meter: Meter): number {
    const currentReading = meter.readings.find(
      (r) => r.period_month === this.selectedMonth,
    );
    if (currentReading)
      return Number(currentReading.previous_value);

    const prevMonthReading = meter.readings.find(
      (r) => r.period_month === this.previousMonth,
    );
    return prevMonthReading
      ? Number(prevMonthReading.current_value)
      : 0;
  }

  // Суммарный расход по конкретному типу ресурса на объекте (складывает старый + новый при замене)
  getLocationTotalConsumption(
    location: LocationItem,
    type: MeterType,
  ): number {
    return location.meters
      .filter(
        (m) =>
          m.type === type &&
          this.isMeterVisibleInSelectedMonth(m),
      )
      .reduce((sum, meter) => {
        if (meter.calc_mode === "ignore") return sum;

        const reading = meter.readings.find(
          (r) => r.period_month === this.selectedMonth,
        );
        if (!reading) return sum;

        const val = Number(reading.consumption);
        return meter.calc_mode === "subtract"
          ? sum - val
          : sum + val;
      }, 0);
  }

  isLocationComplete(location: LocationItem): boolean {
    const visibleMeters = location.meters.filter((m) =>
      this.isMeterVisibleInSelectedMonth(m),
    );
    if (visibleMeters.length === 0) return false;

    return visibleMeters.every((meter) =>
      meter.readings.some(
        (r) => r.period_month === this.selectedMonth,
      ),
    );
  }

  get orgFilteredLocations(): LocationItem[] {
    if (this.selectedOrgFilter === "all") {
      return this.locations;
    }
    return this.locations.filter(
      (loc) =>
        loc.organization_id === this.selectedOrgFilter,
    );
  }

  get completionStats() {
    let complete = 0;
    let incomplete = 0;

    for (const loc of this.orgFilteredLocations) {
      if (this.isLocationComplete(loc)) {
        complete++;
      } else {
        incomplete++;
      }
    }

    return {
      total: this.orgFilteredLocations.length,
      complete,
      incomplete,
    };
  }

  // Итоговый список объектов с учетом поиска и фильтра по статусу
  get filteredLocations(): LocationItem[] {
    const q = this.searchQuery.trim().toLowerCase();

    return this.orgFilteredLocations.filter((loc) => {
      if (
        this.statusFilter === "incomplete" &&
        this.isLocationComplete(loc)
      ) {
        return false;
      }
      if (
        this.statusFilter === "complete" &&
        !this.isLocationComplete(loc)
      ) {
        return false;
      }

      if (!q) return true;

      const matchName = loc.name.toLowerCase().includes(q);
      const matchAddress = loc.address
        .toLowerCase()
        .includes(q);
      const matchOrg =
        loc.organizations?.name.toLowerCase().includes(q) ??
        false;
      const matchMeter = loc.meters.some(
        (m) =>
          m.serial_number.toLowerCase().includes(q) ||
          (m.name && m.name.toLowerCase().includes(q)),
      );
      return (
        matchName || matchAddress || matchOrg || matchMeter
      );
    });
  }

  // Создание нового торгового объекта
  async addLocation(
    name: string,
    address: string,
    organizationId?: string,
  ) {
    const payload: {
      name: string;
      address: string;
      organization_id?: string;
    } = {
      name: name.trim(),
      address: address.trim(),
    };

    if (organizationId) {
      payload.organization_id = organizationId;
    }

    const { error } = await supabase
      .from("locations")
      .insert(payload);

    if (error) throw error;
    await this.fetchLocations();
    this.showNotification(
      `Торговый объект «${name.trim()}» добавлен`,
    );
  }

  async updateLocation(
    locationId: string,
    name: string,
    address: string,
  ) {
    const { error } = await supabase
      .from("locations")
      .update({
        name: name.trim(),
        address: address.trim(),
      })
      .eq("id", locationId);

    if (error) throw error;
    await this.fetchLocations();
    this.showNotification(
      "Данные торгового объекта обновлены",
    );
  }

  // Удаление торгового объекта (все счетчики и показания удалятся каскадно)
  async deleteLocation(locationId: string) {
    const { error } = await supabase
      .from("locations")
      .delete()
      .eq("id", locationId);

    if (error) throw error;
    await this.fetchLocations();
    this.showNotification("Торговый объект удален", "info");
  }

  // Добавление нового счетчика к существующему ТО
  async addMeter(params: {
    locationId: string;
    type: MeterType;
    serialNumber: string;
    name?: string;
    multiplier?: number;
    calcMode?: MeterCalcMode;
    initialValue: number;
  }) {
    const mult =
      params.type === "electricity"
        ? params.multiplier || 1
        : 1;

    const { data: meter, error: meterErr } = await supabase
      .from("meters")
      .insert({
        location_id: params.locationId,
        type: params.type,
        serial_number: params.serialNumber.trim(),
        name: params.name?.trim() || null,
        multiplier: mult,
        calc_mode: params.calcMode || "add",
        installed_month: this.selectedMonth,
      })
      .select()
      .single();

    if (meterErr) throw meterErr;

    if (params.initialValue > 0) {
      await supabase.from("readings").insert({
        meter_id: meter.id,
        period_month: this.previousMonth,
        previous_value: params.initialValue,
        current_value: params.initialValue,
        note: "Начальные показания при вводе",
      });
    }

    await this.fetchLocations();
    this.showNotification(
      `Счетчик №${params.serialNumber.trim()} добавлен`,
    );
  }

  // async updateMeterMultiplier(
  //   meterId: string,
  //   multiplier: number,
  // ) {
  //   const { error } = await supabase
  //     .from("meters")
  //     .update({ multiplier })
  //     .eq("id", meterId);
  //
  //   if (error) throw error;
  //
  //   // Если за выбранный месяц уже есть запись показаний — триггер пересчитает её при обновлении
  //   const loc = this.locations.find((l) =>
  //     l.meters.some((m) => m.id === meterId),
  //   );
  //   const meter = loc?.meters.find((m) => m.id === meterId);
  //   const currentReading = meter?.readings.find(
  //     (r) => r.period_month === this.selectedMonth,
  //   );
  //
  //   if (currentReading) {
  //     await supabase
  //       .from("readings")
  //       .update({ multiplier })
  //       .eq("id", currentReading.id);
  //   }
  //
  //   await this.fetchLocations();
  // }

  async updateMeter(params: {
    meterId: string;
    serialNumber: string;
    name?: string;
    multiplier: number;
    calcMode: MeterCalcMode;
  }) {
    const mult =
      params.multiplier > 0 ? params.multiplier : 1;

    const { error } = await supabase
      .from("meters")
      .update({
        serial_number: params.serialNumber.trim(),
        name: params.name?.trim() || null,
        multiplier: mult,
        calc_mode: params.calcMode,
      })
      .eq("id", params.meterId);

    if (error) throw error;

    // Если за выбранный месяц уже внесены показания, обновляем запись,
    // чтобы триггер в Supabase пересчитал consumption с новым коэффициентом
    const loc = this.locations.find((l) =>
      l.meters.some((m) => m.id === params.meterId),
    );
    const meter = loc?.meters.find(
      (m) => m.id === params.meterId,
    );
    const currentReading = meter?.readings.find(
      (r) => r.period_month === this.selectedMonth,
    );

    if (
      currentReading &&
      currentReading.multiplier !== mult
    ) {
      await supabase
        .from("readings")
        .update({ multiplier: mult })
        .eq("id", currentReading.id);
    }

    await this.fetchLocations();
    this.showNotification("Параметры счетчика обновлены");
  }

  async saveReadingsBatch(
    items: Array<{
      meterId: string;
      previousValue: number;
      currentValue: number;
    }>,
    isOwner: boolean,
  ) {
    if (items.length === 0) return;

    const payload = items.map((item) => ({
      meter_id: item.meterId,
      period_month: this.selectedMonth,
      previous_value: item.previousValue,
      current_value: item.currentValue,
    }));

    const query = isOwner
      ? await supabase.from("readings").upsert(payload, {
          onConflict: "meter_id,period_month",
        })
      : await supabase.from("readings").insert(payload);

    const { error } = query;
    if (error) throw error;
    await this.fetchLocations();
    this.showNotification("Показания успешно сохранены");
  }

  // Замена или снятие на поверку (закрывает старый + создает новый в текущем месяце)
  async replaceMeter(payload: ReplaceMeterPayload) {
    const {
      oldMeter,
      oldPrevValue,
      oldFinalValue,
      reason,
      newSerialNumber,
      newInitialValue,
      newCurrentValue,
    } = payload;

    // 1. Финальное показание старого прибора
    const { error: readErr } = await supabase
      .from("readings")
      .upsert(
        {
          meter_id: oldMeter.id,
          period_month: this.selectedMonth,
          previous_value: oldPrevValue,
          current_value: oldFinalValue,
          is_final: true,
          note: `Снят (${reason})`,
          multiplier: oldMeter.multiplier,
        },
        { onConflict: "meter_id,period_month" },
      );
    if (readErr) throw readErr;

    // 2. Закрываем старый прибор текущим месяцем
    const { error: updErr } = await supabase
      .from("meters")
      .update({ removed_month: this.selectedMonth })
      .eq("id", oldMeter.id);
    if (updErr) throw updErr;

    // 3. Создаем новый прибор с текущим месяцем установки
    const { data: createdMeter, error: insErr } =
      await supabase
        .from("meters")
        .insert({
          location_id: oldMeter.location_id,
          type: oldMeter.type,
          serial_number: newSerialNumber.trim(),
          name: oldMeter.name,
          installed_month: this.selectedMonth,
        })
        .select()
        .single();
    if (insErr) throw insErr;

    // 4. Записываем стартовые показания нового прибора
    const { error: newReadErr } = await supabase
      .from("readings")
      .insert({
        meter_id: createdMeter.id,
        period_month: this.selectedMonth,
        previous_value: newInitialValue,
        current_value: newCurrentValue ?? newInitialValue,
        note: `Установлен взамен №${oldMeter.serial_number}`,
      });
    if (newReadErr) throw newReadErr;

    await this.fetchLocations();
    this.showNotification(
      `Оформлена замена прибора на №${newSerialNumber.trim()}`,
    );
  }

  async fetchMeterHistory(
    meterId: string,
    year: number,
  ): Promise<Reading[]> {
    const startDate = `${year}-01-01`;
    const endDate = `${year}-12-31`;

    const { data, error } = await supabase
      .from("readings")
      .select("*")
      .eq("meter_id", meterId)
      .gte("period_month", startDate)
      .lte("period_month", endDate)
      .order("period_month", { ascending: true });

    if (error) throw error;
    return (data ?? []) as Reading[];
  }

  async deleteMeter(meterId: string) {
    const { error } = await supabase
      .from("meters")
      .delete()
      .eq("id", meterId);

    if (error) throw error;
    await this.fetchLocations();
    this.showNotification("Счетчик удален", "info");
  }

  async deleteReading(meterId: string) {
    const { error } = await supabase
      .from("readings")
      .delete()
      .eq("meter_id", meterId)
      .eq("period_month", this.selectedMonth);

    if (error) throw error;
    await this.fetchLocations();
    this.showNotification(
      "Показания за месяц очищены",
      "info",
    );
  }

  async renameOrganization(
    organizationId: string,
    newName: string,
  ) {
    const trimmed = newName.trim();
    if (!trimmed) return;

    const { error } = await supabase
      .from("organizations")
      .update({ name: trimmed })
      .eq("id", organizationId);

    if (error) throw error;

    await Promise.all([
      this.fetchOrganizations(),
      this.fetchLocations(),
    ]);
    this.showNotification(
      `Организация переименована в «${trimmed}»`,
    );
  }

  get filteredMembers(): OrgMember[] {
    if (this.selectedOrgFilter === "all") {
      return this.members;
    }
    return this.members.filter(
      (m) => m.organization_id === this.selectedOrgFilter,
    );
  }

  // ID организации для приглашения сотрудника и переименования
  get targetOrgIdForInvite(): string | null {
    if (this.selectedOrgFilter !== "all") {
      return this.selectedOrgFilter;
    }
    return this.currentOrgId;
  }

  showNotification(
    message: string,
    severity: "success" | "error" | "info" = "success",
  ) {
    this.notification = {
      open: true,
      message,
      severity,
    };
  }

  closeNotification() {
    this.notification.open = false;
  }

  async updateMemberRole(
    memberId: string,
    newRole: "owner" | "member",
  ) {
    const { error } = await supabase
      .from("organization_members")
      .update({ role: newRole })
      .eq("id", memberId);

    if (error) throw error;

    await this.fetchMembers();
    this.showNotification(
      newRole === "owner"
        ? "Назначены права администратора"
        : "Роль изменена на «Сотрудник»",
    );
  }

  async updateLocationSpecs(
    locationId: string,
    specs: {
      allowed_power_kw: number | null;
      heating_type: HeatingType | null;
      boiler_model: string | null;
      has_water: boolean;
      has_sewage: boolean;
      hall_lamps_info: string | null;
      amount_inputs: number | null;
      input_breaker_1: string | null;
      input_breaker_2: string | null;
      ceiling_type: string | null;
    },
  ) {
    const { error } = await supabase
      .from("locations")
      .update({
        allowed_power_kw: specs.allowed_power_kw,
        heating_type: specs.heating_type,
        boiler_model:
          specs.heating_type === "solid_fuel"
            ? specs.boiler_model?.trim() || null
            : null,
        has_water: specs.has_water,
        has_sewage: specs.has_sewage,
        ceiling_type: specs.ceiling_type?.trim() || null,
        amount_inputs: specs.amount_inputs,
        input_breaker_1:
          specs.input_breaker_1?.trim() || null,
        input_breaker_2:
          specs.amount_inputs === 2
            ? specs.input_breaker_2?.trim() || null
            : null,
        hall_lamps_info:
          specs.hall_lamps_info?.trim() || null,
      })
      .eq("id", locationId);

    if (error) throw error;
    await this.fetchLocations();
    this.showNotification(
      "Технические данные объекта сохранены",
    );
  }

  async deleteOrganization(organizationId: string) {
    const orgName =
      this.organizations.find(
        (o) => o.id === organizationId,
      )?.name ?? "";

    const { error } = await supabase
      .from("organizations")
      .delete()
      .eq("id", organizationId);

    if (error) throw error;

    // Если в фильтре была выбрана удаляемая организация — сбрасываем на 'all'
    if (this.selectedOrgFilter === organizationId) {
      this.selectedOrgFilter = "all";
    }
    if (this.currentOrgId === organizationId) {
      this.currentOrgId = null;
    }

    await Promise.all([
      this.fetchOrganizations(),
      this.fetchLocations(),
      this.fetchMembers(),
    ]);

    this.showNotification(
      orgName
        ? `Организация «${orgName}» удалена`
        : "Организация удалена",
      "info",
    );
  }
}
