import { PrismaClient, type Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log('Seeding database...');

  const passwordHash = await bcrypt.hash('password123', 10);

  // Create two creators
  const creatorA = await prisma.creator.upsert({
    where: { email: 'alice@wellspring.dev' },
    update: {},
    create: { email: 'alice@wellspring.dev', passwordHash, name: 'Alice Chen' },
  });

  const creatorB = await prisma.creator.upsert({
    where: { email: 'bob@wellspring.dev' },
    update: {},
    create: { email: 'bob@wellspring.dev', passwordHash, name: 'Bob Martinez' },
  });

  // --- Creator A: 3 programs ---
  const programA1 = await prisma.program.upsert({
    where: { id: 'seed-program-a1' },
    update: {},
    create: {
      id: 'seed-program-a1',
      creatorId: creatorA.id,
      title: 'Morning Mindfulness',
      description: 'A 4-week program to build a morning meditation habit.',
      isPublished: true,
    },
  });

  const programA2 = await prisma.program.upsert({
    where: { id: 'seed-program-a2' },
    update: {},
    create: {
      id: 'seed-program-a2',
      creatorId: creatorA.id,
      title: 'Stress Reset',
      description: 'Evidence-based techniques for managing work stress.',
      isPublished: false,
    },
  });

  const programA3 = await prisma.program.upsert({
    where: { id: 'seed-program-a3' },
    update: {},
    create: {
      id: 'seed-program-a3',
      creatorId: creatorA.id,
      title: '30-Day Sleep Reset',
      description: 'Improve your sleep quality in 30 days with guided sessions.',
      isPublished: true,
    },
  });

  // --- Creator B: 3 programs ---
  const programB1 = await prisma.program.upsert({
    where: { id: 'seed-program-b1' },
    update: {},
    create: {
      id: 'seed-program-b1',
      creatorId: creatorB.id,
      title: "Bob's Yoga Fundamentals",
      description: 'Learn the basics of yoga with proper form.',
      isPublished: true,
    },
  });

  const programB2 = await prisma.program.upsert({
    where: { id: 'seed-program-b2' },
    update: {},
    create: {
      id: 'seed-program-b2',
      creatorId: creatorB.id,
      title: 'Breathwork Mastery',
      description: 'Advanced breathing techniques for performance.',
      isPublished: true,
    },
  });

  const programB3 = await prisma.program.upsert({
    where: { id: 'seed-program-b3' },
    update: {},
    create: {
      id: 'seed-program-b3',
      creatorId: creatorB.id,
      title: 'Evening Wind Down',
      description: 'Relaxation routines before bed.',
      isPublished: false,
    },
  });

  // --- Sessions for Program A1 (10 sessions) ---
  const sessionsA1: Prisma.SessionCreateManyInput[] = Array.from({ length: 10 }, (_, i) => ({
    id: `seed-session-a1-${i + 1}`,
    programId: programA1.id,
    creatorId: creatorA.id,
    title: [
      'Welcome & Setting Intentions', 'Breath Awareness', 'Body Scan Basics',
      'Mindful Walking', 'Loving Kindness', 'Dealing with Distraction',
      'Morning Gratitude', 'Visualization Practice', 'Mindful Eating',
      'Integration & Next Steps',
    ][i] as string,
    order: i + 1,
    duration: 600 + i * 60,
    instructorName: 'Alice Chen',
    tags: ['meditation', 'mindfulness'],
  }));
  await prisma.session.createMany({ data: sessionsA1, skipDuplicates: true });

  // --- Sessions for Program A2 (8 sessions) ---
  const sessionsA2: Prisma.SessionCreateManyInput[] = Array.from({ length: 8 }, (_, i) => ({
    id: `seed-session-a2-${i + 1}`,
    programId: programA2.id,
    creatorId: creatorA.id,
    title: [
      'Understanding Stress', 'The Stress Response', 'Breathing Techniques',
      'Progressive Relaxation', 'Cognitive Reframing', 'Time Boundaries',
      'Movement Breaks', 'Building Resilience',
    ][i] as string,
    order: i + 1,
    duration: 900 + i * 120,
    instructorName: 'Alice Chen',
    tags: ['stress', 'wellness'],
  }));
  await prisma.session.createMany({ data: sessionsA2, skipDuplicates: true });

  // --- Sessions for Program A3 (10 sessions) ---
  const sessionsA3: Prisma.SessionCreateManyInput[] = Array.from({ length: 10 }, (_, i) => ({
    id: `seed-session-a3-${i + 1}`,
    programId: programA3.id,
    creatorId: creatorA.id,
    title: [
      'Sleep Assessment', 'Sleep Hygiene Basics', 'Blue Light & Screens',
      'Evening Routine Design', 'Body Temperature', 'Caffeine & Timing',
      'Sleep Environment', 'Guided Sleep Meditation', 'Troubleshooting Insomnia',
      'Maintenance Plan',
    ][i] as string,
    order: i + 1,
    duration: 720 + i * 90,
    instructorName: 'Alice Chen',
    tags: ['sleep', 'wellness'],
  }));
  await prisma.session.createMany({ data: sessionsA3, skipDuplicates: true });

  // --- Sessions for Program B1 (10 sessions) ---
  const sessionsB1: Prisma.SessionCreateManyInput[] = Array.from({ length: 10 }, (_, i) => ({
    id: `seed-session-b1-${i + 1}`,
    programId: programB1.id,
    creatorId: creatorB.id,
    title: [
      'Sun Salutation Intro', 'Mountain Pose & Alignment', 'Forward Folds',
      'Warrior Series', 'Balance Poses', 'Hip Openers',
      'Twists & Detox', 'Backbends Safely', 'Inversions Prep',
      'Full Flow Practice',
    ][i] as string,
    order: i + 1,
    duration: 1800 + i * 120,
    instructorName: 'Bob Martinez',
    tags: ['yoga', 'fitness'],
  }));
  await prisma.session.createMany({ data: sessionsB1, skipDuplicates: true });

  // --- Sessions for Program B2 (10 sessions) ---
  const sessionsB2: Prisma.SessionCreateManyInput[] = Array.from({ length: 10 }, (_, i) => ({
    id: `seed-session-b2-${i + 1}`,
    programId: programB2.id,
    creatorId: creatorB.id,
    title: [
      'Diaphragmatic Breathing', 'Box Breathing', '4-7-8 Technique',
      'Alternate Nostril', 'Wim Hof Method Intro', 'Breath Holds',
      'Breathing for Focus', 'Breathing for Sleep', 'Breathing for Energy',
      'Advanced Patterns',
    ][i] as string,
    order: i + 1,
    duration: 600 + i * 60,
    instructorName: 'Bob Martinez',
    tags: ['breathwork', 'performance'],
  }));
  await prisma.session.createMany({ data: sessionsB2, skipDuplicates: true });

  // --- Sessions for Program B3 (8 sessions) ---
  const sessionsB3: Prisma.SessionCreateManyInput[] = Array.from({ length: 8 }, (_, i) => ({
    id: `seed-session-b3-${i + 1}`,
    programId: programB3.id,
    creatorId: creatorB.id,
    title: [
      'Gentle Stretching', 'Restorative Yoga', 'Body Scan',
      'Sound Bath', 'Yoga Nidra', 'Gratitude Journaling',
      'Gentle Movement', 'Deep Relaxation',
    ][i] as string,
    order: i + 1,
    duration: 1200 + i * 180,
    instructorName: 'Bob Martinez',
    tags: ['relaxation', 'evening'],
  }));
  await prisma.session.createMany({ data: sessionsB3, skipDuplicates: true });

  console.log('Seed complete.');
  console.log('Creator A: alice@wellspring.dev / password123');
  console.log('Creator B: bob@wellspring.dev  / password123');
  console.log(`Creator A ID: ${creatorA.id} — 3 programs, 28 sessions`);
  console.log(`Creator B ID: ${creatorB.id} — 3 programs, 28 sessions`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
