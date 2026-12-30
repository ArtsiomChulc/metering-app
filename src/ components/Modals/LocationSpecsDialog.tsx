import React, { useState, useEffect } from "react";
import { observer } from "mobx-react-lite";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Table,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Paper,
  TextField,
  MenuItem,
  FormControlLabel,
  Switch,
  Chip,
  Box,
  Typography,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import { Autocomplete } from "@mui/material";
import type {
  HeatingType,
  LocationItem,
} from "../../types/meters";
import {
  CEILING_SUGGESTIONS,
  HEATING_LABELS,
} from "../../types/meters";
import { useStores } from "../../stores/RootStore";

interface Props {
  open: boolean;
  location: LocationItem;
  onClose: () => void;
}

export const LocationSpecsDialog = observer(
  ({ open, location, onClose }: Props) => {
    const { meterStore, isSuperAdmin, currentUserRole } =
      useStores();
    const canEdit =
      isSuperAdmin || currentUserRole === "owner";

    const [isEditing, setIsEditing] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [powerKw, setPowerKw] = useState<string>("");
    const [heatingType, setHeatingType] = useState<
      HeatingType | ""
    >("");
    const [boilerModel, setBoilerModel] =
      useState<string>("");
    const [hasWater, setHasWater] =
      useState<boolean>(false);
    const [hasSewage, setHasSewage] =
      useState<boolean>(false);
    const [hallLamps, setHallLamps] = useState<string>("");
    const [ceilingType, setCeilingType] =
      useState<string>("");
    const [amountInputs, setAmountInputs] =
      useState<number>(1);
    const [breaker1, setBreaker1] = useState<string>("");
    const [breaker2, setBreaker2] = useState<string>("");

    useEffect(() => {
      if (!open) return;
      setIsEditing(false);
      setPowerKw(
        location.allowed_power_kw !== null &&
          location.allowed_power_kw !== undefined
          ? String(location.allowed_power_kw)
          : "",
      );
      setHeatingType(location.heating_type ?? "");
      setBoilerModel(location.boiler_model ?? "");
      setHasWater(Boolean(location.has_water));
      setHasSewage(Boolean(location.has_sewage));
      setHallLamps(location.hall_lamps_info ?? "");
      setCeilingType(location.ceiling_type ?? "");
      setAmountInputs(location.amount_inputs || 1);
      setBreaker1(location.input_breaker_1 ?? "");
      setBreaker2(location.input_breaker_2 ?? "");
    }, [open, location]);

    const handleSave = async (e: React.FormEvent) => {
      e.preventDefault();
      setSubmitting(true);
      try {
        await meterStore.updateLocationSpecs(location.id, {
          allowed_power_kw:
            powerKw.trim() !== "" ? Number(powerKw) : null,
          heating_type: heatingType || null,
          boiler_model:
            heatingType === "solid_fuel"
              ? boilerModel
              : null,
          has_water: hasWater,
          has_sewage: hasSewage,
          hall_lamps_info: hallLamps,
          amount_inputs: amountInputs,
          input_breaker_1: breaker1,
          input_breaker_2:
            amountInputs === 2 ? breaker2 : null,
          ceiling_type: ceilingType,
        });
        setIsEditing(false);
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
        <DialogTitle color={"textSecondary"}>
          <Typography
            variant="caption"
            sx={{ fontWeight: 600 }}
          >
            Технические характеристики объекта
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            {location.address}
          </Typography>
        </DialogTitle>

        {isEditing ? (
          <form onSubmit={handleSave}>
            <DialogContent
              dividers
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: 2,
              }}
            >
              <TextField
                label="Разрешённая электрическая мощность по ТУ (кВт)"
                type="number"
                fullWidth
                value={powerKw}
                onChange={(e) => setPowerKw(e.target.value)}
                slotProps={{
                  htmlInput: { step: "0.01", min: "0" },
                }}
              />

              <TextField
                select
                label="Количество вводов"
                value={amountInputs}
                onChange={(e) =>
                  setAmountInputs(Number(e.target.value))
                }
                fullWidth
              >
                <MenuItem value={1}>1</MenuItem>
                <MenuItem value={2}>2</MenuItem>
              </TextField>

              <Box
                sx={{
                  display: "flex",
                  gap: 2,
                  flexDirection: {
                    xs: "column",
                    sm: "row",
                  },
                }}
              >
                <TextField
                  label={
                    amountInputs === 2
                      ? "Номинал вводного автомата №1"
                      : "Номинал вводного автомата"
                  }
                  placeholder="Например: 63 А (3P)"
                  fullWidth
                  value={breaker1}
                  onChange={(e) =>
                    setBreaker1(e.target.value)
                  }
                />

                {amountInputs === 2 && (
                  <TextField
                    label="Номинал вводного автомата №2"
                    placeholder="Например: 63 А (3P)"
                    fullWidth
                    value={breaker2}
                    onChange={(e) =>
                      setBreaker2(e.target.value)
                    }
                  />
                )}
              </Box>

              <TextField
                select
                label="Тип отопления"
                fullWidth
                value={heatingType}
                onChange={(e) =>
                  setHeatingType(
                    e.target.value as HeatingType | "",
                  )
                }
              >
                <MenuItem value="">
                  <em>Не указано</em>
                </MenuItem>
                <MenuItem value="central">
                  Центральное
                </MenuItem>
                <MenuItem value="solid_fuel">
                  Твердотопливный котёл
                </MenuItem>
                <MenuItem value="electric">
                  Электроотопление
                </MenuItem>
              </TextField>

              {heatingType === "solid_fuel" && (
                <TextField
                  label="Марка твердотопливного котла"
                  placeholder="Например: КС-Т-16 / Viadrus U22"
                  fullWidth
                  value={boilerModel}
                  onChange={(e) =>
                    setBoilerModel(e.target.value)
                  }
                />
              )}

              <Box
                sx={{
                  display: "flex",
                  gap: 3,
                  flexWrap: "wrap",
                }}
              >
                <FormControlLabel
                  control={
                    <Switch
                      checked={hasWater}
                      onChange={(e) =>
                        setHasWater(e.target.checked)
                      }
                    />
                  }
                  label="Водопровод (есть)"
                />

                <FormControlLabel
                  control={
                    <Switch
                      checked={hasSewage}
                      onChange={(e) =>
                        setHasSewage(e.target.checked)
                      }
                    />
                  }
                  label="Канализация (есть)"
                />
              </Box>

              <TextField
                label="Количество и тип светильников в торговом зале"
                placeholder="Например: 24 шт. светодиодные панели 600×600 (40 Вт)"
                multiline
                rows={2}
                fullWidth
                value={hallLamps}
                onChange={(e) =>
                  setHallLamps(e.target.value)
                }
              />
              <Autocomplete
                freeSolo
                options={CEILING_SUGGESTIONS}
                value={ceilingType}
                onInputChange={(_, newValue) =>
                  setCeilingType(newValue)
                }
                slotProps={{
                  popper: {
                    modifiers: [
                      {
                        name: "offset",
                        options: {
                          offset: [0, 15],
                        },
                      },
                    ],
                  },
                  paper: {
                    sx: {
                      borderRadius: 2, // скругление углов (3 * 4px = 12px)
                      boxShadow:
                        "0 10px 30px rgba(0, 0, 0, 0.12)", // мягкая тень
                      border:
                        "2px solid rgba(0, 0, 0, 0.85)",
                      borderColor: "divider",
                      backgroundColor: "#f1eded",
                      overflow: "hidden", // чтобы пункты при наведении не вылезали за скругленные углы
                    },
                  },
                  listbox: {
                    sx: {
                      p: 1, // внутренний отступ вокруг всех пунктов (8px)
                      display: "flex",
                      flexDirection: "column",
                      gap: 0.5, // отступ между отдельными пунктами (4px)
                      maxHeight: 320, // максимальная высота списка до появления скролла
                      "& .MuiAutocomplete-option": {
                        borderRadius: 2, // скругление каждого отдельного пункта (8px)
                        px: 1.5, // горизонтальный отступ внутри пункта
                        py: 1, // вертикальный отступ внутри пункта
                      },
                    },
                  },
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Тип потолка"
                    placeholder="Выберите из списка или введите свой вариант"
                    fullWidth
                  />
                )}
              />
            </DialogContent>

            <DialogActions>
              <Button
                color="inherit"
                disabled={submitting}
                onClick={() => setIsEditing(false)}
              >
                Отмена
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={submitting}
              >
                {submitting ? "Сохранение..." : "Сохранить"}
              </Button>
            </DialogActions>
          </form>
        ) : (
          <>
            <DialogContent dividers>
              <TableContainer
                component={Paper}
                variant="outlined"
              >
                <Table size="small">
                  <TableBody>
                    <TableRow>
                      <TableCell
                        sx={{
                          fontWeight: 600,
                          width: "50%",
                          bgcolor: "grey.50",
                        }}
                      >
                        Разрешённая мощность по ТУ
                      </TableCell>
                      <TableCell>
                        {location.allowed_power_kw !==
                          null &&
                        location.allowed_power_kw !==
                          undefined
                          ? `${location.allowed_power_kw} кВт`
                          : "Не указано"}
                      </TableCell>
                    </TableRow>

                    <TableRow>
                      <TableCell
                        sx={{
                          fontWeight: 600,
                          bgcolor: "grey.50",
                        }}
                      >
                        Количество вводов
                      </TableCell>
                      <TableCell>
                        {location.amount_inputs || 1}
                      </TableCell>
                    </TableRow>

                    <TableRow>
                      <TableCell
                        sx={{
                          fontWeight: 600,
                          bgcolor: "grey.50",
                        }}
                      >
                        {location.amount_inputs === 2
                          ? "Вводной автомат №1"
                          : "Вводной автомат"}
                      </TableCell>
                      <TableCell>
                        {location.input_breaker_1 ||
                          "Не указан"}
                      </TableCell>
                    </TableRow>

                    {location.amount_inputs === 2 && (
                      <TableRow>
                        <TableCell
                          sx={{
                            fontWeight: 600,
                            bgcolor: "grey.50",
                          }}
                        >
                          Вводной автомат №2
                        </TableCell>
                        <TableCell>
                          {location.input_breaker_2 ||
                            "Не указан"}
                        </TableCell>
                      </TableRow>
                    )}

                    <TableRow>
                      <TableCell
                        sx={{
                          fontWeight: 600,
                          bgcolor: "grey.50",
                        }}
                      >
                        Тип отопления
                      </TableCell>
                      <TableCell>
                        {location.heating_type
                          ? HEATING_LABELS[
                              location.heating_type
                            ]
                          : "Не указано"}
                      </TableCell>
                    </TableRow>

                    {location.heating_type ===
                      "solid_fuel" && (
                      <TableRow>
                        <TableCell
                          sx={{
                            fontWeight: 600,
                            bgcolor: "grey.50",
                          }}
                        >
                          Марка котла
                        </TableCell>
                        <TableCell>
                          {location.boiler_model ||
                            "Не указана"}
                        </TableCell>
                      </TableRow>
                    )}

                    <TableRow>
                      <TableCell
                        sx={{
                          fontWeight: 600,
                          bgcolor: "grey.50",
                        }}
                      >
                        Водопровод
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={
                            location.has_water
                              ? "Есть"
                              : "Нет"
                          }
                          color={
                            location.has_water
                              ? "success"
                              : "default"
                          }
                          variant="outlined"
                        />
                      </TableCell>
                    </TableRow>

                    <TableRow>
                      <TableCell
                        sx={{
                          fontWeight: 600,
                          bgcolor: "grey.50",
                        }}
                      >
                        Канализация
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={
                            location.has_sewage
                              ? "Есть"
                              : "Нет"
                          }
                          color={
                            location.has_sewage
                              ? "success"
                              : "default"
                          }
                          variant="outlined"
                        />
                      </TableCell>
                    </TableRow>

                    <TableRow>
                      <TableCell
                        sx={{
                          fontWeight: 600,
                          bgcolor: "grey.50",
                        }}
                      >
                        Светильники в торговом зале
                      </TableCell>
                      <TableCell
                        sx={{ whiteSpace: "pre-line" }}
                      >
                        {location.hall_lamps_info ||
                          "Не указано"}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell
                        sx={{
                          fontWeight: 600,
                          bgcolor: "grey.50",
                        }}
                      >
                        Тип потолка
                      </TableCell>
                      <TableCell>
                        {location.ceiling_type ||
                          "Не указано"}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </DialogContent>

            <DialogActions>
              {canEdit && (
                <Button
                  startIcon={<EditIcon />}
                  onClick={() => setIsEditing(true)}
                >
                  Редактировать
                </Button>
              )}
              <Button onClick={onClose}>Закрыть</Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    );
  },
);
