
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import './index.css'
import { ThemeManager } from './components/theme/ThemeManager.tsx'

// Log startup information
console.log("=== Application Starting ===");
console.log("App starting with URL:", window.location.href);
console.log("Pathname:", window.location.pathname);
console.log("URL Search:", window.location.search);
console.log("Hash:", window.location.hash);

// Get the root element
const root = document.getElementById("root");

// Ensure the root element exists
if (!root) {
  console.error("Fatal Error: Root element not found in DOM");
  // Create a fallback element to display an error message
  const errorMessage = document.createElement('div');
  errorMessage.innerHTML = '<div style="color:red;padding:20px;">Error: Application failed to initialize - Root element not found</div>';
  document.body.appendChild(errorMessage);
} else {
  try {
    // Create the React root and render the App wrapped in BrowserRouter
    const reactRoot = createRoot(root);
    reactRoot.render(
      <BrowserRouter>
        <ThemeManager />
        <App />
      </BrowserRouter>
    );
    console.log("Application mounted successfully");
  } catch (error) {
    console.error("Critical Error during application rendering:", error);
    // Display fallback error message
    root.innerHTML = '<div style="color:red;padding:20px;">Application failed to load. Please check the console for details.</div>';
  }
}
