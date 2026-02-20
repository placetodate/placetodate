import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAvatar, getAvatarUrl } from './utils/avatarUtils';
import { collection, query, where, onSnapshot, doc, getDoc, orderBy } from "firebase/firestore";
import { db, auth } from "./firebase";
import { onAuthStateChanged } from "firebase/auth";
import BottomNav from './BottomNav';
import { useTranslation } from 'react-i18next';

const ChatList = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [currentUser, setCurrentUser] = useState(null);
    const [chats, setChats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                setCurrentUser(user);
            } else {
                setLoading(false);
                navigate('/login');
            }
        });
        return () => unsubscribe();
    }, [navigate]);

    useEffect(() => {
        if (!currentUser) return;

        const chatsRef = collection(db, "chats");
        // Query chats where currentUser is a participant. 
        // Note: Firestore array-contains is simple. For 'orderBy' to work with 'where', we need an index.
        // We will sort client-side if index is missing or for simplicity.
        const q = query(chatsRef, where("participants", "array-contains", currentUser.uid));

        const unsubscribe = onSnapshot(q, async (snapshot) => {
            const chatsData = await Promise.all(snapshot.docs.map(async (chatDoc) => {
                const data = chatDoc.data();
                const otherUserId = data.participants.find(uid => uid !== currentUser.uid);

                let otherUser = null;
                if (otherUserId) {
                    try {
                        const userSnap = await getDoc(doc(db, "users", otherUserId));
                        if (userSnap.exists()) {
                            otherUser = userSnap.data();
                        }
                    } catch (err) {
                        console.error("Error fetching other user:", err);
                    }
                }

                return {
                    id: chatDoc.id,
                    ...data,
                    otherUserId,
                    otherUser
                };
            }));

            // Sort by updatedAt desc
            chatsData.sort((a, b) => {
                const timeA = a.updatedAt?.toMillis ? a.updatedAt.toMillis() : 0;
                const timeB = b.updatedAt?.toMillis ? b.updatedAt.toMillis() : 0;
                return timeB - timeA;
            });

            setChats(chatsData);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [currentUser]);

    const formatTime = (timestamp) => {
        if (!timestamp) return '';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        const now = new Date();
        const diff = now - date;
        const oneDay = 24 * 60 * 60 * 1000;
        const days = Math.floor(diff / oneDay);

        if (days === 0 && now.getDate() === date.getDate()) {
            return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        } else if (days === 1) {
            return t('chat.yesterday');
        } else if (diff < oneDay * 7) {
            return date.toLocaleDateString([], { weekday: 'short' });
        } else {
            return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
        }
    };

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-white dark:bg-background-dark">
                <div className="size-10 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
            </div>
        );
    }

    const currentUserImage = currentUser?.photoURL || 'https://via.placeholder.com/150';

    // Filter chats based on search query
    const filteredChats = chats.filter(chat =>
        chat.otherUser?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        chat.lastMessage?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="bg-white text-text-main min-h-screen flex flex-col max-w-[430px] mx-auto border-x border-border-light font-display">
            <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-border-light">
                <div className="shrink-0 z-40 w-full flex items-center justify-between p-4">
                    <div className="size-10"></div>
                    <h2 className="text-text-dark text-lg font-bold leading-tight tracking-tight text-center flex-1">{t('chat.messagesTitle')}</h2>
                    <div className="size-10"></div>
                </div>
            </header>

            <main className="flex-1 pb-24 overflow-y-auto">
                <div className="p-4 space-y-3 bg-white border-b border-gray-100">
                    <div className="flex h-12 items-center gap-3 rounded-full bg-gray-50 px-5 py-2 border border-border-light focus-within:ring-2 ring-primary/20 transition-all shadow-sm">
                        <span className="material-symbols-outlined text-text-muted text-[22px]">search</span>
                        <input
                            className="form-input flex w-full min-w-0 flex-1 border-none bg-transparent focus:ring-0 h-full placeholder:text-text-muted/60 text-base font-normal leading-normal"
                            placeholder={t('chat.searchPlaceholder')}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                        <button className="flex h-10 shrink-0 items-center justify-center rounded-full bg-primary text-white px-6 shadow-md active:scale-95 transition-all">
                            <p className="text-sm font-bold">{t('chat.filterAll')}</p>
                        </button>
                        {/* Placeholder filters for visual completeness, functionally static for now */}
                        <button className="flex h-10 shrink-0 items-center justify-center rounded-full bg-white border border-border-light hover:bg-gray-50 px-6 transition-colors shadow-sm">
                            <p className="text-text-main text-sm font-medium">{t('chat.filterYourTurn')}</p>
                        </button>
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto w-full px-4 pb-20 space-y-1">
                    {filteredChats.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-64 text-center gap-4 animate-in fade-in zoom-in duration-300">
                            <div className="size-20 bg-gray-50 rounded-full flex items-center justify-center mb-2">
                                <span className="material-symbols-outlined text-4xl text-gray-300">chat_bubble_outline</span>
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-text-main mb-1">{t('chat.noMessagesTitle') || t('chat.noMessages')}</h3>
                                <p className="text-text-muted text-sm max-w-[200px] mx-auto">{t('chat.noMessagesDesc') || "Start connecting with people around you!"}</p>
                            </div>
                            <button
                                onClick={() => navigate('/events')}
                                className="mt-2 px-6 py-3 bg-primary text-white rounded-full font-bold shadow-lg shadow-primary/30 active:scale-95 transition-transform"
                            >
                                {t('events.title')}
                            </button>
                        </div>
                    ) : (
                        filteredChats.map((chat) => {
                            const otherUserImage = chat.otherUser
                                ? (chat.otherUser.isAvatarMode
                                    ? (chat.otherUser.avatarId ? getAvatarUrl(chat.otherUser.avatarId) : getAvatar(chat.otherUserId))
                                    : (chat.otherUser.images?.[0] || 'https://via.placeholder.com/150'))
                                : 'https://via.placeholder.com/150';
                            const otherUserName = chat.otherUser?.name || 'User';

                            return (
                                <div
                                    key={chat.id}
                                    onClick={() => navigate(`/chat/${chat.otherUserId}`)}
                                    className="flex items-center gap-5 px-5 py-5 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors cursor-pointer border-b border-gray-100 dark:border-white/5 group"
                                >
                                    <div className="relative flex-shrink-0">
                                        <div className="bg-center bg-no-repeat aspect-square bg-cover rounded-full h-16 w-16 shadow-md border-2 border-white dark:border-white/10 group-hover:scale-105 transition-transform duration-300" style={{ backgroundImage: `url("${otherUserImage}")`, backgroundColor: chat.otherUser?.isAvatarMode ? '#fff' : 'transparent' }}></div>
                                        {/* Status indicator logic could go here */}
                                    </div>
                                    <div className="flex flex-col flex-1 min-w-0 gap-1.5">
                                        <div className="flex justify-between items-center">
                                            <p className="text-text-main dark:text-white text-[17px] font-bold tracking-tight">{otherUserName}</p>
                                            <p className="text-text-muted text-[11px] font-semibold uppercase tracking-wide">{formatTime(chat.updatedAt)}</p>
                                        </div>
                                        <div className="flex justify-between items-center gap-2">
                                            <p className={`text-[15px] font-medium line-clamp-1 ${chat.lastMessage ? 'text-text-soft-dark dark:text-white/80' : 'text-text-muted italic'}`}>
                                                {chat.lastMessage || t('chat.startConversation')}
                                            </p>
                                            <span className="material-symbols-outlined text-gray-300 text-sm opacity-0 group-hover:opacity-100 transition-opacity -mr-1">chevron_right</span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </main>

            <BottomNav />
        </div>
    );
};

export default ChatList;
