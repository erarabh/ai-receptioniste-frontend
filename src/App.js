import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import DoctorDashboard from './components/DoctorDashboard';
import PatientInterface from './components/PatientInterface';
import LoginPage from './components/LoginPage'; // Nécessite d'être créé

const App = () => {
    return (
        <Router>
            <Routes>
                {/* Route principale (Chatbot public) */}
                <Route path="/" element={<PatientInterface />} /> 

                {/* Route de Login/Auth (non fournie, à implémenter) */}
                <Route path="/login" element={<LoginPage />} /> 

                {/* Dashboard du médecin (protégé par authentification) */}
                <Route 
                    path="/dashboard" 
                    element={
                        <DoctorDashboard /> 
                        // *NOTE: Ajouter ici une vérification de l'authentification et du rôle*
                    } 
                />

                {/* Autres routes... */}
                <Route path="/rendez-vous" element={<DoctorDashboard />} /> 
            </Routes>
        </Router>
    );
};
export default App;