import partyImg from '../assets/eventTypes/party.jpg';
import theaterImg from '../assets/eventTypes/theater.jpg';
import barImg from '../assets/eventTypes/bar.jpg';
import restaurantImg from '../assets/eventTypes/restaurant.jpg';
import coffeeShopImg from '../assets/eventTypes/coffee_shop.jpg';
import picnicImg from '../assets/eventTypes/picnic.jpg';
import placeImg from '../assets/eventTypes/place.jpg';
import courseImg from '../assets/eventTypes/course.jpg';
import gymImg from '../assets/eventTypes/gym.jpg';
import shopImg from '../assets/eventTypes/shop.jpg';
import rallyImg from '../assets/eventTypes/rally.jpg';

export const DEFAULT_EVENT_IMAGES = {
    'Party': partyImg,
    'Theater': theaterImg,
    'Bar': barImg,
    'Restaurant': restaurantImg,
    'Coffee Shop': coffeeShopImg,
    'Picnic': picnicImg,
    'Place': placeImg,
    'Course': courseImg,
    'Gym': gymImg,
    'Shop': shopImg,
    'Rally': rallyImg,
};

export const isDefaultImage = (url) => {
    if (!url) return true;
    if (url.includes('googleusercontent.com')) return true; // Legacy default
    if (url.includes('unsplash.com')) return true; // Legacy Unsplash defaults
    return Object.values(DEFAULT_EVENT_IMAGES).some(defaultUrl => url === defaultUrl);
};
