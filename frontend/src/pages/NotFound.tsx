import { Link } from "react-router-dom";
import { homeFor, useAuth } from "../auth/AuthContext";
import { Icon } from "../components/ui";
import { useDocumentTitle } from "../lib/hooks";

/** S05: page that does not exist, or a page of another role. */
export function NotFound({ denied }: { denied?: boolean }) {
  const { user } = useAuth();
  useDocumentTitle("Page not available");
  return (
    <div className="page narrow">
      <div className="card empty">
        <span className="empty-icon">
          <Icon name={denied ? "lock" : "route"} size={24} />
        </span>
        <h1 className="empty-title">This page is not available</h1>
        <p className="muted">{denied ? "Your account cannot open this page." : "The page does not exist, or your account cannot open it."}</p>
        <Link to={user ? homeFor(user.role) : "/"} className="btn btn-primary">
          Go to my home page
        </Link>
      </div>
    </div>
  );
}
