import { KNOWN_SERVICES, GAP_DEFINITIONS } from '../src/constants/gaps';
console.log('services the AI is allowed to return:');
console.log('  ' + KNOWN_SERVICES.join(', '));
console.log('\ntotal services:', KNOWN_SERVICES.length);
console.log('\ngaps:', GAP_DEFINITIONS.map((g) => g.id).join(', '));
