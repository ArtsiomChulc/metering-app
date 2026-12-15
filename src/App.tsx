import { useState } from "react";
import { observer } from "mobx-react-lite";
import {
  CssBaseline,
  Container,
  Box,
  CircularProgress,
  Typography,
  Alert,
} from "@mui/material";
import { useStores } from "./stores/RootStore";
import { LoginForm } from "./ components/Login/LoginForm.tsx";
import { Header } from "./ components/Header/Header.tsx";
import { LocationCard } from "./ components/LocationCard/ LocationCard.tsx";
import { AddLocationDialog } from "./ components/Modals/AddLocationDialog.tsx";
import { TeamDialog } from "./ components/Modals/TeamDialog.tsx";
import "./App.css";

export const App = observer(() => {
  const { authStore, meterStore } = useStores();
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

        {meterStore.isLoading ? (
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              py: 6,
            }}
          >
            <CircularProgress />
          </Box>
        ) : meterStore.locations.length === 0 ? (
          <Typography
            color="text.secondary"
            sx={{ py: 6, alignItems: "center" }}
          >
            Торговые объекты не найдены. Нажмите «Добавить
            ТО», чтобы создать первый.
          </Typography>
        ) : meterStore.filteredLocations.length === 0 ? (
          <Typography
            color="text.secondary"
            sx={{ py: 6, alignItems: "center" }}
          >
            По запросу «{meterStore.searchQuery}» ничего не
            найдено.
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
    </Box>
  );
});

export default App;
