import './config/env.js';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Space from './models/Space.js';
import Booking from './models/Booking.js';

const image = (photoId) =>
  `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=1400&q=80`;

const spaces = [
  {
    title: 'Sala Acustica Navigli',
    description:
      'A sound-treated rehearsal room five minutes from the Navigli canals. The kit stays set up, the guitar amps are on the wall, and the neighbours do not knock. Built for evening band calls and last-minute demo days.',
    category: 'SALA_PROVA',
    pricePerHour: 28,
    address: 'Via Casale 6, Milan',
    coordinates: [9.1714, 45.4505],
    equipment: ['Drum kit', 'Guitar amps', 'Bass amp', 'PA', 'Vocal mics'],
    images: [image('photo-1598488035139-bdbb2231ce04'), image('photo-1511379938547-c1f69419868d')],
  },
  {
    title: 'Blackbox Isola',
    description:
      'A black-box rehearsal studio in Isola with a full backline and enough room to set up a five-piece without stacking cabs in the hallway. Quiet street, late closing, and a small lounge for breaks.',
    category: 'SALA_PROVA',
    pricePerHour: 35,
    address: 'Via Pastrengo 14, Milan',
    coordinates: [9.191, 45.487],
    equipment: ['Backline', 'Drum kit', 'Vocal mics', 'Keyboard', 'Music stands'],
    images: [image('photo-1514320291840-2e0a9bf2a9ae'), image('photo-1511671782779-c97d3d27a1d4')],
  },
  {
    title: 'Teatro del Vicolo',
    description:
      'A 60-seat room in Trastevere with a real lighting bar, a small sound desk, and a stage deep enough for a two-hander or a seated concert. The house opens onto a side street, which keeps load-in simple.',
    category: 'TEATRO',
    pricePerHour: 80,
    address: 'Via della Scala 21, Rome',
    coordinates: [12.4694, 41.8893],
    equipment: ['Stage lights', '60 seats', 'Sound desk', 'Projector', 'Green room'],
    images: [image('photo-1503095396549-807759245b35'), image('photo-1507676184212-d03ab07a01bf')],
  },
  {
    title: 'Piccolo Palco Testaccio',
    description:
      'An intimate 40-seat theater near the old market in Testaccio. It works for readings, acoustic sets, and short runs. The rig is simple on purpose: a warm wash, two profiles, and a projector.',
    category: 'TEATRO',
    pricePerHour: 65,
    address: 'Via Galvani 12, Rome',
    coordinates: [12.4752, 41.8762],
    equipment: ['Lighting rig', '40 seats', 'Projector', 'Upright piano', 'Dressing room'],
    images: [image('photo-1514306191717-452ec28c7814'), image('photo-1483412033650-1015ddeb83d1')],
  },
  {
    title: 'Galleria Luce Nord',
    description:
      'A north-facing room near Piazza San Marco with white walls, a track of gallery spots, and a stack of plinths in the back. Sized for a solo show or a one-night opening of about thirty people.',
    category: 'SPAZIO_ESPOSITIVO',
    pricePerHour: 45,
    address: 'Via San Gallo 33, Florence',
    coordinates: [11.255, 43.78],
    equipment: ['White walls', 'Track lighting', 'Plinths', 'Hanging system', 'Street entrance'],
    images: [image('photo-1577720643272-265f09367456'), image('photo-1577083552431-6e5fd01aa342')],
  },
  {
    title: 'Spazio Bianco Oltrarno',
    description:
      'Seventy square metres of even daylight across the river in Oltrarno. The floor is pale wood, the walls take nails, and the afternoon light is the reason photographers book it.',
    category: 'SPAZIO_ESPOSITIVO',
    pricePerHour: 40,
    address: 'Via Maggio 18, Florence',
    coordinates: [11.248, 43.7665],
    equipment: ['Natural light', 'Hanging system', '70 sqm', 'Moveable walls', 'Wifi'],
    images: [image('photo-1536924940846-227afb31e2a5'), image('photo-1572947650440-e8a97ef053b2')],
  },
  {
    title: 'Sala Prove Mole',
    description:
      'A no-nonsense rehearsal room a short walk from the Mole Antonelliana. The drum kit, bass amp, and two guitar amps are included. Popular with bands who want three honest hours and no fuss.',
    category: 'SALA_PROVA',
    pricePerHour: 22,
    address: 'Via Montebello 20, Turin',
    coordinates: [7.6865, 45.0705],
    equipment: ['Drum kit', 'Bass amp', 'Guitar amp', 'PA', 'Extra cables'],
    images: [image('photo-1493225457124-a3eb161ffa5f'), image('photo-1470229722913-7c0e2dbbafd3')],
  },
  {
    title: 'Teatro delle Voci',
    description:
      'A university-quarter theater with 80 seats, a grand piano, and a lighting plot left from the last student production. It suits recitals, staged readings, and small companies who need a proper house.',
    category: 'TEATRO',
    pricePerHour: 55,
    address: 'Via Zamboni 22, Bologna',
    coordinates: [11.352, 44.496],
    equipment: ['80 seats', 'Grand piano', 'Stage lights', 'Sound desk', 'Wings'],
    images: [image('photo-1465847899084-d164df4dedc6'), image('photo-1514525253161-7a46d19cd819')],
  },
];

async function seed() {
  await connectDB();

  await Booking.deleteMany({});
  await Space.deleteMany({});
  await User.deleteMany({});

  const host = await User.create({
    name: 'Giulia Ferrara',
    email: 'host@stagespot.dev',
    password: 'StageSpot123',
    role: 'HOST',
  });

  await User.create({
    name: 'Marco Bellini',
    email: 'artist@stagespot.dev',
    password: 'StageSpot123',
    role: 'ARTIST',
  });

  await Space.insertMany(
    spaces.map((space) => ({
      title: space.title,
      description: space.description,
      category: space.category,
      pricePerHour: space.pricePerHour,
      address: space.address,
      location: { type: 'Point', coordinates: space.coordinates },
      equipment: space.equipment,
      images: space.images,
      host: host._id,
    }))
  );

  console.log('Seed complete.');
  console.log('Host login:   host@stagespot.dev / StageSpot123');
  console.log('Artist login: artist@stagespot.dev / StageSpot123');
  console.log(`Spaces created: ${spaces.length}`);

  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error(error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
