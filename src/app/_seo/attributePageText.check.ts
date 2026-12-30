// Run in etasi-backend-api (it has ts-node): npx ts-node -T ../client-next/src/app/_seo/attributePageText.check.ts
import assert from 'node:assert';

import { getAttributePageText } from './attributePageText';

const title = (name: string, mainCategories?: string[], type: 'compatible-model' | 'product-code' = 'compatible-model') =>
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
console.log('attribute page text: ok');
