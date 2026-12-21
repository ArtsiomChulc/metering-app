export const getEmailName = (email: string | null) => {
  if (!email) return "неизвестный";
  return email.split("@")[0];
};
