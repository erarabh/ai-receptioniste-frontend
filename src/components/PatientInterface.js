import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Send, Bot, User, Calendar, Clock, Phone, Mail, Sparkles, CheckCircle, ArrowLeft, Menu, Loader2 } from 'lucide-react';

// Simulation de l'URL de l'API (à remplacer par l'URL de Render)
const API_URL = 'http://localhost:3000/api/ai-chat';
const API_APPOINTMENT_URL = 'http://localhost:3000/api/appointments';

// État initial de l'IA (le modèle HuggingFace utilisé dans le backend répondra en Français)
const initialMessage = {
    id: 1,
    sender: 'ai',
    text: "Bonjour! Je suis votre assistant IA de réception médicale. Comment puis-je vous aider aujourd'hui ? (Ex: Je veux prendre un rendez-vous)",
    timestamp: new Date()
};

const PatientInterface = () => {
    const [messages, setMessages] = useState([initialMessage]);
    const [inputText, setInputText] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const [conversationState, setConversationState] = useState('greeting'); // 'greeting', 'collecting', 'confirming'
    const [appointmentData, setAppointmentData] = useState({
        patientName: "", phone: "", email: "", date: "", time: "", reason: "", notes: ""
    });
    const [showConfirmation, setShowConfirmation] = useState(false);
    const messagesEndRef = useRef(null);
    const [lastAiMessage, setLastAiMessage] = useState(initialMessage.text);

    // Fait défiler jusqu'au bas du chat
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Fonction de conversion et de validation (pour simuler la logique IA)
    const extractAppointmentDetails = useCallback((text) => {
        // Logique simplifiée qui serait faite par l'IA dans le backend
        const data = { ...appointmentData };
        let nextState = conversationState;
        let aiResponse = "";
        let isComplete = true;

        if (conversationState === 'greeting') {
            data.patientName = text;
            aiResponse = `Merci ${data.patientName}! Quel est votre numéro de téléphone pour vous recontacter ?`;
            nextState = 'getName';
            isComplete = false;
        } else if (conversationState === 'getName') {
            data.phone = text.match(/(\d{10})/)?.[0] || text;
            aiResponse = `Parfait, quel est le motif de votre consultation ? (Ex: examen de routine)`;
            nextState = 'getPhone';
            isComplete = false;
        } else if (conversationState === 'getPhone') {
            data.reason = text;
            aiResponse = `Quelle est votre adresse email pour la confirmation ?`;
            nextState = 'getReason';
            isComplete = false;
        } else if (conversationState === 'getReason') {
            data.email = text.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/)?.[0] || text;
            aiResponse = `Dernière étape: Quel jour et à quelle heure souhaitez-vous un rendez-vous ? (Ex: 15 novembre à 10h)`;
            nextState = 'getEmail';
            isComplete = false;
        } else if (conversationState === 'getEmail') {
            const dateMatch = text.match(/(\d{1,2}\s+(?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\s+\d{4})|(\d{1,2}\/\d{1,2}(\/\d{2,4})?)/i)?.[0];
            const timeMatch = text.match(/(\d{1,2}h\d{0,2})|(\d{1,2}:\d{2})/i)?.[0];
            data.date = dateMatch || data.date;
            data.time = timeMatch || data.time;

            if (dateMatch && timeMatch) {
                aiResponse = `Récapitulatif:\n- Nom: ${data.patientName}\n- Téléphone: ${data.phone}\n- Motif: ${data.reason}\n- Date/Heure: ${data.date} à ${data.time}\n\nEst-ce exact ? (Oui/Non)`;
                nextState = 'confirming';
                isComplete = false;
            } else {
                 aiResponse = `Je n'ai pas compris la date et l'heure. Pouvez-vous les indiquer clairement ? (Ex: 15 novembre à 10h30)`;
                 isComplete = false;
            }
        } else if (conversationState === 'confirming') {
            if (text.toLowerCase().includes('oui') || text.toLowerCase().includes('confirmer')) {
                // Si l'IA confirme, on passe à la soumission
                isComplete = true;
            } else {
                aiResponse = "Je m'excuse. Recommençons la saisie des informations. Quel est votre nom complet ?";
                nextState = 'greeting';
                isComplete = false;
            }
        }

        setAppointmentData(data);
        setConversationState(nextState);
        setLastAiMessage(aiResponse);

        return { data, aiResponse, isComplete, nextState };
    }, [appointmentData, conversationState]);

    // Envoi du message au backend
    const sendMessageToAI = useCallback(async (userMessage) => {
        setIsTyping(true);

        try {
            // Étape 1: Traitement IA (local/simulation pour déterminer l'étape de la conversation)
            const { data, aiResponse, isComplete, nextState } = extractAppointmentDetails(userMessage);

            // Étape 2: Soumission finale du rendez-vous
            if (isComplete) {
                // Envoi des données complètes à l'API pour enregistrement dans PostgreSQL
                const submissionResponse = await fetch(API_APPOINTMENT_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data),
                });

                if (!submissionResponse.ok) throw new Error("Erreur lors de la soumission du rendez-vous.");

                // Si succès, afficher la confirmation
                setConversationState('completed');
                setShowConfirmation(true);
                setAppointmentData(data); // Mettre à jour l'état final

            } else {
                // Étape 3: Réponse IA générée localement ou via HuggingFace (pour la prochaine question)
                // Dans le cas réel, on appellerait le endpoint /api/ai-chat qui utiliserait HuggingFace
                // Simplification : on utilise aiResponse générée par extractAppointmentDetails

                setMessages(prev => [
                    ...prev,
                    { id: Date.now() + 1, sender: 'ai', text: aiResponse, timestamp: new Date() }
                ]);
            }

        } catch (error) {
            console.error("Erreur API/soumission:", error);
            setMessages(prev => [
                ...prev,
                { id: Date.now() + 1, sender: 'ai', text: "Désolé, une erreur est survenue lors du traitement. Veuillez réessayer plus tard ou appeler le cabinet.", timestamp: new Date() }
            ]);
        } finally {
            setIsTyping(false);
        }
    }, [extractAppointmentDetails]);

    // Gestion de l'envoi
    const handleSend = (e) => {
        e.preventDefault();
        const trimmedText = inputText.trim();
        if (!trimmedText || isTyping || conversationState === 'completed') return;

        // Ajouter le message utilisateur
        setMessages(prev => [
            ...prev,
            { id: Date.now(), sender: 'user', text: trimmedText, timestamp: new Date() }
        ]);

        // Envoyer le message au moteur IA
        sendMessageToAI(trimmedText);

        setInputText("");
    };

    // Composant de Bulle de Message
    const ChatBubble = ({ message }) => {
        const isAI = message.sender === 'ai';
        const bubbleClass = isAI
            ? 'bg-indigo-100 text-gray-800 rounded-br-2xl rounded-tr-2xl rounded-bl-2xl self-start'
            : 'bg-indigo-600 text-white rounded-tl-2xl rounded-tr-2xl rounded-bl-2xl self-end';

        return (
            <div className={`max-w-[85%] mb-4 flex ${isAI ? 'justify-start' : 'justify-end'}`}>
                <div className={`p-4 shadow-md ${bubbleClass} transition duration-300`}>
                    <div className="flex items-center mb-1">
                        {isAI ? <Bot className="w-4 h-4 mr-2 text-indigo-500" /> : <User className="w-4 h-4 mr-2" />}
                        <span className="font-semibold text-sm">{isAI ? 'Réceptionniste IA' : 'Moi'}</span>
                    </div>
                    <p className="text-base whitespace-pre-wrap">{message.text}</p>
                    <p className={`text-xs mt-1 ${isAI ? 'text-gray-500' : 'text-indigo-200'} text-right`}>
                        {message.timestamp.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                </div>
            </div>
        );
    };

    // Écran de Confirmation
    if (showConfirmation) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-8 animate-fadeln">
                    <div className="text-center mb-8">
                        <div className="w-20 h-20 bg-gradient-to-br from-green-400 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                            <CheckCircle className="w-12 h-12 text-white" />
                        </div>
                        <h2 className="text-3xl font-bold text-gray-900 mb-2">Rendez-vous confirmé !</h2>
                        <p className="text-gray-600">Votre demande a été enregistrée. Le médecin vous contactera pour confirmation finale.</p>
                    </div>

                    <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-6 space-y-4 shadow-inner">
                        <DetailItem icon={User} label="Patient" value={appointmentData.patientName} />
                        <DetailItem icon={Phone} label="Contact" value={appointmentData.phone} />
                        <DetailItem icon={Mail} label="Email" value={appointmentData.email} />
                        <DetailItem icon={Calendar} label="Date demandée" value={appointmentData.date} />
                        <DetailItem icon={Clock} label="Heure demandée" value={appointmentData.time} />
                        <DetailItem icon={Sparkles} label="Motif" value={appointmentData.reason} />
                    </div>

                    <div className="mt-8 text-center">
                        <button
                            onClick={() => window.location.reload()}
                            className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-semibold shadow-lg hover:bg-indigo-700 transition duration-300"
                        >
                            Démarrer une nouvelle conversation
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Composant pour les détails de confirmation
    const DetailItem = ({ icon: Icon, label, value }) => (
        <div className="flex items-start space-x-3">
            <Icon className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-1" />
            <div>
                <p className="text-sm font-medium text-indigo-800">{label}</p>
                <p className="text-base text-gray-700 font-medium">{value}</p>
            </div>
        </div>
    );


    // Interface de Chat
    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full h-[90vh] flex flex-col overflow-hidden">
                {/* Header du Chat */}
                <div className="bg-indigo-600 text-white p-5 flex justify-between items-center shadow-lg">
                    <div className="flex items-center">
                        <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center mr-3 animate-pulse">
                            <Bot className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold">Réceptionniste IA</h2>
                            <p className="text-sm text-indigo-200">{isTyping ? 'Tape...' : 'En ligne'}</p>
                        </div>
                    </div>
                </div>

                {/* Zone de Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messages.map((msg) => (
                        <ChatBubble key={msg.id} message={msg} />
                    ))}
                    {isTyping && (
                         <div className="max-w-[85%] mb-4 flex justify-start">
                             <div className="bg-gray-200 text-gray-800 rounded-br-2xl rounded-tr-2xl rounded-bl-2xl self-start p-4 shadow-md transition duration-300">
                                 <p className="text-base flex items-center">
                                     <Loader2 className="w-4 h-4 mr-2 animate-spin text-indigo-500" />
                                     L'IA rédige une réponse...
                                 </p>
                             </div>
                         </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Champ de Saisie */}
                <form onSubmit={handleSend} className="p-4 border-t border-gray-100 bg-white">
                    <div className="flex items-center rounded-xl border border-indigo-300 shadow-md overflow-hidden">
                        <input
                            type="text"
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            placeholder="Écrivez votre message ici..."
                            className="flex-1 p-3 text-gray-700 focus:outline-none placeholder-gray-400"
                            disabled={isTyping || conversationState === 'completed'}
                        />
                        <button
                            type="submit"
                            className={`p-3 transition duration-300 ${inputText.trim() && !isTyping && conversationState !== 'completed'
                                ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                }`}
                            disabled={!inputText.trim() || isTyping || conversationState === 'completed'}
                        >
                            <Send className="w-6 h-6" />
                        </button>
                    </div>
                    {conversationState === 'completed' && (
                        <p className="text-center text-sm text-green-600 mt-2 font-medium">Rendez-vous soumis !</p>
                    )}
                </form>
            </div>
        </div>
    );
};

export default PatientInterface;
