// Run in etasi-backend-api (it has ts-node): npx ts-node -T ../client-next/src/app/_seo/listPageText.check.ts
import assert from 'node:assert';

import { getAttributePageText, getBrandText } from './listPageText';

const title = (name: string, mainCategories?: string[], type: 'compatible-model' | 'product-code' | 'compatible-brand' = 'compatible-model') =>
  getAttributePageText(type, { name, productCount: 2, mainCategories }).title;

assert.equal(title('HP P3015', ['spare-parts']), 'HP P3015 Printer Spare Parts');
assert.equal(title('Epson L360', ['printer-consumables', 'spare-parts', 'printers']), 'Epson L360 Printer Spare Parts & Cartridges');
assert.equal(title('HP 6830', ['printer-consumables']), 'HP 6830 Ink & Toner Cartridges');
assert.equal(title('Brother HL 2040 Printer', ['spare-parts']), 'Brother HL 2040 Printer Spare Parts');
// Only the printer itself, an older server, or not a model page
assert.equal(title('Canon LBP6030W', ['printers']), 'Canon LBP6030W');
assert.equal(title('Epson L360'), 'Epson L360');
assert.equal(title('LC47Y', ['printer-consumables'], 'product-code'), 'LC47Y');
assert.match(
  getAttributePageText('compatible-model', { name: 'HP P3015', productCount: 1, mainCategories: ['spare-parts'] }).description,
  /^Shop 1 product for HP P3015 online at Printer Point: spare parts\./
);

const ALL = ['spare-parts', 'printer-consumables', 'printers'];
assert.equal(title('HP', ALL, 'compatible-brand'), 'Spare Parts & Cartridges for HP Printers');
assert.equal(title('BenQ', ['projectors-home-theater', 'spare-parts'], 'compatible-brand'), 'Spare Parts for BenQ Projectors');
assert.equal(title('Fujitsu', ['spare-parts'], 'compatible-brand'), 'Spare Parts for Fujitsu');
assert.equal(title('AXEL', ['printer-consumables'], 'compatible-brand'), 'Ink & Toner Cartridges for AXEL Printers');
assert.equal(title('N/A', ALL, 'compatible-brand'), 'N/A');

const brand = (name: string, mainCategories?: string[]) => getBrandText({ name, productCount: 5038, mainCategories });
assert.equal(brand('HP', ALL).title, 'HP Printers, Spare Parts & Cartridges');
assert.equal(brand('HP', ALL).description, 'Shop 5,038 HP products online at Printer Point: printers, spare parts, ink, toner and cartridges. See prices and stock.');
assert.equal(brand('Fujitsu', ['spare-parts']).title, 'Fujitsu Spare Parts');
assert.equal(brand('BenQ', ['projectors-home-theater', 'spare-parts']).title, 'BenQ Projectors & Spare Parts');
assert.equal(brand('AXEL', ['printer-consumables']).title, 'AXEL Ink & Toner Cartridges');
assert.equal(brand('X', ['printers', 'printer-consumables']).title, 'X Printers, Ink & Toner Cartridges');
assert.equal(brand('N/A', ALL).title, 'N/A');
assert.equal(brand('Old server').title, 'Old server');
console.log('list page text: ok');
