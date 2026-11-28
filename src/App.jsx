import React, { useEffect } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { I18nProvider } from "./i18n/useI18n.js";
import { bootstrapSampleLots } from "./lib/bootstrap.js";
import Farmer from "./pages/Farmer.jsx";
import Clerk from "./pages/Clerk.jsx";

export default function App() {
  useEffect(() => {
    bootstrapSampleLots().catch((err) => console.error(err));
  }, []);

  return (
    <I18nProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Farmer />} />
          <Route path="/clerk" element={<Clerk />} />
        </Routes>
      </BrowserRouter>
    </I18nProvider>
  );
}
