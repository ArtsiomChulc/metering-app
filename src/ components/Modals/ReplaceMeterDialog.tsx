import React, { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Button,
  Divider,
  Typography,
} from "@mui/material";
import type { Meter } from "../../types/meters";
import { useStores } from "../../stores/RootStore";

interface Props {
  open: boolean;
  meter: Meter;
  defaultPrevValue: number;
  onClose: () => void;
}

export const ReplaceMeterDialog = ({
  open,
  meter,
  defaultPrevValue,
  onClose,
}: Props) => {
  const { meterStore } = useStores();
  const [reason, setReason] = useState("Сдача на поверку");
  const [oldFinal, setOldFinal] = useState("");
  const [newSerial, setNewSerial] = useState("");
  const [newInitial, setNewInitial] = useState("0");
  const [newCurrent, setNewCurrent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await meterStore.replaceMeter({
        oldMeter: meter,
        oldPrevValue: defaultPrevValue,
        oldFinalValue: Number(oldFinal),
        reason,
        newSerialNumber: newSerial,
        newInitialValue: Number(newInitial),
        newCurrentValue:
          newCurrent !== ""
            ? Number(newCurrent)
            : Number(newInitial),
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
          Замена прибора №{meter.serial_number}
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
            label="Причина снятия"
            fullWidth
            margin="dense"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          >
            <MenuItem value="Сдача на поверку">
              Сдача на поверку
            </MenuItem>
            <MenuItem value="Выход из строя">
              Выход из строя
            </MenuItem>
          </TextField>

          <TextField
            label={`Финальное показание старого (пред: ${defaultPrevValue})`}
            type="number"
            required
            fullWidth
            value={oldFinal}
            onChange={(e) => setOldFinal(e.target.value)}
            slotProps={{
              htmlInput: {
                step: "0.001",
                min: defaultPrevValue,
              },
            }}
          />

          <Divider>
            <Typography
              variant="caption"
              color="text.secondary"
            >
              НОВЫЙ СЧЕТЧИК
            </Typography>
          </Divider>

          <TextField
            label="Заводской № нового прибора"
            required
            fullWidth
            value={newSerial}
            onChange={(e) => setNewSerial(e.target.value)}
          />

          <TextField
            label="Начальное показание при установке"
            type="number"
            required
            fullWidth
            value={newInitial}
            onChange={(e) => setNewInitial(e.target.value)}
            slotProps={{ htmlInput: { step: "1" } }}
          />

          <TextField
            label="Показание на конец месяца (необязательно)"
            type="number"
            fullWidth
            value={newCurrent}
            onChange={(e) => setNewCurrent(e.target.value)}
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
            Оформить замену
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};
