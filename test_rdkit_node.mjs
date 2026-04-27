import initRDKitModule from '@rdkit/rdkit/dist/RDKit_minimal.js';

const RDKit = await initRDKitModule();
const mol = RDKit.get_mol('c1ccccc1');

console.log('get_smiles:', mol.get_smiles());

// Check if get_kekule_smiles exists
console.log('has get_kekule_smiles:', typeof mol.get_kekule_smiles);

try {
  console.log('get_kekule_smiles:', mol.get_kekule_smiles());
} catch(e) {
  console.log('get_kekule_smiles ERROR:', e.message);
}

// List all smiles-related methods
const proto = Object.getPrototypeOf(mol);
const methods = Object.getOwnPropertyNames(proto)
  .filter(m => /smiles|kekul/i.test(m))
  .sort();
console.log('SMILES/kekule methods:', methods);

mol.delete();
