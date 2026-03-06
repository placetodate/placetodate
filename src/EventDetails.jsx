import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getAvatar, getAvatarUrl } from './utils/avatarUtils';
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove, increment } from "firebase/firestore";
import { db, auth } from "./firebase";
import { onAuthStateChanged } from "firebase/auth";
import BottomNav from './BottomNav';
import ShareModal from './ShareModal';

const EventDetails = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { id } = useParams();
    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);
    const [hasJoined, setHasJoined] = useState(false);
    const [attendeesData, setAttendeesData] = useState([]);
    const [showCopyFeedback, setShowCopyFeedback] = useState(false);
    const [showShareModal, setShowShareModal] = useState(false);
    const [isJoining, setIsJoining] = useState(false);
    const [showAttendeesSheet, setShowAttendeesSheet] = useState(false);
    const [attendeesSearch, setAttendeesSearch] = useState('');

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
        });
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        const fetchEvent = async () => {
            try {
                const docRef = doc(db, "events", id);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    const eventData = { id: docSnap.id, ...docSnap.data() };
                    setEvent(eventData);
                    if (auth.currentUser && eventData.attendees && eventData.attendees.includes(auth.currentUser.uid)) {
                        setHasJoined(true);
                    }
                } else {
                    console.log("No such event!");
                }
            } catch (error) {
                console.error("Error fetching event:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchEvent();
    }, [id]);

    useEffect(() => {
        const fetchAttendees = async () => {
            if (event && event.attendees && event.attendees.length > 0) {
                try {
                    const attendeesPromises = event.attendees.map(uid => getDoc(doc(db, "users", uid)));
                    const attendeesDocs = await Promise.all(attendeesPromises);
                    const attendeesList = attendeesDocs.map(docSnap => {
                        if (docSnap.exists()) {
                            return { uid: docSnap.id, ...docSnap.data() };
                        }
                        return null;
                    }).filter(Boolean);
                    const filteredAttendees = attendeesList.filter(attendee => attendee.uid !== auth.currentUser?.uid);
                    setAttendeesData(filteredAttendees);
                } catch (error) {
                    console.error("Error fetching attendees:", error);
                }
            } else {
                setAttendeesData([]);
            }
        };

        if (event) {
            fetchAttendees();
        }
    }, [event]);

    const formatDate = (dateString, timestamp, isAnytime) => {
        if (isAnytime) return t('events.anytime');
        if (!dateString && !timestamp) return t('events.dateTBD');
        const date = dateString ? new Date(dateString) : (timestamp?.toDate ? timestamp.toDate() : new Date(timestamp));
        return date.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    };

    const handleJoinEvent = async () => {
        console.log("Join Event Clicked");
        if (!user) {
            console.log("No user, redirecting to login");
            navigate('/login');
            return;
        }
        setIsJoining(true);
        try {
            console.log("Updating document...");
            const docRef = doc(db, "events", id);
            await updateDoc(docRef, {
                attendees: arrayUnion(user.uid),
                attendeesCount: increment(1)
            });
            console.log("Joined successfully");
            setHasJoined(true);
        } catch (error) {
            console.error("Error joining event:", error);
            alert("Failed to join event. Please try again.");
        } finally {
            setIsJoining(false);
        }
    };

    const handleLeaveEvent = async () => {
        if (!user) return;
        setIsJoining(true);

        try {
            const docRef = doc(db, "events", id);
            await updateDoc(docRef, {
                attendees: arrayRemove(user.uid),
                attendeesCount: increment(-1)
            });
            setHasJoined(false);
        } catch (error) {
            console.error("Error leaving event:", error);
        } finally {
            setIsJoining(false);
        }
    };

    const handleAddToCalendar = () => {
        if (!event) return;

        const title = event.title || "PlaceToDate Event";
        const description = event.description || "";
        const location = event.location?.name || "";

        // Handle Firestore Timestamp or Date string
        const startDate = event.dateTime?.toDate ? event.dateTime.toDate() : new Date(event.dateTime);
        const endDate = new Date(startDate.getTime() + 2 * 60 * 60 * 1000); // Default 2 hours duration

        const formatDate = (date) => {
            return date.toISOString().replace(/-|:|\.\d\d\d/g, "");
        };

        const icsContent = [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "BEGIN:VEVENT",
            `SUMMARY:${title}`,
            `DESCRIPTION:${description}`,
            `LOCATION:${location}`,
            `DTSTART:${formatDate(startDate)}`,
            `DTEND:${formatDate(endDate)}`,
            "END:VEVENT",
            "END:VCALENDAR"
        ].join("\n");

        const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
        const link = document.createElement("a");
        link.href = window.URL.createObjectURL(blob);
        link.setAttribute("download", `${title.replace(/\s+/g, "_")}.ics`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleOpenMaps = () => {
        if (!event?.location?.name) return;
        const query = encodeURIComponent(event.location.name);
        window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
    };

    const handleShare = () => {
        setShowShareModal(true);
    };

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-background-light">
                <div className="size-10 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
            </div>
        );
    }

    if (!event) {
        return (
            <div className="flex h-screen items-center justify-center bg-background-light flex-col gap-4">
                <p className="text-text-muted">Event not found.</p>
                <button onClick={() => navigate('/events')} className="text-primary font-bold">Back to Events</button>
            </div>
        );
    }

    return (
        <div className="font-display bg-background-light dark:bg-background-dark flex justify-center text-text-dark dark:text-white h-[100dvh] overflow-hidden overscroll-none transition-colors duration-300">
            <div className="relative flex w-full flex-col max-w-[430px] h-full overflow-hidden shadow-xl bg-background-light dark:bg-background-dark transition-colors duration-300">
                {/* Header - Sticky */}
                <div className="shrink-0 z-40 w-full flex items-center bg-white/80 dark:bg-background-dark/80 backdrop-blur-md p-4 justify-between border-b border-border-light dark:border-white/10 transition-colors duration-300">
                    <button onClick={() => navigate(-1)} className="text-text-dark dark:text-white flex size-10 shrink-0 items-center justify-center bg-gray-100 dark:bg-white/10 rounded-full hover:bg-gray-200 dark:hover:bg-white/20 transition-colors">
                        <span className="material-symbols-outlined rtl-mirror">arrow_back_ios_new</span>
                    </button>
                    <h2 className="text-text-dark dark:text-white text-lg font-bold leading-tight tracking-tight flex-1 text-center">{t('events.detailsTitle')}</h2>
                    <div className="flex w-10 items-center justify-end">
                        <button onClick={handleShare} className="flex size-10 items-center justify-center rounded-full bg-gray-100 dark:bg-white/10 text-text-dark dark:text-white hover:bg-gray-200 dark:hover:bg-white/20 transition-colors relative">
                            <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>share</span>
                        </button>
                    </div>
                </div>

                {/* Main Content - Scrollable */}
                <div className="flex-1 overflow-y-auto w-full pb-32">
                    <div className="relative w-full aspect-[4/5] overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-t from-background-light via-transparent to-transparent z-10"></div>
                        <div
                            className="w-full h-full bg-center bg-no-repeat bg-cover"
                            style={{
                                backgroundImage: `url('${event.imageUrl}')`,
                                backgroundPosition: event.imagePosition ? `${event.imagePosition.x}% ${event.imagePosition.y}%` : 'center'
                            }}
                        >
                        </div>
                        <div className="absolute bottom-12 left-4 z-10">
                            <span className="px-3 py-1 bg-primary text-xs font-bold uppercase tracking-widest rounded-full text-white shadow-sm">{t('events.trending')}</span>
                        </div>
                    </div>

                    <div className="relative -mt-10 z-10 bg-background-light dark:bg-background-dark rounded-t-[2.5rem] px-4 pt-8 pb-8 transition-colors duration-300">
                        <h1 className="text-text-dark dark:text-white tracking-tight text-4xl font-extrabold leading-tight pb-6">{event.title}</h1>
                        <div className="space-y-3">
                            <button
                                onClick={handleAddToCalendar}
                                disabled={event.isAnytime}
                                className={`w-full text-left focus:outline-none focus:ring-2 focus:ring-primary/20 rounded-2xl ${event.isAnytime ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                                <div className="flex items-center gap-4 bg-white dark:bg-white/5 px-4 min-h-[72px] py-2 rounded-2xl border border-border-light dark:border-white/10 shadow-sm active:scale-[0.98] transition-all hover:border-primary/30">
                                    <div className="text-primary flex items-center justify-center rounded-xl bg-accent-pink dark:bg-primary/20 shrink-0 size-12">
                                        <span className="material-symbols-outlined">calendar_today</span>
                                    </div>
                                    <div className="flex flex-col justify-center">
                                        <p className="text-text-dark dark:text-white text-base font-bold leading-normal">{formatDate(event.dateTime, event.createdAt, event.isAnytime)}</p>
                                        {!event.isAnytime && (
                                            <p className="text-primary text-sm font-bold leading-normal flex items-center gap-1">
                                                {t('events.addToCalendar')}
                                                <span className="material-symbols-outlined text-sm">open_in_new</span>
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </button>

                            <button
                                onClick={handleOpenMaps}
                                className="w-full text-left focus:outline-none focus:ring-2 focus:ring-sky-500/20 rounded-2xl"
                            >
                                <div className="flex items-center gap-4 bg-white dark:bg-white/5 px-4 min-h-[72px] py-2 rounded-2xl border border-border-light dark:border-white/10 shadow-sm active:scale-[0.98] transition-all hover:border-sky-200">
                                    <div className="text-secondary-dark text-sky-500 flex items-center justify-center rounded-xl bg-sky-50 dark:bg-sky-500/20 shrink-0 size-12">
                                        <span className="material-symbols-outlined">location_on</span>
                                    </div>
                                    <div className="flex flex-col justify-center">
                                        <p className="text-text-dark dark:text-white text-base font-bold leading-normal max-w-[200px] truncate">{event.location?.name || t('events.locationTBD')}</p>
                                        <p className="text-sky-500 text-sm font-bold leading-normal flex items-center gap-1">
                                            {t('events.openInMaps')}
                                            <span className="material-symbols-outlined text-sm">open_in_new</span>
                                        </p>
                                    </div>
                                </div>
                            </button>
                        </div>
                        <div className="py-8">
                            <h3 className="text-text-dark dark:text-white text-xl font-bold mb-3">{t('events.aboutEvent')}</h3>
                            <p className="text-text-muted dark:text-white/70 leading-relaxed">
                                {event.description || t('events.noDescription')}
                            </p>
                        </div>

                        {hasJoined ? (
                            <div className="py-2">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-text-dark dark:text-white text-xl font-bold">{t('events.whosJoining')}</h3>
                                    {attendeesData.length > 0 && (
                                        <button onClick={() => setShowAttendeesSheet(true)} className="text-primary text-sm font-bold">
                                            {t('events.seeAll')}
                                        </button>
                                    )}
                                </div>
                                {/* Attendee cards: first 3 large + "+" card */}
                                <div className="flex gap-3 overflow-x-auto touch-pan-x overscroll-x-contain no-scrollbar -mx-4 px-4 pb-4">
                                    {attendeesData.slice(0, 3).map((attendee) => {
                                        const age = attendee.birthDate ? new Date().getFullYear() - new Date(attendee.birthDate).getFullYear() : null;
                                        const imgUrl = attendee.isAvatarMode
                                            ? (attendee.avatarId ? getAvatarUrl(attendee.avatarId) : getAvatar(attendee.uid))
                                            : (attendee.images?.find(img => img) || 'https://via.placeholder.com/150');
                                        return (
                                            <div
                                                key={attendee.uid}
                                                onClick={() => navigate(`/profile/${attendee.uid}`)}
                                                className="flex-none w-40 cursor-pointer active:scale-95 transition-transform"
                                            >
                                                <div className="relative w-full aspect-[3/4] rounded-2xl overflow-hidden border border-border-light dark:border-white/10 shadow-sm bg-white dark:bg-white/5">
                                                    <img className="w-full h-full object-cover" src={imgUrl} alt={attendee.name || 'User'} />
                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                                                    <div className="absolute bottom-3 left-3">
                                                        <p className="text-white font-bold text-sm">{attendee.name}{age ? `, ${age}` : ''}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {/* "+" card to open full list */}
                                    {attendeesData.length > 3 && (
                                        <div
                                            onClick={() => setShowAttendeesSheet(true)}
                                            className="flex-none w-40 cursor-pointer active:scale-95 transition-transform"
                                        >
                                            <div className="relative w-full aspect-[3/4] rounded-2xl overflow-hidden border border-border-light dark:border-white/10 shadow-sm bg-accent-pastel dark:bg-white/5 flex flex-col items-center justify-center gap-2">
                                                <div className="size-12 rounded-full bg-primary flex items-center justify-center shadow-md">
                                                    <span className="material-symbols-outlined text-white text-2xl">add</span>
                                                </div>
                                                <p className="text-primary dark:text-white font-bold text-sm text-center px-2">
                                                    {t('events.seeAll')} <span dir="ltr">+{attendeesData.length - 3}</span>
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="py-8 text-center bg-white dark:bg-white/5 rounded-2xl border border-border-light dark:border-white/10 mb-4 transition-colors">
                                <span className="material-symbols-outlined text-4xl text-primary mb-2">lock</span>
                                <p className="text-text-dark dark:text-white font-bold">{t('events.lockedGuestList')}</p>
                                <p className="text-text-muted dark:text-white/60 text-sm px-8">{t('events.guestListUnlock')}</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer Join Button - Sticky */}
                {/* Footer Join/Leave Button - Sticky */}
                <div className="shrink-0 w-full pt-4 pb-4 px-6 bg-background-light dark:bg-background-dark border-t border-border-light dark:border-white/10 relative z-[60] mb-20 transition-colors duration-300">
                    {hasJoined ? (
                        <button
                            onClick={handleLeaveEvent}
                            disabled={isJoining}
                            className={`w-full h-14 bg-red-50 dark:bg-red-500/10 text-red-500 border-2 border-red-100 dark:border-red-500/20 hover:bg-red-100 dark:hover:bg-red-500/20 text-lg font-extrabold rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 ${isJoining ? 'opacity-70 cursor-not-allowed' : ''}`}
                        >
                            {isJoining ? (
                                <div className="size-6 border-2 border-red-500 border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                                <>
                                    <span className="material-symbols-outlined">cancel</span>
                                    {t('events.leaveEvent')}
                                </>
                            )}
                        </button>
                    ) : (
                        <button
                            onClick={handleJoinEvent}
                            disabled={isJoining}
                            className={`w-full h-14 bg-primary hover:bg-primary/90 text-white text-lg font-extrabold rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 ${isJoining ? 'opacity-70 cursor-not-allowed' : ''}`}
                        >
                            {isJoining ? (
                                <div className="size-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                                <>
                                    <span className="material-symbols-outlined">confirmation_number</span>
                                    {t('events.joinEvent')}
                                </>
                            )}
                        </button>
                    )}
                </div>

                {/* Bottom Nav - Sticky */}
                <BottomNav />

                <ShareModal
                    isOpen={showShareModal}
                    onClose={() => setShowShareModal(false)}
                    eventLink={window.location.href}
                    eventName={event.title}
                />

                {/* Attendees Bottom Sheet */}
                {showAttendeesSheet && (
                    <div className="absolute inset-0 z-[70] flex flex-col justify-end">
                        {/* Backdrop */}
                        <div
                            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                            onClick={() => { setShowAttendeesSheet(false); setAttendeesSearch(''); }}
                        />
                        {/* Sheet */}
                        <div className="relative bg-white dark:bg-background-dark rounded-t-3xl shadow-2xl flex flex-col max-h-[80vh] z-10">
                            {/* Drag handle */}
                            <div className="flex justify-center pt-3 pb-1">
                                <div className="w-10 h-1 rounded-full bg-gray-300 dark:bg-white/20" />
                            </div>
                            {/* Header */}
                            <div className="flex items-center justify-between px-5 py-3 border-b border-border-light dark:border-white/10">
                                <h3 className="text-text-dark dark:text-white text-lg font-bold">{t('events.whosJoining')}</h3>
                                <button
                                    onClick={() => { setShowAttendeesSheet(false); setAttendeesSearch(''); }}
                                    className="size-8 flex items-center justify-center rounded-full bg-gray-100 dark:bg-white/10 text-text-muted dark:text-white/60"
                                >
                                    <span className="material-symbols-outlined text-[18px]">close</span>
                                </button>
                            </div>
                            {/* Search */}
                            <div className="px-5 py-3">
                                <div className="flex items-center gap-2 bg-gray-50 dark:bg-white/5 border border-border-light dark:border-white/10 rounded-full px-3 h-10">
                                    <span className="material-symbols-outlined text-text-muted dark:text-white/40 text-[20px]">search</span>
                                    <input
                                        autoFocus
                                        className="flex-1 bg-transparent text-sm text-text-dark dark:text-white placeholder:text-text-muted/60 dark:placeholder:text-white/30 focus:outline-none"
                                        placeholder={t('events.searchAttendees')}
                                        value={attendeesSearch}
                                        onChange={e => setAttendeesSearch(e.target.value)}
                                    />
                                    {attendeesSearch && (
                                        <button onClick={() => setAttendeesSearch('')}>
                                            <span className="material-symbols-outlined text-text-muted dark:text-white/40 text-[18px]">cancel</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                            {/* List */}
                            <div className="overflow-y-auto flex-1 px-5 pb-6">
                                {attendeesData
                                    .filter(a => !attendeesSearch || (a.name || '').toLowerCase().includes(attendeesSearch.toLowerCase()))
                                    .map(attendee => {
                                        const age = attendee.birthDate ? new Date().getFullYear() - new Date(attendee.birthDate).getFullYear() : null;
                                        const imgUrl = attendee.isAvatarMode
                                            ? (attendee.avatarId ? getAvatarUrl(attendee.avatarId) : getAvatar(attendee.uid))
                                            : (attendee.images?.find(img => img) || 'https://via.placeholder.com/150');
                                        return (
                                            <button
                                                key={attendee.uid}
                                                onClick={() => { setShowAttendeesSheet(false); navigate(`/profile/${attendee.uid}`); }}
                                                className="flex items-center gap-3 w-full py-3 border-b border-border-light dark:border-white/10 last:border-0 active:bg-gray-50 dark:active:bg-white/5 transition-colors"
                                            >
                                                <div className="size-11 rounded-full overflow-hidden bg-gray-200 shrink-0">
                                                    <img src={imgUrl} alt={attendee.name} className="w-full h-full object-cover" />
                                                </div>
                                                <div className="text-left">
                                                    <p className="text-text-dark dark:text-white font-semibold text-sm">
                                                        {attendee.name}{age ? `, ${age}` : ''}
                                                    </p>
                                                </div>
                                                <span className="material-symbols-outlined text-text-muted dark:text-white/40 text-[18px] ms-auto rtl-mirror">chevron_right</span>
                                            </button>
                                        );
                                    })
                                }
                                {attendeesData.filter(a => !attendeesSearch || (a.name || '').toLowerCase().includes(attendeesSearch.toLowerCase())).length === 0 && (
                                    <p className="text-center text-text-muted dark:text-white/40 py-8 text-sm">{t('events.noResults')}</p>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div >
    );
};

export default EventDetails;
