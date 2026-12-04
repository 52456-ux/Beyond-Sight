import { useState } from 'react';

export default function Header() {
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [
    ['Home', 'index.html'],
    ['About', 'about.html'],
    ['Articles', 'post1.html'],
    ['Accessibility resources', 'accessibility.html'],
    ['Open Library', 'part2.html'],
    ['AI tools', 'part3.html'],
  ];

  return (
    <header className="header">
      <div className="container nav">
        <a className="logo" href="index.html">Beyond Sight</a>

        <button
          className="menu-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-label="Toggle navigation"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          ☰
        </button>

        <nav
          className={menuOpen ? 'main-nav open' : 'main-nav'}
          aria-label="Main navigation"
        >
          <ul className="nav-links">
            {links.map(([label, href]) => (
              <li key={href}>
                <a
                  className={currentPage === href ? 'active' : ''}
                  href={href}
                >
                  {label}
                </a>
              </li>
            ))}
            <li><a href="login.html">Log In</a></li>
            <li><a href="register.html">Register</a></li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
