const pdfParse = require('pdf-parse');
console.log('pdfParse type:', typeof pdfParse);
console.log('pdfParse keys:', Object.keys(pdfParse));
console.log('pdfParse default type:', pdfParse.default ? typeof pdfParse.default : 'undefined');
console.log('pdfParse default keys:', pdfParse.default ? Object.keys(pdfParse.default) : 'none');
