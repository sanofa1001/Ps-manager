import Admin from "./pages/Admin";
import MainPage from "./pages/MainPage";
import PosPage from "./pages/PosPage";
import DebtsPage from "./pages/DebtsPage";
import ProductsPage from "./pages/ProductsPage";
import ReportsPage from "./pages/ReportsPage";
import SessionsHistoryPage from "./pages/SessionsHistoryPage";
import Sidebar from "./components/SideBar/Sidebar";

import { Routes, Route } from "react-router-dom";
import { useAppNotifications } from "./hooks/useNotifications";

function App() {
  useAppNotifications();

  return (
    <div className="flex h-screen w-full min-h-0 flex-row" dir="rtl" lang="ar">
      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <Routes>
          <Route path="/" element={<MainPage />} />
          <Route path="/pos" element={<PosPage />} />
          <Route path="/debts" element={<DebtsPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/sessions" element={<SessionsHistoryPage />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </main>
      <Sidebar />
    </div>
  );
}

export default App;
