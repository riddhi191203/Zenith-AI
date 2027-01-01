import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

// Fills a tool with what was typed elsewhere (the dashboard), once.
export const useIncoming = (field, update) => {
  const { pathname, state } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!state?.[field]) return;
    update({ [field]: state[field] });
    navigate(pathname, { replace: true, state: null });
  }, [field, pathname, state, navigate, update]);
};
