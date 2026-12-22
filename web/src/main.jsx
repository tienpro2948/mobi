import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { applyTheme, getTheme } from './utils/theme';
import './styles/variables.css';
import './styles/index.css';
import './styles/motion.css';
import './styles/report.css';
import './styles/ui.css';

// Áp dụng chế độ sáng hoặc tối trước khi vẽ giao diện, để không bị chớp màu
applyTheme(getTheme());

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);