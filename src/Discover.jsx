import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { collection, query, where, getDocs, doc, setDoc, getDoc, addDoc } from "firebase/firestore";
import { db, auth } from "./firebase";
import { onAuthStateChanged } from "firebase/auth";
import { getAvatar, getAvatarUrl } from './utils/avatarUtils';
import BottomNav from './BottomNav';

const Discover = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [userProfile, setUserProfile] = useState(null);
    const [potentialMatches, setPotentialMatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [currentImageIndex, setCurrentImageIndex] = useState(0); // For photo gallery pagination
    const [showMatchAnimation, setShowMatchAnimation] = useState(false);
    const [matchedUser, setMatchedUser] = useState(null);

    // Filter State
    const [filterSettings, setFilterSettings] = useState(() => {
        const saved = localStorage.getItem('discovery_settings');
        return saved ? JSON.parse(saved) : {
            ageMin: 18,
            ageMax: 50,
            isFullScreen: false
        };
    });

    // Refresh settings on focus/mount
    useEffect(() => {
        const saved = localStorage.getItem('discovery_settings');
        if (saved) {
            setFilterSettings(JSON.parse(saved));
        }
    }, []); // Empty dependency array checks on mount. If we navigate back, component usually remounts.

    // Derived state for filtered matches
    const filteredMatches = useMemo(() => {
        if (!potentialMatches.length) return [];

        return potentialMatches.filter(user => {
            if (!user.birthDate && !user.age) return true; // Keep if age unknown? Or filter out? Keep for now.

            let age = user.age;
            if (!age && user.birthDate) {
                age = new Date().getFullYear() - new Date(user.birthDate).getFullYear();
            }

            return age >= filterSettings.ageMin && age <= filterSettings.ageMax;
        });
    }, [potentialMatches, filterSettings.ageMin, filterSettings.ageMax]);



    // Swipe State
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const dragStartRef = React.useRef({ x: 0, y: 0 });

    const handleDragStart = (e) => {
        setIsDragging(true);
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        dragStartRef.current = { x: clientX, y: clientY };
    };

    const handleDragMove = (e) => {
        if (!isDragging) return;

        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;

        const deltaX = clientX - dragStartRef.current.x;
        const deltaY = clientY - dragStartRef.current.y;

        setDragOffset({ x: deltaX, y: deltaY });
    };

    const handleDragEnd = () => {
        if (!isDragging) return;
        setIsDragging(false);

        const threshold = 100;

        if (dragOffset.x > threshold) {
            // Fly off to the right
            setDragOffset({ x: window.innerWidth, y: dragOffset.y });
            setTimeout(() => handleLike(), 200);
        } else if (dragOffset.x < -threshold) {
            // Fly off to the left
            setDragOffset({ x: -window.innerWidth, y: dragOffset.y });
            setTimeout(() => handlePass(), 200);
        } else {
            // Reset if not far enough
            setDragOffset({ x: 0, y: 0 });
        }
    };

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
                await fetchUserProfileAndMatches(currentUser.uid);
            } else {
                setLoading(false);
                navigate('/login');
            }
        });
        return () => unsubscribe();
    }, [navigate]);

    const fetchUserProfileAndMatches = async (uid) => {
        try {
            // 1. Fetch Current User Profile
            const userDoc = await getDoc(doc(db, "users", uid));
            if (!userDoc.exists()) {
                console.log("User profile not found");
                setLoading(false);
                return;
            }
            const userData = userDoc.data();
            setUserProfile(userData);

            // 2. Determine Search Criteria
            const interestedIn = userData.interestedIn || 'women'; // Default fallback
            const myGender = userData.gender || 'male';

            console.log("My Profile:", { myGender, interestedIn, uid });

            // 3. Fetch Matches
            // 3. Fetch Matches
            // Fetch all general matching enabled users (avoids complex index issues)
            const q = query(collection(db, "users"), where("enableGeneralMatching", "==", true));
            const querySnapshot = await getDocs(q);
            console.log("Raw Candidates Found (General Matching Enabled):", querySnapshot.size);

            let candidates = querySnapshot.docs.map(d => ({ id: d.id, ...d.data() }));

            // Filter by Gender Compatibility (Two-Way)
            candidates = candidates.filter(candidate => {
                // 1. Check if candidate matches MY interest
                if (interestedIn === 'men' && candidate.gender !== 'male') return false;
                if (interestedIn === 'women' && candidate.gender !== 'female') return false;

                // 2. Check if I match CANDIDATE'S interest
                // If I am male, they must be interested in 'men' or 'everyone'
                // If I am female, they must be interested in 'women' or 'everyone'
                const myGenderTerm = myGender === 'male' ? 'men' : 'women';
                if (candidate.interestedIn && candidate.interestedIn !== 'everyone' && candidate.interestedIn !== myGenderTerm) {
                    return false;
                }

                return true;
            });
            const genderFilteredCount = candidates.length;
            console.log(`After Gender Compatibility Filter: ${genderFilteredCount}`);

            // Filter by Country (Same Country Only)
            if (userData.country) {
                const myCountry = userData.country.trim().toLowerCase();
                console.log(`Filtering for country: ${myCountry}`);
                candidates = candidates.filter(user => user.country && user.country.trim().toLowerCase() === myCountry);
            }
            const countryFilteredCount = candidates.length;

            // 4. Filter Exclusions (Myself, already liked, already passed)
            // Fetch interactions
            const likesQuery = query(collection(db, "likes"), where("from", "==", uid));
            const passesQuery = query(collection(db, "passes"), where("from", "==", uid));

            const [likesSnap, passesSnap] = await Promise.all([getDocs(likesQuery), getDocs(passesQuery)]);

            console.log("My Interactions:", { likes: likesSnap.size, passes: passesSnap.size });

            const excludedIds = new Set();
            excludedIds.add(uid);
            likesSnap.docs.forEach(d => excludedIds.add(d.data().to));
            passesSnap.docs.forEach(d => excludedIds.add(d.data().to));

            // Apply filter
            candidates = candidates.filter(c => !excludedIds.has(c.id));

            console.log("Final Candidates:", candidates.length);

            // Randomize order
            candidates = candidates.sort(() => Math.random() - 0.5);

            setPotentialMatches(candidates);

        } catch (error) {
            console.error("Error fetching matches:", error);
        } finally {
            setLoading(false);
        }
    };



    const handleLike = async () => {
        if (!user || filteredMatches.length === 0) return;
        const targetUser = filteredMatches[currentIndex];

        // Animate off screen if triggered by button (not drag)
        if (dragOffset.x === 0) {
            setDragOffset({ x: window.innerWidth, y: 0 });
            await new Promise(resolve => setTimeout(resolve, 300));
        }

        try {
            // Write to likes collection
            const likeId = `${user.uid}_${targetUser.id}`;
            await setDoc(doc(db, "likes", likeId), {
                from: user.uid,
                to: targetUser.id,
                timestamp: new Date()
            });

            // Check for match (if they liked me already)
            const reverseLikeId = `${targetUser.id}_${user.uid}`;
            const reverseLikeSnap = await getDoc(doc(db, "likes", reverseLikeId));

            if (reverseLikeSnap.exists()) {
                setMatchedUser(targetUser);
                setShowMatchAnimation(true);
            } else {
                nextCard();
            }

        } catch (error) {
            console.error("Error liking user:", error);
            // Advance even on error to prevent being stuck
            nextCard();
        }
    };



    const handlePass = async () => {
        if (!user || filteredMatches.length === 0) return;
        const targetUser = filteredMatches[currentIndex];

        // Animate off screen if triggered by button (not drag)
        if (dragOffset.x === 0) {
            setDragOffset({ x: -window.innerWidth, y: 0 });
            await new Promise(resolve => setTimeout(resolve, 300));
        }

        try {
            // Write to passes collection
            await addDoc(collection(db, "passes"), {
                from: user.uid,
                to: targetUser.id,
                timestamp: new Date()
            });
        } catch (error) {
            console.error("Error passing user:", error);
        } finally {
            nextCard();
        }
    };

    const nextCard = () => {
        if (currentIndex < filteredMatches.length) {
            setCurrentIndex(prev => prev + 1);
        }
    };

    // Reset drag position and image index when moving to next card
    useEffect(() => {
        setDragOffset({ x: 0, y: 0 });
        setCurrentImageIndex(0);
    }, [currentIndex]);

    const closeMatchAnimation = () => {
        setShowMatchAnimation(false);
        setMatchedUser(null);
        nextCard();
    };

    const goToChat = () => {
        if (matchedUser) {
            navigate(`/chat/${matchedUser.id}`);
        }
    };

    const currentProfile = filteredMatches[currentIndex];

    // Reset index if out of bounds after filtering
    useEffect(() => {
        if (currentIndex >= filteredMatches.length && filteredMatches.length > 0) {
            setCurrentIndex(0);
        }
    }, [filteredMatches.length]);

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-soft-white">
                <div className="size-10 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
            </div>
        );
    }

    // Full Screen View
    if (filterSettings.isFullScreen && currentProfile) {
        return (
            <div className="bg-background-light dark:bg-background-dark min-h-screen flex flex-col items-center font-display">
                <div className="relative flex h-screen w-full max-w-[430px] flex-col overflow-hidden bg-black text-white shadow-xl">
                    {/* Full-Screen Image Gallery Container */}
                    <div className="absolute inset-0 z-0">
                        <div
                            className="h-full w-full bg-center bg-cover transition-all duration-300"
                            style={{ backgroundImage: `url('${currentProfile.isAvatarMode && currentProfile.avatarId ? getAvatarUrl(currentProfile.avatarId) : (currentProfile.images?.[currentImageIndex] || currentProfile.images?.[0] || 'https://via.placeholder.com/400')}')` }}
                        >
                        </div>

                        {/* Pagination Click Areas */}
                        <div className="absolute inset-0 flex z-20">
                            <div
                                className="w-1/2 h-full cursor-pointer"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    const images = currentProfile.images?.filter(img => img) || [];
                                    if (images.length > 1) {
                                        setCurrentImageIndex(prev => (prev - 1 + images.length) % images.length);
                                    }
                                }}
                            ></div>
                            <div
                                className="w-1/2 h-full cursor-pointer"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    const images = currentProfile.images?.filter(img => img) || [];
                                    if (images.length > 1) {
                                        setCurrentImageIndex(prev => (prev + 1) % images.length);
                                    }
                                }}
                            ></div>
                        </div>
                        {/* Scrims for text/button readability */}
                        <div className="absolute top-0 left-0 right-0 h-32 image-scrim-top"></div>
                        <div className="absolute bottom-0 left-0 right-0 h-64 image-scrim-bottom"></div>
                    </div>

                    {/* Top Navigation Bar Overlay */}
                    <div className="relative z-10 flex items-center justify-between p-6 pt-12">
                        <button
                            onClick={() => navigate('/events')}
                            className="flex items-center justify-center size-12 rounded-full bg-white/20 backdrop-blur-md text-white border border-white/20 hover:bg-white/30 transition-colors"
                        >
                            <span className="material-symbols-outlined">close</span>
                        </button>
                        {/* Pagination Indicators */}
                        <div className="flex gap-1.5 bg-black/20 backdrop-blur-sm px-3 py-1.5 rounded-full z-30 pointer-events-none">
                            {(currentProfile.images?.filter(img => img) || []).map((_, idx) => (
                                <div
                                    key={idx}
                                    className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentImageIndex ? 'w-6 bg-primary' : 'w-1.5 bg-white/50'}`}
                                ></div>
                            ))}
                        </div>
                        <button
                            onClick={() => navigate('/discover-settings')}
                            className="flex items-center justify-center size-12 rounded-full bg-white/20 backdrop-blur-md text-white border border-white/20 hover:bg-white/30 transition-colors"
                        >
                            <span className="material-symbols-outlined">tune</span>
                        </button>
                    </div>

                    {/* Spacer to push content to bottom */}
                    <div className="flex-grow"></div>

                    {/* User Info Overlay */}
                    <div className="relative z-10 px-6 pb-4">
                        <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2">
                                <h1 className="text-3xl font-bold text-white tracking-tight">{currentProfile.name}, {currentProfile.age || (currentProfile.birthDate ? new Date().getFullYear() - new Date(currentProfile.birthDate).getFullYear() : '')}</h1>
                                {currentProfile.isVerified && <span className="material-symbols-outlined text-blue-400 fill-current text-xl">verified</span>}
                            </div>
                            <div className="flex items-center gap-3 text-white/90 font-medium">
                                <span className="flex items-center gap-1">
                                    <span className="material-symbols-outlined text-sm">work</span>
                                    {currentProfile.occupation || 'Member'}
                                </span>
                                <span className="h-1 w-1 rounded-full bg-white/50"></span>
                                <span className="flex items-center gap-1">
                                    <span className="material-symbols-outlined text-sm">location_on</span>
                                    {currentProfile.livingIn || 'Unknown Location'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Bottom Action Bar */}
                    <div className="relative z-10 p-6 pb-12">
                        <div className="flex items-center gap-4">
                            {/* Pass Button */}
                            <button
                                onClick={handlePass}
                                className="flex size-14 shrink-0 items-center justify-center rounded-full bg-white text-slate-900 shadow-xl hover:scale-110 transition-transform active:scale-95"
                            >
                                <span className="material-symbols-outlined text-3xl font-light">close</span>
                            </button>
                            {/* View Full Details (Primary CTA) */}
                            <button
                                onClick={() => navigate(`/profile/${currentProfile.id}`)}
                                className="flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-primary text-white font-bold text-lg shadow-xl shadow-primary/20 hover:bg-primary/90 transition-all active:scale-[0.98]"
                            >
                                <span className="material-symbols-outlined">person</span>
                                <span>{t('discover.viewDetails')}</span>
                            </button>
                            {/* Like Button */}
                            <button
                                onClick={handleLike}
                                className="flex size-14 shrink-0 items-center justify-center rounded-full bg-white text-primary shadow-xl hover:scale-110 transition-transform active:scale-95"
                            >
                                <span className="material-symbols-outlined text-3xl fill-current">favorite</span>
                            </button>
                        </div>
                        {/* Safe Area Spacer for modern phones */}
                        <div className="h-4"></div>
                    </div>
                </div>

                {/* Match Overlay (Shared) */}
                {showMatchAnimation && (
                    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center animate-in fade-in zoom-in duration-300">
                        <h2 className="text-white text-5xl font-bold mb-8 animate-bounce font-display tracking-tight text-center">It's a Match!</h2>
                        <div className="flex items-center gap-6 mb-10">
                            <div className="size-24 rounded-full bg-cover bg-center border-4 border-white shadow-2xl" style={{ backgroundImage: `url('${userProfile?.images?.[0] || 'https://via.placeholder.com/150'}')` }}></div>
                            <div className="size-16 bg-white rounded-full flex items-center justify-center animate-pulse shadow-xl">
                                <span className="material-symbols-outlined text-4xl text-primary filled-icon">favorite</span>
                            </div>
                            <div className="size-24 rounded-full bg-cover bg-center border-4 border-white shadow-2xl" style={{ backgroundImage: `url('${matchedUser?.images?.[0] || 'https://via.placeholder.com/150'}')` }}></div>
                        </div>
                        <div className="flex flex-col gap-3 w-64">
                            <button
                                onClick={goToChat}
                                className="w-full bg-primary text-white py-4 rounded-full font-bold shadow-lg hover:scale-105 transition-transform flex items-center justify-center gap-2"
                            >
                                <span className="material-symbols-outlined">chat_bubble</span> Say Hello
                            </button>
                            <button
                                onClick={closeMatchAnimation}
                                className="w-full bg-white/10 text-white py-3 rounded-full font-bold hover:bg-white/20 transition-colors"
                            >
                                Keep Exploring
                            </button>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="bg-background-light dark:bg-background-dark min-h-screen flex flex-col items-center font-display">
            <div className="w-full max-w-[430px] flex flex-col h-full min-h-screen bg-white dark:bg-black shadow-xl">
                {/* Header */}
                <header className="sticky top-0 z-50 bg-white/80 dark:bg-black/80 backdrop-blur-md px-6 py-4 flex items-center justify-between border-b border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary text-3xl font-bold">location_on</span>
                        <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">{t('common.appName')}</h1>
                    </div>
                    <button
                        onClick={() => navigate('/discover-settings')}
                        className="w-10 h-10 flex items-center justify-center rounded-full bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:scale-105 transition-transform"
                    >
                        <span className="material-symbols-outlined">tune</span>
                    </button>
                </header>

                {/* Discovery Main Stack - Improved Responsiveness */}
                <main className="flex-1 flex flex-col items-center justify-start pt-4 sm:justify-evenly px-4 py-2 pb-24 relative overflow-hidden">
                    {!currentProfile ? (
                        <div className="text-center flex flex-col items-center gap-4 p-8">
                            <div className="size-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-2">
                                <span className="material-symbols-outlined text-4xl text-gray-400">search_off</span>
                            </div>
                            <h3 className="text-xl font-bold text-text-dark dark:text-white">{t('discover.noMoreProfiles')}</h3>
                            <p className="text-text-muted">
                                {potentialMatches.length > 0 && filteredMatches.length === 0
                                    ? t('discover.adjustFilters')
                                    : t('discover.checkBackLater')}
                            </p>
                            <div className="flex flex-col gap-2 mt-4">
                                <button onClick={() => window.location.reload()} className="px-6 py-2 bg-primary text-white rounded-full font-bold shadow-md hover:brightness-105 transition-all">
                                    {t('discover.refresh')}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <>
                            {/* Profile Card Container - Responsive Adjustments */}
                            <div className="relative w-full max-w-md aspect-[3/4] sm:aspect-[4/5] md:aspect-[3/4] max-h-[60vh] sm:max-h-[65vh] transition-all duration-300 flex-shrink-1">
                                {/* Profile Card */}
                                <div
                                    className="profile-card-shadow absolute inset-0 bg-white dark:bg-gray-800 rounded-xl overflow-hidden flex flex-col group cursor-grab active:cursor-grabbing"
                                    style={{
                                        transform: `translateX(${dragOffset.x}px) rotate(${dragOffset.x * 0.05}deg)`,
                                        transition: isDragging ? 'none' : 'transform 0.3s ease-out',
                                        touchAction: 'none'
                                    }}
                                    onMouseDown={handleDragStart}
                                    onMouseMove={handleDragMove}
                                    onMouseUp={handleDragEnd}
                                    onMouseLeave={handleDragEnd}
                                    onTouchStart={handleDragStart}
                                    onTouchMove={handleDragMove}
                                    onTouchEnd={handleDragEnd}
                                >
                                    {/* Image Section */}
                                    <div className="relative flex-1 bg-gray-200 dark:bg-gray-700">
                                        <div
                                            className="absolute inset-0 w-full h-full bg-center bg-cover transition-all duration-300 pointer-events-none select-none"
                                            style={{ backgroundImage: `url('${currentProfile.isAvatarMode && currentProfile.avatarId ? getAvatarUrl(currentProfile.avatarId) : (currentProfile.images?.[currentImageIndex] || currentProfile.images?.[0] || 'https://via.placeholder.com/400')}')` }}
                                        ></div>

                                        {/* Pagination Click Areas (Regular View) */}
                                        <div className="absolute inset-0 flex z-30">
                                            <div
                                                className="w-1/2 h-full cursor-pointer"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    console.log("Prev Image Clicked");
                                                    const images = currentProfile.images?.filter(img => img) || [];
                                                    if (images.length > 1) {
                                                        setCurrentImageIndex(prev => (prev - 1 + images.length) % images.length);
                                                    }
                                                }}
                                                onMouseDown={(e) => e.stopPropagation()}
                                                onTouchStart={(e) => e.stopPropagation()}
                                            ></div>
                                            <div
                                                className="w-1/2 h-full cursor-pointer"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    console.log("Next Image Clicked");
                                                    const images = currentProfile.images?.filter(img => img) || [];
                                                    if (images.length > 1) {
                                                        setCurrentImageIndex(prev => (prev + 1) % images.length);
                                                    }
                                                }}
                                                onMouseDown={(e) => e.stopPropagation()}
                                                onTouchStart={(e) => e.stopPropagation()}
                                            ></div>
                                        </div>

                                        {/* Pagination Indicators */}
                                        <div className="absolute top-4 left-0 right-0 flex justify-center gap-1.5 z-40 pointer-events-none">
                                            {(currentProfile.images?.filter(img => img) || []).map((_, idx) => (
                                                <div
                                                    key={idx}
                                                    className={`h-1 rounded-full transition-all duration-300 shadow-sm ${idx === currentImageIndex ? 'w-6 bg-white' : 'w-1.5 bg-white/50'}`}
                                                ></div>
                                            ))}
                                        </div>

                                        {/* Top Gradient Overlay */}
                                        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/40 to-transparent pointer-events-none z-20"></div>

                                        {/* Interest Tags on Image (Optional - showing location or fake event tag) */}
                                        <div className="absolute top-4 left-4 flex flex-wrap gap-2 pointer-events-none z-20">
                                            {currentProfile.livingIn && (
                                                <div className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-sm border border-white/20">
                                                    <span className="material-symbols-outlined text-primary text-[18px]">location_on</span>
                                                    <span className="text-xs font-semibold text-gray-800 dark:text-white">{currentProfile.livingIn}</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Drag Indicators */}
                                        {dragOffset.x > 50 && (
                                            <div className="absolute top-12 left-8 border-4 border-green-500 rounded-lg px-4 py-1 -rotate-12 z-50 opacity-80 animate-in zoom-in-50 duration-200 pointer-events-none">
                                                <span className="text-4xl font-bold text-green-500 uppercase tracking-widest">{t('discover.like')}</span>
                                            </div>
                                        )}
                                        {dragOffset.x < -50 && (
                                            <div className="absolute top-12 right-8 border-4 border-red-500 rounded-lg px-4 py-1 rotate-12 z-50 opacity-80 animate-in zoom-in-50 duration-200 pointer-events-none">
                                                <span className="text-4xl font-bold text-red-500 uppercase tracking-widest">{t('discover.nope')}</span>
                                            </div>
                                        )}

                                        {/* Bottom Info Gradient Overlay */}
                                        <div className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex flex-col justify-end p-6 pb-6 pointer-events-none z-20">
                                            <div className="flex items-baseline gap-2 text-white">
                                                <h2 className="text-3xl font-bold drop-shadow-md">{currentProfile.name}</h2>
                                                <span className="text-2xl font-light opacity-90 drop-shadow-md">{currentProfile.age || (currentProfile.birthDate ? new Date().getFullYear() - new Date(currentProfile.birthDate).getFullYear() : '')}</span>
                                            </div>
                                            {currentProfile.bio && (
                                                <p className="text-white/90 text-sm mt-2 leading-relaxed max-w-[95%] line-clamp-2 drop-shadow-md">
                                                    {currentProfile.bio}
                                                </p>
                                            )}
                                            {/* Interests Chips */}
                                            <div className="flex flex-wrap gap-2 mt-4">
                                                {currentProfile.interests?.slice(0, 3).map((interest, i) => (
                                                    <span key={i} className="bg-white/20 backdrop-blur-md text-white text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border border-white/30 shadow-sm">
                                                        {t(`interests.${interest}`)}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Background Card (Stack Effect) */}
                                <div className="absolute inset-0 bg-white dark:bg-gray-800 rounded-xl -z-10 translate-y-2 scale-[0.97] opacity-50 shadow-md"></div>
                            </div>

                            {/* Action Buttons Container */}
                            <div className="w-full max-w-xs mt-6 mb-4 flex items-center justify-center gap-8 relative z-20">
                                {/* Pass/Nope */}
                                <button
                                    onClick={handlePass}
                                    className="w-16 h-16 flex items-center justify-center rounded-full bg-white dark:bg-gray-800 shadow-lg border border-gray-100 dark:border-gray-700 text-gray-400 hover:scale-110 active:scale-95 transition-all"
                                >
                                    <span className="material-symbols-outlined text-[32px] font-bold">close</span>
                                </button>

                                {/* Info Button (Optional, not in design but useful) */}
                                <button
                                    onClick={() => navigate(`/profile/${currentProfile.id}`)}
                                    className="w-12 h-12 flex items-center justify-center rounded-full bg-white dark:bg-gray-800 shadow-md text-blue-400 hover:scale-110 active:scale-95 transition-all"
                                >
                                    <span className="material-symbols-outlined text-2xl">info</span>
                                </button>

                                {/* Like/Heart (Primary) */}
                                <button
                                    onClick={handleLike}
                                    className="w-20 h-20 flex items-center justify-center rounded-full bg-primary shadow-xl shadow-primary/30 text-white hover:scale-110 active:scale-95 transition-transform"
                                >
                                    <span className="material-symbols-outlined text-[40px] fill-[1]">favorite</span>
                                </button>
                            </div>
                        </>
                    )}
                </main>

                <BottomNav />
            </div>

            {/* Match Overlay */}
            {showMatchAnimation && (
                <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center animate-in fade-in zoom-in duration-300">
                    <h2 className="text-white text-5xl font-bold mb-8 animate-bounce font-display tracking-tight text-center">{t('discover.itsAMatch')}</h2>
                    <div className="flex items-center gap-6 mb-10">
                        <div className="flex items-center gap-6 mb-10">
                            <div className="size-24 rounded-full bg-cover bg-center border-4 border-white shadow-2xl" style={{
                                backgroundImage: `url('${userProfile?.isAvatarMode
                                    ? (userProfile.avatarId ? getAvatarUrl(userProfile.avatarId) : getAvatar(userProfile.uid || user.uid))
                                    : (userProfile?.images?.[0] || 'https://via.placeholder.com/150')}')`
                            }}></div>
                            <div className="size-16 bg-white rounded-full flex items-center justify-center animate-pulse shadow-xl">
                                <span className="material-symbols-outlined text-4xl text-primary filled-icon">favorite</span>
                            </div>
                            <div className="size-24 rounded-full bg-cover bg-center border-4 border-white shadow-2xl" style={{
                                backgroundImage: `url('${matchedUser?.isAvatarMode
                                    ? (matchedUser.avatarId ? getAvatarUrl(matchedUser.avatarId) : getAvatar(matchedUser.id))
                                    : (matchedUser?.images?.[0] || 'https://via.placeholder.com/150')}')`
                            }}></div>
                        </div>
                    </div>
                    <div className="flex flex-col gap-3 w-64">
                        <button
                            onClick={goToChat}
                            className="w-full bg-primary text-white py-4 rounded-full font-bold shadow-lg hover:scale-105 transition-transform flex items-center justify-center gap-2"
                        >
                            <span className="material-symbols-outlined">chat_bubble</span> {t('discover.sayHello')}
                        </button>
                        <button
                            onClick={closeMatchAnimation}
                            className="w-full bg-white/10 text-white py-3 rounded-full font-bold hover:bg-white/20 transition-colors"
                        >
                            {t('discover.keepExploring')}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Discover;
