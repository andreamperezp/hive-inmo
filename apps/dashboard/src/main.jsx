import { createRoot } from 'react-dom/client';
import { BrowserRouter } from "react-router";
import './styles/fonts.scss';
import './styles/globals.scss';
import './styles/buttons.scss';
import App from './app/App.jsx';

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
)
