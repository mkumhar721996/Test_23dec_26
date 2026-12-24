import { Injectable } from '@nestjs/common';
import { CatalogueRepository } from './catalogue.repository';
import { Product } from './product';

// Sample Hindi catalogue until catalogue storage (PostgreSQL, ADR-0004) exists.
const PRODUCTS: Product[] = [
  { id: 'p-1', name: 'असम चाय पत्ती 500 ग्राम', description: 'कड़क स्वाद वाली दानेदार चाय', price: 285, currency: 'INR' },
  { id: 'p-2', name: 'मसाला चाय मिश्रण', description: 'इलायची और अदरक के साथ, चाय का स्वाद दोगुना', price: 160, currency: 'INR' },
  { id: 'p-3', name: 'स्टील का कप सेट', description: 'गरम चाय और कॉफ़ी के लिए 6 कप', price: 449, currency: 'INR' },
  { id: 'p-4', name: 'कुल्हड़ चाय कप (12 पीस)', description: 'मिट्टी के पारंपरिक कुल्हड़', price: 340, currency: 'INR' },
  { id: 'p-5', name: 'स्टील की प्लेट', description: 'रोज़ के खाने के लिए मज़बूत थाली', price: 220, currency: 'INR' },
];

@Injectable()
export class InMemoryCatalogueRepository implements CatalogueRepository {
  async listProducts(): Promise<Product[]> {
    return PRODUCTS;
  }
}
