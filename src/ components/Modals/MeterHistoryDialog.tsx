// src/components/Modals/MeterHistoryDialog.tsx
import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  IconButton,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  CircularProgress,
  Chip,
  Tooltip,
  useMediaQuery,
} from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import type {
  Meter,
  MeterType,
  Reading,
} from "../../types/meters";
import { useStores } from "../../stores/RootStore";

const MONTH_SHORT = [
  "Янв",
  "Фев",
  "Мар",
  "Апр",
  "Май",
  "Июн",
  "Июл",
  "Авг",
  "Сен",
  "Окт",
  "Ноя",
  "Дек",
];

const MONTH_FULL = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];

const UNIT_MAP: Record<MeterType, string> = {
  electricity: "кВт·ч",
  water: "м³",
  heat: "Гкал",
};

interface Props {
  open: boolean;
  meter: Meter;
  onClose: () => void;
}

export const MeterHistoryDialog = ({
  open,
  meter,
  onClose,
}: Props) => {
  const { meterStore } = useStores();
  const isMobile = useMediaQuery("(max-width:768px)");
  const initialYear = Number(
    meterStore.selectedMonth.slice(0, 4),
  );
  const [year, setYear] = useState<number>(initialYear);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setYear(Number(meterStore.selectedMonth.slice(0, 4)));
  }, [open, meter.id, meterStore.selectedMonth]);

  useEffect(() => {
    if (open && isMobile) {
      onClose();
    }
  }, [open, isMobile, onClose]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    meterStore
      .fetchMeterHistory(meter.id, year)
      .then((res) => {
        if (active) setReadings(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, meter.id, year, meterStore]);

  const monthsData = useMemo(() => {
    return Array.from({ length: 12 }, (_, idx) => {
      const monthStr = String(idx + 1).padStart(2, "0");
      const period = `${year}-${monthStr}-01`;
      const found = readings.find(
        (r) => r.period_month === period,
      );
      return {
        index: idx,
        shortLabel: MONTH_SHORT[idx],
        fullLabel: MONTH_FULL[idx],
        reading: found ?? null,
        consumption: found ? Number(found.consumption) : 0,
      };
    });
  }, [readings, year]);

  const maxConsumption = useMemo(() => {
    const max = Math.max(
      ...monthsData.map((m) => m.consumption),
      0,
    );
    return max > 0 ? max : 1;
  }, [monthsData]);

  const totalYearConsumption = useMemo(() => {
    return readings.reduce(
      (sum, r) => sum + Number(r.consumption),
      0,
    );
  }, [readings]);

  const unit = UNIT_MAP[meter.type];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
    >
      <DialogTitle color={"textPrimary"}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 1,
          }}
        >
          <Box>
            <Typography
              variant="h6"
              sx={{
                fontWeight: 600,
              }}
            >
              История показаний: №{meter.serial_number}
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
            >
              {meter.name || "Основной прибор"}
              {meter.multiplier > 1
                ? ` • КТ ×${meter.multiplier}`
                : ""}
            </Typography>
          </Box>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              bgcolor: "grey.100",
              borderRadius: 2,
              px: 1,
            }}
          >
            <IconButton
              size="small"
              onClick={() => setYear((y) => y - 1)}
            >
              <ChevronLeftIcon />
            </IconButton>
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: 700,
              }}
            >
              {year} г.
            </Typography>
            <IconButton
              size="small"
              onClick={() => setYear((y) => y + 1)}
            >
              <ChevronRightIcon />
            </IconButton>
          </Box>
        </Box>
      </DialogTitle>

      <DialogContent dividers>
        {loading ? (
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              py: 6,
            }}
          >
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Box
              sx={{
                mb: 3,
                p: 2,
                bgcolor: "grey.50",
                borderRadius: 2,
                border: "1px solid",
                borderColor: "divider",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  mb: 2,
                }}
              >
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: 700,
                  }}
                  color="text.secondary"
                >
                  Динамика расхода за {year} год
                </Typography>
                <Chip
                  size="small"
                  color="primary"
                  label={`Всего за год: ${totalYearConsumption.toFixed(3)} ${unit}`}
                />
              </Box>

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: "repeat(12, 1fr)",
                  gap: 1,
                  height: 150,
                  alignItems: "end",
                  pt: 2,
                }}
              >
                {monthsData.map((m) => {
                  const heightPct = m.reading
                    ? Math.max(
                        (m.consumption / maxConsumption) *
                          100,
                        6,
                      )
                    : 2;
                  return (
                    <Tooltip
                      key={m.index}
                      title={
                        m.reading
                          ? `${m.fullLabel}: ${m.consumption.toFixed(3)} ${unit}`
                          : `${m.fullLabel}: нет данных`
                      }
                    >
                      <Box
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          height: "100%",
                          justifyContent: "flex-end",
                        }}
                      >
                        <Box
                          sx={{
                            width: "75%",
                            maxWidth: 32,
                            height: `${heightPct}%`,
                            bgcolor: m.reading
                              ? "primary.main"
                              : "grey.300",
                            borderRadius: "4px 4px 0 0",
                            transition: "height 0.25s ease",
                          }}
                        />
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ mt: 0.5, fontSize: 11 }}
                        >
                          {m.shortLabel}
                        </Typography>
                      </Box>
                    </Tooltip>
                  );
                })}
              </Box>
            </Box>

            {readings.length === 0 ? (
              <Typography
                color="text.secondary"
                sx={{ py: 3, alignItems: "center" }}
              >
                За {year} год показания по этому счетчику не
                найдены.
              </Typography>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead sx={{ bgcolor: "grey.50" }}>
                    <TableRow>
                      <TableCell>Месяц</TableCell>
                      <TableCell align="right">
                        Предыдущее
                      </TableCell>
                      <TableCell align="right">
                        Настоящее
                      </TableCell>
                      <TableCell align="right">
                        КТ
                      </TableCell>
                      <TableCell align="right">
                        Расход ({unit})
                      </TableCell>
                      <TableCell>Внесено</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {readings.map((r) => {
                      const monthIdx =
                        Number(r.period_month.slice(5, 7)) -
                        1;
                      return (
                        <TableRow key={r.id} hover>
                          <TableCell>
                            <Typography
                              variant="body2"
                              sx={{
                                fontWeight: 600,
                              }}
                            >
                              {MONTH_FULL[monthIdx]}
                            </Typography>
                            {r.note && (
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                {r.note}
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell align="right">
                            {Number(
                              r.previous_value,
                            ).toFixed(3)}
                          </TableCell>
                          <TableCell align="right">
                            {Number(
                              r.current_value,
                            ).toFixed(3)}
                          </TableCell>
                          <TableCell align="right">
                            {r.multiplier || 1}
                          </TableCell>
                          <TableCell align="right">
                            <Typography
                              variant="body2"
                              sx={{
                                fontWeight: 700,
                              }}
                            >
                              {Number(
                                r.consumption,
                              ).toFixed(3)}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              {r.updated_by_email
                                ? r.updated_by_email.split(
                                    "@",
                                  )[0]
                                : "—"}
                            </Typography>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Закрыть</Button>
      </DialogActions>
    </Dialog>
  );
};
