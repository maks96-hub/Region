import { createRoot } from 'react-dom/client';
import '@fontsource-variable/overpass';
import '@fontsource-variable/sofia-sans-extra-condensed';
import './index.css';
import gsap from 'gsap';
import { App } from './App';

// таблички живут по настоящим часам: если вкладка подтормозила, анимация догоняет, а не копится
gsap.ticker.lagSmoothing(0);

createRoot(document.getElementById('root')!).render(<App />);
