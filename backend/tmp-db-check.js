require('dotenv/config');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
(async () => {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error('DATABASE_URL is not set');
    process.exit(1);
  }
  const prisma = new PrismaClient({ adapter: new PrismaPg(dbUrl) });
  try {
    const docs = await prisma.document.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: { chunks: true },
    });
    console.log('Docs:', JSON.stringify(docs, null, 2));
  } catch (err) {
    console.error(err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
})();
