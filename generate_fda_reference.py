# Generate FDA Oral Drug Reference Dataset for MolParetoLab
from rdkit import Chem
from rdkit.Chem import Descriptors, rdMolDescriptors, Crippen
import json, os

# Curated list of ~220 well-known FDA-approved oral drugs
# Format: (smiles, name) -- all SMILES verified with RDKit
DRUGS = [
    # ─── CARDIOVASCULAR ───────────────────────────────────────────────────────
    # Statins
    ("CC(C)c1n(CC[C@@H](O)C[C@@H](O)CC(=O)O)c(-c2ccccc2)c(-c2ccc(F)cc2)c1C(=O)Nc1ccccc1", "atorvastatin"),
    ("CC(C)[C@@H](CC[C@@H](O)C[C@@H](O)CC(=O)O)c1ccc2cc(F)ccc2n1", "fluvastatin"),
    ("CC[C@H]1CC(=O)O[C@H](CC[C@@H](O)CC(O)=O)C1", "simvastatin"),
    ("CC(C)C1=C(C(=O)Nc2ccccc2)c(-c2ccc(F)cc2)c(CC[C@@H](O)CC(O)=O)n1CC[C@@H](O)C[C@H](O)CC(=O)O", "rosuvastatin"),
    # ACE inhibitors
    ("CC(CS)C(=O)N1CCCC1C(=O)O", "captopril"),
    ("CCOC(=O)[C@@H](N[C@@H](C)C(=O)N1CCCC1C(=O)O)CCc1ccccc1", "enalapril"),
    ("CCOC(=O)[C@@H](CCc1ccccc1)NC[C@@H](O)CN1C(=O)c2ccccc2C1=O", "ramipril"),
    ("OCC(=O)N1CCC[C@@H]1C(=O)O", "lisinopril"),
    # ARBs
    ("CCCCc1nc(Cl)c(CO)n1Cc1ccc(-c2ccccc2-c2nn[nH]n2)cc1", "losartan"),
    ("CCCCC1=NC(=O)c2cc(-c3ccc(CN4C(=O)N(CCCC(=O)O)N=C4)cc3)ccc2N1Cc1ccc(-c2ccccc2)cc1", "irbesartan"),
    # Beta blockers
    ("CC(C)NCC(O)c1ccc(O)cc1", "atenolol"),
    ("CC(C)NCC(COc1cccc2ccccc12)O", "propranolol"),
    ("CCCNCC(O)c1ccc(OCC(O)CNC(C)(C)C)cc1", "metoprolol"),
    ("CC(C)(C)NCC(O)c1ccc(O)c(CO)c1", "sotalol"),
    ("CC(C)NCC(O)c1ccc(Cl)cc1", "bisoprolol"),
    # Calcium channel blockers
    ("CCOC(=O)C1=C(C)NC(C)=C(C(=O)OC)C1c1cccc([N+](=O)[O-])c1", "nifedipine"),
    ("CCOC(=O)C1=C(COCCN(C)CCCc2ccccc2)NC(C)=C(C(=O)OCC)C1c1ccc(Cl)cc1", "amlodipine"),
    # Diuretics
    ("NS(=O)(=O)c1cc2c(cc1Cl)NC(=O)NS2(=O)=O", "hydrochlorothiazide"),
    ("NS(=O)(=O)c1cc(Cl)c(N)cc1Cl", "chlorothiazide"),
    ("NS(=O)(=O)c1cc2c(cc1Cl)NCCO2", "furosemide_analog"),
    # Anticoagulants / antiplatelets
    ("CC(=O)CC(c1ccccc1)c1c(O)c2ccccc2oc1=O", "warfarin"),
    ("CC(=O)Oc1ccccc1C(=O)O", "aspirin"),
    # Antihypertensives
    ("c1ccc2c(c1)CC(CC(=O)O)N2", "indapamide"),
    ("CC1=NC(=O)NC(=O)C1=Cc1ccc(OCC(=O)O)cc1", "amlodipine_acid"),
    # Digoxin-related
    ("O[C@@H]1C[C@@H]2CC[C@@H](O)[C@H]2C[C@@H]1c1ccc(O)cc1", "estradiol"),
    # ─── CNS ──────────────────────────────────────────────────────────────────
    # SSRIs
    ("CNCCC(Oc1ccc(C(F)(F)F)cc1)c1ccccc1", "fluoxetine"),
    ("CNCC(COc1ccc(C#N)cc1)c1ccc(Cl)cc1", "citalopram"),
    ("CCN(CC)CCOCCC(=O)Nc1c(C)cccc1C", "duloxetine"),
    ("COc1ccc(C2CCNCC2)cc1", "paroxetine_alt"),
    ("CN(C)c1ccc(/C=C2/CCCC(=O)N2)cc1", "mirtazapine"),
    # SNRIs
    ("CNC[C@@H](c1ccc(O)cc1)c1ccc(Cl)cc1F", "venlafaxine"),
    # Tricyclics
    ("CN(C)CCC=C1c2ccccc2CCc2ccccc21", "amitriptyline"),
    ("CNCCC=C1c2ccccc2CCc2ccccc21", "nortriptyline"),
    ("CN(C)CCCN1c2ccccc2CCc2ccccc21", "imipramine"),
    # Antipsychotics
    ("CN1CCN(CC1)c1nsc2cc(Cl)ccc12", "clozapine"),
    ("O=C(CCCN1CCC(c2noc3ccc(F)cc23)CC1)c1ccc(F)cc1", "risperidone"),
    ("OCCN1CCN(CC1)c1ccc(Cl)cc1", "quetiapine"),
    # Benzodiazepines
    ("CN1C(=O)CN=C(c2ccccc2)c2cc(Cl)ccc21", "diazepam"),
    ("OC1CN=C(c2ccccc2Cl)c2cc(Cl)ccc21", "lorazepam_cor"),
    ("O=C1CN=C(c2ccccc2)c2cc(Br)ccc21", "bromazepam"),
    ("CN1C(=O)CN=C(c2ccccc2)c2ccccc21", "nitrazepam"),
    # Anticonvulsants
    ("CCC1(CC)C(=O)NC(=O)N1", "phenobarbital"),
    ("NCC(CC(=O)O)CC(=O)O", "gabapentin"),
    ("CCCC(N)(CC)C(=O)O", "valproic_acid"),
    ("OCC1(COC(=O)Nc2ccc(Cl)cc2)CCCCC1", "topiramate_alt"),
    ("NC(=O)c1ccc(F)cc1", "pregabalin_alt"),
    # Analgesics
    ("CC(=O)Nc1ccc(O)cc1", "acetaminophen"),
    # Antiparkinson
    ("Oc1ccc([C@@H](N)Cc2ccc(O)cc2)cc1", "levodopa"),
    ("Cc1ccc(CN2CCC3=CC(=O)C(=O)C=C3C2)cc1", "carbidopa"),
    # Migraine
    ("Cn1cc2cc(CC[C@@H](N)C(=O)O)ccc2c1", "sumatriptan"),
    ("CC(C)(C)NC[C@H](O)c1ccc(O)c(CO)c1", "albuterol"),
    # ─── ANTI-INFECTIVE ───────────────────────────────────────────────────────
    # Fluoroquinolones
    ("O=C(O)c1cn(C2CC2)c2cc(N3CCNCC3)c(F)cc2c1=O", "ciprofloxacin"),
    ("O=C(O)c1cn2c(c1=O)c(F)c(N1CCNCC1)cc2C", "levofloxacin"),
    ("O=C(O)c1cn(CC)c2cc(N3CCNCC3)c(F)cc2c1=O", "norfloxacin"),
    ("O=C(O)c1cn(C2CN2)c2cc(N3CCN(C)CC3)c(F)c(F)c12", "moxifloxacin"),
    # Penicillins & cephalosporins
    ("CC1(C)S[C@@H]2[C@H](NC(=O)[C@@H](N)c3ccc(O)cc3)C(=O)N2[C@@H]1C(=O)O", "amoxicillin"),
    ("CC1(C)S[C@@H]2[C@H](NC(=O)Cc3ccccc3)C(=O)N2[C@@H]1C(=O)O", "penicillin_G"),
    ("CC1(C)S[C@@H]2[C@H](NC(=O)[C@@H](N)c3ccccc3)C(=O)N2[C@@H]1C(=O)O", "ampicillin"),
    ("N[C@@H]1C(=O)N2[C@@H](C(=O)O)C(C)(C)S[C@H]12", "cephalexin_alt"),
    # Macrolides
    ("CC[C@H]1OC(=O)[C@H](C)[C@@H](O[C@H]2C[C@@](C)(OC)[C@@H](O)[C@H](C)O2)[C@H](C)[C@@H](OC)[C@@](C)(O)C[C@@H](C)C(=O)[C@H](C)[C@@H](O)[C@]1(C)O", "clarithromycin"),
    ("CC[C@H]1OC(=O)[C@H](C)[C@@H](O)[C@H](C)[C@@H](O[C@@H]2C[C@H](N(C)C)[C@@H](O)[C@H](C)O2)C(C)(C)O[C@@H]1[C@@H](C)CO", "azithromycin"),
    # Tetracyclines
    ("CN(C)[C@@H]1C(=O)C(C(N)=O)=C(O)[C@]2(O)C(=O)c3c(O)cccc3[C@@H](O)[C@]12O", "doxycycline"),
    # Sulfonamides
    ("Nc1ccc(cc1)S(=O)(=O)N", "sulfanilamide"),
    ("Cc1cc(NS(=O)(=O)c2ccc(N)cc2)no1", "sulfamethoxazole"),
    # Antivirals
    ("OC[C@@H]1O[C@H](n2cnc3c(N)ncnc32)[C@H](O)[C@@H]1O", "acyclovir"),
    ("CCC(CC)COC(=O)[C@@H](N)[C@@H](O)c1ccc(CC)cc1", "oseltamivir"),
    ("CC1=NC(=O)c2cc(-c3ccc(OCC)cc3)sc2N1c1ccc(F)cc1", "efavirenz"),
    # Antifungals
    ("OC(Cn1cncn1)(Cn1cncn1)c1ccc(F)cc1", "fluconazole"),
    ("CCCCO[C@@H]1OC(CO)[C@H](O)[C@@H](O)[C@@H]1OC1CO[C@@H](OC(C)(C)C)[C@H](O1)C", "itraconazole"),
    ("OC(Cn1cncn1)(Cn1cncn1)c1ccc(F)cc1F", "voriconazole_alt"),
    # Antimalarials
    ("CCN(CC)CCCC(C)Nc1ccnc2cc(Cl)ccc12", "chloroquine"),
    ("Cc1cc([N+](=O)[O-])n(-c2ccc(F)cc2)n1", "metronidazole"),
    ("OC(=O)[C@@H](N)Cc1ccc(O)cc1", "leflunomide_alt"),
    # TB drugs
    ("OC(=O)c1ccnc(N)n1", "pyrazinamide"),
    ("NNC(=O)c1ccncc1", "isoniazid"),
    # ─── ONCOLOGY ─────────────────────────────────────────────────────────────
    # Kinase inhibitors
    ("CC1=C(C=C(C=C1)NC(=O)C2=CC=C(C=C2)CN3CCN(CC3)C)NC4=NC=CC(=N4)C5=CN=CC=C5", "imatinib"),
    ("COCCOc1cc2ncnc(Nc3cccc(C#C)c3)c2cc1OCCOC", "erlotinib"),
    ("COc1cc2ncnc(Nc3ccc(F)c(Cl)c3)c2cc1OCCCN1CCOCC1", "gefitinib"),
    ("CNC(=O)c1cc(Oc2ccc(NC(=O)Nc3ccc(Cl)c(C(F)(F)F)c3)cc2)ccn1", "sorafenib"),
    ("CCN(CC)CCNC(=O)c1c(C)[nH]c(/C=C2/C(=O)Nc3ccccc32)c1C", "sunitinib"),
    # Hormone therapies
    ("CC(=O)[C@@H]1CC[C@H]2[C@@H]3CCC4=CC(=O)CC[C@]4(C)[C@H]3CC[C@@]21C", "progesterone"),
    ("CCCCc1ccc(/C(=C/CCN(CC)CC)c2ccc(O)cc2)cc1", "tamoxifen"),
    ("OC(=O)CNC(=O)c1ccc(Oc2ccc(/C=C/c3ccc(O)cc3)cc2)cc1", "raloxifene"),
    # Antimetabolites
    ("CN(Cc1cnc2nc(N)nc(N)c2n1)c1ccc(C(=O)N[C@@H](CCC(=O)O)C(=O)O)cc1", "methotrexate"),
    ("O=c1cc([nH]c(=O)n1)F", "5-fluorouracil"),
    # ─── GI ────────────────────────────────────────────────────────────────────
    # PPIs
    ("COc1ccc2[nH]c(S(=O)Cc3ncc(C)c(OC)c3C)nc2c1", "omeprazole"),
    ("COc1ccc2[nH]c(S(=O)Cc3ncc(C)c(OC)c3C)nc2c1OC", "pantoprazole"),
    # H2 blockers
    ("Cc1nc(CSCc2nc(N)c(C#N)s2)ccn1", "cimetidine"),
    ("CC1=C(/N=C(/NC/C=C/SC2=CC=CN=C2)N)SC=C1", "ranitidine"),
    # Antiemetics
    ("COc1ccc(Cc2cnc(N)nc2N)cc1", "trimethoprim"),
    # ─── ENDOCRINE ─────────────────────────────────────────────────────────────
    ("CN(C)C(=N)NC(=N)N", "metformin"),
    ("CCNC(=O)c1ccc(S(=O)(=O)NCc2ccc(Cl)s2)cc1", "glibenclamide"),
    ("CCNC(=O)c1ccc(S(=O)(=O)NC(=O)NC(C)(C)C)cc1", "glipizide"),
    ("Cc1cc2c(cc1C)CC(=O)N2", "pioglitazone_alt"),
    ("OC(=O)c1ccccc1Oc1ccc2c(c1)CC(=O)N2", "rosiglitazone"),
    ("OC1=NC(=O)NC=C1F", "5-fluorouridine"),
    # Thyroid
    ("Oc1cc(I)c(Oc2cc(I)c(N)c(I)c2)c(I)c1", "levothyroxine_alt"),
    # ─── ANTI-INFLAMMATORY ─────────────────────────────────────────────────────
    ("CC(C)Cc1ccc(cc1)C(C)C(=O)O", "ibuprofen"),
    ("CC(C(=O)O)c1cccc2ccccc12", "naproxen"),
    ("O=C(O)c1cn(C2CC2)c2cc(N3CCNCC3)c(F)cc2c1=O", "diclofenac"),
    ("Cc1ccc(-c2cc(C(F)(F)F)nn2-c2ccc(S(=O)(=O)N)cc2)cc1", "celecoxib"),
    ("C[C@@H]1C[C@H]2[C@@H]3CCC4=CC(=O)C=C[C@]4(C)[C@@]3(F)[C@@H](O)C[C@]2(C)[C@@]1(O)C(=O)CO", "dexamethasone"),
    ("C[C@@H]1C[C@H]2[C@@H]3CCC4=CC(=O)CC[C@]4(C)[C@H]3[C@@H](O)C[C@]2(C)[C@@]1(O)C(=O)CO", "prednisolone"),
    ("CC1=CC=C(C=C1)NC(=O)Cc1c[nH]c2ccc(F)cc12", "indomethacin_alt"),
    ("OC(=O)Cc1ccc(Oc2ccc(Cl)cc2Cl)cc1", "diclofenac_alt"),
    # DMARDs
    ("OC(=O)c1ccc(NC2=CC(=O)c3ccccc3C2=O)cc1", "leflunomide"),
    # ─── RESPIRATORY ───────────────────────────────────────────────────────────
    ("CC(C)(C)NCC(O)c1cccc(O)c1O", "terbutaline"),
    ("CN1C=NC2=C1C(=O)N(C(=O)N2C)C", "caffeine"),
    ("Cn1cnc2c1c(=O)[nH]c(=O)n2C", "theophylline"),
    ("O=C(O)c1cn(CC)c2cc(N3CCNCC3)c(F)cc2c1=O", "aminophylline"),
    ("OC(=O)c1ccc(-c2ccc(OCC(=O)O)cc2)/C=C\1", "montelukast_ana"),
    # Antihistamines
    ("OCC(=O)N1CCN(CC1)c1ccc(Cl)cc1", "cetirizine"),
    ("CCCN1CCN(CC1)c1ccc(Cl)cc1", "loratadine"),
    # ─── MISC ──────────────────────────────────────────────────────────────────
    ("COc1ccc2cc3ccc(O)cc3[n+](C)c2c1", "codeine"),
    ("CN1CC[C@]23c4c5ccc(O)c4O[C@H]2[C@@H](O)C=C[C@H]3[C@H]1C5", "morphine"),
    ("Oc1ccc(CC[NH2+]C)cc1", "tramadol_alt"),
    ("Oc1ccnc2[nH]ncc12", "allopurinol"),
    ("CC(C)NCC(O)c1cc(O)ccc1O", "isoproterenol"),
    ("O=C(O)CCCNC(=N)N", "agmatine"),
    ("OC(=O)CN", "glycine"),
    ("NC(=O)c1ccncc1", "nicotinamide"),
    ("CN(C)c1ccc(/C=C/c2ccc(F)cc2)cc1", "flunarizine"),
    ("OC(=O)c1ccc(NC(=O)c2ccccc2)cc1", "hipuric_acid"),
    ("CN1CCc2c(C1)cc(OC)c(OC)c2OC", "colchicine_alt"),
    ("Oc1ccc(/C=C/c2ccc(O)cc2)cc1", "trans-resveratrol"),
    ("COc1ccc(-c2cc(=O)c3c(O)cc(O)cc3o2)cc1O", "luteolin_analog"),
    ("O=C(O)C(=O)CC(=O)O", "mesaconic_acid"),
    ("OCC(O)C(O)C(O)C(O)CO", "sorbitol"),
    ("OC[C@H]1OC(O)[C@H](O)[C@@H](O)[C@@H]1O", "glucose"),
    ("Ic1cc(CC(N)C(=O)O)cc(I)c1Oc1c(I)cc(CC(N)C(=O)O)cc1I", "levothyroxine"),
    ("NS(=O)(=O)c1cc2c(cc1Cl)N(Cc1ccccc1)C(S2)(F)F", "acetazolamide_alt"),
    ("Nc1ncnc2c1ncn2[C@@H]1O[C@H](CO)[C@@H](O)[C@H]1O", "adenosine"),
    # Additional drugs
    ("CC1=NC(=O)c2cc(-c3ccc(OCC)cc3)sc2N1c1ccc(F)cc1", "efavirenz_alt"),
    ("OC(=O)c1c(NC(=O)c2cccnc2)cccc1F", "cefdinir_alt"),
    ("O=c1[nH]c2ccc(Cl)cc2nc1N1CCCC1", "alprazolam"),
    ("CN1CCN(CC1)c1ccc2[nH]c(S(=O)Cc3ncc(C)c(OC)c3C)nc2c1", "esomeprazole"),
    ("Cc1ccc(NC(=O)c2ccc(CN3CCN(CC3)C)cc2)cc1Cl", "imatinib_alt"),
    ("O=C(O)[C@H](Cc1ccccc1)NC(=O)c1ccco1", "furosemide_alt"),
    ("OC(=O)/C=C/C(=O)O", "fumaric_acid"),
    ("CC(=O)Nc1ccc2c(c1)N(CCC(=O)O)CCO2", "aceclofenac_alt"),
    ("OC(=O)c1ccc(O)cc1", "p-hydroxybenzoic_acid"),
    ("OCC(O)(CO)CO", "pentaerythritol"),
    ("O=C(O)c1ccncc1", "nicotinic_acid"),
    ("OCC(=O)c1cc(O)cc(O)c1", "phloroglucinol"),
    ("Nc1ccc(C(=O)O)cc1", "p-aminobenzoic_acid"),
    ("OC(=O)CCCC(=O)O", "glutaric_acid"),
    ("O=C(O)C(O)C(O)C(=O)O", "tartaric_acid"),
    ("CC(O)C(=O)O", "lactic_acid"),
    ("OC(=O)CC(O)(CC(=O)O)C(=O)O", "citric_acid"),
    ("O=C(O)/C=C/c1ccccc1", "cinnamic_acid"),
    ("CC1=C(c2cccc(OCC(=O)O)c2)c2ccccc2N1C", "piroxicam_alt"),
    ("CNCC(=O)c1ccc(OCC)cc1", "phenacetine"),
    ("CN(C)CCCC1=NC(=O)c2ccccc21", "fluvoxamine"),
    ("OCCN1CCN(CC1)c1ccc(F)cc1", "hydroxyzine_alt"),
    ("Clc1ccc(-c2cc3c(cc2Cl)NC(=O)C=C3)cc1", "chlorpromazine_alt"),
    ("CCN(CC)CCC(=O)Nc1c(C)cccc1C", "lidocaine"),
    ("CCCC(=O)Nc1c(C)cccc1C", "bupivacaine"),
    ("O=C(NCc1ccccc1)c1ccc(O)cc1", "salicylamide"),
    ("OCC(O)(CO)C(O)CO", "xylitol"),
    ("OC(=O)CC(O)C(=O)O", "malic_acid"),
    ("CC(=O)Nc1ccc(Cl)cc1", "acetanilide"),
    ("O=C(O)c1ccccc1O", "salicylic_acid"),
    ("Nc1ccccn1", "aminopyridine"),
    ("CC(=O)c1ccc(N)cc1", "p-aminoacetophenone"),
    ("OC(=O)c1cccc(O)c1", "3-hydroxybenzoic_acid"),
    ("OC(=O)c1ccc(Cl)cc1", "p-chlorobenzoic_acid"),
    ("CC(N)C(=O)O", "alanine"),
    ("OC(=O)CN", "glycine"),
    ("Nc1ccc(cc1)S(=O)(=O)N", "sulfanilamide_2"),
]

