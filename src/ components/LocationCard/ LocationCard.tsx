import { useState, useMemo } from "react";
import { observer } from "mobx-react-lite";
import {
  IconButton,
  Card,
  CardHeader,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Typography,
  Box,
  Chip,
  Divider,
  DialogActions,
  Dialog,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Menu,
  MenuItem,
  ListItemText,
  ListItemIcon,
  Tooltip,
} from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { LocationSpecsDialog } from "../Modals/LocationSpecsDialog";
import AddIcon from "@mui/icons-material/Add";
import SaveIcon from "@mui/icons-material/Save";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import type {
  LocationItem,
  Meter,
} from "../../types/meters";
import { useStores } from "../../stores/RootStore";
import { MeterRow, type DraftReading } from "./MeterRow";
import { AddMeterDialog } from "../Modals/AddMeterDialog";
import { ReplaceMeterDialog } from "../Modals/ReplaceMeterDialog";
import { MeterHistoryDialog } from "../Modals/MeterHistoryDialog";
import { EditMeterDialog } from "../Modals/EditMeterDialog";
import { EditLocationDialog } from "../Modals/EditLocationDialog";

interface LocationCardProps {
  location: LocationItem;
}

export const LocationCard = observer(
  ({ location }: LocationCardProps) => {
    const { meterStore, currentUserRole, isSuperAdmin } =
      useStores();
    const isComplete =
      meterStore.isLocationComplete(location);
    const [addMeterOpen, setAddMeterOpen] = useState(false);
    const [replaceTarget, setReplaceTarget] = useState<{
      meter: Meter;
      defaultPrev: number;
    } | null>(null);
    const [editTarget, setEditTarget] =
      useState<Meter | null>(null);
    const [saving, setSaving] = useState(false);
    const [menuAnchorEl, setMenuAnchorEl] =
      useState<HTMLElement | null>(null);
    const [editLocOpen, setEditLocOpen] = useState(false);
    const [deleteLocOpen, setDeleteLocOpen] =
      useState(false);
    const [deletingLoc, setDeletingLoc] = useState(false);
    const [historyTarget, setHistoryTarget] =
      useState<Meter | null>(null);
    const [specsOpen, setSpecsOpen] = useState(false);

    const handleDeleteLocation = async () => {
      setDeletingLoc(true);
      try {
        await meterStore.deleteLocation(location.id);
        setDeleteLocOpen(false);
      } finally {
        setDeletingLoc(false);
      }
    };

    const visibleMeters = location.meters.filter((m) =>
      meterStore.isMeterVisibleInSelectedMonth(m),
    );

    const [drafts, setDrafts] = useState<
      Record<string, DraftReading>
    >(() => {
      const initial: Record<string, DraftReading> = {};
      for (const meter of visibleMeters) {
        const currentReading = meter.readings.find(
          (r) =>
            r.period_month === meterStore.selectedMonth,
        );
        initial[meter.id] = {
          prevVal: String(
            meterStore.getInitialPreviousValue(meter),
          ),
          currVal: currentReading
            ? String(currentReading.current_value)
            : "",
        };
      }
      return initial;
    });

    const handleDraftChange = (
      meterId: string,
      field: "prevVal" | "currVal",
      value: string,
    ) => {
      setDrafts((prev) => ({
        ...prev,
        [meterId]: {
          ...prev[meterId],
          [field]: value,
        },
      }));
    };

    const { hasChanges, hasValidationErrors, itemsToSave } =
      useMemo(() => {
        let changed = false;
        let invalid = false;
        const toSave: Array<{
          meterId: string;
          previousValue: number;
          currentValue: number;
        }> = [];

        for (const meter of visibleMeters) {
          const draft = drafts[meter.id];
          if (!draft) continue;

          const currentReading = meter.readings.find(
            (r) =>
              r.period_month === meterStore.selectedMonth,
          );
          const savedPrev =
            meterStore.getInitialPreviousValue(meter);
          const savedCurr = currentReading
            ? String(currentReading.current_value)
            : "";

          const isRowModified =
            draft.prevVal !== String(savedPrev) ||
            draft.currVal !== savedCurr;

          if (draft.currVal !== "") {
            const numPrev = Number(draft.prevVal);
            const numCurr = Number(draft.currVal);

            if (
              isNaN(numPrev) ||
              isNaN(numCurr) ||
              numCurr < numPrev
            ) {
              invalid = true;
            } else if (isRowModified) {
              changed = true;
              toSave.push({
                meterId: meter.id,
                previousValue: numPrev,
                currentValue: numCurr,
              });
            }
          }
        }

        return {
          hasChanges: changed,
          hasValidationErrors: invalid,
          itemsToSave: toSave,
        };
      }, [visibleMeters, drafts, meterStore]);

    const handleSaveAll = async () => {
      if (!hasChanges || hasValidationErrors) return;
      setSaving(true);
      try {
        await meterStore.saveReadingsBatch(
          itemsToSave,
          currentUserRole === "owner",
        );
      } finally {
        setSaving(false);
      }
    };

    const hasElectricity = visibleMeters.some(
      (m) => m.type === "electricity",
    );
    const hasWater = visibleMeters.some(
      (m) => m.type === "water",
    );
    const hasHeat = visibleMeters.some(
      (m) => m.type === "heat",
    );

    return (
      <Card
        variant="outlined"
        sx={{
          mb: 3,
          borderRadius: 2,
          borderColor: hasChanges
            ? "primary.main"
            : "divider",
        }}
      >
        <CardHeader
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            flexWrap: "wrap",
          }}
          title={
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                flexWrap: "wrap",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.5,
                }}
              >
                <Tooltip title="Технические характеристики объекта">
                  <IconButton
                    size="medium"
                    color="primary"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setSpecsOpen(true);
                    }}
                  >
                    <InfoOutlinedIcon />
                  </IconButton>
                </Tooltip>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 600,
                  }}
                >
                  {location.name}
                </Typography>
              </Box>
              {isSuperAdmin &&
                location.organizations?.name && (
                  <Chip
                    label={location.organizations.name}
                    size="small"
                    color="secondary"
                    variant="outlined"
                  />
                )}
              {visibleMeters.length > 0 && (
                <Chip
                  label={
                    isComplete
                      ? "Заполнено"
                      : "Не заполнено"
                  }
                  size="small"
                  color={isComplete ? "success" : "warning"}
                  variant={
                    isComplete ? "filled" : "outlined"
                  }
                  sx={{
                    mb: 0.5,
                  }}
                />
              )}
              {hasChanges && (
                <Chip
                  label="Есть несохраненные изменения"
                  size="small"
                  color="primary"
                  variant="outlined"
                  sx={{
                    mb: 0.5,
                  }}
                />
              )}
            </Box>
          }
          subheader={
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 1.5,
                mt: 0.5,
                mb: 1,
              }}
            >
              <LocationOnIcon
                fontSize="small"
                color="action"
              />
              <Typography
                variant="body2"
                color="text.secondary"
              >
                {location.address}
              </Typography>
            </Box>
          }
          action={
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.5,
              }}
            >
              {(isSuperAdmin ||
                currentUserRole === "owner") && (
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<AddIcon />}
                  onClick={() => setAddMeterOpen(true)}
                >
                  Добавить счетчик
                </Button>
              )}

              {isSuperAdmin && (
                <Tooltip title="Действия с объектом">
                  <IconButton
                    size="small"
                    onClick={(e) =>
                      setMenuAnchorEl(e.currentTarget)
                    }
                    aria-label="Действия с объектом"
                  >
                    <MoreVertIcon />
                  </IconButton>
                </Tooltip>
              )}

              <Menu
                anchorEl={menuAnchorEl}
                open={Boolean(menuAnchorEl)}
                onClose={() => setMenuAnchorEl(null)}
              >
                <MenuItem
                  onClick={() => {
                    setMenuAnchorEl(null);
                    setEditLocOpen(true);
                  }}
                >
                  <ListItemIcon>
                    <EditIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText>
                    Редактировать ТО
                  </ListItemText>
                </MenuItem>

                <MenuItem
                  onClick={() => {
                    setMenuAnchorEl(null);
                    setDeleteLocOpen(true);
                  }}
                  sx={{ color: "error.main" }}
                >
                  <ListItemIcon>
                    <DeleteIcon
                      fontSize="small"
                      color="error"
                    />
                  </ListItemIcon>
                  <ListItemText>Удалить ТО</ListItemText>
                </MenuItem>
              </Menu>
            </Box>
          }
        />

        <Divider />

        <CardContent
          sx={{ p: 0, "&:last-child": { pb: 0 } }}
        >
          {visibleMeters.length === 0 ? (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ p: 3 }}
            >
              На этом объекте пока нет активных счетчиков за
              выбранный месяц.
            </Typography>
          ) : (
            <>
              <TableContainer>
                <Table size="small">
                  <TableHead sx={{ bgcolor: "grey.50" }}>
                    <TableRow>
                      <TableCell>Тип прибора</TableCell>
                      <TableCell>Зав. №</TableCell>
                      <TableCell>Предыдущее</TableCell>
                      <TableCell>Настоящее</TableCell>
                      <TableCell>Расход</TableCell>
                      {currentUserRole === "owner" ||
                        (isSuperAdmin && (
                          <TableCell align="right">
                            Параметры
                          </TableCell>
                        ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {visibleMeters.map((meter) => (
                      <MeterRow
                        key={`${meter.id}-${meterStore.selectedMonth}`}
                        meter={meter}
                        draft={
                          drafts[meter.id] ?? {
                            prevVal: String(
                              meterStore.getInitialPreviousValue(
                                meter,
                              ),
                            ),
                            currVal: "",
                          }
                        }
                        onDraftChange={handleDraftChange}
                        onReplaceClick={(m, defaultPrev) =>
                          setReplaceTarget({
                            meter: m,
                            defaultPrev,
                          })
                        }
                        onEditClick={(m) =>
                          setEditTarget(m)
                        }
                        onHistoryClick={(m) =>
                          setHistoryTarget(m)
                        }
                      />
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              <Box
                sx={{
                  px: 2,
                  py: 1.5,
                  bgcolor: "grey.50",
                  borderTop: "1px solid",
                  borderColor: "divider",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 2,
                  flexWrap: "wrap",
                  alignItems: "center",
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    gap: 1.5,
                    flexWrap: "wrap",
                    alignItems: "center",
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 600,
                    }}
                    color="text.secondary"
                  >
                    Итого за месяц:
                  </Typography>
                  {hasElectricity && (
                    <Chip
                      size="small"
                      variant="outlined"
                      label={`ЭЭ: ${meterStore
                        .getLocationTotalConsumption(
                          location,
                          "electricity",
                        )
                        .toFixed(1)} кВт·ч`}
                    />
                  )}
                  {hasWater && (
                    <Chip
                      size="small"
                      variant="outlined"
                      label={`Вода: ${meterStore
                        .getLocationTotalConsumption(
                          location,
                          "water",
                        )
                        .toFixed(1)} м³`}
                    />
                  )}
                  {hasHeat && (
                    <Chip
                      size="small"
                      variant="outlined"
                      label={`Тепло: ${meterStore
                        .getLocationTotalConsumption(
                          location,
                          "heat",
                        )
                        .toFixed(2)} Гкал`}
                    />
                  )}
                </Box>

                <Button
                  variant="contained"
                  startIcon={<SaveIcon />}
                  disabled={
                    !hasChanges ||
                    hasValidationErrors ||
                    saving
                  }
                  onClick={handleSaveAll}
                >
                  {saving
                    ? "Сохранение..."
                    : hasChanges
                      ? `Сохранить показания (${itemsToSave.length})`
                      : "Сохранить показания"}
                </Button>
              </Box>
            </>
          )}
        </CardContent>

        <AddMeterDialog
          open={addMeterOpen}
          locationId={location.id}
          locationName={location.name}
          onClose={() => setAddMeterOpen(false)}
        />

        {isSuperAdmin && (
          <EditLocationDialog
            open={editLocOpen}
            location={location}
            onClose={() => setEditLocOpen(false)}
          />
        )}

        <Dialog
          open={deleteLocOpen}
          onClose={() =>
            !deletingLoc && setDeleteLocOpen(false)
          }
          maxWidth="xs"
          fullWidth
        >
          <DialogTitle color={"textSecondary"}>
            Удалить торговый объект?
          </DialogTitle>
          <DialogContent>
            <DialogContentText>
              Вы действительно хотите удалить{" "}
              <strong>{location.name}</strong> (
              {location.address})? Все привязанные счетчики
              и история показаний по этому объекту будут
              удалены безвозвратно.
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() => setDeleteLocOpen(false)}
              disabled={deletingLoc}
            >
              Отмена
            </Button>
            <Button
              variant="contained"
              color="error"
              onClick={handleDeleteLocation}
              disabled={deletingLoc}
            >
              {deletingLoc
                ? "Удаление..."
                : "Удалить объект"}
            </Button>
          </DialogActions>
        </Dialog>

        {replaceTarget && (
          <ReplaceMeterDialog
            open={Boolean(replaceTarget)}
            meter={replaceTarget.meter}
            defaultPrevValue={replaceTarget.defaultPrev}
            onClose={() => setReplaceTarget(null)}
          />
        )}

        {editTarget && (
          <EditMeterDialog
            open={Boolean(editTarget)}
            meter={editTarget}
            onClose={() => setEditTarget(null)}
          />
        )}

        {historyTarget && (
          <MeterHistoryDialog
            open={Boolean(historyTarget)}
            meter={historyTarget}
            onClose={() => setHistoryTarget(null)}
          />
        )}
        <LocationSpecsDialog
          open={specsOpen}
          location={location}
          onClose={() => setSpecsOpen(false)}
        />
      </Card>
    );
  },
);
