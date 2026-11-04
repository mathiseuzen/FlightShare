import { useLocation } from "react-router-dom";
import { Notice } from "./ui";

/** Shows the success message a previous page passed through the navigation state, if any. */
export function Flash() {
  const state = useLocation().state as { flash?: string } | null;
  return state?.flash ? <Notice>{state.flash}</Notice> : null;
}
