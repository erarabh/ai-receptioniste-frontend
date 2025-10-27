import React from 'react';
import ReactDOM from 'react-dom/client';
import DoctorDashboard from './DoctorDashboard';
import PatientInterface from './PatientInterface';
import './index.css'; // Pour les styles Tailwind CSS

// Fonction de routage simple basée sur l'URL
const AppRouter = () => {
  // Simule un routage simple pour différencier les deux interfaces
  const path = window.location.pathname;

  if (path.includes('/patient')) {
    // Si l'URL contient /patient, afficher l'interface Chatbot
    return <PatientInterface />;
  }

  // Par défaut (ou si l'URL contient /doctor ou /), afficher le Dashboard
  return <DoctorDashboard />;
};

// Initialisation de l'application
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <AppRouter />
  </React.StrictMode>
);

// NOTE IMPORTANTE:
// Pour que cette structure fonctionne dans un environnement React local:
// 1. Vous devez placer ce fichier (index.js), DoctorDashboard.jsx, et PatientInterface.jsx dans le même dossier (e.g., src/).
// 2. Le fichier PatientInterface.jsx n'a pas encore été corrigé pour l'erreur Sparkles.
// 3. Vous aurez besoin d'un fichier index.html minimal avec <div id="root"></div>.
