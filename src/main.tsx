import './browserPolyfills';
import React from 'react';
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import ErrorBoundary from './components/ErrorBoundary'
import './index.css'
import 'streamdown/styles.css'
import { initializeDataCleanup } from './services/crypto/lending/dataValidation';

// O Safari pode ignorar user-scalable=no e touch-action para o gesto de pinça.
// Bloqueie só o gesto de zoom; a rolagem com um dedo continua normal.
const stopPageZoom = (event: Event) => event.preventDefault();
document.addEventListener('gesturestart', stopPageZoom, { passive: false });
document.addEventListener('gesturechange', stopPageZoom, { passive: false });
document.addEventListener('gestureend', stopPageZoom, { passive: false });
document.addEventListener('touchmove', (event) => {
  if (event.touches.length > 1) event.preventDefault();
}, { passive: false });

// A Whaile é Solana-only. Extensões EVM (MetaMask) injetam scripts na página e
// emitem rejeições não tratadas ("Failed to connect to MetaMask") que não vêm
// do nosso código. Silenciamos apenas essas para não derrubar a tela.
window.addEventListener('unhandledrejection', (event) => {
  const reason: any = event.reason;
  const text = `${reason?.message ?? ''} ${reason?.stack ?? ''}`;
  if (/metamask|chrome-extension:\/\/nkbihfbeogaeaoehlefnkodbefgpgknn/i.test(text)) {
    event.preventDefault();
    console.warn('[Whaile] Rejeição de extensão externa ignorada:', reason?.message);
  }
});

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
    // Initialize data cleanup to remove any corrupted positions
    initializeDataCleanup();
    
    // Create the React root and render the App
    const reactRoot = createRoot(root);
    reactRoot.render(
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    );
    console.log("Application mounted successfully");
  } catch (error) {
    console.error("Critical Error during application rendering:", error);
    // Display fallback error message
    root.innerHTML = '<div style="color:red;padding:20px;">Application failed to load. Please check the console for details.</div>';
  }
}
