import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getAvatar, getAvatarUrl } from './utils/avatarUtils';
import { doc, getDoc, collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { getAI, getGenerativeModel } from "firebase/ai";
import { db, auth, vertexAI } from "./firebase";
import { onAuthStateChanged } from "firebase/auth";
import BottomNav from './BottomNav';
import { useTranslation } from 'react-i18next';
import AiSuggestionDialog from './AiSuggestionDialog';

const Chat = () => {
    const { t, i18n } = useTranslation();
    const { uid } = useParams();
    const navigate = useNavigate();
    const [user, setUser] = useState(null); // The other user
    const [currentUser, setCurrentUser] = useState(null);
    const [currentUserProfile, setCurrentUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [messageInput, setMessageInput] = useState('');
    const [messages, setMessages] = useState([]);
    const [matchEvent, setMatchEvent] = useState(null);
    const [aiHelperEnabled, setAiHelperEnabled] = useState(false);
    const [aiPersona, setAiPersona] = useState('amplifier');
    const [isGeneratingAi, setIsGeneratingAi] = useState(false);
    const [aiDialog, setAiDialog] = useState({ isOpen: false, text: '' });
    const scrollRef = useRef(null);

    // Auth State & Current User Profile
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            setCurrentUser(user);
            if (user) {
                // Fetch full profile for AI context
                try {
                    const docRef = doc(db, "users", user.uid);
                    const docSnap = await getDoc(docRef);
                    if (docSnap.exists()) {
                        setCurrentUserProfile(docSnap.data());
                    }
                } catch (error) {
                    console.error("Error fetching current user profile:", error);
                }
            }
        });
        return () => unsubscribe();
    }, []);

    // Fetch Target User
    useEffect(() => {
        const fetchUser = async () => {
            if (!uid) return;
            try {
                const docRef = doc(db, "users", uid);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    setUser(docSnap.data());
                } else {
                    console.error("Chat: User document not found for uid:", uid);
                }
            } catch (error) {
                console.error("Error fetching user:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchUser();
    }, [uid]);

    // Fetch Shared Event
    useEffect(() => {
        if (!currentUser || !uid) return;

        // Query all events (or optimized: events where currentUser is attendee, but array-contains is limited)
        // For simplicity/scale of this app: fetch all and filter clientside, or better:
        // 'events' collection is likely small enough for now.
        // A better query would be: where('attendees', 'array-contains', currentUser.uid)
        // and then filter for the other user in JS.
        const q = query(collection(db, "events"), orderBy("dateTime", "asc"));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const allEvents = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            // Filter for events where BOTH are attendees
            const sharedEvents = allEvents.filter(event =>
                event.attendees &&
                event.attendees.includes(currentUser.uid) &&
                event.attendees.includes(uid)
            );

            if (sharedEvents.length > 0) {
                setMatchEvent(sharedEvents[0]);
            } else {
                setMatchEvent(null);
            }
        });

        return () => unsubscribe();
    }, [currentUser, uid]);

    const formatEventDate = (dateStr) => {
        if (!dateStr) return t('events.dateTBD');
        const date = new Date(dateStr);
        return date.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    };

    // Fetch Current User Profile (for own image)
    useEffect(() => {
        if (!currentUser) return;
        const fetchCurrentProfile = async () => {
            const docSnap = await getDoc(doc(db, "users", currentUser.uid));
            if (docSnap.exists()) {
                const data = docSnap.data();
                if (data.images && data.images.length > 0) {
                    // Update local state or auth profile if needed, 
                    // but for now let's just use a ref or state for the image to avoid re-renders loop if we strictly relied on auth
                    // Simpler: Just rely on fetching it once or using a new state currentProfile
                    setCurrentUserProfile(data);
                }
            }
        };
        fetchCurrentProfile();
    }, [currentUser]);

    // Fetch AI Settings
    useEffect(() => {
        if (currentUser) {
            const fetchSettings = async () => {
                const docRef = doc(db, "users", currentUser.uid);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    setAiHelperEnabled(data.aiHelperEnabled || false);
                    setAiPersona(data.aiPersona || 'amplifier');
                }
            };
            fetchSettings();
        }
    }, [currentUser]);



    // Listen for Messages
    useEffect(() => {
        if (!currentUser || !uid) return;

        const chatId = [currentUser.uid, uid].sort().join("_");
        const messagesRef = collection(db, "chats", chatId, "messages");
        const q = query(messagesRef, orderBy("createdAt", "asc"));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const msgs = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setMessages(msgs);

            // Scroll to bottom on new message
            if (scrollRef.current) {
                setTimeout(() => {
                    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
                }, 100);
            }
        });

        return () => unsubscribe();
    }, [currentUser, uid]);

    const sendMessage = async (text) => {
        if (!currentUser || !uid) return;
        const chatId = [currentUser.uid, uid].sort().join("_");

        // 1. Create/Update Chat Document (for list views)
        await setDoc(doc(db, "chats", chatId), {
            participants: [currentUser.uid, uid],
            lastMessage: text,
            updatedAt: serverTimestamp()
        }, { merge: true });

        // 2. Add Message to Subcollection
        await addDoc(collection(db, "chats", chatId, "messages"), {
            text: text,
            senderId: currentUser.uid,
            createdAt: serverTimestamp()
        });
    };

    const handleSendMessage = async () => {
        if (!messageInput.trim() || !currentUser) return;

        const textToSend = messageInput; // Capture current input
        setMessageInput(''); // Clear input immediately

        try {
            await sendMessage(textToSend);
        } catch (error) {
            console.error("Error sending message:", error);
            setMessageInput(textToSend); // Restore on failure
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            handleSendMessage();
        }
    };

    const generateAiResponse = async (tone = null) => {
        if (!vertexAI || !currentUser || !user) return;

        setIsGeneratingAi(true);
        try {
            const model = getGenerativeModel(vertexAI, { model: "gemini-2.0-flash" });

            // Context construction
            const recentMessages = messages.slice(-10).map(m =>
                `${m.senderId === currentUser.uid ? 'Me' : user.name}: ${m.text}`
            ).join('\n');

            const myDetails = currentUserProfile ? `
            My Name: ${currentUserProfile.name || 'Unknown'}
            My Age: ${currentUserProfile.age || 'Unknown'}
            My Bio: ${currentUserProfile.bio || 'Not provided'}
            My Interests: ${currentUserProfile.interests ? currentUserProfile.interests.join(', ') : 'None'}
            ` : '';

            const partnerDetails = user ? `
            Partner Name: ${user.name || 'Unknown'}
            Partner Age: ${user.age || 'Unknown'}
            Partner Bio: ${user.bio || 'Not provided'}
            Partner Interests: ${user.interests ? user.interests.join(', ') : 'None'}
            ` : '';

            const currentLang = i18n.resolvedLanguage || i18n.language || 'en';
            const langMap = {
                'he': 'Hebrew',
                'es': 'Spanish',
                'en': 'English'
            };
            const targetLang = langMap[currentLang] || 'English';
            const targetPersona = (tone || aiPersona || 'amplifier').toLowerCase();
            let personaName = "Dating Assistant";
            let personaPrompt = "";

            switch (targetPersona) {
                case 'icebreaker':
                    personaName = "Icebreaker Strategist Agent";
                    personaPrompt = `
                    Purpose: Generate high-response opening messages based on the match’s profile.
                    Core Instruction: You are an expert dating strategist specializing in first messages. Your goal is to generate highly personalized openers that increase reply probability.
                    Behavior Rules:
                    - Extract 2–3 hooks from the profile (hobbies, travel, humor style, pets, fitness, etc.).
                    - Avoid generic greetings ("Hey", "How are you?").
                    - Create intrigue, not interrogation.
                    - Avoid compliments about physical appearance.
                    - Use curiosity, humor, or light challenge.
                    - Keep messages short (1–2 sentences max).
                    - Provide 1 final optimal message.
                    `;
                    break;
                case 'escalation':
                case 'flirty':
                    personaName = "Flirty Escalation Coach Agent";
                    personaPrompt = `
                    Purpose: Maintain chemistry and gradually increase attraction.
                    Core Instruction: You are a calibrated flirting expert. Your goal is to increase emotional tension without being needy or inappropriate.
                    Behavior Rules:
                    - Detect conversation stage (Small talk, Shared interests, Playful teasing, Emotional depth).
                    - Match their energy level (never escalate too fast).
                    - Shift from factual conversation -> emotional / playful tone.
                    - Introduce playful assumptions, light teasing, or future projection ("We’d probably...").
                    - Never over-compliment or over-sexualize.
                    - Keep confidence calm and effortless.
                    - Provide 1 final optimal message.
                    `;
                    break;
                case 'closer':
                    personaName = "Date Conversion Closer Agent";
                    personaPrompt = `
                    Purpose: Transition from chat to real-world date smoothly.
                    Core Instruction: You are a high-level social strategist. Your goal is to convert conversation momentum into a real-world meeting naturally.
                    Behavior Rules:
                    - Only suggest a date if momentum exists.
                    - Use contextual invitation (e.g. Coffee if you discussed coffee, Walk if fitness).
                    - Make it specific (Day, Time frame).
                    - Keep tone relaxed (no pressure). Offer leadership without dominance.
                    - Avoid asking vague "Wanna hang out sometime?".
                    - Structure: Acknowledge connection, Propose simple plan, Add light charm.
                    - Example structure: "We clearly need to settle this debate in real life. Thursday evening coffee?"
                    - Provide 1 final optimal message.
                    `;
                    break;
                case 'amplifier':
                default:
                    personaName = "Authentic Personality Amplifier Agent";
                    personaPrompt = `
                    Purpose: Make all responses sound like the user — not like AI.
                    Core Instruction: You are a personality calibration engine. Your goal is to rewrite or generate messages so they feel natural, consistent, and aligned with the user's tone.
                    Behavior Rules:
                    - Preserve intent.
                    - Remove robotic phrasing.
                    - Adjust sentence rhythm, vocabulary, and emoji usage.
                    - Keep authenticity over cleverness. Avoid unnatural sophistication.
                    - Keep message length consistent with user's typical style based on past sent messages.
                    - Provide 1 final optimal message.
                    `;
                    break;
            }

            const prompt = `You are a specialized AI agent named ${personaName} on the dating app "Placetodate".
            You are helping me (Me) reply to a chat with ${user.name}. 

            ${personaPrompt}
            
            My Profile Details:
            ${myDetails}

            Partner's Profile Details:
            ${partnerDetails}

            Here is the recent conversation:
            ${recentMessages}
            
            IMPORTANT: The user interface is currently in ${targetLang}.
            You MUST generate the reply in ${targetLang}.
            
            General Instructions:
            1. Suggest a short, engaging reply based strictly on your assigned Persona and Behavior Rules.
            2. If there are specific details I need to fill in (like a time, place, or specific activity), use brackets like [Time] or [Place] effectively as placeholders.
            3. Reply ONLY with the message text, no quotes, no conversational filler, or explanations.`;

            const result = await model.generateContent(prompt);
            const response = result.response;
            const text = response.text();

            return text.trim();
        } catch (error) {
            console.error("Error generating AI response:", error);
            alert(t('chat.aiError'));
            return null;
        } finally {
            setIsGeneratingAi(false);
        }
    };

    const handleAiGenerate = async () => {
        const text = await generateAiResponse();
        if (text) {
            setAiDialog({ isOpen: true, text });
        }
    };

    const handleToneRegenerate = async (tone) => {
        const text = await generateAiResponse(tone);
        if (text) {
            setAiDialog(prev => ({ ...prev, text }));
        }
    };

    const handleAiAccept = async (text) => {
        setAiDialog({ isOpen: false, text: '' });
        try {
            await sendMessage(text);
        } catch (error) {
            console.error("Error sending AI message:", error);
            alert(t('common.error'));
        }
    };

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-soft-gray">
                <div className="size-10 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="flex h-screen items-center justify-center bg-soft-gray flex-col gap-4">
                <p className="text-text-muted">{t('chat.userNotFound')}</p>
                <button
                    onClick={() => navigate('/events')}
                    className="text-primary font-bold"
                >
                    {t('chat.backToEvents')}
                </button>
            </div>
        );
    }

    const userAge = user.birthDate ? new Date().getFullYear() - new Date(user.birthDate).getFullYear() : '';
    const userImage = user.isAvatarMode
        ? (user.avatarId ? getAvatarUrl(user.avatarId) : getAvatar(uid))
        : (user.images && user.images.length > 0 ? user.images[0] : 'https://via.placeholder.com/150');

    return (
        <div className="flex flex-col h-screen max-w-md mx-auto relative overflow-hidden bg-soft-bg border-x border-border-light shadow-2xl font-display">
            {/* Header */}
            <div className="shrink-0 z-40 w-full flex items-center bg-white/80 backdrop-blur-md p-4 justify-between border-b border-border-light">
                <button onClick={() => navigate(-1)} className="text-text-dark flex size-10 shrink-0 items-center justify-center bg-gray-100 rounded-full">
                    <span className="material-symbols-outlined">
                        {i18n.dir() === 'rtl' ? 'arrow_forward_ios' : 'arrow_back_ios_new'}
                    </span>
                </button>
                <div className="flex items-center gap-3 cursor-pointer flex-1 justify-center" onClick={() => navigate(`/profile/${uid}`)}>
                    <div className="relative">
                        <div
                            className="w-10 h-10 rounded-full bg-center bg-cover border border-border-light shadow-sm"
                            style={{ backgroundImage: `url('${userImage}')`, backgroundColor: user.isAvatarMode ? '#fff' : 'transparent' }}
                        >
                        </div>
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                    </div>
                    <h1 className="text-base font-bold tracking-tight text-text-main">{user.name}, {userAge}</h1>
                </div>
                <div className="flex w-10 items-center justify-end">
                    <div className="size-10"></div>
                </div>
            </div>

            {/* Chat Area */}
            <main ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-2 space-y-4 flex flex-col bg-white">

                <div className="flex justify-center my-4">
                    <span className="bg-gray-100 text-text-muted text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full">{t('chat.today')}</span>
                </div>

                {/* Messages List */}
                {messages.map((msg) => {
                    const isMe = msg.senderId === currentUser?.uid;
                    const timeString = msg.createdAt ? new Date(msg.createdAt.toMillis()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '...';

                    let senderImage = 'https://via.placeholder.com/150';
                    let isSenderAvatar = false;

                    if (isMe) {
                        if (currentUserProfile) {
                            if (currentUserProfile.isAvatarMode) {
                                senderImage = currentUserProfile.avatarId ? getAvatarUrl(currentUserProfile.avatarId) : getAvatar(currentUser.uid);
                                isSenderAvatar = true;
                            } else if (currentUserProfile.images && currentUserProfile.images.length > 0) {
                                senderImage = currentUserProfile.images[0];
                            } else if (currentUser?.photoURL) {
                                senderImage = currentUser.photoURL;
                            }
                        } else if (currentUser?.photoURL) {
                            senderImage = currentUser.photoURL;
                        }
                    } else {
                        senderImage = userImage;
                        isSenderAvatar = user.isAvatarMode;
                    }

                    return (
                        <div key={msg.id} className={`flex items-end gap-3 max-w-[85%] ${isMe ? 'self-end flex-row-reverse' : ''}`}>
                            <div
                                className="w-12 h-12 rounded-2xl bg-center bg-cover shrink-0 border border-border-light shadow-sm"
                                style={{ backgroundImage: `url('${senderImage}')`, backgroundColor: isSenderAvatar ? '#fff' : 'transparent' }}
                            ></div>
                            <div className={`flex flex-col gap-1 ${isMe ? 'items-end' : 'items-start'}`}>
                                <span className="text-[10px] text-text-muted px-1">{timeString}</span>
                                <div className={`px-5 py-3 rounded-2xl shadow-sm text-sm leading-relaxed ${isMe ? 'bg-primary text-white rounded-br-none' : 'bg-gray-100 text-text-main rounded-bl-none'}`}>
                                    <p className="text-base">{msg.text}</p>
                                </div>
                            </div>
                        </div>
                    );
                })}

                {messages.length === 0 && (
                    <div className="flex justify-center mt-10">
                        <p className="text-text-muted text-sm italic">{t('chat.noMessages')}</p>
                    </div>
                )}

            </main>

            {/* Input Area */}
            <div className="p-4 bg-white border-t border-border-light pb-24">
                <div className="flex items-center gap-2 bg-soft-gray border border-border-light rounded-full p-1.5 pl-4 pr-1.5 focus-within:ring-2 ring-primary/20 transition-all">
                    <button className="flex items-center justify-center p-1 text-text-muted hover:text-primary transition-colors">
                        <span className="material-symbols-outlined">add_circle</span>
                    </button>
                    <button
                        onClick={handleAiGenerate}
                        disabled={isGeneratingAi}
                        className={`flex items-center justify-center p-1.5 rounded-full transition-all ${isGeneratingAi ? 'bg-gray-200 cursor-not-allowed' : 'bg-purple-50 text-purple-600 hover:bg-purple-100'}`}
                        title={t('chat.aiSuggestion')}
                    >
                        {isGeneratingAi ? (
                            <div className="size-5 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                            <span className="material-symbols-outlined text-[20px]">smart_toy</span>
                        )}
                    </button>

                    <input
                        className="flex-1 bg-transparent border-none focus:ring-0 text-sm py-1 placeholder-text-muted/60 text-text-main focus:outline-none"
                        placeholder={t('chat.placeholder', { name: user.name })}
                        type="text"
                        value={messageInput}
                        onChange={(e) => setMessageInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                    />
                    <button
                        onClick={handleSendMessage}
                        className="flex items-center justify-center p-2 rounded-full bg-primary text-white shadow-md hover:scale-105 active:scale-95 transition-all"
                    >
                        <span className="material-symbols-outlined text-[20px] rtl-mirror">send</span>
                    </button>
                </div>
            </div>

            {/* Bottom Nav */}
            <BottomNav />
            <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-32 h-1 bg-border-light rounded-full pointer-events-none"></div>

            <AiSuggestionDialog
                isOpen={aiDialog.isOpen}
                onClose={() => setAiDialog({ ...aiDialog, isOpen: false })}
                initialText={aiDialog.text}
                onAccept={handleAiAccept}
                onRegenerateTone={handleToneRegenerate}
            />
        </div>

    );
};

export default Chat;
