import { observer } from "mobx-react-lite";
import { useState } from "react";
import { type ReactElement } from "react";
import {
  TableRow,
  TableCell,
  TextField,
  Chip,
  Box,
  Typography,
  IconButton,
  Tooltip,
  Popover,
  Button,
  useMediaQuery,
} from "@mui/material";
import TimelineIcon from "@mui/icons-material/Timeline";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import EditIcon from "@mui/icons-material/Edit";
import BoltIcon from "@mui/icons-material/Bolt";
import WaterDropIcon from "@mui/icons-material/WaterDrop";
import WhatshotIcon from "@mui/icons-material/Whatshot";
import PersonIcon from "@mui/icons-material/Person";
import DeleteIcon from "@mui/icons-material/Delete";
import type { Meter, MeterType } from "../../types/meters";
import ClearIcon from "@mui/icons-material/Clear";
import { useStores } from "../../stores/RootStore";
import { getEmailName } from "../../helpers/getEmailName.ts";

const METER_META: Record<
  MeterType,
  { title: string; unit: string; icon: ReactElement }
> = {
  electricity: {
    title: "Электроэнергия",
    unit: "кВт·ч",
    icon: <BoltIcon fontSize="small" color="warning" />,
  },
  water: {
    title: "Водомер",
    unit: "м³",
    icon: <WaterDropIcon fontSize="small" color="info" />,
  },
  heat: {
    title: "Теплосчетчик",
    unit: "Гкал",
    icon: <WhatshotIcon fontSize="small" color="error" />,
  },
};

function formatAuditDate(isoString: string | null): string {
  if (!isoString) return "";
  return new Intl.DateTimeFormat("ru-BY", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(isoString));
}

export interface DraftReading {
  prevVal: string;
  currVal: string;
}

interface MeterRowProps {
  meter: Meter;
  draft: DraftReading;
  onDraftChange: (
    meterId: string,
    field: "prevVal" | "currVal",
    value: string,
  ) => void;
  onReplaceClick: (
    meter: Meter,
    defaultPrev: number,
  ) => void;
  onEditClick: (meter: Meter) => void;
  onHistoryClick?: (meter: Meter) => void;
}

