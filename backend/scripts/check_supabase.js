require('dotenv/config');
const { createClient } = require('@supabase/supabase-js');
const pdf = require('pdf-parse');

const supabaseUrl = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucket = process.env.S3_BUCKET;

if (!supabaseUrl || !serviceKey || !bucket) {
  console.error('Missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY or S3_BUCKET in .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey);

async function run() {
  console.log('Listing files in bucket:', bucket);
  let data, error;
  ({ data, error } = await supabase.storage.from(bucket).list('', { limit: 100 }));
  if (error) {
    console.error('List error:', error.message || error);
    process.exit(1);
  }
  console.log('Found', data.length, 'items');
  if (!data || data.length === 0) {
    console.log('Bucket empty — uploading a minimal test PDF as test.pdf');
    const minimalPdf = Buffer.from(`%PDF-1.1
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Contents 4 0 R >>
endobj
4 0 obj
<< /Length 44 >>
stream
BT /F1 24 Tf 50 100 Td (Hello PDF) Tj ET
endstream
endobj
xref
0 5
0000000000 65535 f 
0000000010 00000 n 
0000000060 00000 n 
0000000110 00000 n 
0000000170 00000 n 
trailer
<< /Root 1 0 R >>
startxref
250
%%EOF`);

    const uploadPath = 'test.pdf';
    const { data: uploadData, error: uploadErr } = await supabase.storage.from(bucket).upload(uploadPath, minimalPdf, { upsert: true });
    if (uploadErr) {
      console.error('Upload error:', uploadErr.message || uploadErr);
      process.exit(1);
    }
    console.log('Uploaded test.pdf');
    // refresh list
    const { data: data2 } = await supabase.storage.from(bucket).list('', { limit: 100 });
    if (!data2 || data2.length === 0) {
      console.error('Still no files after upload');
      process.exit(1);
    }
    data = data2;
  }

  const item = data[0];
  const filePath = item.name || item.path || item.id;
  console.log('Attempting download of:', filePath);

  const { data: download, error: dlErr } = await supabase.storage.from(bucket).download(filePath);
  if (dlErr) {
    console.error('Download error:', dlErr.message || dlErr);
    process.exit(1);
  }

  const arrayBuffer = await download.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // pdf-parse may export a function or a PDFParse class depending on version/packaging
  let parsed;
  if (typeof pdf === 'function') {
    parsed = await pdf(buffer);
  } else if (pdf && pdf.PDFParse) {
    const parser = new pdf.PDFParse({ data: buffer });
    const result = await parser.getText();
    parsed = { text: result?.text || result };
  } else if (pdf && pdf.default && typeof pdf.default === 'function') {
    parsed = await pdf.default(buffer);
  } else {
    throw new Error('Unsupported pdf-parse export shape');
  }

  console.log('Parsed text length:', parsed.text?.length ?? 0);
  console.log((parsed.text || '').slice(0, 500));
}

run().catch(err => {
  console.error('Script error:', err);
  process.exit(1);
});
