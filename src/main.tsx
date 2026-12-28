import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { applyBrandColors, BRAND_CONFIG } from './config/brand.ts';
import { ACTIVE_MARKET } from './config/markets.ts';
import { AuthProvider } from './contexts/AuthContext.tsx';
import { ThemeProvider } from './contexts/ThemeContext.tsx';
import { applyDocumentLanguage } from './i18n/strings.ts';
import './index.css';

// White-label / multinational startup: brand colors, RTL language,
// and a document title that follows the configured brand + market.
applyBrandColors();
applyDocumentLanguage();
document.title = `${BRAND_CONFIG.name} — Food, Groceries & Medicines Delivered in ${ACTIVE_MARKET.defaultCity}`;

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <ThemeProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ThemeProvider>
  </ErrorBoundary>
);