export const MeterRow = observer(
  ({
    meter,
    draft,
    onDraftChange,
    onReplaceClick,
    onEditClick,
    onHistoryClick,
  }: MeterRowProps) => {
    const [confirmState, setConfirmState] = useState<{
      anchorEl: HTMLButtonElement;
      action: "clearReading" | "deleteMeter";
    } | null>(null);
    const [processing, setProcessing] = useState(false);
    const { meterStore, currentUserRole, isSuperAdmin } =
      useStores();
    const currentMonth = meterStore.selectedMonth;
    const currentReading = meter.readings.find(
      (r) => r.period_month === currentMonth,
    );

    const isMobile = useMediaQuery("(max-width:768px)");
    const canViewHistory =
      !isMobile &&
      (isSuperAdmin || currentUserRole === "owner");

    const isLockedForMember =
      !isSuperAdmin &&
      currentUserRole != "owner" &&
      Boolean(currentReading);
    const meta = METER_META[meter.type];
    const numericPrev = Number(draft.prevVal);
    const numericCurr = Number(draft.currVal);
    const mult = meter.multiplier || 1;

    const hasError =
      draft.currVal !== "" && numericCurr < numericPrev;
    const consumption =
      draft.currVal !== "" && !isNaN(numericCurr)
        ? ((numericCurr - numericPrev) * mult).toFixed(1)
        : "—";

    const handleConfirmAction = async () => {
      if (!confirmState) return;
      setProcessing(true);
      try {
        if (confirmState.action === "clearReading") {
          await meterStore.deleteReading(meter.id);
        } else {
          await meterStore.deleteMeter(meter.id);
        }
        setConfirmState(null);
      } finally {
        setProcessing(false);
      }
    };

    return (
      <TableRow hover>
        <TableCell>
          <Box
            onClick={() =>
              canViewHistory && onHistoryClick?.(meter)
            }
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 1,
              flexWrap: "nowrap",
              cursor: canViewHistory
                ? "pointer"
                : "default",
              "&:hover .meter-title": canViewHistory
                ? {
                    color: "primary.main",
                    textDecoration: "underline",
                  }
                : undefined,
            }}
          >
            {meta.icon}
            <Typography
              variant="body2"
              sx={{
                fontWeight: 600,
              }}
              className="meter-title"
            >
              {meta.title}
            </Typography>
            {canViewHistory && (
              <Tooltip title="Посмотреть историю показаний за год">
                <TimelineIcon
                  fontSize="small"
                  color="action"
                />
              </Tooltip>
            )}

            {meter.multiplier > 1 && (
              <Chip
                label={`КТ ×${meter.multiplier}`}
                size="small"
                color="info"
                variant="outlined"
              />
            )}

            {meter.removed_month === currentMonth && (
              <Chip
                label="Снят (итоговое)"
                size="small"
                color="warning"
              />
            )}
            {meter.installed_month === currentMonth && (
              <Chip
                label="Новый"
                size="small"
                color="success"
              />
            )}
          </Box>
          {meter.name && (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                display: "block",
              }}
            >
              {meter.name}
            </Typography>
          )}
          {meter.calc_mode === "subtract" && (
            <Chip
              label="Вычитается (−)"
              size="small"
              color="error"
              variant="outlined"
            />
          )}
          {meter.calc_mode === "add" && (
            <Chip
              label="Учет в ЛК"
              size="small"
              color="secondary"
              variant="outlined"
            />
          )}

          {meter.calc_mode === "ignore" && (
            <Chip
              label="Справочно (не в итог)"
              size="small"
              color="info"
              variant="outlined"
            />
          )}
        </TableCell>

        <TableCell>
          <Typography variant="body2">
            {meter.serial_number}
          </Typography>
        </TableCell>

        <TableCell>
          <TextField
            type="number"
            size="small"
            value={draft.prevVal}
            disabled={
              !isSuperAdmin && currentUserRole != "owner"
            }
            onChange={(e) =>
              onDraftChange(
                meter.id,
                "prevVal",
                e.target.value,
              )
            }
            slotProps={{ htmlInput: { step: "1" } }}
            sx={{ width: 130 }}
          />
        </TableCell>

        <TableCell>
          <TextField
            type="number"
            size="small"
            placeholder="Ввод..."
            value={draft.currVal}
            disabled={isLockedForMember}
            error={hasError}
            onChange={(e) =>
              onDraftChange(
                meter.id,
                "currVal",
                e.target.value,
              )
            }
            slotProps={{ htmlInput: { step: "1" } }}
            sx={{ width: 130 }}
          />
        </TableCell>

        <TableCell>
          <Typography
            variant="body2"
            sx={{
              fontWeight: 700,
            }}
            color={hasError ? "error" : "text.primary"}
          >
            {consumption}{" "}
            {consumption !== "—" ? meta.unit : ""}
          </Typography>

          {currentReading?.updated_by_email && (
            <Tooltip
              title={`Внесено: ${currentReading.updated_by_email} (${formatAuditDate(
                currentReading.updated_at,
              )})`}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 0.4,
                  mt: 0.3,
                  color: "text.secondary",
                }}
              >
                <PersonIcon sx={{ fontSize: 13 }} />
                <Typography
                  variant="caption"
                  sx={{ maxWidth: 160, flexWrap: "nowrap" }}
                >
                  {getEmailName(
                    currentReading.updated_by_email,
                  )}{" "}
                  •{" "}
                  {formatAuditDate(
                    currentReading.updated_at,
                  )}
                </Typography>
              </Box>
            </Tooltip>
          )}
        </TableCell>

        {(currentUserRole === "owner" || isSuperAdmin) && (
          <TableCell align="right">
            <Box
              sx={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 0.5,
              }}
            >
              <Tooltip title="Редактировать параметры счетчика">
                <IconButton
                  size="small"
                  onClick={() => onEditClick(meter)}
                >
                  <EditIcon fontSize="small" />
                </IconButton>
              </Tooltip>

              {!meter.removed_month && (
                <Tooltip title="Замена / Сдача на поверку">
                  <IconButton
                    size="small"
                    color="secondary"
                    onClick={() =>
                      onReplaceClick(meter, numericPrev)
                    }
                  >
                    <SwapHorizIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}

              {currentReading && (
                <Tooltip title="Очистить показания за этот месяц">
                  <IconButton
                    size="small"
                    color="warning"
                    onClick={(e) =>
                      setConfirmState({
                        anchorEl: e.currentTarget,
                        action: "clearReading",
                      })
                    }
                  >
                    <ClearIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}

              <Tooltip title="Удалить счетчик">
                <IconButton
                  size="small"
                  color="error"
                  onClick={(e) =>
                    setConfirmState({
                      anchorEl: e.currentTarget,
                      action: "deleteMeter",
                    })
                  }
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>

            <Popover
              open={Boolean(confirmState)}
              anchorEl={confirmState?.anchorEl ?? null}
              onClose={() =>
                !processing && setConfirmState(null)
              }
              anchorOrigin={{
                vertical: "top",
                horizontal: "center",
              }}
              transformOrigin={{
                vertical: "bottom",
                horizontal: "center",
              }}
            >
              <Box sx={{ p: 2, maxWidth: 260 }}>
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 600 }}
                  gutterBottom
                >
                  {confirmState?.action === "deleteMeter"
                    ? `Удалить счетчик №${meter.serial_number}?`
                    : "Очистить показания?"}
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ mb: 1.5, display: "block" }}
                >
                  {confirmState?.action === "deleteMeter"
                    ? "Прибор и вся история его показаний будут удалены безвозвратно."
                    : "Введенное значение за этот месяц будет удалено."}
                </Typography>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: 1,
                  }}
                >
                  <Button
                    size="small"
                    color="inherit"
                    disabled={processing}
                    onClick={() => setConfirmState(null)}
                  >
                    Отмена
                  </Button>
                  <Button
                    size="small"
                    variant="contained"
                    color="error"
                    disabled={processing}
                    onClick={handleConfirmAction}
                  >
                    {processing ? "..." : "Удалить"}
                  </Button>
                </Box>
              </Box>
            </Popover>
          </TableCell>
        )}
      </TableRow>
    );
  },
);
