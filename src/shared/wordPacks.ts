import type { WordCategoryMeta } from './types.ts';

export interface WordCategory {
  id: string;
  name: string;
  description: string;
  words: string[];
}

export const WORD_CATEGORIES: WordCategory[] = [
  {
    id: 'everyday',
    name: 'Everyday Objects',
    description: 'Household items, tools, and familiar daily essentials',
    words: [
      'Umbrella', 'Compass', 'Hammock', 'Blender', 'Suitcase',
      'Hourglass', 'Stapler', 'Binoculars', 'Flashlight', 'Thermos',
      'Typewriter', 'Backpack', 'Chandelier', 'Keychain', 'Telescope',
      'Bookmark', 'Corkscrew', 'Doormat', 'Lantern', 'Metronome',
      'Scissors', 'Snowglobe', 'Toothbrush', 'Whistle', 'Wrench',
      'Alarm Clock', 'Candle', 'Magnifying Glass', 'Postcard', 'Teapot',
      'Wallet', 'Sunglasses', 'Mirror', 'Calendar', 'Headphones',
    ],
  },
  {
    id: 'food',
    name: 'Food & Drink',
    description: 'Dishes, desserts, ingredients, and cafe classics',
    words: [
      'Croissant', 'Espresso', 'Avocado', 'Tiramisu', 'Dumpling',
      'Pretzel', 'Cinnamon', 'Ramen', 'Pistachio', 'Pancake',
      'Lasagna', 'Gelato', 'Sourdough', 'Guacamole', 'Cheesecake',
      'Cappuccino', 'Macaron', 'Falafel', 'Burrito', 'Sushi',
      'Waffle', 'Lemonade', 'Popcorn', 'Pomegranate', 'Risotto',
      'Bagel', 'Churro', 'Matcha', 'Pineapple', 'Fondue',
      'Truffle', 'Baguette', 'Mango', 'Omelette', 'Smoothie',
    ],
  },
  {
    id: 'places',
    name: 'World Places',
    description: 'Landmarks, venues, and evocative destinations',
    words: [
      'Lighthouse', 'Observatory', 'Greenhouse', 'Cathedral', 'Subway',
      'Boardwalk', 'Vineyard', 'Library', 'Aquarium', 'Museum',
      'Amphitheater', 'Bakery', 'Airport', 'Campsite', 'Bookshop',
      'Harbor', 'Planetarium', 'Rooftop', 'Courtyard', 'Train Station',
      'Treehouse', 'Windmill', 'Bazaar', 'Canyon', 'Glacier',
      'Casino', 'Arcade', 'Bridge', 'Castle', 'Ferry',
      'Oasis', 'Volcano', 'Waterfall', 'Chalet', 'Marina',
    ],
  },
  {
    id: 'animals',
    name: 'Animals',
    description: 'Wild creatures, ocean life, and memorable species',
    words: [
      'Chameleon', 'Flamingo', 'Octopus', 'Hedgehog', 'Penguin',
      'Meerkat', 'Albatross', 'Porcupine', 'Narwhal', 'Panther',
      'Firefly', 'Jellyfish', 'Kangaroo', 'Peacock', 'Platypus',
      'Raccoon', 'Seahorse', 'Sloth', 'Toucan', 'Walrus',
      'Cheetah', 'Dolphin', 'Elephant', 'Falcon', 'Giraffe',
      'Koala', 'Lobster', 'Manta Ray', 'Otter', 'Owl',
      'Pelican', 'Red Panda', 'Scorpion', 'Stingray', 'Wolf',
    ],
  },
  {
    id: 'culture',
    name: 'Entertainment & Arts',
    description: 'Cinema, music, stagecraft, and creative culture',
    words: [
      'Orchestra', 'Vinyl Record', 'Spotlight', 'Soundtrack', 'Origami',
      'Puppeteer', 'Documentary', 'Comedy Club', 'Graffiti', 'Ballet',
      'Karaoke', 'Jazz Club', 'Mosaic', 'Red Carpet', 'Screenplay',
      'Sculpture', 'Accordion', 'Beatbox', 'Cartoon', 'Choreography',
      'Encore', 'Festival', 'Magic Trick', 'Opera', 'Podcast',
      'Portrait', 'Saxophone', 'Silhouette', 'Stunt Double', 'Symphony',
      'Theater', 'Trailer', 'Watercolor', 'Acoustic Guitar', 'Film Reel',
    ],
  },
  {
    id: 'professions',
    name: 'Professions',
    description: 'Occupations, trades, and intriguing roles',
    words: [
      'Astronaut', 'Detective', 'Architect', 'Barista', 'Sommelier',
      'Botanist', 'Cartographer', 'Chef', 'Conductor', 'Firefighter',
      'Journalist', 'Librarian', 'Locksmith', 'Magician', 'Navigator',
      'Paramedic', 'Photographer', 'Pilot', 'Sculptor', 'Surgeon',
      'Tailor', 'Veterinarian', 'Watchmaker', 'Archaeologist', 'Baker',
      'Beekeeper', 'Blacksmith', 'Diplomat', 'Florist', 'Geologist',
      'Lifeguard', 'Meteorologist', 'Museum Curator', 'Translator', 'Zookeeper',
    ],
  },
  {
    id: 'sports',
    name: 'Sports & Games',
    description: 'Athletics, tabletop classics, and outdoor recreation',
    words: [
      'Archery', 'Checkmate', 'Fencing', 'Surfing', 'Billiards',
      'Bowling', 'Dominoes', 'Kayaking', 'Marathon', 'Skateboard',
      'Snorkeling', 'Trampoline', 'Badminton', 'Curling', 'Darts',
      'Dodgeball', 'Gymnastics', 'Hopscotch', 'Jigsaw Puzzle', 'Juggling',
      'Lacrosse', 'Mini Golf', 'Parkour', 'Ping Pong', 'Poker',
      'Rock Climbing', 'Rowing', 'Sailing', 'Scrabble', 'Skiing',
      'Snowboarding', 'Tennis', 'Tug of War', 'Volleyball', 'Yoga',
    ],
  },
  {
    id: 'science',
    name: 'Science & Space',
    description: 'Cosmic wonders, physics, and discovery',
    words: [
      'Eclipse', 'Gravity', 'Constellation', 'Magnet', 'Microscope',
      'Satellite', 'Comet', 'Aurora', 'Nebula', 'Prism',
      'Pendulum', 'Fossil', 'Molecule', 'Asteroid', 'Black Hole',
      'Circuit', 'Crystal', 'DNA', 'Electricity', 'Equinox',
      'Galaxy', 'Hologram', 'Laser', 'Meteor', 'Orbit',
      'Photon', 'Radar', 'Robotics', 'Solar Panel', 'Supernova',
      'Submarine', 'Telescope', 'Time Capsule', 'Vacuum', 'X-Ray',
    ],
  },
  {
    id: 'nature',
    name: 'Nature & Weather',
    description: 'Elements, landscapes, flora, and seasons',
    words: [
      'Monsoon', 'Avalanche', 'Redwood', 'Sunflower', 'Thunderstorm',
      'Quicksand', 'Coral Reef', 'Dandelion', 'Earthquake', 'Fog',
      'Geyser', 'Hurricane', 'Iceberg', 'Lagoon', 'Lightning',
      'Meadow', 'Mirage', 'Moss', 'Orchid', 'Rainbow',
      'Savanna', 'Sequoia', 'Solstice', 'Stalactite', 'Tidepool',
      'Tornado', 'Tundra', 'Bamboo', 'Bonsai', 'Cactus',
      'Driftwood', 'Firewood', 'Honeycomb', 'Lavender', 'Wildfire',
    ],
  },
  {
    id: 'mythic',
    name: 'Fictional & Mythic',
    description: 'Legends, folklore, fantasy relics, and tropes',
    words: [
      'Phoenix', 'Labyrinth', 'Time Machine', 'Vampire', 'Mermaid',
      'Dragon', 'Invisibility Cloak', 'Treasure Map', 'Secret Passage', 'Wizard',
      'Atlantis', 'Centaur', 'Crystal Ball', 'Excalibur', 'Genie',
      'Ghost Ship', 'Griffin', 'Kraken', 'Leprechaun', 'Medusa',
      'Minotaur', 'Pegasus', 'Pirate', 'Potion', 'Sasquatch',
      'Sphinx', 'Teleportation', 'Unicorn', 'Werewolf', 'Yeti',
    ],
  },
];

