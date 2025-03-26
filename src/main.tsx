
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// Get the root element
const root = document.getElementById("root");

// Log information about the current URL 
console.log("App starting with URL:", window.location.href);
console.log("Pathname:", window.location.pathname);

// Ensure the root element exists
if (!root) {
  console.error("Fatal Error: Root element not found in DOM");
  // Create a fallback element to display an error message
  const errorMessage = document.createElement('div');
  errorMessage.innerHTML = '<div style="color:red;padding:20px;">Error: Application failed to initialize - Root element not found</div>';
  document.body.appendChild(errorMessage);
} else {
  try {
    // Create the React root and render the App
    const reactRoot = createRoot(root);
    reactRoot.render(<App />);
    console.log("Application mounted successfully");
  } catch (error) {
    console.error("Critical Error during application rendering:", error);
    // Display fallback error message
    root.innerHTML = '<div style="color:red;padding:20px;">Application failed to load. Please check the console for details.</div>';
  }
}
