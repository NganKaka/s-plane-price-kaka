import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import ErrorBoundary from './components/ErrorBoundary';
import RouteTransition from './components/RouteTransition';
import SiteNavbar from './components/SiteNavbar';
import SiteFooter from './components/SiteFooter';
import NotFound from './components/NotFound';
import ProtectedRoute from './components/ProtectedRoute';
import Search from './pages/Search';
import Alerts from './pages/Alerts';
import Settings from './pages/Settings';
import AuthPage from './pages/AuthPage';

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <RouteTransition>
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Search />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/signup" element={<AuthPage mode="signup" />} />
        <Route path="/alerts" element={<ProtectedRoute><Alerts /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </RouteTransition>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col">
          <SiteNavbar />
          <main className="flex-1">
            <AnimatePresence mode="wait">
              <AnimatedRoutes />
            </AnimatePresence>
          </main>
          <SiteFooter />
        </div>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
