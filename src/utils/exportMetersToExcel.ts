// src/utils/exportMetersToExcel.ts
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import type {
  LocationItem,
  MeterCalcMode,
  MeterType,
} from "../types/meters";

export type ExportCategory = "electricity" | "water_heat";

const TYPE_LABELS: Record<
  MeterType,
  { title: string; unit: string }
> = {
  electricity: { title: "Электроэнергия", unit: "кВт·ч" },
  water: { title: "Водомер", unit: "м³" },
  heat: { title: "Теплосчетчик", unit: "Гкал" },
};

function formatMonthTitle(periodMonth: string): string {
  const [year, month] = periodMonth.split("-").map(Number);
  const date = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat("ru-BY", {
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatDateTime(
  iso: string | null | undefined,
): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("ru-BY", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export async function exportMetersToExcel(
  locations: LocationItem[],
  selectedMonth: string,
  category: ExportCategory = "electricity",
) {
  const workbook = new ExcelJS.Workbook();
  const monthLabel = formatMonthTitle(selectedMonth);
  const allowedTypes: MeterType[] =
    category === "electricity"
      ? ["electricity"]
      : ["water", "heat"];

  const reportTitle =
    category === "electricity"
      ? `Сводная ведомость показаний электроэнергии за ${monthLabel}`
      : `Сводная ведомость показаний воды и тепла за ${monthLabel}`;

  // ==========================================
  // ЛИСТ 1: Подробная сводная ведомость
  // ==========================================
  const sheet = workbook.addWorksheet("Сводная ведомость");

  sheet.mergeCells("A1:J1");
  const titleCell = sheet.getCell("A1");
  titleCell.value = reportTitle;
  titleCell.font = { size: 14, bold: true };
  titleCell.alignment = {
    vertical: "middle",
    horizontal: "left",
  };
  sheet.getRow(1).height = 28;

  const headers = [
    "Адрес",
    "Тип прибора",
    "Примечание / точка учета",
    "Заводской №",
    "КТ",
    "Предыдущее",
    "Настоящее",
    "Расход (в итог)",
    "Ед. изм.",
    "Внесено (сотрудник / дата)",
  ];

  const headerRow = sheet.getRow(3);
  headerRow.values = headers;
  headerRow.height = 26;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: {
        argb:
          category === "electricity"
            ? "FF1976D2"
            : "FF0288D1",
      },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal: "center",
      wrapText: true,
    };
    cell.border = {
      top: { style: "thin" },
      left: { style: "thin" },
      bottom: { style: "thin" },
      right: { style: "thin" },
    };
  });

  const totals: Record<MeterType, number> = {
    electricity: 0,
    water: 0,
    heat: 0,
  };

  for (const loc of locations) {
    const visibleMeters = loc.meters.filter((m) => {
      if (!allowedTypes.includes(m.type)) return false;
      const installed = m.installed_month <= selectedMonth;
      const notRemoved =
        !m.removed_month ||
        m.removed_month >= selectedMonth;
      return installed && notRemoved;
    });

    for (const meter of visibleMeters) {
      const reading = meter.readings.find(
        (r) => r.period_month === selectedMonth,
      );
      const prevReading = meter.readings.find(
        (r) => r.period_month !== selectedMonth,
      );
      const meta = TYPE_LABELS[meter.type];
      const mode: MeterCalcMode = meter.calc_mode || "add";

      let statusNote = meter.name ?? "";
      if (meter.removed_month === selectedMonth) {
        statusNote = statusNote
          ? `${statusNote} (Снят)`
          : "Снят (итоговое)";
      } else if (meter.installed_month === selectedMonth) {
        statusNote = statusNote
          ? `${statusNote} (Новый)`
          : "Новый прибор";
      }

      if (mode === "subtract") {
        statusNote = statusNote
          ? `${statusNote} [Субабонент −]`
          : "Субабонент (−)";
      } else if (mode === "ignore") {
        statusNote = statusNote
          ? `${statusNote} [Справочно]`
          : "Справочно (не в итог)";
      }

      const prevVal = reading
        ? Number(reading.previous_value)
        : prevReading
          ? Number(prevReading.current_value)
          : 0;
      const currVal = reading
        ? Number(reading.current_value)
        : null;
      const rawConsumption = reading
        ? Number(reading.consumption)
        : null;

      let effectiveConsumption: number | null = null;
      if (rawConsumption !== null) {
        if (mode === "subtract") {
          effectiveConsumption = -rawConsumption;
        } else if (mode === "ignore") {
          effectiveConsumption = 0;
        } else {
          effectiveConsumption = rawConsumption;
        }

        totals[meter.type] += effectiveConsumption;
      }

      const auditInfo = reading?.updated_by_email
        ? `${reading.updated_by_email} (${formatDateTime(reading.updated_at)})`
        : "Не заполнено";

      const row = sheet.addRow([
        loc.address,
        meta.title,
        statusNote || "—",
        meter.serial_number,
        meter.multiplier || 1,
        prevVal,
        currVal !== null ? currVal : "—",
        effectiveConsumption !== null
          ? effectiveConsumption
          : "—",
        meta.unit,
        auditInfo,
      ]);

      row.eachCell((cell, colNumber) => {
        cell.border = {
          top: {
            style: "thin",
            color: { argb: "FFD9D9D9" },
          },
          left: {
            style: "thin",
            color: { argb: "FFD9D9D9" },
          },
          bottom: {
            style: "thin",
            color: { argb: "FFD9D9D9" },
          },
          right: {
            style: "thin",
            color: { argb: "FFD9D9D9" },
          },
        };

        if (
          [5, 6, 7, 8].includes(colNumber) &&
          typeof cell.value === "number"
        ) {
          cell.numFmt = colNumber === 5 ? "0" : "0.000";
          cell.alignment = { horizontal: "right" };
        }

        if (
          mode === "subtract" &&
          [3, 8].includes(colNumber)
        ) {
          cell.font = {
            color: { argb: "FFC62828" },
            bold: colNumber === 8,
          };
        } else if (
          mode === "ignore" &&
          [3, 8].includes(colNumber)
        ) {
          cell.font = {
            color: { argb: "FF757575" },
            italic: true,
          };
        }

        if (colNumber === 10 && !reading) {
          cell.font = {
            color: { argb: "FFD32F2F" },
            italic: true,
          };
        }
      });
    }
  }

  // Итоговый блок внизу первого листа
  sheet.addRow([]);
  for (const type of allowedTypes) {
    const meta = TYPE_LABELS[type];
    const totalRow = sheet.addRow([
      "",
      "",
      "",
      "",
      "",
      "",
      `Итого ${meta.title}:`,
      Number(totals[type].toFixed(3)),
      meta.unit,
      "",
    ]);
    totalRow.getCell(7).font = { bold: true };
    totalRow.getCell(7).alignment = { horizontal: "right" };
    totalRow.getCell(8).font = { bold: true };
    totalRow.getCell(8).numFmt = "0.000";
    totalRow.getCell(9).font = { bold: true };
  }

  sheet.columns = [
    { width: 30 }, // Адрес
    { width: 18 }, // Тип прибора
    { width: 28 }, // Примечание / точка учета
    { width: 16 }, // Заводской №
    { width: 8 }, // КТ
    { width: 15 }, // Предыдущее
    { width: 15 }, // Настоящее
    { width: 16 }, // Расход (в итог)
    { width: 10 }, // Ед. изм.
    { width: 32 }, // Внесено (сотрудник / дата)
  ];

  // ==========================================
  // ЛИСТ 2: Чистые итоги по адресам
  // ==========================================
  const summarySheet = workbook.addWorksheet(
    "Итоги по адресам",
  );
  const lastCol = category === "electricity" ? "B" : "C";

  summarySheet.mergeCells(`A1:${lastCol}1`);
  summarySheet.getCell("A1").value =
    category === "electricity"
      ? `Чистый расход электроэнергии по адресам за ${monthLabel}`
      : `Чистый расход воды и тепла по адресам за ${monthLabel}`;
  summarySheet.getCell("A1").font = {
    size: 13,
    bold: true,
  };
  summarySheet.getRow(1).height = 26;

  const sumHeader = summarySheet.getRow(3);
  sumHeader.values =
    category === "electricity"
      ? ["Адрес", "Электроэнергия (кВт·ч)"]
      : ["Адрес", "Вода (м³)", "Тепло (Гкал)"];
  sumHeader.height = 24;
  sumHeader.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF2E7D32" },
    };
    cell.alignment = {
      horizontal: "center",
      vertical: "middle",
    };
    cell.border = {
      top: { style: "thin" },
      left: { style: "thin" },
      bottom: { style: "thin" },
      right: { style: "thin" },
    };
  });

  for (const loc of locations) {
    const locMeters = loc.meters.filter((m) => {
      if (!allowedTypes.includes(m.type)) return false;
      const installed = m.installed_month <= selectedMonth;
      const notRemoved =
        !m.removed_month ||
        m.removed_month >= selectedMonth;
      return installed && notRemoved;
    });

    if (locMeters.length === 0) continue;

    const getNetSum = (type: MeterType) =>
      locMeters
        .filter((m) => m.type === type)
        .reduce((acc, m) => {
          const mode: MeterCalcMode = m.calc_mode || "add";
          if (mode === "ignore") return acc;

          const r = m.readings.find(
            (item) => item.period_month === selectedMonth,
          );
          if (!r) return acc;

          const val = Number(r.consumption);
          return mode === "subtract"
            ? acc - val
            : acc + val;
        }, 0);

    const rowValues =
      category === "electricity"
        ? [
            loc.address,
            Number(getNetSum("electricity").toFixed(3)),
          ]
        : [
            loc.address,
            Number(getNetSum("water").toFixed(3)),
            Number(getNetSum("heat").toFixed(3)),
          ];

    const r = summarySheet.addRow(rowValues);
    r.eachCell((cell, idx) => {
      cell.border = {
        top: { style: "thin", color: { argb: "FFD9D9D9" } },
        left: {
          style: "thin",
          color: { argb: "FFD9D9D9" },
        },
        bottom: {
          style: "thin",
          color: { argb: "FFD9D9D9" },
        },
        right: {
          style: "thin",
          color: { argb: "FFD9D9D9" },
        },
      };
      if (idx > 1) {
        cell.numFmt = "0.000";
        cell.alignment = { horizontal: "right" };
      }
    });
  }
  summarySheet.columns =
    category === "electricity"
      ? [{ width: 34 }, { width: 24 }]
      : [{ width: 34 }, { width: 18 }, { width: 18 }];
  const filePrefix =
    category === "electricity"
      ? "Ведомость_ЭЭ"
      : "Ведомость_Вода_Тепло";
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  saveAs(
    blob,
    `${filePrefix}_${selectedMonth.slice(0, 7)}.xlsx`,
  );
}
