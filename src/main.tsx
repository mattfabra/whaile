
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

const rootElement = document.getElementById("root");

if (!rootElement) {
  console.error("Failed to find the root element");
  document.body.innerHTML = '<div style="padding: 20px; color: red;">Error: Could not find root element</div>';
} else {
  try {
    console.log("Rendering app to root element");
    createRoot(rootElement).render(<App />);
    console.log("App rendered successfully");
  } catch (error) {
    console.error("Error rendering the app:", error);
    rootElement.innerHTML = '<div style="padding: 20px; color: red;">Error rendering the application. Check console for details.</div>';
  }
}
