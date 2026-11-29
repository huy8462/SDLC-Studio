/** Điểm vào của giao diện web (CMP-16). */
import '@mantine/core/styles.css';
import './styles/tokens.generated.css';
import './styles/app.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Outlet, RouterProvider } from 'react-router';

import { App } from './App.js';
import { routes } from './routes.js';

/** Lớp ngoài của mọi đường dẫn: nhà cung cấp và cổng phiên nằm trong bộ định tuyến. */
function Root() {
  return (
    <App>
      <Outlet />
    </App>
  );
}

const router = createBrowserRouter([{ element: <Root />, children: routes }]);

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
}
