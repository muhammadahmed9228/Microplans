import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '../index.css';
import './temporary.css';
import '../i18n/i18n';
import TempApp from './tempApp.jsx';

createRoot(document.getElementById('root')).render(<BrowserRouter><TempApp /></BrowserRouter>);
