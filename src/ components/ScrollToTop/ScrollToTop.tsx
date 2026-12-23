import {
  Fab,
  Zoom,
  useScrollTrigger,
  Tooltip,
} from "@mui/material";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";

export const ScrollToTop = () => {
  // Срабатывает, когда прокрутка вниз превышает 300px
  const trigger = useScrollTrigger({
    disableHysteresis: true,
    threshold: 300,
  });

  const handleClick = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <Zoom in={trigger}>
      <Tooltip title="Наверх" placement="left">
        <Fab
          color="primary"
          size="medium"
          aria-label="Прокрутить наверх"
          onClick={handleClick}
          sx={{
            position: "fixed",
            bottom: 24,
            right: 24,
            zIndex: (theme) => theme.zIndex.snackbar - 1, // Чтобы Snackbar при появлении был поверх кнопки
          }}
        >
          <KeyboardArrowUpIcon />
        </Fab>
      </Tooltip>
    </Zoom>
  );
};
