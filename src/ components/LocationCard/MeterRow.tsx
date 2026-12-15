import { type ReactElement, useState } from "react";
import { observer } from "mobx-react-lite";
import {
  TableRow,
  TableCell,
  TextField,
  Button,
  Chip,
  Box,
  Typography,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import SaveIcon from "@mui/icons-material/Save";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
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

interface MeterRowProps {
  meter: Meter;
  onReplaceClick: (
    meter: Meter,
    defaultPrev: number,
  ) => void;
  onEditClick: (meter: Meter) => void;
}

export const MeterRow = observer(
  ({
    meter,
    onReplaceClick,
    onEditClick,
  }: MeterRowProps) => {
    const { meterStore } = useStores();
    const currentMonth = meterStore.selectedMonth;

    const currentReading = meter.readings.find(
      (r) => r.period_month === currentMonth,
    );
    const initialPrev =
      meterStore.getInitialPreviousValue(meter);

    const [prevVal, setPrevVal] = useState<string>(
      String(initialPrev),
    );
    const [currVal, setCurrVal] = useState<string>(
      currentReading
        ? String(currentReading.current_value)
        : "",
    );
    const [saving, setSaving] = useState(false);
    const [openDialog, setOpenDialog] = useState(false);
    const [valueKT, setValueKT] = useState(
      String(meter.multiplier),
    );

    const handleOpen = () => {
      setValueKT(String(meter.multiplier));
      setOpenDialog(true);
    };

    const meta = METER_META[meter.type];
    const numericPrev = Number(prevVal);
    const numericCurr = Number(currVal);

    const isValid =
      currVal !== "" &&
      !isNaN(numericCurr) &&
      numericCurr >= numericPrev;
    const mult = meter.multiplier || 1;
    const consumption =
      currVal !== "" && !isNaN(numericCurr)
        ? ((numericCurr - numericPrev) * mult).toFixed(3)
        : "—";

    const handleSaveKT = (e: React.FormEvent) => {
      e.preventDefault();
      const num = Number(valueKT);
      if (num > 0) {
        meterStore.updateMeterMultiplier(meter.id, num);
        setOpenDialog(false);
      }
    };

    const handleSave = async () => {
      if (!isValid) return;
      setSaving(true);
      try {
        await meterStore.saveReading(
          meter.id,
          numericPrev,
          numericCurr,
        );
      } finally {
        setSaving(false);
      }
    };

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
              sx={{
                fontWeight: 600,
              }}
            >
              {meta.title}
            </Typography>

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
              sx={{
                display: "block",
              }}
            >
              {meter.name}
            </Typography>
          )}
          {meter.multiplier >= 1 && (
            <>
              <Chip
                label={`КТ ×${meter.multiplier}`}
                size="small"
                color="info"
                variant="outlined"
                onClick={handleOpen}
              />

              <Dialog
                open={openDialog}
                onClose={() => setOpenDialog(false)}
                maxWidth="xs"
                fullWidth
              >
                <form onSubmit={handleSaveKT}>
                  <DialogTitle>
                    Коэффициент трансформации
                  </DialogTitle>
                  <DialogContent>
                    <TextField
                      autoFocus
                      margin="dense"
                      label="Новый коэффициент"
                      type="number"
                      fullWidth
                      value={valueKT}
                      onChange={(e) =>
                        setValueKT(e.target.value)
                      }
                      slotProps={{
                        htmlInput: { min: 1, step: "any" },
                      }}
                    />
                  </DialogContent>
                  <DialogActions>
                    <Button
                      onClick={() => setOpenDialog(false)}
                    >
                      Отмена
                    </Button>
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={
                        !valueKT || Number(valueKT) <= 0
                      }
                    >
                      Сохранить
                    </Button>
                  </DialogActions>
                </form>
              </Dialog>
            </>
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
            value={prevVal}
            onChange={(e) => setPrevVal(e.target.value)}
            slotProps={{ htmlInput: { step: "1" } }}
            sx={{ width: 130 }}
          />
        </TableCell>

        <TableCell>
          <TextField
            type="number"
            size="small"
            placeholder="Ввод..."
            value={currVal}
            error={
              currVal !== "" && numericCurr < numericPrev
            }
            onChange={(e) => setCurrVal(e.target.value)}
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
            color={
              Number(consumption) < 0
                ? "error"
                : "text.primary"
            }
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
                  noWrap
                  sx={{ maxWidth: 160 }}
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

        <TableCell align="right">
          <Box
            sx={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 1,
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
            <Button
              variant="contained"
              size="small"
              startIcon={<SaveIcon />}
              disabled={!isValid || saving}
              onClick={handleSave}
            >
              {saving ? "..." : "Сохранить"}
            </Button>

            {!meter.removed_month && (
              <Tooltip title="Замена / Сдача на поверку">
                <IconButton
                  size="small"
                  color="secondary"
                  onClick={() =>
                    onReplaceClick(meter, numericPrev)
                  }
                >
                  <SwapHorizIcon />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        </TableCell>
      </TableRow>
    );
  },
);
