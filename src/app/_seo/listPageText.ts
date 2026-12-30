import type { AttributePageType } from '@/helpers/catalog.helpers';

import type { ApiAttributePageDetails } from './site';

type ListPage = Omit<ApiAttributePageDetails, 'slug'>;

const joinWords = (words: string[]) => words.join(', ').replace(/, ([^,]*)$/, ' & $1');

/** What the list sells, as words for its title and its description. */
const getSoldText = (mainCategories: string[] = []) => {
  const has = (slug: string) => mainCategories.includes(slug);
  const hasSpares = has('spare-parts');
  const hasInk = has('printer-consumables');
  const hasPrinters = has('printers');
  const hasProjectors = has('projectors-home-theater');
  return {
    hasSpares,
    hasInk,
    supplies: hasSpares
      ? ['Spare Parts', ...(hasInk ? ['Cartridges'] : [])]
      : hasInk
        ? ['Ink & Toner Cartridges']
        : [],
    // The few projectors of a printer brand are left to the description.
    machine: !hasPrinters && hasProjectors ? 'Projectors' : 'Printers',
    hasMachines: hasPrinters || hasProjectors,
    kinds: [
      ...(hasPrinters ? ['printers'] : []),
      ...(hasProjectors ? ['projectors'] : []),
      ...(hasSpares ? ['spare parts'] : []),
      ...(hasInk ? ['ink, toner and cartridges'] : []),
    ],
  };
};

const getDescription = (subject: string, count: number, kinds: string[]) =>
  `Shop ${count.toLocaleString('en-IN')} ${subject} online at Printer Point${kinds.length ? `: ${kinds.join(', ')}` : ''}. See prices and stock.`;

/** Title and description of a model, product code or compatible brand page, from what it really sells. */
export const getAttributePageText = (
  type: AttributePageType,
  { name, productCount, mainCategories }: ListPage
) => {
  const { hasSpares, hasInk, hasMachines, supplies, machine, kinds } = getSoldText(mainCategories);
  const sold = joinWords(supplies);

  let title = name;
  if (sold && name !== 'N/A') {
    // Spare parts alone can be for scanners, as Fujitsu's are.
    if (type === 'compatible-brand') title = `${sold} for ${name}${hasMachines || hasInk ? ` ${machine}` : ''}`;
    // "Brother HL 2040 Printer" says it already.
    if (type === 'compatible-model') {
      title = `${name} ${hasSpares && !/printer|plotter|scanner|copier/i.test(name) ? 'Printer ' : ''}${sold}`;
    }
  }
  return {
    title,
    description: productCount
      ? getDescription(`${productCount === 1 ? 'product' : 'products'} for ${name}`, productCount, kinds)
      : `Shop printers, spares, ink and toner for ${name} online at the best prices.`,
  };
};

/** Title and description of a brand page, used when the admin's SEO box is empty. */
export const getBrandText = ({ name, productCount, mainCategories }: ListPage) => {
  const { supplies, machine, hasMachines, kinds } = getSoldText(mainCategories);
  // "Pantum Printers, Ink & Toner Cartridges", not "Printers & Ink & Toner Cartridges"
  const sold = joinWords([...(hasMachines ? [machine] : []), ...supplies]).replace(/ & (Ink &)/, ', $1');
  return {
    title: sold && name !== 'N/A' ? `${name} ${sold}` : name,
    description:
      productCount && kinds.length
        ? getDescription(`${name} ${productCount === 1 ? 'product' : 'products'}`, productCount, kinds)
        : `Shop genuine ${name} printers, ink, toner and spares online.`,
  };
};
