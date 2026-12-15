/**
 * Optional demo data for a walkthrough or a recorded demo.
 *
 *   npm run seed:demo
 *
 * Adds a few resources and some bookings for a demo member
 * (demo@slotwise.local / Demo@12345). Safe to run more than once:
 * it skips anything that already exists.
 */
const { connectDatabase, disconnectDatabase } = require('../config/db');
const { config, assertConfig, assertAdminPassword } = require('../config/env');
const User = require('../models/User');
const Resource = require('../models/Resource');
const Booking = require('../models/Booking');
const { todayKey, addDays } = require('../utils/dateTime');

const RESOURCES = [
  {
    name: 'Aurora Seminar Hall',
    description:
      'Large air-conditioned hall with a stage, lectern and ceiling-mounted projector. Used for guest lectures, department events and workshops.',
    category: 'Seminar Hall',
    location: 'Main Block, Floor 2',
    capacity: 220,
    openTime: '08:00',
    closeTime: '20:00',
  },
  {
    name: 'Innovation Lab',
    description:
      'Open lab for hardware prototypes and project builds. Twenty workbenches with power and network points.',
    category: 'Laboratory',
    location: 'Engineering Block, Floor 1',
    capacity: 40,
    openTime: '09:00',
    closeTime: '18:00',
  },
  {
    name: 'Boardroom',
    description:
      'Twelve-seat meeting room with video conferencing, whiteboard and a 65 inch display.',
    category: 'Conference Room',
    location: 'Administration Block, Floor 3',
    capacity: 12,
    openTime: '09:00',
    closeTime: '18:00',
  },
  {
    name: 'Portable Projector 4K',
    description:
      'Portable laser projector with HDMI and wireless casting. Collected from the AV desk.',
    category: 'Projector',
    location: 'AV Desk, Library',
    capacity: 1,
    openTime: '08:00',
    closeTime: '21:00',
  },
  {
    name: 'Study Room B',
    description:
      'Quiet group study room with a round table, six chairs and a whiteboard.',
    category: 'Meeting Room',
    location: 'Library, Floor 1',
    capacity: 6,
    openTime: '08:00',
    closeTime: '22:00',
  },
];

async function findOrCreateAdmin() {
  const email = config.admin.email.toLowerCase();
  let admin = await User.findOne({ email });
  if (!admin) {
    admin = await User.create({
      name: config.admin.name,
      email,
      passwordHash: await User.hashPassword(config.admin.password),
      role: 'admin',
    });
    console.log('[seed] created administrator.');
  }
  return admin;
}

async function findOrCreateDemoMember() {
  const email = 'demo@slotwise.local';
  let member = await User.findOne({ email });
  if (!member) {
    member = await User.create({
      name: 'Demo Member',
      email,
      passwordHash: await User.hashPassword('Demo@12345'),
      role: 'member',
    });
    console.log(`[seed] created member ${email}`);
  }
  return member;
}

async function seedDemo() {
  assertConfig();
  assertAdminPassword();
  await connectDatabase();

  const admin = await findOrCreateAdmin();
  const member = await findOrCreateDemoMember();

  const resources = [];
  for (const data of RESOURCES) {
    let resource = await Resource.findOne({ name: data.name });
    if (!resource) {
      resource = await Resource.create({ ...data, createdBy: admin._id });
      console.log(`[seed] created resource ${data.name}`);
    }
    resources.push(resource);
  }

  const today = todayKey(new Date(), config.timeZone);
  const samples = [
    { resource: resources[0], date: addDays(today, 2), startTime: '10:00', endTime: '12:00', purpose: 'Guest lecture on distributed systems' },
    { resource: resources[1], date: addDays(today, 3), startTime: '09:00', endTime: '11:00', purpose: 'Robotics club prototype testing' },
    { resource: resources[2], date: addDays(today, 1), startTime: '14:00', endTime: '15:00', purpose: 'Project review with mentor' },
  ];

  for (const sample of samples) {
    const exists = await Booking.findOne({
      user: member._id,
      resource: sample.resource._id,
      date: sample.date,
      startTime: sample.startTime,
    });
    if (!exists) {
      await Booking.create({ ...sample, resource: sample.resource._id, user: member._id, status: 'confirmed' });
      console.log(`[seed] created booking ${sample.resource.name} ${sample.date} ${sample.startTime}`);
    }
  }

  console.log('\n[seed] demo data ready');
  await disconnectDatabase();
}

seedDemo()
  .then(() => process.exit(0))
  .catch(async (error) => {
    console.error('[seed] failed:', error.message);
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  });
