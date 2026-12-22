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
    const { meterStore } = useStores();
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
        <DialogTitle
          color={"textSecondary"}
          align={"center"}
        >
          Доступ сотрудников к объектам
        </DialogTitle>
        <DialogContent>
          <Box
            component="form"
            onSubmit={handleInvite}
            sx={{
              display: "flex",
              gap: 1,
              mt: 1,
              mb: 2,
              "@media (max-width: 768px)": {
                flexDirection: "column",
                alignItems: "stretch",
                gap: 2,
              },
            }}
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
              sx={{
                p: "0 16px",
              }}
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
            {meterStore.superAdmins
              .filter(
                (sa) =>
                  !meterStore.members.some(
                    (m) =>
                      m.invited_email.toLowerCase() ===
                      sa.email.toLowerCase(),
                  ),
              )
              .map((sa) => (
                <ListItem key={`sa-${sa.user_id}`}>
                  <ListItemText
                    primary={sa.email}
                    secondary="Глобальный доступ ко всем организациям"
                  />
                  <Chip
                    size="small"
                    color="secondary"
                    label="Супер-админ"
                  />
                </ListItem>
              ))}

            {meterStore.members.map((m) => {
              const isSuper = meterStore.superAdmins.some(
                (sa) =>
                  sa.email.toLowerCase() ===
                  m.invited_email.toLowerCase(),
              );

              return (
                <ListItem
                  key={m.id}
                  sx={{
                    "@media (max-width: 768px)": {
                      flexDirection: "column",
                      alignItems: "stretch",
                      gap: 1.5,
                      p: "12px",
                      border: "3px solid gray",
                      borderRadius: 4,
                      mb: 1,
                    },
                  }}
                  secondaryAction={
                    !isSuper && (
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
                      isSuper
                        ? "Глобальный доступ ко всем организациям"
                        : m.user_id
                          ? "Активен"
                          : "Ожидает регистрации по этому email"
                    }
                  />
                  <Chip
                    size="small"
                    color={
                      isSuper
                        ? "secondary"
                        : m.role === "owner"
                          ? "primary"
                          : "default"
                    }
                    label={
                      isSuper
                        ? "Супер-админ"
                        : m.role === "owner"
                          ? "Админ"
                          : "Сотрудник"
                    }
                    sx={{
                      mr:
                        !isSuper && m.role !== "owner"
                          ? 1
                          : 0,
                    }}
                  />
                </ListItem>
              );
            })}
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Закрыть</Button>
        </DialogActions>
      </Dialog>
    );
  },
);
