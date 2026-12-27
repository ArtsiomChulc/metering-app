import React, { useEffect, useState } from "react";
import { observer } from "mobx-react-lite";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemText,
  TextField,
  Typography,
} from "@mui/material";
import { Tooltip } from "@mui/material";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import HelpOutlinedIcon from "@mui/icons-material/HelpOutlined";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import { DialogContentText } from "@mui/material";
import DeleteForeverIcon from "@mui/icons-material/DeleteForever";
import { useStores } from "../../stores/RootStore";

interface Props {
  open: boolean;
  onClose: () => void;
}

export const TeamDialog = observer(
  ({ open, onClose }: Props) => {
    const {
      meterStore,
      isSuperAdmin,
      authStore,
      currentUserRole,
    } = useStores();
    const [email, setEmail] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [deleteOrgOpen, setDeleteOrgOpen] =
      useState(false);
    const [deletingOrg, setDeletingOrg] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Текущая активная организация (выбранная в фильтре или своя)
    const activeOrgId = meterStore.targetOrgIdForInvite;
    const activeOrg = meterStore.organizations.find(
      (o) => o.id === activeOrgId,
    );

    const canManageRoles =
      isSuperAdmin || currentUserRole === "owner";
    const currentUserId = authStore.session?.user?.id;
    const currentUserEmail =
      authStore.session?.user?.email?.toLowerCase();

    const [updatingMemberId, setUpdatingMemberId] =
      useState<string | null>(null);

    const [isEditingName, setIsEditingName] =
      useState(false);
    const [orgNameDraft, setOrgNameDraft] = useState("");
    const [savingName, setSavingName] = useState(false);

    const [memberToDelete, setMemberToDelete] = useState<{
      id: string;
      email: string;
    } | null>(null);
    const [deletingMember, setDeletingMember] =
      useState(false);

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

    const handleToggleRole = async (
      memberId: string,
      currentRole: "owner" | "member",
    ) => {
      const nextRole =
        currentRole === "owner" ? "member" : "owner";
      setUpdatingMemberId(memberId);
      setError(null);
      try {
        await meterStore.updateMemberRole(
          memberId,
          nextRole,
        );
      } catch {
        setError(
          "Не удалось изменить роль сотрудника (недостаточно прав)",
        );
      } finally {
        setUpdatingMemberId(null);
      }
    };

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

    const handleConfirmDeleteOrg = async () => {
      if (!activeOrgId) return;
      setDeletingOrg(true);
      setError(null);
      try {
        await meterStore.deleteOrganization(activeOrgId);
        setDeleteOrgOpen(false);
        onClose();
      } catch {
        setError(
          "Не удалось удалить организацию (недостаточно прав)",
        );
      } finally {
        setDeletingOrg(false);
      }
    };

    const handleConfirmDeleteMember = async () => {
      if (!memberToDelete) return;
      setDeletingMember(true);
      setError(null);
      try {
        await meterStore.removeMember(memberToDelete.id);
        meterStore.showNotification(
          `Сотрудник ${memberToDelete.email} удалён из организации`,
          "info",
        );
        setMemberToDelete(null);
      } catch {
        setError(
          "Не удалось удалить сотрудника (недостаточно прав)",
        );
      } finally {
        setDeletingMember(false);
      }
    };

    return (
      <>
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
                      gap: 3,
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
                      size="medium"
                      onClick={() => {
                        setOrgNameDraft(activeOrg.name);
                        setIsEditingName(true);
                      }}
                      title="Переименовать организацию"
                    >
                      <EditIcon fontSize="medium" />
                    </IconButton>
                    {isSuperAdmin && (
                      <IconButton
                        size="medium"
                        color="error"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          setDeleteOrgOpen(true);
                        }}
                        title="Удалить организацию"
                      >
                        <DeleteForeverIcon fontSize="medium" />
                      </IconButton>
                    )}
                  </Box>
                )}
                <Divider sx={{ mt: 1.5 }} />
              </Box>
            )}

            <Accordion
              variant="outlined"
              sx={{
                mb: 2,
                bgcolor: "grey.50",
                borderRadius: 1,
                "&:before": { display: "none" },
              }}
            >
              <AccordionSummary
                expandIcon={<ExpandMoreIcon />}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                  }}
                >
                  <HelpOutlinedIcon
                    fontSize="small"
                    color="primary"
                  />
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 600,
                    }}
                  >
                    Инструкция: как добавить сотрудника или
                    новую организацию
                  </Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 0 }}>
                {meterStore.selectedOrgFilter === "all" && (
                  <Typography
                    color={"error"}
                    sx={{
                      mt: 1,
                      mb: 2,
                      p: 1,
                      textAlign: "center",
                      border: "1px solid red",
                      borderRadius: 4,
                    }}
                  >
                    Выбраны «Все организации». Чтобы
                    переименовать организацию или пригласить
                    сотрудника, выберите нужную компанию в
                    списке на главной странице.
                  </Typography>
                )}
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: 600,
                  }}
                  gutterBottom
                >
                  1. Добавление сотрудника в текущую
                  организацию:
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  component="div"
                  sx={{ mb: 1.5, pl: 1.5 }}
                >
                  • <strong>Шаг 1:</strong> Введите email
                  сотрудника в поле ниже и нажмите
                  «Пригласить» (появится статус{" "}
                  <em>«Ожидает регистрации»</em>).
                  <br />• <strong>Шаг 2:</strong> Передайте
                  сотруднику ссылку на приложение. При
                  первом входе он должен открыть вкладку{" "}
                  <strong>«По приглашению»</strong>, ввести
                  этот же email и придумать пароль.
                  <br />• <strong>Шаг 3:</strong> После
                  активации сотрудник сразу увидит все
                  торговые объекты вашей организации.
                </Typography>

                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: 600,
                  }}
                  gutterBottom
                >
                  2. Регистрация нового администратора
                  (новой организации):
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  component="div"
                  sx={{ pl: 1.5 }}
                >
                  • Если нужно создать отдельную компанию со
                  своими объектами, новый руководитель при
                  входе выбирает вкладку{" "}
                  <strong>«Новая организация»</strong>,
                  указывает название компании, email и
                  пароль — система создаст для него
                  изолированное пространство и назначит его
                  администратором.
                </Typography>
              </AccordionDetails>
            </Accordion>

            {/* Форма приглашения */}
            {isSuperAdmin &&
            meterStore.selectedOrgFilter === "all" &&
            meterStore.organizations.length > 1 ? (
              <Alert severity="info" sx={{ mt: 1, mb: 2 }}>
                Выбраны «Все организации». Чтобы
                переименовать организацию или пригласить
                сотрудника, выберите нужную компанию в
                списке на главной странице.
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

                const isSelf =
                  (currentUserId &&
                    m.user_id === currentUserId) ||
                  (currentUserEmail &&
                    m.invited_email.toLowerCase() ===
                      currentUserEmail);

                const memberOrgName =
                  meterStore.selectedOrgFilter === "all"
                    ? meterStore.organizations.find(
                        (o) => o.id === m.organization_id,
                      )?.name
                    : null;

                const canEditThisMember =
                  canManageRoles && !isSuper && !isSelf;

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
                      canEditThisMember && (
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 0.5,
                          }}
                        >
                          <Tooltip
                            title={
                              m.role === "owner"
                                ? "Сделать сотрудником"
                                : "Назначить администратором"
                            }
                          >
                            <IconButton
                              size="small"
                              color="primary"
                              disabled={
                                updatingMemberId === m.id
                              }
                              onClick={() =>
                                handleToggleRole(
                                  m.id,
                                  m.role,
                                )
                              }
                            >
                              <SwapHorizIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>

                          <Tooltip title="Удалить из организации">
                            <IconButton
                              edge="end"
                              size="small"
                              color="error"
                              disabled={
                                updatingMemberId === m.id
                              }
                              onClick={(e) => {
                                e.currentTarget.blur();
                                setMemberToDelete({
                                  id: m.id,
                                  email: m.invited_email,
                                });
                              }}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      )
                    }
                  >
                    <ListItemText
                      primary={
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1,
                          }}
                        >
                          <span>{m.invited_email}</span>
                          {isSelf && (
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              (Вы)
                            </Typography>
                          )}
                        </Box>
                      }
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
                        mr: canEditThisMember ? 6 : 0,
                        "@media (max-width: 768px)": {
                          mr: 0,
                          alignSelf: "flex-start",
                        },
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

        <Dialog
          open={Boolean(memberToDelete)}
          onClose={() =>
            !deletingMember && setMemberToDelete(null)
          }
          maxWidth="xs"
          fullWidth
        >
          <DialogTitle color={"textSecondary"}>
            Удалить сотрудника?
          </DialogTitle>
          <DialogContent>
            <DialogContentText>
              Вы действительно хотите отозвать доступ для{" "}
              <strong>{memberToDelete?.email}</strong>?
              Сотрудник потеряет доступ к торговым объектам
              этой организации.
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button
              autoFocus
              color="inherit"
              disabled={deletingMember}
              onClick={() => setMemberToDelete(null)}
            >
              Отмена
            </Button>
            <Button
              variant="contained"
              color="error"
              disabled={deletingMember}
              onClick={handleConfirmDeleteMember}
            >
              {deletingMember ? "Удаление..." : "Удалить"}
            </Button>
          </DialogActions>
        </Dialog>

        <Dialog
          open={deleteOrgOpen}
          onClose={() =>
            !deletingOrg && setDeleteOrgOpen(false)
          }
          maxWidth="xs"
          fullWidth
        >
          <DialogTitle color={"textSecondary"}>
            Удалить организацию?
          </DialogTitle>
          <DialogContent>
            <DialogContentText>
              Вы действительно хотите удалить организацию{" "}
              <strong>{activeOrg?.name}</strong>? Все её
              торговые объекты, счётчики, история показаний
              и привязки сотрудников будут удалены
              безвозвратно.
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button
              autoFocus
              onClick={() => setDeleteOrgOpen(false)}
              disabled={deletingOrg}
            >
              Отмена
            </Button>
            <Button
              variant="contained"
              color="error"
              onClick={handleConfirmDeleteOrg}
              disabled={deletingOrg}
            >
              {deletingOrg
                ? "Удаление..."
                : "Удалить организацию"}
            </Button>
          </DialogActions>
        </Dialog>
      </>
    );
  },
);
