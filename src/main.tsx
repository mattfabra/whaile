
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

const root = document.getElementById("root");

if (!root) {
  console.error("Failed to find the root element");
} else {
  try {
    createRoot(root).render(<App />);
    console.log("Application mounted successfully");
  } catch (error) {
    console.error("Error rendering the application:", error);
  }
}
