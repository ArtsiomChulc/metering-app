import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Slide,
} from "@mui/material";
import type { TransitionProps } from "@mui/material/transitions";
import {
  forwardRef,
  type ReactElement,
  type Ref,
} from "react";

interface Props {
  open: boolean;
  logOut: () => void;
  onClose: () => void;
}

const Transition = forwardRef(function Transition(
  props: TransitionProps & {
    children: ReactElement<any, any>;
  },
  ref: Ref<unknown>,
) {
  return <Slide direction="up" ref={ref} {...props} />;
});

export const LogOutDialog = ({
  open,
  onClose,
  logOut,
}: Props) => {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      keepMounted
      aria-describedby="alert-dialog-logout"
      role="alertdialog"
      slots={{
        transition: Transition,
      }}
    >
      <DialogTitle color={"textSecondary"}>
        Вы точно хотите выйти?
      </DialogTitle>
      <DialogContent>
        <DialogContentText id="alert-dialog-logout">
          Подтвердите действие
        </DialogContentText>
      </DialogContent>
      <DialogActions
        sx={{
          gap: "24px",
        }}
      >
        <Button onClick={onClose} variant={"outlined"}>
          Отмена
        </Button>
        <Button
          type="submit"
          variant="contained"
          onClick={logOut}
        >
          Выход
        </Button>
      </DialogActions>
    </Dialog>
  );
};
