import { useState } from "react";
import { observer } from "mobx-react-lite";
import {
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
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import type {
  LocationItem,
  Meter,
} from "../../types/meters";
import { useStores } from "../../stores/RootStore";
import { MeterRow } from "./MeterRow";
import { AddMeterDialog } from "../Modals/AddMeterDialog";
import { ReplaceMeterDialog } from "../Modals/ReplaceMeterDialog";
import { EditMeterDialog } from "../Modals/EditMeterDialog";

interface LocationCardProps {
  location: LocationItem;
}

export const LocationCard = observer(
  ({ location }: LocationCardProps) => {
    const { meterStore } = useStores();
    const [addMeterOpen, setAddMeterOpen] = useState(false);
    const [replaceTarget, setReplaceTarget] = useState<{
      meter: Meter;
      defaultPrev: number;
    } | null>(null);
    const [editTarget, setEditTarget] =
      useState<Meter | null>(null);

    const visibleMeters = location.meters.filter((m) =>
      meterStore.isMeterVisibleInSelectedMonth(m),
    );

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
        sx={{ mb: 3, borderRadius: 2 }}
      >
        <CardHeader
          title={
            <Typography
              variant="h6"
              sx={{
                fontWeight: 600,
              }}
            >
              {location.name}
            </Typography>
          }
          subheader={
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.5,
                mt: 0.5,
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
            <Button
              size="small"
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => setAddMeterOpen(true)}
            >
              Добавить счетчик
            </Button>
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
                  <TableHead sx={{ color: "grey.50" }}>
                    <TableRow>
                      <TableCell>Тип прибора</TableCell>
                      <TableCell>Зав. №</TableCell>
                      <TableCell>Предыдущее</TableCell>
                      <TableCell>Настоящее</TableCell>
                      <TableCell>Расход</TableCell>
                      <TableCell align="right">
                        Действия
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {visibleMeters.map((meter) => (
                      <MeterRow
                        key={`${meter.id}-${meterStore.selectedMonth}`}
                        meter={meter}
                        onReplaceClick={(m, defaultPrev) =>
                          setReplaceTarget({
                            meter: m,
                            defaultPrev,
                          })
                        }
                        onEditClick={(m) =>
                          setEditTarget(m)
                        }
                      />
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              {/* Итоговый расход по объекту за месяц */}
              <Box
                sx={{
                  px: 2,
                  py: 1.5,
                  color: "grey.50",
                  borderTop: "1px solid",
                  borderColor: "divider",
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
            </>
          )}
        </CardContent>

        <AddMeterDialog
          open={addMeterOpen}
          locationId={location.id}
          locationName={location.name}
          onClose={() => setAddMeterOpen(false)}
        />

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
      </Card>
    );
  },
);
