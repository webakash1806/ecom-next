const normalizeBrandName = (name: string) => name.trim().toLowerCase();

const BRAND_LOGO_ENTRIES: Array<[string, string]> = [
  ['Brother', 'https://etasi.org/staging/storage/app/public/brand/PrinterPoint-Brother-Logo.jpg'],
  ['Canon', 'https://etasi.org/staging/storage/app/public/brand/canon_logo.png'],
  ['Epson', 'https://etasi.org/staging/storage/app/public/brand/Logo-Epson.jpg'],
  ['HP', 'https://etasi.org/staging/storage/app/public/brand/hp-logo.png'],
  ['Konica Minolta', 'https://etasi.org/staging/storage/app/public/brand/Konica_Minolta.svg_.png'],
  ['Kyocera', 'https://etasi.org/staging/storage/app/public/brand/kyocera-logo.jpg'],
  [
    'Bird Brand',
    'https://etasi.org/staging/storage/app/public/brand/2025-11-16-6919fc31dd31a.webp',
  ],
  ['Samsung', 'https://etasi.org/staging/storage/app/public/brand/samsung-classic-text-logo-6.png'],
  ['VMS', 'https://etasi.org/staging/storage/app/public/brand/vms-logo-500x500.jpg'],
  ['Xerox', 'https://etasi.org/staging/storage/app/public/brand/new-xerox-logo.png'],
];

const brandLogoMap = BRAND_LOGO_ENTRIES.reduce<Record<string, string>>((acc, [name, url]) => {
  acc[normalizeBrandName(name)] = url;
  return acc;
}, {});

export const getBrandLogoUrl = (brandName: string): string | null => {
  return brandLogoMap[normalizeBrandName(brandName)] ?? null;
};
