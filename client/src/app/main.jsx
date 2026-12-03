import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import '../styles/tailwind.css';
import '../styles/tokens.css';
import '../styles/components.css';
import '../styles/shell.css';
import '../styles/screener.css';
import '../styles/detail.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
