import { observer } from "mobx-react-lite";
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
} from "@mui/material";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import EditIcon from "@mui/icons-material/Edit";
import BoltIcon from "@mui/icons-material/Bolt";
import WaterDropIcon from "@mui/icons-material/WaterDrop";
import WhatshotIcon from "@mui/icons-material/Whatshot";
import PersonIcon from "@mui/icons-material/Person";
import type { Meter, MeterType } from "../../types/meters";
import { useStores } from "../../stores/RootStore";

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
}

export const MeterRow = observer(
  ({
    meter,
    draft,
    onDraftChange,
    onReplaceClick,
    onEditClick,
  }: MeterRowProps) => {
    const { meterStore, isOwner } = useStores();
    const currentMonth = meterStore.selectedMonth;
    const currentReading = meter.readings.find(
      (r) => r.period_month === currentMonth,
    );

    const isLockedForMember =
      !isOwner && Boolean(currentReading);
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

    return (
      <TableRow hover>
        <TableCell>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              flexWrap: "wrap",
            }}
          >
            {meta.icon}
            <Typography
              variant="body2"
              sx={{ fontWeight: 600 }}
            >
              {meta.title}
            </Typography>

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
            disabled={!isOwner}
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
                  {
                    currentReading.updated_by_email.split(
                      "@",
                    )[0]
                  }{" "}
                  •{" "}
                  {formatAuditDate(
                    currentReading.updated_at,
                  )}
                </Typography>
              </Box>
            </Tooltip>
          )}
        </TableCell>

        {isOwner && (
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
            </Box>
          </TableCell>
        )}
      </TableRow>
    );
  },
);
