import React, { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Button,
} from "@mui/material";
import type {
  MeterCalcMode,
  MeterType,
} from "../../types/meters";
import { useStores } from "../../stores/RootStore";

interface Props {
  open: boolean;
  locationId: string;
  locationName: string;
  onClose: () => void;
}

export const AddMeterDialog = ({
  open,
  locationId,
  locationName,
  onClose,
}: Props) => {
  const { meterStore } = useStores();
  const [type, setType] =
    useState<MeterType>("electricity");
  const [serialNumber, setSerialNumber] = useState("");
  const [name, setName] = useState("");
  const [initialValue, setInitialValue] = useState("0");
  const [submitting, setSubmitting] = useState(false);
  const [multiplier, setMultiplier] = useState("1");
  const [calcMode, setCalcMode] =
    useState<MeterCalcMode>("add");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await meterStore.addMeter({
        locationId,
        type,
        serialNumber,
        calcMode,
        name,
        initialValue: Number(initialValue),
        multiplier: Number(multiplier) || 1,
      });
      setSerialNumber("");
      setName("");
      setInitialValue("0");
      setCalcMode("add");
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
          Добавить счетчик ({locationName})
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
            select
            label="Тип прибора"
            fullWidth
            margin="dense"
            value={type}
            onChange={(e) =>
              setType(e.target.value as MeterType)
            }
          >
            <MenuItem value="electricity">
              Электроэнергия (кВт·ч)
            </MenuItem>
            <MenuItem value="water">Водомер (м³)</MenuItem>
            <MenuItem value="heat">
              Теплосчетчик (Гкал)
            </MenuItem>
          </TextField>

          <TextField
            label="Заводской номер"
            required
            fullWidth
            value={serialNumber}
            onChange={(e) =>
              setSerialNumber(e.target.value)
            }
          />

          {type === "electricity" && (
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
            label="Примечание / точка учета (необязательно)"
            placeholder="Например: Ввод №1 или Санузел"
            fullWidth
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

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

          <TextField
            label="Начальное показание при вводе"
            type="number"
            fullWidth
            value={initialValue}
            onChange={(e) =>
              setInitialValue(e.target.value)
            }
            slotProps={{ htmlInput: { step: "1" } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Отмена</Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting}
          >
            Добавить
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};
