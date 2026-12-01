import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { MenuProvider, useMenu } from './context/MenuContext';
import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';
import { TableQRPage } from './pages/TableQRPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { WishlistPage } from './components/menu/WishlistPage';
import { FoodAssistant } from './components/chatbot/FoodAssistant';

const ScrollToTop = () => {
  const { pathname, state, hash } = useLocation();
  useEffect(() => {
    // Don't scroll to top if navigation carries a target (section scroll)
    if (state?.scrollTo || hash) return;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, state, hash]);
  return null;
};

const AppContent = () => {
  const { setCurrentTable } = useMenu();

  // Restore table session if customer refreshed
  useEffect(() => {
    const saved = sessionStorage.getItem('qissa_active_table');
    if (saved) {
      try {
        setCurrentTable(JSON.parse(saved));
      } catch (e) {}
    }
  }, [setCurrentTable]);

  return (
    <>
      <ScrollToTop />
      <FoodAssistant />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/menu" element={<MenuPage />} />
        <Route path="/wishlist" element={<WishlistPage />} />
        <Route path="/menu/:qrToken" element={<TableQRPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <MenuProvider>
        <AppContent />
      </MenuProvider>
    </BrowserRouter>
  );
}




