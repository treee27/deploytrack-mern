import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <header className="navbar">
        <NavLink className="brand" to="/">DeployTrack</NavLink>
        <nav className="nav-links" aria-label="Primary navigation">
          <NavLink to="/">Dashboard</NavLink>
          <NavLink to="/services">Services</NavLink>
          <NavLink to="/deployments">Deployments</NavLink>
        </nav>
        <div className="nav-user">
          {user?.name && <span>{user.name}</span>}
          <button type="button" className="button-secondary" onClick={logout}>Logout</button>
        </div>
      </header>
      <main className="page-content">
        <Outlet />
      </main>
    </div>
  );
}
