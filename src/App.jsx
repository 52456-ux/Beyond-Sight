import './App.css';

import HomePage from './HomePage';
import ResourcesPage from './ResourcesPage';
import Part2Page from './Part2Page';
import Part3Page from './Part3Page';

export default function App() {
  const page = window.location.pathname.split('/').pop();

  if (page === 'resources.html' || page === 'accessibility.html') {
    return <ResourcesPage />;
  }

  if (page === 'part2.html') {
    return <Part2Page />;
  }

  if (page === 'part3.html') {
    return <Part3Page />;
  }

  return <HomePage />;
}
