require('dotenv/config');
const { PrismaService } = require('./dist/src/core/prisma/prisma.service');
(async () => {
  const prisma = new PrismaService();
  try {
    const doc = await prisma.document.findUnique({
      where: { id: 'd5234ae0-5f73-4163-96d5-f6af1c40f92e' },
      include: { chunks: true },
    });
    console.log('DOC FULL:', JSON.stringify(doc, null, 2));
  } catch (err) {
    console.error(err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
})();
