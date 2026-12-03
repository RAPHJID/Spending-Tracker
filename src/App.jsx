import {
  HashRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Layout from "./components/Layout";
import PWAUpdate from "./components/PWAUpdate";

import Dashboard from "./pages/Dashboard";
import Payday from "./pages/Payday";
import Envelopes from "./pages/Envelopes";
import Calendar from "./pages/Calendar";
import Transactions from "./pages/Transactions";
import RecordExpense from "./pages/RecordExpense";
import Settings from "./pages/Settings";

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route
            index
            element={<Dashboard />}
          />

          <Route
            path="payday"
            element={<Payday />}
          />

          <Route
            path="envelopes"
            element={<Envelopes />}
          />

          <Route
            path="calendar"
            element={<Calendar />}
          />

          <Route
            path="transactions"
            element={<Transactions />}
          />

          <Route
            path="record"
            element={<RecordExpense />}
          />

          <Route
            path="settings"
            element={<Settings />}
          />

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Route>
      </Routes>

      <PWAUpdate />
    </HashRouter>
  );
}

export default App;