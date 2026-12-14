import { observer } from "mobx-react-lite";
import {
  AppBar,
  Box,
  Button,
  Container,
  Toolbar,
  Typography,
} from "@mui/material";
import AddBusinessIcon from "@mui/icons-material/AddBusiness";
import GroupIcon from "@mui/icons-material/Group";
import LogoutIcon from "@mui/icons-material/Logout";
import { useStores } from "../../stores/RootStore";

interface HeaderProps {
  onOpenAddLocation: () => void;
  onOpenTeam: () => void;
}

export const Header = observer(
  ({ onOpenAddLocation, onOpenTeam }: HeaderProps) => {
    const { authStore, meterStore } = useStores();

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
            <Typography
              variant="h6"
              sx={{ flexGrow: 1, fontWeight: 700 }}
            >
              Показания приборов учета
            </Typography>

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
              <label htmlFor={"month-input"}>
                Отчетный месяц
              </label>
              <input
                name={"month-input"}
                id={"month-input"}
                type="month"
                value={meterStore.selectedMonth.slice(0, 7)}
                onChange={(e) =>
                  meterStore.setMonth(e.target.value)
                }
              />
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
                color="inherit"
                startIcon={<LogoutIcon />}
                onClick={() => authStore.signOut()}
              >
                Выйти
              </Button>
            </Box>
          </Toolbar>
        </Container>
      </AppBar>
    );
  },
);
