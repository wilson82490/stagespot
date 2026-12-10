import './config/env.js';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Space from './models/Space.js';
import Booking from './models/Booking.js';

const image = (photoId) =>
  `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=1400&q=80`;

// Real venues. Rehearsal prices are the public hourly rates from each room's site.
// Theaters and galleries do not publish an hourly StageSpot rate, so those figures
// are demo prices for trying the booking flow. Photos are stand-ins, not the rooms.
const spaces = [
  {
    title: 'Casamedusa',
    description:
      'A real rehearsal room in Baggio, Milan, at Via Quinto Romano 17. Casamedusa publishes €12 per hour on weekday afternoons, €15 after 19:00, and €18 at weekends, with a two-hour minimum. The catalog uses the €15 evening rate. The room is about 16 square metres, with its own air conditioning and Wi-Fi. Photos are stand-ins.',
    category: 'SALA_PROVA',
    pricePerHour: 15,
    address: 'Via Quinto Romano 17, Milan',
    coordinates: [9.086372, 45.464133],
    equipment: ['Backline', 'Air conditioning', 'Wi-Fi', '16 sqm'],
    images: [image('photo-1598488035139-bdbb2231ce04'), image('photo-1511379938547-c1f69419868d')],
  },
  {
    title: 'Mare Culturale Urbano',
    description:
      'The rehearsal room at mare culturale urbano, Cascina Torrette, Via Quinto Cenni 11 in Milan. The room is sound-treated and listed at €15 per hour, bookable from 9:30 to midnight, with a drum kit, amplifiers, microphones, and a mixer. Photos are stand-ins.',
    category: 'SALA_PROVA',
    pricePerHour: 15,
    address: 'Via Quinto Cenni 11, Milan',
    coordinates: [9.12465, 45.469312],
    equipment: ['Drum kit', 'Amplifiers', 'Microphones', 'Mixer'],
    images: [image('photo-1514320291840-2e0a9bf2a9ae'), image('photo-1511671782779-c97d3d27a1d4')],
  },
  {
    title: 'RS Music',
    description:
      'A real rehearsal studio at Viale Sondrio 3, Milan, a short walk from the Sondrio metro stop. RS Music publishes €17 per hour on weekday afternoons and €19 in the evening and on Saturday. This listing uses the €17 rate. Rooms are air-conditioned, with Wi-Fi and microphones on request. Photos are stand-ins.',
    category: 'SALA_PROVA',
    pricePerHour: 17,
    address: 'Viale Sondrio 3, Milan',
    coordinates: [9.200343, 45.489879],
    equipment: ['Air conditioning', 'Wi-Fi', 'Microphones', 'Digital piano on request'],
    images: [image('photo-1493225457124-a3eb161ffa5f'), image('photo-1470229722913-7c0e2dbbafd3')],
  },
  {
    title: 'Teatro Franco Parenti',
    description:
      'A real theater at Via Pier Lombardo 14, Milan, near Porta Romana. This is the working house, not a made-up room. The hourly price is a StageSpot demo rate so the booking flow can be tried. It is not a ticket price and not a rate published by the theater. Photos are stand-ins.',
    category: 'TEATRO',
    pricePerHour: 80,
    address: 'Via Pier Lombardo 14, Milan',
    coordinates: [9.206311, 45.454296],
    equipment: ['Stage', 'House seats', 'Box office'],
    images: [image('photo-1503095396549-807759245b35'), image('photo-1507676184212-d03ab07a01bf')],
  },
  {
    title: 'Teatro Vascello, Sala Studio',
    description:
      'The real 40-seat studio in the basement of Teatro Vascello, Via Giacinto Carini 78, Rome. The theater uses it for emerging companies, rehearsals, and workshops. The hourly price is a StageSpot demo rate, not a fee published by the theater. Photos are stand-ins.',
    category: 'TEATRO',
    pricePerHour: 45,
    address: 'Via Giacinto Carini 78, Rome',
    coordinates: [12.460607, 41.882468],
    equipment: ['40 seats', 'Rehearsal studio', 'Workshops'],
    images: [image('photo-1514306191717-452ec28c7814'), image('photo-1483412033650-1015ddeb83d1')],
  },
  {
    title: 'Nervesa Gallery',
    description:
      'A real 40-square-metre exhibition room at Via Nervesa 12, Milan, in a former industrial courtyard near Fondazione Prada. The gallery rents it for shows, installations, and pop-ups, with track lighting and a hanging system. No public hourly rate was found, so the price here is a StageSpot demo rate. Photos are stand-ins.',
    category: 'SPAZIO_ESPOSITIVO',
    pricePerHour: 40,
    address: 'Via Nervesa 12, Milan',
    coordinates: [9.217342, 45.444351],
    equipment: ['40 sqm', 'Track lighting', 'Hanging system', 'Street gate'],
    images: [image('photo-1577720643272-265f09367456'), image('photo-1536924940846-227afb31e2a5')],
  },
  {
    title: 'Casa Abitata',
    description:
      'A real gallery at Via Montebello 22, Florence, about fifty metres from Piazza Ognissanti. Casa Abitata rents the ground-floor room for exhibitions and events, with a minimum of one day. The hourly figure is a StageSpot demo rate, not their daily rental. Ceilings are about 4.5 metres. Photos are stand-ins.',
    category: 'SPAZIO_ESPOSITIVO',
    pricePerHour: 50,
    address: 'Via Montebello 22, Florence',
    coordinates: [11.243655, 43.773399],
    equipment: ['Street windows', '4.5 m ceilings', 'Air conditioning', 'Loading entrance'],
    images: [image('photo-1577083552431-6e5fd01aa342'), image('photo-1572947650440-e8a97ef053b2')],
  },
  {
    title: 'Teatro delle Moline',
    description:
      'A real ERT theater at Via delle Moline 1/b, Bologna, in the university quarter. The box office opens before performances. The hourly price is a StageSpot demo rate so a booking can be tried. It is not a ticket price. Photos are stand-ins.',
    category: 'TEATRO',
    pricePerHour: 55,
    address: 'Via delle Moline 1/b, Bologna',
    coordinates: [11.34803, 44.497915],
    equipment: ['Stage', 'House seats', 'Box office'],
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
