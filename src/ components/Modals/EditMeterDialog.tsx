import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  MenuItem,
} from "@mui/material";
import type {
  Meter,
  MeterCalcMode,
} from "../../types/meters";
import { useStores } from "../../stores/RootStore";

interface Props {
  open: boolean;
  meter: Meter;
  onClose: () => void;
}

export const EditMeterDialog = ({
  open,
  meter,
  onClose,
}: Props) => {
  const { meterStore } = useStores();
  const [serialNumber, setSerialNumber] = useState(
    meter.serial_number,
  );
  const [name, setName] = useState(meter.name ?? "");
  const [multiplier, setMultiplier] = useState(
    String(meter.multiplier || 1),
  );
  const [submitting, setSubmitting] = useState(false);
  const [calcMode, setCalcMode] = useState<MeterCalcMode>(
    meter.calc_mode || "add",
  );

  // Синхронизируем поля при открытии для другого счетчика
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSerialNumber(meter.serial_number);
    setName(meter.name ?? "");
    setMultiplier(String(meter.multiplier || 1));
  }, [meter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await meterStore.updateMeter({
        meterId: meter.id,
        serialNumber,
        name,
        calcMode,
        multiplier:
          meter.type === "electricity"
            ? Number(multiplier) || 1
            : 1,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle color={"textSecondary"}>
          Редактировать прибор
        </DialogTitle>
        <DialogContent
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: 2,
            pt: 1,
          }}
        >
          <TextField
            label="Заводской номер"
            required
            fullWidth
            margin="dense"
            value={serialNumber}
            onChange={(e) =>
              setSerialNumber(e.target.value)
            }
          />

          <TextField
            label="Примечание / точка учета"
            placeholder="Например: Ввод №1 или Санузел"
            fullWidth
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          {meter.type === "electricity" && (
            <TextField
              label="Коэффициент трансформации (КТ)"
              type="number"
              fullWidth
              value={multiplier}
              onChange={(e) =>
                setMultiplier(e.target.value)
              }
              helperText="Укажите 1 для прямого включения (например, 30 для ТТ 150/5)"
              slotProps={{
                htmlInput: { step: "1", min: "1" },
              }}
            />
          )}

          <TextField
            select
            label="Учет в итоговом расходе объекта"
            fullWidth
            value={calcMode}
            onChange={(e) =>
              setCalcMode(e.target.value as MeterCalcMode)
            }
          >
            <MenuItem value="add">
              Основной учет (прибавлять к итогу)
            </MenuItem>
            <MenuItem value="subtract">
              Субабонент / арендатор (вычитать из итога)
            </MenuItem>
            <MenuItem value="ignore">
              Справочный / внутренний (не учитывать в итоге)
            </MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Отмена</Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting}
          >
            {submitting ? "Сохранение..." : "Сохранить"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};
