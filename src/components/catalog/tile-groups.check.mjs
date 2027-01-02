// Run: node src/components/catalog/tile-groups.check.mjs
import assert from 'node:assert';
import { registerHooks } from 'node:module';

// The addresses are not checked here, so a small stand-in will do.
const paths = 'export const getBrandPath = (s) => s, getCategoryPath = (s) => s;';
registerHooks({
  resolve: (name, context, next) =>
    name.startsWith('@/')
      ? { url: `data:text/javascript,${encodeURIComponent(paths)}`, shortCircuit: true }
      : next(name, context),
});
const { filterGroups, readableName, toBrandGroups, toCategoryGroups } = await import('./tile-groups.ts');

let id = 0;
const node = (name, productCount = 0, children = []) => ({
  id: ++id,
  name,
  slug: name.toLowerCase(),
  productCount,
  imageUrl: null,
  children,
});
const names = (list) => list.map(({ name }) => name);

const categories = toCategoryGroups([
  node('PROJECTORS', 49, [node('LED Projector')]),
  node('SPARE PARTS', 90, [node('Belt', 5), node('Roller', 70), node('Arm', 5)]),
]);
assert.deepEqual(names(categories), ['Spare Parts', 'Projectors']);
assert.deepEqual(names(categories[0].tiles), ['Roller', 'Arm', 'Belt']);
assert.equal(filterGroups(categories, '  ').length, 2);
assert.deepEqual(names(filterGroups(categories, 'ROLL')[0].tiles), ['Roller']);
assert.equal(filterGroups(categories, 'spare')[0].tiles.length, 3, 'a matching group stays whole');
assert.equal(filterGroups(categories, 'zzz').length, 0);

const brands = toBrandGroups(['Zebra', 'HP', 'Canon', '3M', 'epson'].map((name, i) => node(name, i)));
assert.deepEqual(names(brands), ['Top brands', 'All brands']);
assert.equal(names(brands[0].tiles)[0], 'epson');
assert.deepEqual(names(brands[1].tiles), ['3M', 'Canon', 'epson', 'HP', 'Zebra']);
assert.equal(filterGroups(brands, 'hp').flatMap((group) => group.tiles).length, 1, 'found once');

assert.equal(readableName('SPARE PARTS'), 'Spare Parts');
assert.equal(readableName('LED Projector'), 'LED Projector');
assert.equal(readableName('POS'), 'POS');
console.log('tile-groups: ok');
