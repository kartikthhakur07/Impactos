import { useState } from 'react';
import { apiUrl } from '../../api.js';

export default function Navbar({ user, onEnterDashboard, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const authHref = apiUrl('/api/auth/github');

  return (
    <header className="l-navbar">
      <div className="l-navbar-inner">
        <a href="#top" className="l-brand">
          <img src="/logo.png" alt="ImpactOS logo" className="l-brand-logo" />
          <span className="l-brand-name">ImpactOS</span>
        </a>

        <nav className="l-nav-links" aria-label="Main navigation">
          <a href="#product" className="l-nav-link">
            Product
          </a>
          <a href="#how-it-works" className="l-nav-link">
            How it works
          </a>
          <a href="#features" className="l-nav-link">
            Features
          </a>
        </nav>

        <div className="l-nav-actions">
          {user ? (
            <>
              <button
                type="button"
                className="l-btn-primary l-btn-sm"
                onClick={onEnterDashboard}
              >
                Dashboard
              </button>
              <div className="l-profile-menu-wrap">
                <button
                  type="button"
                  className="l-avatar-btn"
                  aria-expanded={dropdownOpen}
                  aria-haspopup="menu"
                  onClick={() => setDropdownOpen((v) => !v)}
                >
                  {user.avatarUrl && (
                    <img src={user.avatarUrl} alt={user.username} className="l-avatar-img" />
                  )}
                  <span>@{user.username}</span>
                </button>
                {dropdownOpen && (
                  <div className="l-dropdown" role="menu">
                    <button
                      type="button"
                      className="l-dropdown-item"
                      role="menuitem"
                      onClick={() => {
                        setDropdownOpen(false);
                        onEnterDashboard();
                      }}
                    >
                      Open Dashboard
                    </button>
                    <button
                      type="button"
                      className="l-dropdown-item l-dropdown-danger"
                      role="menuitem"
                      onClick={() => {
                        setDropdownOpen(false);
                        onLogout();
                      }}
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <a href={authHref} className="l-btn-secondary l-btn-sm">
                Sign in
              </a>
              <a href={authHref} className="l-btn-primary l-btn-sm">
                Get started
              </a>
            </>
          )}
        </div>

        <button
          type="button"
          className="l-mobile-toggle"
          aria-expanded={menuOpen}
          aria-label="Toggle navigation menu"
          onClick={() => setMenuOpen((v) => !v)}
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>
      </div>

      {menuOpen && (
        <div className="l-mobile-menu">
          <a href="#product" className="l-nav-link" onClick={() => setMenuOpen(false)}>
            Product
          </a>
          <a href="#how-it-works" className="l-nav-link" onClick={() => setMenuOpen(false)}>
            How it works
          </a>
          <a href="#features" className="l-nav-link" onClick={() => setMenuOpen(false)}>
            Features
          </a>
          {user ? (
            <>
              <button
                type="button"
                className="l-btn-primary l-btn-sm"
                onClick={() => {
                  setMenuOpen(false);
                  onEnterDashboard();
                }}
              >
                Dashboard (@{user.username})
              </button>
              <button
                type="button"
                className="l-btn-secondary l-btn-sm"
                onClick={() => {
                  setMenuOpen(false);
                  onLogout();
                }}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <a href={authHref} className="l-btn-secondary l-btn-sm">
                Sign in
              </a>
              <a href={authHref} className="l-btn-primary l-btn-sm">
                Get started
              </a>
            </>
          )}
        </div>
      )}
    </header>
  );
}
