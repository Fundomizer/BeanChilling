import { ThemeProvider } from '@/providers/theme-provider';
import '@/styles/globals.css';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

import "./utils/maplibre-setup"
import "maplibre-gl/dist/maplibre-gl.css";

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <ThemeProvider>
            <App></App>
        </ThemeProvider>
    </React.StrictMode>
);