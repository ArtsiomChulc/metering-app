// src/components/Login/LoginForm.tsx
import React, { useState } from "react";
import { observer } from "mobx-react-lite";
import {
  Box,
  Button,
  Container,
  Paper,
  TextField,
  Typography,
  Alert,
  Tabs,
  Tab,
} from "@mui/material";
import ElectricMeterIcon from "@mui/icons-material/ElectricMeter";
import { useStores } from "../../stores/RootStore";

export const LoginForm = observer(() => {
  const { authStore } = useStores();
  const [mode, setMode] = useState<"login" | "register">(
    "login",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");
  const [localError, setLocalError] = useState<
    string | null
  >(null);
  const [submitting, setSubmitting] = useState(false);

  const handleModeChange = (
    _: React.SyntheticEvent,
    newMode: "login" | "register",
  ) => {
    setMode(newMode);
    setLocalError(null);
    authStore.clearMessages();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (mode === "register") {
      if (password.length < 6) {
        setLocalError(
          "Пароль должен содержать минимум 6 символов",
        );
        return;
      }
      if (password !== confirmPassword) {
        setLocalError("Пароли не совпадают");
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        await authStore.signIn(email, password);
      } else {
        await authStore.signUp(email, password);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = localError || authStore.error;

  return (
    <Container maxWidth="xs">
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Paper
          elevation={3}
          sx={{ p: 4, width: "100%", borderRadius: 2 }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              mb: 2,
            }}
          >
            <ElectricMeterIcon
              color="primary"
              fontSize="large"
            />
            <Typography
              variant="h5"
              sx={{
                fontWeight: 600,
              }}
            >
              Учет показаний
            </Typography>
          </Box>

          <Tabs
            value={mode}
            onChange={handleModeChange}
            variant="fullWidth"
            sx={{
              mb: 2,
              borderBottom: 1,
              borderColor: "divider",
            }}
          >
            <Tab label="Вход" value="login" />
            <Tab label="Регистрация" value="register" />
          </Tabs>

          <form onSubmit={handleSubmit}>
            <TextField
              label="Email"
              type="email"
              fullWidth
              required
              margin="normal"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <TextField
              label="Пароль"
              type="password"
              fullWidth
              required
              margin="normal"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            {mode === "register" && (
              <TextField
                label="Повторите пароль"
                type="password"
                fullWidth
                required
                margin="normal"
                value={confirmPassword}
                onChange={(e) =>
                  setConfirmPassword(e.target.value)
                }
              />
            )}

            {displayError && (
              <Alert severity="error" sx={{ mt: 2 }}>
                {displayError}
              </Alert>
            )}

            {authStore.infoMessage && (
              <Alert severity="success" sx={{ mt: 2 }}>
                {authStore.infoMessage}
              </Alert>
            )}

            <Button
              type="submit"
              variant="contained"
              fullWidth
              size="large"
              disabled={submitting}
              sx={{ mt: 3 }}
            >
              {submitting
                ? "Подождите..."
                : mode === "login"
                  ? "Войти"
                  : "Зарегистрироваться"}
            </Button>
          </form>
        </Paper>
      </Box>
    </Container>
  );
});
