// src/components/Modals/EditLocationDialog.tsx
import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
} from "@mui/material";
import type { LocationItem } from "../../types/meters";
import { useStores } from "../../stores/RootStore";

interface Props {
  open: boolean;
  location: LocationItem;
  onClose: () => void;
}

export const EditLocationDialog = ({
  open,
  location,
  onClose,
}: Props) => {
  const { meterStore } = useStores();
  const [name, setName] = useState(location.name);
  const [address, setAddress] = useState(location.address);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setName(location.name);
    setAddress(location.address);
  }, [location]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await meterStore.updateLocation(
        location.id,
        name,
        address,
      );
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
          Редактировать торговый объект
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
            label="Название"
            required
            fullWidth
            sx={{
              margin: "dense",
            }}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <TextField
            label="Адрес"
            required
            fullWidth
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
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
