import { useState } from "react";
import { observer } from "mobx-react-lite";
import {
  CssBaseline,
  Container,
  Box,
  CircularProgress,
  Typography,
  Alert,
  ToggleButton,
  ToggleButtonGroup,
  TextField,
  MenuItem,
  Snackbar,
} from "@mui/material";
import { ScrollToTop } from "./ components/ScrollToTop/ScrollToTop";
import Skeleton from "@mui/material/Skeleton";
import { useStores } from "./stores/RootStore";
import type { CompletionFilter } from "./types/meters.ts";
import { LoginForm } from "./ components/Login/LoginForm";
import { Header } from "./ components/Header/Header";
import { LocationCard } from "./ components/LocationCard/ LocationCard.tsx";
import { AddLocationDialog } from "./ components/Modals/AddLocationDialog";
import { TeamDialog } from "./ components/Modals/TeamDialog";
import "./App.css";

const App = observer(() => {
  const { authStore, meterStore, isSuperAdmin } =
    useStores();
  const [addLocOpen, setAddLocOpen] = useState(false);
  const [teamOpen, setTeamOpen] = useState(false);

  if (authStore.isLoading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          mt: 10,
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (!authStore.session) {
    return (
      <>
        <CssBaseline />
        <LoginForm />
      </>
    );
  }

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#f5f7fa" }}>
      <CssBaseline />
      <Header
        onOpenAddLocation={() => setAddLocOpen(true)}
        onOpenTeam={() => setTeamOpen(true)}
      />

      <Container maxWidth="lg" sx={{ py: 4 }}>
        {meterStore.error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {meterStore.error}
          </Alert>
        )}

        {/* Панель фильтра по статусу заполнения */}
        {!meterStore.isLoading &&
          meterStore.locations.length > 0 && (
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 2,
                mb: 3,
              }}
            >
              <ToggleButtonGroup
                size="small"
                color="primary"
                exclusive
                value={meterStore.statusFilter}
                onChange={(
                  _,
                  value: CompletionFilter | null,
                ) => {
                  if (value)
                    meterStore.setStatusFilter(value);
                }}
                sx={{ bgcolor: "#fff" }}
              >
                <ToggleButton value="all">
                  Все ({meterStore.completionStats.total})
                </ToggleButton>
                <ToggleButton value="incomplete">
                  Не заполнены (
                  {meterStore.completionStats.incomplete})
                </ToggleButton>
                <ToggleButton value="complete">
                  Заполнены (
                  {meterStore.completionStats.complete})
                </ToggleButton>
              </ToggleButtonGroup>
              {isSuperAdmin &&
                meterStore.organizations.length > 1 && (
                  <TextField
                    select
                    size="small"
                    label="Организация"
                    value={meterStore.selectedOrgFilter}
                    onChange={(e) =>
                      meterStore.setOrgFilter(
                        e.target.value,
                      )
                    }
                    sx={{ minWidth: 220, bgcolor: "#fff" }}
                  >
                    <MenuItem value="all">
                      Все организации (
                      {meterStore.organizations.length})
                    </MenuItem>
                    {meterStore.organizations.map((org) => (
                      <MenuItem key={org.id} value={org.id}>
                        {org.name}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
            </Box>
          )}

        {meterStore.isLoading ? (
          <Box
            sx={{
              width: "100%",
              py: 2,
            }}
          >
            <Skeleton animation="wave" />
            <Skeleton animation="wave" />
            <Skeleton
              sx={{ height: 90 }}
              animation="wave"
              variant="rectangular"
            />
            <Skeleton animation="wave" />
            <Skeleton animation="wave" />
          </Box>
        ) : meterStore.locations.length === 0 ? (
          <Typography
            color="text.secondary"
            align="center"
            sx={{ py: 6 }}
          >
            Торговые объекты не найдены. Нажмите «Добавить
            ТО», чтобы создать первый.
          </Typography>
        ) : meterStore.filteredLocations.length === 0 ? (
          <Typography
            color="text.secondary"
            align="center"
            sx={{ py: 6 }}
          >
            {meterStore.searchQuery
              ? `По запросу «${meterStore.searchQuery}» ничего не найдено.`
              : meterStore.statusFilter === "incomplete"
                ? "Все показания за выбранный месяц заполнены!"
                : "Нет объектов в выбранной категории."}
          </Typography>
        ) : (
          meterStore.filteredLocations.map((loc) => (
            <LocationCard key={loc.id} location={loc} />
          ))
        )}
      </Container>

      <AddLocationDialog
        open={addLocOpen}
        onClose={() => setAddLocOpen(false)}
      />
      <TeamDialog
        open={teamOpen}
        onClose={() => setTeamOpen(false)}
      />
      <ScrollToTop />
      <Snackbar
        open={meterStore.notification.open}
        autoHideDuration={3500}
        onClose={() => meterStore.closeNotification()}
        anchorOrigin={{
          vertical: "top",
          horizontal: "center",
        }}
      >
        <Alert
          onClose={() => meterStore.closeNotification()}
          severity={meterStore.notification.severity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {meterStore.notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
});

export default App;
