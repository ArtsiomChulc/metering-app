// src/components/Modals/AddLocationDialog.tsx
import React, { useState, useEffect } from "react";
import { observer } from "mobx-react-lite";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Button,
} from "@mui/material";
import { useStores } from "../../stores/RootStore";

interface Props {
  open: boolean;
  onClose: () => void;
}

export const AddLocationDialog = observer(
  ({ open, onClose }: Props) => {
    const { meterStore, isSuperAdmin } = useStores();
    const [name, setName] = useState("");
    const [address, setAddress] = useState("");
    const [selectedOrgId, setSelectedOrgId] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const showOrgSelect =
      isSuperAdmin && meterStore.organizations.length > 0;

    // При открытии окна подставляем организацию из текущего фильтра или первую из списка
    useEffect(() => {
      if (!open) return;

      if (meterStore.selectedOrgFilter !== "all") {
        setSelectedOrgId(meterStore.selectedOrgFilter);
      } else if (meterStore.currentOrgId) {
        setSelectedOrgId(meterStore.currentOrgId);
      } else if (meterStore.organizations.length > 0) {
        setSelectedOrgId(meterStore.organizations[0].id);
      }
    }, [
      open,
      meterStore.selectedOrgFilter,
      meterStore.currentOrgId,
      meterStore.organizations,
    ]);

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setSubmitting(true);
      try {
        await meterStore.addLocation(
          name,
          address,
          showOrgSelect && selectedOrgId
            ? selectedOrgId
            : undefined,
        );
        setName("");
        setAddress("");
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
            Новый торговый объект
          </DialogTitle>
          <DialogContent
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: 2,
              pt: 1,
            }}
          >
            {showOrgSelect && (
              <TextField
                select
                label="Организация"
                required
                fullWidth
                sx={{
                  margin: "dense",
                }}
                value={selectedOrgId}
                onChange={(e) =>
                  setSelectedOrgId(e.target.value)
                }
              >
                {meterStore.organizations.map((org) => (
                  <MenuItem key={org.id} value={org.id}>
                    {org.name}
                  </MenuItem>
                ))}
              </TextField>
            )}

            <TextField
              label="Название (например: Магазин №2)"
              required
              fullWidth
              sx={{
                margin: showOrgSelect ? "none" : "dense",
              }}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <TextField
              label="Адрес (например: г. Орша, ул. Ленина, 45)"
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
              disabled={
                submitting ||
                (showOrgSelect && !selectedOrgId)
              }
            >
              {submitting ? "Создание..." : "Создать"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    );
  },
);
