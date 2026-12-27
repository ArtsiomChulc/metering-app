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
  InputAdornment,
  IconButton,
} from "@mui/material";
import ElectricMeterIcon from "@mui/icons-material/ElectricMeter";
import {
  Visibility,
  VisibilityOff,
} from "@mui/icons-material";
import { useStores } from "../../stores/RootStore";

type AuthMode = "login" | "invited" | "new_org";

export const LoginForm = observer(() => {
  const { authStore } = useStores();
  const [mode, setMode] = useState<AuthMode>("login");

  const [organizationName, setOrganizationName] =
    useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [localError, setLocalError] = useState<
    string | null
  >(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] =
    useState(false);

  const handleModeChange = (
    _: React.SyntheticEvent,
    newMode: AuthMode,
  ) => {
    setMode(newMode);
    setLocalError(null);
    authStore.clearMessages();
  };

  const handleClickShowPassword = () =>
    setShowPassword((prev) => !prev);
  const handleClickShowPasswordConfirm = () =>
    setShowPasswordConfirm((prev) => !prev);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (mode !== "login") {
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
      } else if (mode === "invited") {
        await authStore.activateInvitedUser(
          email,
          password,
        );
      } else {
        await authStore.registerNewOrganization(
          email,
          password,
          organizationName,
        );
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
          py: 3,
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
            <Tab
              label="Вход"
              value="login"
              sx={{ fontSize: 10, px: 0.5 }}
            />
            <Tab
              label="По приглашению"
              value="invited"
              sx={{ fontSize: 10, px: 0.5 }}
            />
            <Tab
              label="Новая организация"
              value="new_org"
              sx={{ fontSize: 10, px: 0.5 }}
            />
          </Tabs>

          {mode === "invited" && (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ mb: 1, display: "block" }}
            >
              Если администратор добавил ваш email в
              организацию, введите его ниже и задайте пароль
              для входа.
            </Typography>
          )}

          {mode === "new_org" && (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ mb: 1, display: "block" }}
            >
              Создание новой организации. Вы станете её
              администратором и сможете приглашать
              сотрудников.
            </Typography>
          )}

          <form onSubmit={handleSubmit}>
            {mode === "new_org" && (
              <TextField
                label="Название организации"
                placeholder="Например: ООО «ТоргСервис»"
                type="text"
                fullWidth
                required
                margin="normal"
                value={organizationName}
                onChange={(e) =>
                  setOrganizationName(e.target.value)
                }
              />
            )}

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
              label={
                mode === "login"
                  ? "Пароль"
                  : "Придумайте пароль"
              }
              type={showPassword ? "text" : "password"}
              fullWidth
              required
              margin="normal"
              value={password}
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label="переключить видимость пароля"
                        onClick={handleClickShowPassword}
                        onMouseDown={(e) =>
                          e.preventDefault()
                        }
                        edge="end"
                      >
                        {showPassword ? (
                          <VisibilityOff />
                        ) : (
                          <Visibility />
                        )}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
              onChange={(e) => setPassword(e.target.value)}
            />

            {mode !== "login" && (
              <TextField
                label="Повторите пароль"
                type={
                  showPasswordConfirm ? "text" : "password"
                }
                fullWidth
                required
                margin="normal"
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label="переключить видимость пароля"
                          onClick={
                            handleClickShowPasswordConfirm
                          }
                          onMouseDown={(e) =>
                            e.preventDefault()
                          }
                          edge="end"
                        >
                          {showPassword ? (
                            <VisibilityOff />
                          ) : (
                            <Visibility />
                          )}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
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
                  : mode === "invited"
                    ? "Активировать доступ"
                    : "Создать организацию"}
            </Button>
          </form>
        </Paper>
      </Box>
    </Container>
  );
});
