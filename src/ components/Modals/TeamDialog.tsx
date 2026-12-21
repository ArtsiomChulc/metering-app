// src/components/Modals/TeamDialog.tsx
import React, { useState } from "react";
import { observer } from "mobx-react-lite";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  List,
  ListItem,
  ListItemText,
  IconButton,
  Chip,
  Box,
  Alert,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import { useStores } from "../../stores/RootStore";

interface Props {
  open: boolean;
  onClose: () => void;
}

export const TeamDialog = observer(
  ({ open, onClose }: Props) => {
    const { meterStore, isSuperAdmin } = useStores();
    const [email, setEmail] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const handleInvite = async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      setSubmitting(true);
      try {
        await meterStore.inviteEmployee(email);
        setEmail("");
      } catch {
        setError(
          "Не удалось добавить сотрудника (возможно, email уже в списке)",
        );
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <Dialog
        open={open}
        onClose={onClose}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          Доступ сотрудников к объектам
        </DialogTitle>
        <DialogContent>
          <Box
            component="form"
            onSubmit={handleInvite}
            sx={{ display: "flex", gap: 1, mt: 1, mb: 2 }}
          >
            <TextField
              label="Email сотрудника"
              type="email"
              size="small"
              fullWidth
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button
              type="submit"
              variant="contained"
              disabled={submitting}
            >
              Пригласить
            </Button>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <List dense>
            {meterStore.members.map((m) => (
              <ListItem
                key={m.id}
                secondaryAction={
                  isSuperAdmin && (
                    <IconButton
                      edge="end"
                      size="small"
                      onClick={() =>
                        meterStore.removeMember(m.id)
                      }
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  )
                }
              >
                <ListItemText
                  primary={m.invited_email}
                  secondary={
                    m.user_id
                      ? "Активен"
                      : "Ожидает регистрации по этому email"
                  }
                />
                <Chip
                  size="small"
                  label={
                    m.role === "owner"
                      ? "admin"
                      : "сотрудник"
                  }
                  sx={{
                    mr:
                      m.role !== "owner" && !isSuperAdmin
                        ? 1
                        : 0,
                  }}
                />
              </ListItem>
            ))}
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Закрыть</Button>
        </DialogActions>
      </Dialog>
    );
  },
);