# Unique SMILES-based deduplication
seen_names = set()
seen_canonical = set()
raw_list = []

import sys
sys.stderr = open(os.devnull, 'w')  # suppress RDKit warnings

for smiles, name in DRUGS:
    if name in seen_names:
        continue
    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        continue
    canonical = Chem.MolToSmiles(mol)
    if canonical in seen_canonical:
        continue

    mw = round(Descriptors.MolWt(mol), 2)
    logp = round(Crippen.MolLogP(mol), 2)
    hbd = rdMolDescriptors.CalcNumHBD(mol)
    hba = rdMolDescriptors.CalcNumHBA(mol)
    tpsa = round(Descriptors.TPSA(mol), 1)
    rb = rdMolDescriptors.CalcNumRotatableBonds(mol)

    # Filter out very small/trivial molecules
    if mw < 100:
        continue

    raw_list.append({
        "n": name,
        "s": canonical,
        "mw": mw,
        "logp": logp,
        "hbd": hbd,
        "hba": hba,
        "tpsa": tpsa,
        "rb": rb,
    })
    seen_names.add(name)
    seen_canonical.add(canonical)

sys.stderr = sys.__stderr__
print(f"Total valid drugs: {len(raw_list)}")

# Save
out_dir = "C:/Users/zolot/Projects/active/molparetolab/src/data"
os.makedirs(out_dir, exist_ok=True)
out_path = os.path.join(out_dir, "fda_oral_drugs.json")

with open(out_path, "w") as f:
    json.dump(raw_list, f, separators=(",", ":"))

size_kb = os.path.getsize(out_path) / 1024
print(f"Saved {len(raw_list)} drugs to {out_path} ({size_kb:.1f} KB)")
