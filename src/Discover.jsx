import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, query, where, getDocs, doc, setDoc, getDoc, addDoc } from "firebase/firestore";
import { db, auth } from "./firebase";
import { onAuthStateChanged } from "firebase/auth";
import { getAvatar, getAvatarUrl } from './utils/avatarUtils';
import BottomNav from './BottomNav';

const Discover = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [userProfile, setUserProfile] = useState(null);
    const [potentialMatches, setPotentialMatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [showMatchAnimation, setShowMatchAnimation] = useState(false);
    const [matchedUser, setMatchedUser] = useState(null);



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

            // Filter by Gender Preference (Client Side)
            if (interestedIn !== 'everyone') {
                const targetGender = interestedIn === 'men' ? 'male' : (interestedIn === 'women' ? 'female' : null);
                if (targetGender) {
                    console.log(`Filtering for gender: ${targetGender}`);
                    candidates = candidates.filter(user => user.gender === targetGender);
                }
            }
            const genderFilteredCount = candidates.length;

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
        if (!user || potentialMatches.length === 0) return;
        const targetUser = potentialMatches[currentIndex];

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
        }
    };



    const handlePass = async () => {
        if (!user || potentialMatches.length === 0) return;
        const targetUser = potentialMatches[currentIndex];

        try {
            // Write to passes collection
            await addDoc(collection(db, "passes"), {
                from: user.uid,
                to: targetUser.id,
                timestamp: new Date()
            });
            nextCard();
        } catch (error) {
            console.error("Error passing user:", error);
            nextCard();
        }
    };

    const nextCard = () => {
        if (currentIndex < potentialMatches.length) {
            setCurrentIndex(prev => prev + 1);
        }
    };

    // Reset drag position when moving to next card
    useEffect(() => {
        setDragOffset({ x: 0, y: 0 });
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

    const currentProfile = potentialMatches[currentIndex];

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-soft-white">
                <div className="size-10 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="flex justify-center bg-soft-white font-display h-screen overflow-hidden">
            <div className="relative flex w-full max-w-[430px] flex-col h-full bg-soft-white shadow-xl border-x border-border-light">

                {/* Header */}
                <div className="shrink-0 z-40 w-full flex items-center bg-white/80 backdrop-blur-md p-4 justify-between border-b border-border-light">
                    <div className="size-10"></div>
                    <h2 className="text-text-dark text-lg font-bold leading-tight tracking-tight flex-1 text-center">Discover</h2>
                    <div className="flex w-10 items-center justify-end">
                        <div className="size-10 flex items-center justify-center text-primary">
                            <span className="material-symbols-outlined">tune</span>
                        </div>
                    </div>
                </div>

                {/* Main Content */}
                <main className="flex-1 flex flex-col items-center justify-center p-4 relative w-full overflow-hidden">
                    {!currentProfile ? (
                        <div className="text-center flex flex-col items-center gap-4 p-8">
                            <div className="size-24 bg-gray-100 rounded-full flex items-center justify-center mb-2">
                                <span className="material-symbols-outlined text-4xl text-gray-400">search_off</span>
                            </div>
                            <h3 className="text-xl font-bold text-text-dark">No more profiles</h3>
                            <p className="text-text-muted">Check back later for more people nearby!</p>
                            <div className="flex flex-col gap-2 mt-4">
                                <button onClick={() => window.location.reload()} className="px-6 py-2 bg-primary text-white rounded-full font-bold shadow-md hover:brightness-105 transition-all">
                                    Refresh
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="relative w-full h-full max-h-[600px] flex justify-center items-center">
                            {/* Card Container with Drag Logic */}
                            <div
                                key={currentProfile.id}
                                className={`relative w-full h-full rounded-3xl overflow-hidden shadow-2xl bg-white transition-transform duration-100 ${!isDragging ? 'transition-all duration-300' : ''}`}
                                style={{
                                    transform: `translateX(${dragOffset.x}px) rotate(${dragOffset.x * 0.05}deg)`,
                                    cursor: isDragging ? 'grabbing' : 'grab'
                                }}
                                onMouseDown={handleDragStart}
                                onMouseMove={handleDragMove}
                                onMouseUp={handleDragEnd}
                                onMouseLeave={handleDragEnd}
                                onTouchStart={handleDragStart}
                                onTouchMove={handleDragMove}
                                onTouchEnd={handleDragEnd}
                            >
                                <img
                                    src={currentProfile.isAvatarMode && currentProfile.avatarId ? getAvatarUrl(currentProfile.avatarId) : (currentProfile.images?.[0] || 'https://via.placeholder.com/400')}
                                    className="w-full h-full object-cover pointer-events-none select-none"
                                    alt={currentProfile.name}
                                    draggable="false"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none"></div>

                                {/* Like/Nope Stamps */}
                                {dragOffset.x > 50 && (
                                    <div className="absolute top-8 left-8 border-4 border-green-500 rounded-lg px-4 py-1 -rotate-12 z-20 opacity-80 animate-in zoom-in-50 duration-200">
                                        <span className="text-4xl font-bold text-green-500 uppercase tracking-widest">Like</span>
                                    </div>
                                )}
                                {dragOffset.x < -50 && (
                                    <div className="absolute top-8 right-8 border-4 border-red-500 rounded-lg px-4 py-1 rotate-12 z-20 opacity-80 animate-in zoom-in-50 duration-200">
                                        <span className="text-4xl font-bold text-red-500 uppercase tracking-widest">Nope</span>
                                    </div>
                                )}

                                <div className="absolute bottom-0 inset-x-0 p-6 flex flex-col gap-1 text-white pb-24 pointer-events-none">
                                    <div className="flex items-baseline gap-2">
                                        <h2 className="text-3xl font-bold drop-shadow-md">{currentProfile.name}</h2>
                                        <span className="text-xl font-medium opacity-90 drop-shadow-md">{currentProfile.birthDate ? new Date().getFullYear() - new Date(currentProfile.birthDate).getFullYear() : ''}</span>
                                    </div>
                                    <div className="flex items-center gap-1 opacity-90 mb-2 drop-shadow-md">
                                        <span className="material-symbols-outlined text-sm">location_on</span>
                                        <span className="text-sm font-medium">{currentProfile.livingIn || 'Unknown Location'}</span>
                                    </div>

                                    {currentProfile.bio && (
                                        <p className="text-sm opacity-90 line-clamp-2 leading-relaxed mb-2 drop-shadow-md text-gray-100">{currentProfile.bio}</p>
                                    )}

                                    <div className="flex gap-2 flex-wrap">
                                        {currentProfile.interests?.slice(0, 3).map((int, i) => (
                                            <span key={i} className="text-[10px] font-bold uppercase tracking-wider bg-white/20 backdrop-blur-sm px-2 py-1 rounded-md border border-white/10 shadow-sm">
                                                {int}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                {/* Click zone for details (bottom area effectively blocked by buttons, so maybe top half?) 
                                    Actually the whole card is draggable. We can check for a 'click' if drag distance was small.
                                */}
                            </div>

                            {/* Action Buttons Overlay - Keep outside transform */}
                            <div className="absolute bottom-6 left-0 right-0 flex justify-center items-center gap-6 z-20 pointer-events-auto">
                                <button
                                    onClick={handlePass}
                                    className="size-16 bg-white text-red-500 rounded-full flex items-center justify-center shadow-xl hover:scale-110 active:scale-95 transition-all border border-red-100"
                                >
                                    <span className="material-symbols-outlined text-4xl">close</span>
                                </button>
                                <button
                                    onClick={() => navigate(`/profile/${currentProfile.id}`)}
                                    className="size-12 bg-white text-blue-500 rounded-full flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all"
                                >
                                    <span className="material-symbols-outlined text-2xl">info</span>
                                </button>
                                <button
                                    onClick={handleLike}
                                    className="size-16 bg-primary text-white rounded-full flex items-center justify-center shadow-xl hover:scale-110 active:scale-95 transition-all shadow-primary/30"
                                >
                                    <span className="material-symbols-outlined text-4xl filled-icon">favorite</span>
                                </button>
                            </div>
                        </div>
                    )}
                </main>

                <BottomNav />
            </div>

            {/* Match Overlay */}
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
};

export default Discover;
