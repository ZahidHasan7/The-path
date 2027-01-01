import { seedLicences } from './licence';
import { seedTaxonomy } from './taxonomy';
import { seedItems } from './items';
import { seedPractices } from './practices';

export { seedLicences, seedLicence } from './licence';
export { seedTaxonomy, seedTaxonomies } from './taxonomy';
export { seedItems, seedItem } from './items';
export { seedPractices, seedPractice } from './practices';

export async function seedAll(db: any): Promise<void> {
  await seedLicences(db);
  await seedTaxonomy(db);
  await seedItems(db);
  await seedPractices(db);
}

export const seedFixtures = seedAll;
export default seedAll;
