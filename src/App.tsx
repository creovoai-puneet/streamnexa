import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { SEO_LANDING_PAGES } from './data/catalog';
import { StoreProvider } from './lib/store';
import { AdminPage } from './pages/AdminPage';
import { AutomationPage } from './pages/AutomationPage';
import { BlogPage } from './pages/BlogPage';
import { CatalogPage } from './pages/CatalogPage';
import { CreatorProfilePage } from './pages/CreatorProfilePage';
import { CreatorsDirectoryPage } from './pages/CreatorsDirectoryPage';
import { HomePage } from './pages/HomePage';
import { LegalPage } from './pages/LegalPage';
import { SeoLandingPage } from './pages/SeoLandingPage';
import { StudioPage } from './pages/StudioPage';
import { WatchPage } from './pages/WatchPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <StoreProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <ScrollToTop />
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/live" element={<CatalogPage key="live" mode="live" />} />
            <Route path="/movies" element={<CatalogPage key="movies" mode="movies" />} />
            <Route path="/series" element={<CatalogPage key="series" mode="series" />} />
            <Route path="/music" element={<CatalogPage key="music" mode="music" />} />
            <Route path="/gaming" element={<CatalogPage key="gaming" mode="gaming" />} />
            <Route path="/channels" element={<CatalogPage key="channels" mode="channels" />} />
            <Route path="/categories" element={<CatalogPage key="categories" mode="categories" />} />
            <Route path="/trending" element={<CatalogPage key="trending" mode="trending" />} />

            <Route path="/watch/:id" element={<WatchPage />} />
            <Route path="/creators" element={<CreatorsDirectoryPage />} />
            <Route path="/creator/:username" element={<CreatorProfilePage />} />

            <Route path="/studio" element={<StudioPage />} />
            <Route path="/automation" element={<AutomationPage />} />
            <Route path="/admin" element={<AdminPage />} />

            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogPage />} />

            <Route path="/about" element={<LegalPage section="about" />} />
            <Route path="/legal/privacy" element={<LegalPage section="privacy" />} />
            <Route path="/legal/terms" element={<LegalPage section="terms" />} />
            <Route path="/legal/cookies" element={<LegalPage section="cookies" />} />
            <Route path="/legal/copyright" element={<LegalPage section="copyright" />} />

            {/* All 10 dedicated SEO landing pages */}
            {SEO_LANDING_PAGES.map((page) => (
              <Route
                key={page.path}
                path={page.path}
                element={<SeoLandingPage page={page} />}
              />
            ))}

            {/* Fallback */}
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </StoreProvider>
  );
}

export default App;