export const CATEGORY_METAS: WordCategoryMeta[] = [
  {
    id: 'all',
    name: 'All Categories',
    description: 'Shuffled mix from every pack',
    wordCount: WORD_CATEGORIES.reduce((sum, c) => sum + c.words.length, 0),
  },
  ...WORD_CATEGORIES.map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    wordCount: c.words.length,
  })),
  {
    id: 'custom',
    name: 'Custom Words',
    description: 'Use your own room word list',
    wordCount: 0,
  },
];

export function pickRandomWord(
  categoryId: string,
  customWords: string[],
  usedWords: Set<string>
): { word: string; categoryName: string; resetUsed: boolean } {
  let pool: { word: string; categoryName: string }[] = [];

  if (categoryId === 'custom') {
    const cleaned = customWords
      .map((w) => w.trim())
      .filter((w) => w.length >= 2 && w.length <= 40);
    if (cleaned.length > 0) {
      pool = cleaned.map((word) => ({ word, categoryName: 'Custom Pack' }));
    }
  }

  if (pool.length === 0) {
    const categories =
      categoryId === 'all' || categoryId === 'custom'
        ? WORD_CATEGORIES
        : WORD_CATEGORIES.filter((c) => c.id === categoryId);

    const activeCats = categories.length > 0 ? categories : WORD_CATEGORIES;
    for (const cat of activeCats) {
      for (const word of cat.words) {
        pool.push({ word, categoryName: cat.name });
      }
    }
  }

  let available = pool.filter((item) => !usedWords.has(item.word.toLowerCase()));
  let resetUsed = false;
  if (available.length === 0) {
    available = pool;
    resetUsed = true;
  }

  const chosen = available[Math.floor(Math.random() * available.length)];
  return {
    word: chosen.word,
    categoryName: chosen.categoryName,
    resetUsed,
  };
}
