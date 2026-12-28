import type { Metadata } from 'next';
import { Link } from 'react-router-dom';

import HomeLayout from '@/Layout/HomeLayout';
import { JsonLd } from '@/app/_seo/JsonLd';
import { getBreadcrumbJsonLd, getShopSettings } from '@/app/_seo/site';
import { getPolicyPagePath } from '@/helpers/policy.helpers';

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Printer Point is an online shop for printers, printer spare parts, ink and toner. A unit of ETASI Group in Moga, Punjab, taking orders online since 2017.',
  alternates: { canonical: '/about-us' },
};

// The figures were counted on 28 December 2026 and rounded down: 44,602 delivered orders (first
// order 5 October 2017) to 28 states and 9,256 PIN codes; 11,667 products from 46 brands.
export default async function Page() {
  const { company, contact } = await getShopSettings();
  const address = [
    company.addressLine1,
    company.addressLine2,
    company.city,
    [company.state, company.postcode].filter(Boolean).join(' '),
    company.country,
  ].filter(Boolean);

  return (
    <>
      <JsonLd data={getBreadcrumbJsonLd([{ name: 'About Us', path: '/about-us' }])} />
      <HomeLayout>
        <section className="mx-auto w-full max-w-[1200px] px-3 py-6 md:px-4 md:py-8">
          <article className="max-w-[72ch] text-base leading-7 text-slate-700 [&_a]:text-[#1f5f99] [&_a]:underline [&_a]:underline-offset-2 [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-[#1b2f4b] [&_li]:my-1 [&_p]:my-3 [&_ul]:list-disc [&_ul]:pl-6">
            <h1 className="mb-4 text-2xl font-semibold text-[#1b2f4b] md:text-3xl">About Printer Point</h1>
            <p>
              Printer Point is an online shop for printers, printer spare parts, ink and toner. We are a unit of
              ETASI Group, based in Moga, Punjab.
            </p>
            <p>
              We have been taking orders online since October 2017. Since then we have delivered more than 44,000
              orders, reaching all 28 states of India and more than 9,000 PIN codes.
            </p>

            <h2>What we sell</h2>
            <p>
              Our shop lists more than 11,000 products from over 40 brands, including HP, Epson, Canon, Brother,
              Samsung, Kyocera, Xerox, Konica Minolta and Ricoh.
            </p>
            <ul>
              <li>
                <Link to="/product-category/spare-parts/">Spare parts</Link> for laser, inkjet, dot matrix and
                thermal printers, copiers and plotters: formatter boards, power supplies, print heads, rollers,
                gears, sensors, cables and more.
              </li>
              <li>
                <Link to="/product-category/printer-consumables/">Consumables</Link> such as ink and toner
                cartridges, ink bottles, toner powder and photo paper.
              </li>
              <li>
                <Link to="/product-category/printers/">Printers</Link>, including laser, inkjet, thermal and dot
                matrix models, and unboxed and refurbished printers.
              </li>
              <li>
                <Link to="/product-category/projectors-home-theater/">Projectors</Link>.
              </li>
            </ul>
            <p>
              Most of our products are new. Some are refurbished or used parts taken from other machines. Where a
              product has a Condition listed on its page, check it before you order.
            </p>

            <h2>Delivery and returns</h2>
            <p>
              We deliver across India, to major cities, small towns and villages. We also accept prepaid orders from
              select countries. See our <Link to={`${getPolicyPagePath('shipping-policy')}/`}>Shipping Policy</Link>{' '}
              for details.
            </p>
            <p>
              Returns depend on the type of product, so please read our{' '}
              <Link to={`${getPolicyPagePath('return-policy')}/`}>Return Policy</Link> before you order.
            </p>

            <h2>Talk to us</h2>
            <p>Our customer service team is available Monday to Saturday, 10 am to 6 pm IST.</p>
            <ul>
              {contact.phone ? (
                <li>
                  Phone:{' '}
                  <a href={`tel:${contact.phone}`}>{contact.phone.replace(/^\+91(?=\d{10}$)/, '+91 ')}</a>
                </li>
              ) : null}
              {contact.email ? (
                <li>
                  Email: <a href={`mailto:${contact.email}`}>{contact.email}</a>
                </li>
              ) : null}
              {address.length ? (
                <li>
                  Address: {[company.name, ...address].filter(Boolean).join(', ')}
                </li>
              ) : null}
            </ul>
          </article>
        </section>
      </HomeLayout>
    </>
  );
}
