export const dashboardUrl = () => {
  const origin = window.location.origin;

  return import.meta.env.DEV ? origin : `${origin}/dashboard`;
};