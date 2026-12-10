import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import AppLayout from './Layouts/AppLayout';

createInertiaApp({
    title: (title) => (title ? `${title} · Agenda Pimpinan` : 'Agenda Pimpinan'),
    resolve: (name) => {
        const pages = import.meta.glob('./Pages/**/*.jsx', { eager: true });
        const page = pages[`./Pages/${name}.jsx`];
        if (page.default.layout === undefined && !name.startsWith('Auth/')) {
            page.default.layout = (p) => <AppLayout>{p}</AppLayout>;
        }
        return page;
    },
    setup({ el, App, props }) {
        createRoot(el).render(<App {...props} />);
    },
    progress: { color: '#2563eb', delay: 400 },
});
