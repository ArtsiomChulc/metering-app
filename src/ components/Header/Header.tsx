import { observer } from "mobx-react-lite";
import {
  AppBar,
  Box,
  Button,
  Container,
  IconButton,
  InputAdornment,
  TextField,
  Toolbar,
  Typography,
} from "@mui/material";
import AddBusinessIcon from "@mui/icons-material/AddBusiness";
import GroupIcon from "@mui/icons-material/Group";
import LogoutIcon from "@mui/icons-material/Logout";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import { useStores } from "../../stores/RootStore.ts";
import PersonIcon from "@mui/icons-material/Person";
import BoltIcon from "@mui/icons-material/Bolt";
import WaterDropIcon from "@mui/icons-material/WaterDrop";
import { exportMetersToExcel } from "../../utils/exportMetersToExcel";
import { getEmailName } from "../../helpers/getEmailName.ts";
import { useState } from "react";
import { LogOutDialog } from "../Modals/LogOutDialog.tsx";

interface HeaderProps {
  onOpenAddLocation: () => void;
  onOpenTeam: () => void;
}

export const Header = observer(
  ({ onOpenAddLocation, onOpenTeam }: HeaderProps) => {
    const {
      authStore,
      meterStore,
      currentUserRole,
      currentUserEmail,
      isSuperAdmin,
    } = useStores();

    const [showDialog, setShowDialog] = useState(false);

    const handleLogOut = async () => {
      await authStore.signOut();
      setShowDialog(false);
    };

    return (
      <AppBar
        position="sticky"
        color="default"
        elevation={1}
        sx={{
          bgcolor: "#fff",
          "@media (max-width: 768px)": {
            position: "static",
          },
        }}
      >
        <Container maxWidth="lg">
          <Toolbar
            disableGutters
            sx={{ flexWrap: "wrap", gap: 2, py: 1 }}
          >
            <Box
              sx={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 1.5,
                flexWrap: "wrap",
                "@media (max-width: 768px)": {
                  flexDirection: "column",
                  alignItems: "stretch",
                  gap: 2,
                },
              }}
            >
              <Typography
                variant="h6"
                sx={{ flexGrow: 1, fontWeight: 700 }}
              >
                Показания приборов учета
              </Typography>
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 1.5,
                }}
              >
                <PersonIcon
                  sx={{ fontSize: 18 }}
                  color={"info"}
                />
                {isSuperAdmin && (
                  <Typography color={"info"}>
                    super-admin
                  </Typography>
                )}
                <Typography color={"info"}>
                  {currentUserRole === "owner"
                    ? "admin -- "
                    : ""}
                  {getEmailName(currentUserEmail)}
                </Typography>
              </Box>
            </Box>

            <Box
              sx={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 1.5,
                flexWrap: "wrap",
                "@media (max-width: 768px)": {
                  flexDirection: "column",
                  alignItems: "stretch",
                  gap: 2,
                },
              }}
            >
              <TextField
                placeholder="Поиск по ТО, адресу или № счетчика..."
                size="small"
                value={meterStore.searchQuery}
                onChange={(e) =>
                  meterStore.setSearchQuery(e.target.value)
                }
                sx={{ minWidth: { xs: "100%", sm: 260 } }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon
                          fontSize="small"
                          color="action"
                        />
                      </InputAdornment>
                    ),
                    endAdornment: meterStore.searchQuery ? (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          onClick={() =>
                            meterStore.setSearchQuery("")
                          }
                        >
                          <ClearIcon fontSize="small" />
                        </IconButton>
                      </InputAdornment>
                    ) : null,
                  },
                }}
              />

              <TextField
                label="Отчетный месяц"
                type="month"
                size="small"
                value={meterStore.selectedMonth.slice(0, 7)}
                onChange={(e) =>
                  meterStore.setMonth(e.target.value)
                }
                slotProps={{ inputLabel: { shrink: true } }}
              />

              {(currentUserRole === "owner" ||
                isSuperAdmin) && (
                <>
                  <Button
                    variant="contained"
                    startIcon={<AddBusinessIcon />}
                    onClick={onOpenAddLocation}
                  >
                    Добавить ТО
                  </Button>

                  <Button
                    variant="outlined"
                    startIcon={<GroupIcon />}
                    onClick={onOpenTeam}
                  >
                    Сотрудники
                  </Button>

                  <Button
                    variant="outlined"
                    color="warning"
                    startIcon={<BoltIcon />}
                    disabled={
                      meterStore.filteredLocations
                        .length === 0
                    }
                    onClick={() =>
                      exportMetersToExcel(
                        meterStore.filteredLocations,
                        meterStore.selectedMonth,
                        "electricity",
                      )
                    }
                  >
                    Excel: ЭЭ
                  </Button>

                  <Button
                    variant="outlined"
                    color="info"
                    startIcon={<WaterDropIcon />}
                    disabled={
                      meterStore.filteredLocations
                        .length === 0
                    }
                    onClick={() =>
                      exportMetersToExcel(
                        meterStore.filteredLocations,
                        meterStore.selectedMonth,
                        "water_heat",
                      )
                    }
                  >
                    Excel: Вода и тепло
                  </Button>
                </>
              )}

              <Button
                variant="outlined"
                color="inherit"
                startIcon={<LogoutIcon />}
                onClick={() => setShowDialog(true)}
              >
                Выйти
              </Button>
            </Box>
          </Toolbar>
        </Container>
        <LogOutDialog
          open={showDialog}
          onClose={() => setShowDialog(false)}
          logOut={handleLogOut}
        />
      </AppBar>
    );
  },
);
