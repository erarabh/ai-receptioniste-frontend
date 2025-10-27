import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Calendar, Users, Clock, TrendingUp, Menu, X, Settings, LogOut, Bell, Search, Filter,
    MoreVertical, Check, XCircle, Phone, MessageSquare, Activity, User, Plus, Loader2, BarChart,
    // AJOUT DE SPARKLES ICI
    Sparkles 
} from 'lucide-react';
import { useAuth } from './AuthContext'; // Supposé si on utilisait un vrai contexte, mais on simule ici

// Simulation d'une API URL. À remplacer par l'URL de Render.
const API_BASE_URL = 'http://localhost:3000/api/doctor';

// Composant principal
const DoctorDashboard = () => {
    const [activeTab, setActiveTab] = useState('dashboard');
    const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 768); // Ouvert par défaut sur desktop
    const [appointments, setAppointments] = useState([]);
    const [patients, setPatients] = useState([]);
    const [stats, setStats] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('doctor_token')); // Récupération du token

    // --- Fonctions d'API et de Données ---

    // Utilisez ce token d'auth pour toutes les requêtes
    const getAuthHeaders = useMemo(() => ({
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
    }), [token]);


    // Chargement des données au montage du composant
    useEffect(() => {
        if (!token) {
            // Rediriger ou afficher l'écran de connexion si pas de token
            console.error("Token d'authentification manquant. Redirection vers la page de connexion.");
            // Simuler une redirection (dans un vrai app, utiliser un router)
            return;
        }

        const fetchData = async () => {
            setLoading(true);
            try {
                // 1. Récupérer les Rendez-vous
                const apptResponse = await fetch(`${API_BASE_URL}/appointments`, { headers: getAuthHeaders });
                if (apptResponse.status === 401) throw new Error("Session expirée. Veuillez vous reconnecter.");
                const apptData = await apptResponse.json();
                setAppointments(apptData);

                // 2. Récupérer les Statistiques
                const statsResponse = await fetch(`${API_BASE_URL}/stats`, { headers: getAuthHeaders });
                const statsData = await statsResponse.json();
                setStats(statsData);

                // 3. Récupérer les Patients
                const patientsResponse = await fetch(`${API_BASE_URL}/patients`, { headers: getAuthHeaders });
                const patientsData = await patientsResponse.json();
                setPatients(patientsData);

                setError(null);
            } catch (err) {
                console.error("Erreur de chargement des données:", err);
                setError(err.message || "Impossible de charger les données du tableau de bord.");
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [token, getAuthHeaders]);

    // Fonction pour mettre à jour le statut d'un RV
    const updateAppointmentStatus = async (id, newStatus) => {
        try {
            const response = await fetch(`${API_BASE_URL}/appointments/${id}/status`, {
                method: 'PUT',
                headers: getAuthHeaders,
                body: JSON.stringify({ status: newStatus }),
            });

            if (!response.ok) throw new Error("Échec de la mise à jour du statut.");
            const updatedAppt = await response.json();

            // Mettre à jour l'état local
            setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: updatedAppt.status } : a));

            // Mettre à jour les stats après la modification
            const statsResponse = await fetch(`${API_BASE_URL}/stats`, { headers: getAuthHeaders });
            const statsData = await statsResponse.json();
            setStats(statsData);

        } catch (error) {
            console.error("Erreur mise à jour statut:", error);
            setError("Erreur: " + error.message);
        }
    };

    // --- Composants de rendu (Render Functions) ---

    // Affiche un badge de statut stylisé
    const StatusBadge = ({ status }) => {
        let colorClass = '';
        let text = '';
        switch (status) {
            case 'confirmed':
                colorClass = 'bg-green-100 text-green-700';
                text = 'Confirmé';
                break;
            case 'pending':
                colorClass = 'bg-yellow-100 text-yellow-700';
                text = 'En attente';
                break;
            case 'cancelled':
                colorClass = 'bg-red-100 text-red-700';
                text = 'Annulé';
                break;
            case 'completed':
                colorClass = 'bg-indigo-100 text-indigo-700';
                text = 'Terminé';
                break;
            default:
                colorClass = 'bg-gray-100 text-gray-700';
                text = 'Inconnu';
        }
        return (
            <span className={`px-3 py-1 text-xs font-semibold rounded-full ${colorClass}`}>
                {text}
            </span>
        );
    };

    // Card de statistique réutilisable
    const StatCard = ({ icon: Icon, title, value, unit, color }) => (
        <div className="bg-white p-6 rounded-2xl shadow-xl border-t-4" style={{ borderColor: color }}>
            <div className="flex justify-between items-start">
                <div>
                    <p className="text-sm font-medium text-gray-500">{title}</p>
                    <p className="text-3xl font-extrabold text-gray-900 mt-1">
                        {value} <span className="text-base font-normal text-gray-500">{unit}</span>
                    </p>
                </div>
                <div className={`p-3 rounded-full ${color.replace('500', '100')}`}>
                    <Icon className="w-6 h-6" style={{ color: color }} />
                </div>
            </div>
        </div>
    );

    // Dashboard View
    const renderDashboard = () => (
        <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard icon={Calendar} title="RV Aujourd'hui" value={stats.appointments_today || 0} unit="" color="#4F46E5" />
                <StatCard icon={Clock} title="En Attente" value={stats.pending_total || 0} unit="" color="#F59E0B" />
                <StatCard icon={Check} title="Total Terminés" value={stats.completed_total || 0} unit="" color="#10B981" />
                <StatCard icon={Users} title="Patients Uniques" value={stats.unique_patients || 0} unit="" color="#EC4899" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Rendez-vous Récents (Col 1/2) */}
                <div className="lg:col-span-2 bg-white rounded-2xl shadow-xl p-6">
                    <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center"><Calendar className="w-5 h-5 mr-2 text-indigo-600" />Rendez-vous à Venir</h2>
                    <AppointmentList limit={5} title="Prochains Rendez-vous" appointments={appointments.filter(a => a.status === 'confirmed' || a.status === 'pending')} updateStatus={updateAppointmentStatus} />
                </div>

                {/* Patient Récents (Col 3) */}
                <div className="lg:col-span-1 bg-white rounded-2xl shadow-xl p-6">
                    <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center"><Users className="w-5 h-5 mr-2 text-indigo-600" />Nouveaux Patients</h2>
                    <PatientCardList limit={5} patients={patients} />
                </div>
            </div>
        </div>
    );

    // Patients View
    const renderPatients = () => (
        <div className="bg-white rounded-2xl shadow-xl p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Gestion des Patients ({patients.length})</h2>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nom</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">Contact</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Ville</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {patients.map(patient => (
                            <tr key={patient.id} className="hover:bg-indigo-50 transition duration-150">
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{patient.full_name}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 hidden sm:table-cell">
                                    <p className="flex items-center"><Phone className="w-4 h-4 mr-1" />{patient.phone}</p>
                                    <p className="text-xs text-gray-400 truncate">{patient.email}</p>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 hidden md:table-cell">{patient.city || 'N/A'}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    <button className="text-indigo-600 hover:text-indigo-900 transition-colors p-2 rounded-lg hover:bg-indigo-100">
                                        <MoreVertical className="w-5 h-5" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );

    // Appointments View (avec filtres/recherche)
    const renderAppointments = () => {
        // Filtrage/recherche simplifiée
        const pendingAppointments = appointments.filter(a => a.status === 'pending');
        const confirmedAppointments = appointments.filter(a => a.status === 'confirmed');
        const pastAppointments = appointments.filter(a => a.status === 'completed' || a.status === 'cancelled');

        return (
            <div className="space-y-8">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-800">Gestion des Rendez-vous ({appointments.length})</h2>
                    <button className="bg-indigo-600 text-white px-4 py-2 rounded-xl shadow-lg hover:bg-indigo-700 transition duration-300 flex items-center">
                        <Plus className="w-5 h-5 mr-2" /> Ajouter un RV
                    </button>
                </div>

                <AppointmentSection
                    title="Demandes en Attente"
                    appointments={pendingAppointments}
                    updateStatus={updateAppointmentStatus}
                    icon={<Clock className="w-5 h-5 mr-2 text-yellow-600" />}
                />

                <AppointmentSection
                    title="Rendez-vous Confirmés"
                    appointments={confirmedAppointments}
                    updateStatus={updateAppointmentStatus}
                    icon={<Calendar className="w-5 h-5 mr-2 text-green-600" />}
                />

                <AppointmentSection
                    title="Historique"
                    appointments={pastAppointments}
                    updateStatus={updateAppointmentStatus}
                    icon={<Activity className="w-5 h-5 mr-2 text-gray-600" />}
                />
            </div>
        );
    };

    // Stats View (Simplifié)
    const renderStats = () => (
        <div className="bg-white rounded-2xl shadow-xl p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
                <BarChart className="w-6 h-6 mr-2 text-indigo-600" /> Statistiques de l'activité
            </h2>
            <div className="space-y-4">
                <p className="text-lg text-gray-700">Taux de confirmation: <span className="font-semibold text-green-600">92%</span></p>
                <p className="text-lg text-gray-700">Rendez-vous manqués: <span className="font-semibold text-red-600">{stats.cancelled_total || 0}</span></p>
                <p className="text-lg text-gray-700">Patients récurrents: <span className="font-semibold text-indigo-600">TBD%</span></p>
                <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center text-gray-400 mt-6 border border-dashed border-gray-300">
                    Graphique de tendance des RV (Intégration future d'une librairie de charts)
                </div>
            </div>
        </div>
    );

    // --- Sous-composants réutilisables ---

    // Liste des Rendez-vous (Utilisé dans Dashboard et Appointments)
    const AppointmentList = ({ appointments, limit, updateStatus }) => (
        <div className="space-y-3">
            {(appointments.slice(0, limit || appointments.length)).map(appt => (
                <div key={appt.id} className="bg-gray-50 p-4 rounded-xl flex justify-between items-center transition duration-150 hover:shadow-md hover:bg-white border border-gray-100">
                    <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                            <Clock className="w-6 h-6 text-indigo-500" />
                        </div>
                        <div>
                            <p className="text-base font-semibold text-gray-900">{appt.patient_name}</p>
                            <p className="text-sm text-gray-500">{appt.appointment_time} - {new Date(appt.appointment_date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}</p>
                        </div>
                    </div>
                    <div className="flex items-center space-x-4">
                        <StatusBadge status={appt.status} />
                        {appt.status === 'pending' && (
                            <>
                                <button
                                    onClick={() => updateStatus(appt.id, 'confirmed')}
                                    className="p-1 text-green-600 hover:text-white hover:bg-green-500 rounded-full transition-colors"
                                    title="Confirmer"
                                ><Check className="w-5 h-5" /></button>
                                <button
                                    onClick={() => updateStatus(appt.id, 'cancelled')}
                                    className="p-1 text-red-600 hover:text-white hover:bg-red-500 rounded-full transition-colors"
                                    title="Annuler"
                                ><XCircle className="w-5 h-5" /></button>
                            </>
                        )}
                    </div>
                </div>
            ))}
            {appointments.length === 0 && (
                <p className="text-center text-gray-500 py-4">Aucun rendez-vous trouvé.</p>
            )}
        </div>
    );

    const AppointmentSection = ({ title, appointments, updateStatus, icon }) => (
        <div className="bg-white rounded-2xl shadow-xl p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">{icon}{title} ({appointments.length})</h3>
            <AppointmentList appointments={appointments} updateStatus={updateStatus} />
        </div>
    );

    // Liste de cartes Patient (Utilisé dans Dashboard)
    const PatientCardList = ({ patients, limit }) => (
        <div className="space-y-3">
            {patients.slice(0, limit || patients.length).map(patient => (
                <div key={patient.id} className="bg-gray-50 p-4 rounded-xl flex items-center space-x-4 transition duration-150 hover:bg-white shadow-sm">
                    <div className="w-10 h-10 rounded-full bg-indigo-200 flex items-center justify-center text-indigo-700 font-bold text-lg flex-shrink-0">
                        {patient.full_name.charAt(0)}
                    </div>
                    <div>
                        <p className="text-base font-medium text-gray-900">{patient.full_name}</p>
                        <p className="text-sm text-gray-500 flex items-center"><Phone className="w-3 h-3 mr-1" />{patient.phone}</p>
                    </div>
                </div>
            ))}
             {patients.length === 0 && (
                <p className="text-center text-gray-500 py-4">Aucun patient trouvé.</p>
            )}
        </div>
    );


    // Sidebar (Menu de Navigation)
    const Sidebar = () => {
        const MenuItem = ({ tab, icon: Icon, label }) => (
            <button
                onClick={() => {
                    setActiveTab(tab);
                    if (window.innerWidth < 768) setSidebarOpen(false); // Fermer sur mobile
                }}
                className={`flex items-center w-full p-3 rounded-xl transition-all duration-200
                    ${activeTab === tab
                        ? 'bg-indigo-600 text-white shadow-lg'
                        : 'text-indigo-200 hover:bg-indigo-700/50 hover:text-white'
                    }`}
            >
                <Icon className="w-5 h-5 mr-3" />
                <span className="font-medium">{label}</span>
            </button>
        );

        return (
            <div className={`fixed top-0 left-0 h-full z-40 bg-gray-900 transform transition-transform duration-300
                            ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
                            md:relative md:translate-x-0 md:flex-shrink-0 md:w-64 p-4 space-y-6`}>

                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-2xl font-extrabold text-white flex items-center">
                        {/* Sparkles est maintenant importé */}
                        <Sparkles className="w-6 h-6 text-yellow-300 mr-2 animate-pulse" />
                        AI Réceptionniste
                    </h1>
                    <button onClick={() => setSidebarOpen(false)} className="md:hidden text-indigo-200 hover:text-white p-1">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <nav className="space-y-2">
                    <MenuItem tab="dashboard" icon={TrendingUp} label="Dashboard" />
                    <MenuItem tab="appointments" icon={Calendar} label="Rendez-vous" />
                    <MenuItem tab="patients" icon={Users} label="Patients" />
                    <MenuItem tab="stats" icon={BarChart} label="Statistiques" />
                </nav>

                <div className="pt-6 border-t border-indigo-700 space-y-2">
                    <MenuItem tab="settings" icon={Settings} label="Paramètres" />
                    <button
                        onClick={() => {
                            // Simuler la déconnexion
                            localStorage.removeItem('doctor_token');
                            setToken(null);
                        }}
                        className="flex items-center w-full p-3 rounded-xl text-red-300 hover:bg-red-700/50 transition-colors"
                    >
                        <LogOut className="w-5 h-5 mr-3" />
                        <span className="font-medium">Déconnexion</span>
                    </button>
                </div>
            </div>
        );
    };

    // Header (Barre supérieure)
    const Header = () => (
        <header className="bg-white shadow-lg p-4 md:p-6 flex justify-between items-center sticky top-0 z-30 border-b border-gray-100">
            <div className="flex items-center">
                <button onClick={() => setSidebarOpen(true)} className="md:hidden p-2 mr-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                    <Menu className="w-6 h-6" />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">
                        {activeTab === 'dashboard' && 'Dashboard'}
                        {activeTab === 'appointments' && 'Rendez-vous'}
                        {activeTab === 'patients' && 'Patients'}
                        {activeTab === 'stats' && 'Statistiques'}
                        {activeTab === 'settings' && 'Paramètres'}
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">
                        {new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                </div>
            </div>

            <div className="flex items-center space-x-4">
                <button className="relative p-2 hover:bg-gray-100 rounded-lg transition-colors">
                    <Bell className="w-6 h-6 text-gray-600" />
                    <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
                </button>
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg">
                    D
                </div>
            </div>
        </header>
    );

    // Render principal
    return (
        <div className="min-h-screen flex bg-gray-50">
            <Sidebar />

            <div className={`flex-1 flex flex-col transition-all duration-300 ${sidebarOpen ? 'md:ml-0' : 'md:ml-0'}`}>
                <Header />

                <main className="p-4 md:p-8 flex-1">
                    {loading && (
                        <div className="flex justify-center items-center h-full py-20">
                            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mr-2" />
                            <p className="text-indigo-600 font-medium">Chargement des données...</p>
                        </div>
                    )}

                    {error && (
                        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-xl relative mb-4" role="alert">
                            <strong className="font-bold">Erreur de connexion :</strong>
                            <span className="block sm:inline ml-2">{error}</span>
                        </div>
                    )}

                    {!loading && !error && (
                        <>
                            {activeTab === 'dashboard' && renderDashboard()}
                            {activeTab === 'appointments' && renderAppointments()}
                            {activeTab === 'patients' && renderPatients()}
                            {activeTab === 'stats' && renderStats()}
                            {activeTab === 'settings' && (
                                <div className="text-center py-20 bg-white rounded-2xl shadow-xl">
                                    <Settings className="w-20 h-20 text-gray-300 mx-auto mb-4" />
                                    <h3 className="text-xl font-semibold text-gray-700">Paramètres</h3>
                                    <p className="text-gray-500 mt-2">Gestion des disponibilités et du profil.</p>
                                </div>
                            )}
                        </>
                    )}
                </main>

                <footer className="p-4 text-center text-sm text-gray-500 border-t bg-white">
                    AI Réceptionniste V1.0 - Développé avec amour.
                </footer>
            </div>

            {/* Overlay for mobile sidebar */}
            {sidebarOpen && window.innerWidth < 768 && (
                <div
                    className="fixed inset-0 bg-gray-900/50 z-30"
                    onClick={() => setSidebarOpen(false)}
                />
            )}
        </div>
    );
};

export default DoctorDashboard;
