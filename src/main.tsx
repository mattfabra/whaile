
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// Add an error handler to help diagnose rendering issues
window.addEventListener('error', (event) => {
  console.error('Caught global error:', event.error);
});

// Render with a try/catch to catch any rendering errors
try {
  const rootElement = document.getElementById("root");
  if (!rootElement) {
    console.error("Root element not found");
  } else {
    createRoot(rootElement).render(<App />);
  }
} catch (error) {
  console.error("Error rendering application:", error);
  document.body.innerHTML = '<div style="padding: 20px; text-align: center;"><h1>An error occurred</h1><p>Please refresh the page or try again later.</p></div>';
}
