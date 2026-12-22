import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { store } from "./store/store";
import { restoreSession } from "./features/auth/authSlice";
import App from "./App";
import { ToastProvider } from "./components/ui/Toast";
import "./index.css";

// Kick off session restore before mounting so route guards never hang on the
// initial loading state (the previous blank-page symptom).
store.dispatch(restoreSession());

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <ToastProvider>
          <App />
        </ToastProvider>
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);
