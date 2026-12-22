// src/components/Modals/TeamDialog.tsx
import React, { useState, useEffect } from "react";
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
  Typography,
  Divider,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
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

    // Текущая активная организация (выбранная в фильтре или своя)
    const activeOrgId = meterStore.targetOrgIdForInvite;
    const activeOrg = meterStore.organizations.find(
      (o) => o.id === activeOrgId,
    );

    const [isEditingName, setIsEditingName] =
      useState(false);
    const [orgNameDraft, setOrgNameDraft] = useState("");
    const [savingName, setSavingName] = useState(false);

    useEffect(() => {
      setIsEditingName(false);
      setOrgNameDraft(activeOrg?.name ?? "");
    }, [activeOrg, open]);

    const handleSaveOrgName = async (
      e: React.FormEvent,
    ) => {
      e.preventDefault();
      if (!activeOrgId || !orgNameDraft.trim()) return;
      setSavingName(true);
      setError(null);
      try {
        await meterStore.renameOrganization(
          activeOrgId,
          orgNameDraft,
        );
        setIsEditingName(false);
      } catch {
        setError("Не удалось переименовать организацию");
      } finally {
        setSavingName(false);
      }
    };

    const canInvite = Boolean(activeOrgId);

    const handleInvite = async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      setSubmitting(true);
      try {
        await meterStore.inviteEmployee(email);
        setEmail("");
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Не удалось добавить сотрудника (возможно, email уже в списке)",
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
        <DialogTitle color="textSecondary" align="center">
          Доступ сотрудников к объектам
        </DialogTitle>

        <DialogContent>
          {/* Блок названия организации с возможностью переименования */}
          {activeOrg && (
            <Box sx={{ mb: 2, mt: 0.5 }}>
              {isEditingName ? (
                <Box
                  component="form"
                  onSubmit={handleSaveOrgName}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                  }}
                >
                  <TextField
                    label="Название организации"
                    size="small"
                    fullWidth
                    required
                    autoFocus
                    value={orgNameDraft}
                    onChange={(e) =>
                      setOrgNameDraft(e.target.value)
                    }
                  />
                  <IconButton
                    type="submit"
                    color="primary"
                    disabled={
                      savingName || !orgNameDraft.trim()
                    }
                  >
                    <CheckIcon />
                  </IconButton>
                  <IconButton
                    color="inherit"
                    disabled={savingName}
                    onClick={() => {
                      setIsEditingName(false);
                      setOrgNameDraft(activeOrg.name);
                    }}
                  >
                    <CloseIcon />
                  </IconButton>
                </Box>
              ) : (
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 1,
                  }}
                >
                  <Typography
                    variant="subtitle1"
                    sx={{
                      fontWeight: 600,
                    }}
                  >
                    {activeOrg.name}
                  </Typography>
                  <IconButton
                    size="small"
                    onClick={() => {
                      setOrgNameDraft(activeOrg.name);
                      setIsEditingName(true);
                    }}
                    title="Переименовать организацию"
                  >
                    <EditIcon fontSize="small" />
                  </IconButton>
                </Box>
              )}
              <Divider sx={{ mt: 1.5 }} />
            </Box>
          )}

          {/* Форма приглашения */}
          {isSuperAdmin &&
          meterStore.selectedOrgFilter === "all" &&
          meterStore.organizations.length > 1 ? (
            <Alert severity="info" sx={{ mt: 1, mb: 2 }}>
              Выбраны «Все организации». Чтобы переименовать
              организацию или пригласить сотрудника,
              выберите нужную компанию в списке на главной
              странице.
            </Alert>
          ) : (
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
                disabled={!canInvite || submitting}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button
                type="submit"
                variant="contained"
                disabled={!canInvite || submitting}
                sx={{
                  p: "0 16px",
                  "@media (max-width: 768px)": {
                    py: 1,
                  },
                }}
              >
                Пригласить
              </Button>
            </Box>
          )}

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <List dense>
            {meterStore.superAdmins
              .filter(
                (sa) =>
                  !meterStore.filteredMembers.some(
                    (m) =>
                      m.invited_email.toLowerCase() ===
                      sa.email.toLowerCase(),
                  ),
              )
              .map((sa) => (
                <ListItem
                  key={`sa-${sa.user_id}`}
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
                >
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

            {meterStore.filteredMembers.map((m) => {
              const isSuper = meterStore.superAdmins.some(
                (sa) =>
                  sa.email.toLowerCase() ===
                  m.invited_email.toLowerCase(),
              );

              const memberOrgName =
                meterStore.selectedOrgFilter === "all"
                  ? meterStore.organizations.find(
                      (o) => o.id === m.organization_id,
                    )?.name
                  : null;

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
                    secondary={[
                      memberOrgName,
                      isSuper
                        ? "Глобальный доступ ко всем организациям"
                        : m.user_id
                          ? "Активен"
                          : "Ожидает регистрации по этому email",
                    ]
                      .filter(Boolean)
                      .join(" • ")}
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
