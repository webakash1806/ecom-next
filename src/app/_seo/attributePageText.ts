import type { AttributePageType } from '@/helpers/catalog.helpers';

import type { ApiAttributePageDetails } from './site';

/** Title and description of a list page, from what it really sells. */
export const getAttributePageText = (
  type: AttributePageType,
  { name, productCount, mainCategories = [] }: Omit<ApiAttributePageDetails, 'slug'>
) => {
  const hasSpares = mainCategories.includes('spare-parts');
  const hasInk = mainCategories.includes('printer-consumables');

  // "Brother HL 2040 Printer" says it already.
  const spares = /printer|plotter|scanner|copier/i.test(name) ? 'Spare Parts' : 'Printer Spare Parts';
  const ending = hasSpares ? `${spares}${hasInk ? ' & Cartridges' : ''}` : hasInk ? 'Ink & Toner Cartridges' : '';

  const kinds = [
    ...(hasSpares ? ['spare parts'] : []),
    ...(hasInk ? ['ink, toner and cartridges'] : []),
    ...(mainCategories.includes('printers') ? ['printers'] : []),
  ];
  return {
    title: type === 'compatible-model' && ending ? `${name} ${ending}` : name,
    description: productCount
      ? `Shop ${productCount} ${productCount === 1 ? 'product' : 'products'} for ${name} online at Printer Point${kinds.length ? `: ${kinds.join(', ')}` : ''}. See prices and stock.`
      : `Shop printers, spares, ink and toner for ${name} online at the best prices.`,
  };
};
