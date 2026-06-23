require('dotenv/config');
const { PrismaService } = require('./dist/src/core/prisma/prisma.service');
(async () => {
  const prisma = new PrismaService();
  try {
    const errorDocs = await prisma.document.findMany({
      where: { status: 'ERROR' },
      include: { chunks: true },
      orderBy: { createdAt: 'desc' },
    });
    console.log('ERROR_DOC_COUNT:', errorDocs.length);
    if (errorDocs.length > 0) {
      console.log(JSON.stringify(errorDocs, null, 2));
    }
  } catch (err) {
    console.error(err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
})();
