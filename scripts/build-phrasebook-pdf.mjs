import fs from 'fs';
import path from 'path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

// Editorial palette matching Philippines in Photographs & The Radiology Sketchbook
const C = {
  ivory: rgb(0.98, 0.969, 0.941),       // #FAF7F0
  white: rgb(1, 1, 1),                  // #FFFFFF
  band: rgb(0.953, 0.937, 0.894),       // #F3EFE4
  navy: rgb(0.086, 0.133, 0.188),       // #162230
  navySoft: rgb(0.145, 0.212, 0.290),   // #25364A
  gold: rgb(0.620, 0.482, 0.231),       // #9E7B3B
  goldDark: rgb(0.518, 0.376, 0.125),   // #846020
  goldLight: rgb(0.847, 0.776, 0.627),  // #D8C6A0
  rule: rgb(0.890, 0.855, 0.784),       // #E3DAC8
  ink: rgb(0.118, 0.153, 0.188),        // #1E2730
  muted: rgb(0.369, 0.404, 0.439),      // #5E6770
  coverSub: rgb(0.88, 0.85, 0.78),      // warm light text on navy
};

// Complete structured content faithfully preserved from the uploaded 12-page PDF
const MODALITY_OVERVIEW = [
  { group: 'Ultrasound', range: '01–05', detail: 'Abdomen & Pelvis · Breast · Thyroid & Neck · Small Parts & Scrotum · Vascular & Doppler' },
  { group: 'X-Ray', range: '06–07', detail: 'Chest Radiography · Spine & Skeletal Radiography' },
  { group: 'Computed Tomography', range: '08–10', detail: 'Head & Brain · Chest · Abdomen & Pelvis' },
  { group: 'Magnetic Resonance', range: '11–15', detail: 'Brain & Neurology · Spine & MSK · Abdomen, Liver & Pelvis · Prostate · Breast' },
  { group: 'Reporting Craft', range: '16', detail: 'Impression & Refined Reporting Language · Clinical Governance & Safe Use' },
];

const SECTIONS = [
  {
    num: '01',
    modality: 'ULTRASOUND',
    title: 'Abdomen and Pelvis',
    col1: 'FINDING / STRUCTURE',
    col2: 'REPORT-READY DESCRIPTION',
    rows: [
      ['Liver — normal', 'The liver is normal in size, with homogeneous parenchymal echotexture. No focal hepatic lesion is identified.'],
      ['Hepatomegaly', 'The liver is enlarged, measuring [ ] cm in the midclavicular line.'],
      ['Steatosis', 'There is diffuse increased hepatic parenchymal echogenicity, compatible with hepatic steatosis.'],
      ['Focal liver lesion', 'A [solid / cystic / complex] lesion measuring [ ] × [ ] × [ ] cm is noted in segment [ ].'],
      ['Intrahepatic ducts', 'No intrahepatic biliary ductal dilatation.'],
      ['Biliary dilatation', 'There is [mild / moderate / marked] intrahepatic biliary ductal dilatation.'],
      ['Gallbladder — normal', 'The gallbladder is adequately distended, with a thin wall. No intraluminal calculus or pericholecystic fluid.'],
      ['Cholelithiasis', 'An echogenic focus with posterior acoustic shadowing, measuring [ ] cm, is present within the gallbladder.'],
      ['Sludge', 'Dependent low-level echoes are present within the gallbladder, without definite posterior acoustic shadowing, compatible with sludge.'],
      ['Wall thickening', 'The gallbladder wall is [diffusely / focally] thickened, measuring up to [ ] mm.'],
      ['Sonographic Murphy sign', 'The sonographic Murphy sign is [positive / negative].'],
      ['Common bile duct (CBD)', 'The common bile duct measures [ ] mm in diameter.'],
      ['Pancreas', 'The visualized pancreas is unremarkable. The pancreatic duct is not dilated.'],
      ['Spleen', 'The spleen is normal in size, measuring [ ] cm, with homogeneous echotexture.'],
      ['Renal size', 'The right kidney measures [ ] × [ ] cm and the left kidney measures [ ] × [ ] cm.'],
      ['Renal calculus', 'An echogenic focus with posterior acoustic shadowing measuring [ ] mm is present in the [right / left] [upper / mid / lower] renal calyx.'],
      ['Hydronephrosis', 'There is [mild / moderate / severe] [right / left] pelvicalyceal dilatation.'],
      ['Renal cyst', 'A [simple / complex] cyst measuring [ ] × [ ] × [ ] cm is present in the [right / left] kidney.'],
      ['Urinary bladder', 'The urinary bladder is adequately distended, with smooth walls and no intraluminal lesion.'],
      ['Bladder wall', 'There is [diffuse / focal] urinary bladder wall thickening, measuring up to [ ] mm.'],
      ['Prostate', 'The prostate measures [ ] × [ ] × [ ] cm, with an estimated volume of [ ] mL.'],
      ['Uterus', 'The uterus is [anteverted / retroverted], measuring [ ] × [ ] × [ ] cm. The myometrium is [homogeneous / heterogeneous].'],
      ['Endometrium', 'The endometrial stripe measures [ ] mm in thickness.'],
      ['Fibroid', 'A well-defined hypoechoic myometrial lesion measuring [ ] × [ ] × [ ] cm is present at the [location], compatible with a leiomyoma.'],
      ['Ovary', 'The [right / left] ovary measures [ ] × [ ] × [ ] cm and demonstrates [normal follicles / described lesion].'],
      ['Adnexal lesion', 'A [simple / complex / solid] adnexal lesion measuring [ ] × [ ] × [ ] cm is present on the [right / left].'],
      ['Free fluid', 'No free fluid is identified in the pelvis.'],
    ],
  },
  {
    num: '02',
    modality: 'ULTRASOUND',
    title: 'Breast',
    col1: 'FINDING / STRUCTURE',
    col2: 'REPORT-READY DESCRIPTION',
    rows: [
      ['Background tissue', 'The breast parenchyma demonstrates [predominantly fatty / scattered fibroglandular / heterogeneously dense-appearing] echotexture.'],
      ['Simple cyst', 'A simple cyst measuring [ ] × [ ] × [ ] cm is present at [clock-face position], [ ] cm from the nipple.'],
      ['Complicated cyst', 'A cystic lesion with [internal echoes / thin septation] and no internal vascularity is present at [location], measuring [ ].'],
      ['Oval circumscribed mass', 'An oval, circumscribed, parallel-oriented hypoechoic mass measuring [ ] × [ ] × [ ] cm is present at [location].'],
      ['Irregular mass', 'An irregular, [nonparallel / parallel], [circumscribed / indistinct / angular / spiculated] hypoechoic mass measuring [ ] is present at [location].'],
      ['Duct ectasia', 'Mild duct ectasia is noted in the [retroareolar / peripheral] region, measuring up to [ ] mm.'],
      ['Skin / nipple', 'The overlying skin and nipple-areolar complex are unremarkable.'],
      ['Axillary nodes', 'The visualized axillary lymph nodes demonstrate preserved fatty hila and thin cortices.'],
      ['Abnormal node', 'An axillary lymph node demonstrates [cortical thickening / hilum effacement / round morphology], measuring [ ].'],
      ['Postoperative change', 'Postoperative scarring and architectural distortion are noted at [location].'],
      ['Assessment', 'BI-RADS [ ] assessment. Recommendation: [ ]. Apply the current BI-RADS lexicon and category only after complete assessment of all relevant imaging.'],
    ],
  },
  {
    num: '03',
    modality: 'ULTRASOUND',
    title: 'Thyroid and Neck',
    col1: 'FINDING / STRUCTURE',
    col2: 'REPORT-READY DESCRIPTION',
    rows: [
      ['Thyroid normal', 'The thyroid gland is normal in size and echotexture. No discrete thyroid nodule is identified.'],
      ['Thyroiditis pattern', 'The thyroid parenchyma is diffusely heterogeneous and hypoechoic, a nonspecific pattern that may be seen with thyroiditis.'],
      ['Nodule', 'A [solid / predominantly solid / mixed cystic-solid / spongiform] nodule measuring [ ] × [ ] × [ ] cm is present in the [right / left] lobe.'],
      ['Nodule descriptors', 'The nodule is [wider-than-tall / taller-than-wide], with [smooth / ill-defined / lobulated / irregular] margins and [no / punctate / macro] echogenic foci.'],
      ['Cyst', 'A simple cyst measuring [ ] cm is present in the [right / left] thyroid lobe.'],
      ['Cervical lymph nodes', 'The visualized cervical lymph nodes are not enlarged by size criteria and demonstrate [preserved fatty hila / benign morphology].'],
      ['Abnormal node', 'An abnormal [right / left] cervical lymph node is present at level [ ], measuring [ ] in short axis, with [describe morphology].'],
      ['TI-RADS', 'ACR TI-RADS: TR[ ]. Score and category should be assigned from the documented sonographic features using the current ACR system.'],
    ],
  },
  {
    num: '04',
    modality: 'ULTRASOUND',
    title: 'Small Parts, Scrotum and Soft Tissue',
    col1: 'FINDING / STRUCTURE',
    col2: 'REPORT-READY DESCRIPTION',
    rows: [
      ['Testes normal', 'Both testes are normal in size and echotexture, with preserved vascularity.'],
      ['Testicular lesion', 'A [solid / cystic / complex] intratesticular lesion measuring [ ] is present in the [right / left] testis.'],
      ['Epididymal cyst', 'A [ ] mm cyst is present in the [right / left] epididymal head.'],
      ['Hydrocele', 'A [small / moderate / large] [right / left] hydrocele is present.'],
      ['Varicocele', 'Dilated pampiniform plexus veins measuring up to [ ] mm are noted, with [presence / absence] of augmentation on Valsalva.'],
      ['Scrotal wall', 'Scrotal wall thickening and edema are present on the [right / left].'],
      ['Soft-tissue cyst', 'A well-defined subcutaneous cystic lesion measuring [ ] × [ ] × [ ] cm is present at [location], with [describe internal echoes / posterior enhancement].'],
      ['Soft-tissue collection', 'A complex fluid collection measuring [ ] × [ ] × [ ] cm is present in the [location], with [peripheral hyperemia / internal debris] where demonstrated.'],
      ['Soft-tissue mass', 'A [solid / cystic / mixed] soft-tissue lesion measuring [ ] is present at [location], demonstrating [vascularity / margins / relationship to adjacent structures].'],
    ],
  },
  {
    num: '05',
    modality: 'ULTRASOUND',
    title: 'Vascular and Doppler',
    col1: 'FINDING / STRUCTURE',
    col2: 'REPORT-READY DESCRIPTION',
    rows: [
      ['Lower extremity DVT — negative', 'The evaluated [right / left / bilateral] deep veins demonstrate normal compressibility, color flow, and spectral phasicity. No evidence of deep venous thrombosis.'],
      ['Lower extremity DVT — positive', 'Noncompressible [occlusive / nonocclusive] intraluminal thrombus is present within the [right / left] [common femoral / femoral / popliteal / calf] vein, consistent with [acute / chronic / indeterminate] deep venous thrombosis.'],
      ['Superficial thrombophlebitis', 'Noncompressible thrombus is present within the [great / small] saphenous vein, terminating [ ] cm from the [saphenofemoral / saphenopopliteal] junction.'],
      ['Carotid — normal', 'The [right / left] common, internal, and external carotid arteries are patent without hemodynamically significant stenosis. Antegrade vertebral artery flow is present.'],
      ['Carotid plaque / stenosis', '[Calcified / Soft / Mixed] atherosclerotic plaque is present at the [right / left] carotid bulb and proximal ICA. Peak systolic velocity measures [ ] cm/s, corresponding to [<50% / 50–69% / >=70%] stenosis.'],
      ['Abdominal aorta', 'The visualized abdominal aorta is normal in caliber, measuring [ ] cm in maximal anteroposterior diameter.'],
    ],
  },
  {
    num: '06',
    modality: 'X-RAY',
    title: 'Chest Radiography',
    col1: 'FINDING / STRUCTURE',
    col2: 'REPORT-READY DESCRIPTION',
    rows: [
      ['Normal', 'The lungs are clear. No focal consolidation or pleural effusion. The cardiomediastinal silhouette is within normal limits.'],
      ['Cardiomegaly', 'The cardiac silhouette is enlarged.'],
      ['Pulmonary vascular congestion', 'Pulmonary vascular congestion is present, with [interstitial / alveolar] edema pattern.'],
      ['Pulmonary edema', 'Bilateral perihilar and basilar [interstitial / air-space] opacities are present, in keeping with pulmonary edema in the appropriate clinical setting.'],
      ['Pneumonia pattern', 'Focal air-space opacity is present in the [location], suspicious for an infectious/inflammatory process in the appropriate clinical setting.'],
      ['Pleural effusion', '[Small / Moderate / Large] [right / left / bilateral] pleural effusion with adjacent basilar atelectatic opacity.'],
      ['Pneumothorax', 'No pneumothorax. / A [small / moderate / large] [right / left] pneumothorax is present.'],
      ['Aortic atherosclerosis', 'Atherosclerotic calcification of the thoracic aorta.'],
      ['Hyperinflation', 'The lungs are hyperinflated, with flattening of the diaphragms.'],
      ['Linear opacity', 'Linear [atelectatic / fibrotic] opacity is present at the [location].'],
      ['Support lines & tubes', 'The [endotracheal tube / central venous catheter / enteric tube] tip terminates in the [location], [satisfactory in position / recommend repositioning].'],
      ['Osseous', 'No acute osseous abnormality identified on the provided views.'],
    ],
  },
  {
    num: '07',
    modality: 'X-RAY',
    title: 'Spine and Skeletal Radiography',
    col1: 'FINDING / STRUCTURE',
    col2: 'REPORT-READY DESCRIPTION',
    rows: [
      ['Alignment', 'The vertebral alignment is maintained.'],
      ['Straightening', 'Straightening of the normal [cervical / lumbar] lordosis.'],
      ['Scoliosis', 'There is [dextroconvex / levoconvex] curvature of the [region], with an apex at [level].'],
      ['Disc space narrowing', 'Disc space narrowing is present at [level], with associated endplate sclerosis and marginal osteophytes.'],
      ['Spondylosis', 'Multilevel degenerative spondylotic changes with marginal osteophyte formation.'],
      ['Compression deformity', 'Compression deformity of the [level], with approximately [ ]% anterior vertebral body height loss.'],
      ['Anterolisthesis', 'Grade [ ] anterolisthesis of [level] over [level].'],
      ['Retrolisthesis', 'Grade [ ] retrolisthesis of [level] over [level].'],
      ['Fracture — negative', 'No acute fracture or dislocation identified.'],
      ['Fracture — positive', 'A [nondisplaced / displaced / comminuted] [transverse / oblique / spiral] fracture of the [bone and location] is present, with [describe alignment / angulation].'],
      ['Osteopenia', 'The osseous structures appear diffusely osteopenic.'],
      ['Joint space', 'Joint space narrowing with marginal osteophyte formation at the [joint].'],
      ['Soft tissue', 'No focal soft-tissue abnormality identified radiographically.'],
    ],
  },
  {
    num: '08',
    modality: 'COMPUTED TOMOGRAPHY',
    title: 'Head and Brain',
    col1: 'FINDING / STRUCTURE',
    col2: 'REPORT-READY DESCRIPTION',
    rows: [
      ['Normal non-contrast head CT', 'No acute intracranial hemorrhage, territorial infarction, or mass effect. The ventricles and sulci are normal in caliber. Gray-white matter differentiation is preserved.'],
      ['Intraparenchymal hemorrhage', 'An acute intraparenchymal hemorrhage measuring [ ] × [ ] × [ ] cm is present in the [right / left] [location], with surrounding vasogenic edema and [presence / absence] of intraventricular extension.'],
      ['Subdural hematoma', 'A [hyperdense / isodense / hypodense / mixed-density] crescentic subdural collection measuring up to [ ] mm in maximal thickness overlies the [right / left] cerebral convexity.'],
      ['Subarachnoid hemorrhage', 'Hyperdense acute subarachnoid hemorrhage is present within the [basal cisterns / Sylvian fissures / cortical sulci].'],
      ['Acute ischemic infarction', 'Loss of gray-white matter differentiation and sulcal effacement in the [right / left] [vascular territory], compatible with acute ischemic infarction.'],
      ['Mass effect & midline shift', 'There is [ ] mm of [rightward / leftward] midline shift with [effacement of the basal cisterns / uncal herniation / subfalcine herniation].'],
      ['Chronic microvascular disease', 'Periventricular and subcortical white matter hypoattenuation, consistent with chronic microvascular ischemic changes.'],
      ['Paranasal sinuses & calvarium', 'The visualized paranasal sinuses and mastoid air cells are clear. No acute calvarial fracture.'],
    ],
  },
  {
    num: '09',
    modality: 'COMPUTED TOMOGRAPHY',
    title: 'Chest',
    col1: 'FINDING / STRUCTURE',
    col2: 'REPORT-READY DESCRIPTION',
    rows: [
      ['Normal chest CT', 'The lungs are clear without consolidation, suspicious nodule, or interstitial abnormality. No pleural effusion or pneumothorax. No mediastinal or hilar lymphadenopathy.'],
      ['Pulmonary embolism — negative', 'Adequate opacification of the pulmonary arterial tree to the subsegmental level. No filling defect to suggest acute pulmonary embolism.'],
      ['Pulmonary embolism — positive', 'Intraluminal filling defects are present within the [main / lobar / segmental / subsegmental] [right / left / bilateral] pulmonary arteries, diagnostic of acute pulmonary embolism. [No / Signs of] right ventricular strain.'],
      ['Pulmonary nodule', 'A [solid / part-solid / ground-glass] nodule measuring [ ] mm is present in the [lobe] (series [ ], image [ ]), with [smooth / lobulated / spiculated] margins.'],
      ['Consolidation / Pneumonia', 'Focal [consolidative / ground-glass] opacity with air bronchograms is present in the [lobe], compatible with an infectious or inflammatory process.'],
      ['Emphysema', '[Mild / Moderate / Severe] [centrilobular / paraseptal / panlobular] emphysema, predominantly involving the [upper lobes / diffuse lungs].'],
      ['Interstitial lung disease', 'Bilateral [subpleural / basilar-predominant] reticulation, traction bronchiectasis, and [presence / absence] of honeycombing.'],
      ['Lymphadenopathy', 'Enlarged [mediastinal / hilar] lymph nodes are present, the largest in the [station] measuring [ ] mm in short axis.'],
      ['Thoracic aorta', 'The thoracic aorta is normal in caliber without aneurysm or dissection.'],
    ],
  },
  {
    num: '10',
    modality: 'COMPUTED TOMOGRAPHY',
    title: 'Abdomen and Pelvis',
    col1: 'FINDING / STRUCTURE',
    col2: 'REPORT-READY DESCRIPTION',
    rows: [
      ['Normal CT abdomen & pelvis', 'The liver, gallbladder, spleen, pancreas, adrenal glands, and kidneys are unremarkable. No bowel obstruction, free air, or free fluid. No enlarged abdominal or pelvic lymph nodes.'],
      ['Acute appendicitis', 'The appendix is dilated measuring [ ] mm in diameter, with wall thickening, mucosal hyperenhancement, and surrounding periappendiceal fat stranding, compatible with acute appendicitis. [No / Presence of] perforation or abscess.'],
      ['Acute diverticulitis', 'Focal wall thickening of the [sigmoid / descending] colon with diverticulosis and surrounding pericolic fat stranding, consistent with acute [uncomplicated / complicated] diverticulitis.'],
      ['Bowel obstruction', 'Dilated fluid-filled [small / large] bowel loops measuring up to [ ] cm with a transition point in the [location] and decompressed distal bowel, compatible with [partial / high-grade] obstruction.'],
      ['Acute pancreatitis', 'Diffuse enlargement and heterogeneous enhancement of the pancreas with peripancreatic fat stranding and fluid, compatible with acute [interstitial edematous / necrotizing] pancreatitis.'],
      ['Obstructing ureteral calculus', 'A [ ] mm calculus is lodged in the [right / left] [proximal / mid / distal / UVJ] ureter, causing [mild / moderate / severe] upstream hydroureteronephrosis and perinephric fat stranding.'],
      ['Pneumoperitoneum', 'Extraluminal free intraperitoneal air is present, predominantly [anteriorly / beneath the hemidiaphragms], consistent with hollow viscus perforation.'],
      ['Abdominal aortic aneurysm', 'An [infrarenal / suprarenal] abdominal aortic aneurysm measures [ ] × [ ] cm in maximal transverse dimensions, with mural thrombus and [no / signs of] rupture or retroperitoneal hematoma.'],
    ],
  },
  {
    num: '11',
    modality: 'MAGNETIC RESONANCE',
    title: 'Brain and Neurology',
    col1: 'FINDING / STRUCTURE',
    col2: 'REPORT-READY DESCRIPTION',
    rows: [
      ['Normal brain MRI', 'No acute infarction on diffusion-weighted imaging. No intracranial mass, hemorrhage, or abnormal parenchymal or leptomeningeal enhancement. Major intracranial flow voids are preserved.'],
      ['Acute ischemia (DWI)', 'Restricted diffusion with corresponding ADC hypointensity in the [right / left] [location / territory], diagnostic of acute ischemic infarction.'],
      ['White matter hyperintensities', '[Scattered / Confluent] T2/FLAIR hyperintensities in the periventricular and deep white matter, nonspecific but most commonly related to chronic small-vessel ischemic disease.'],
      ['Intracranial mass', 'An [intra-axial / extra-axial] mass measuring [ ] × [ ] × [ ] cm is present in the [location], demonstrating [homogeneous / heterogeneous / ring] enhancement and [mild / moderate / marked] surrounding vasogenic edema.'],
      ['Microhemorrhages (SWI)', 'Punctate foci of susceptibility artifact in the [lobar / deep gray matter / brainstem] distribution, consistent with cerebral microhemorrhages.'],
      ['Pituitary & sella', 'The pituitary gland is normal in size and signal intensity, with a midline infundibulum and unremarkable optic chiasm.'],
    ],
  },
  {
    num: '12',
    modality: 'MAGNETIC RESONANCE',
    title: 'Spine and Musculoskeletal',
    col1: 'FINDING / STRUCTURE',
    col2: 'REPORT-READY DESCRIPTION',
    rows: [
      ['Normal spine MRI', 'Normal vertebral body height, alignment, and bone marrow signal. The spinal cord and conus medullaris demonstrate normal caliber and signal. No significant spinal canal or neural foraminal stenosis.'],
      ['Disc herniation', 'At [level], there is a [central / paracentral / foraminal] disc [bulge / protrusion / extrusion] causing [mild / moderate / severe] spinal canal stenosis and [impingement / contact] of the [right / left] [nerve root].'],
      ['Modic endplate changes', 'Modic type [I / II / III] degenerative endplate signal changes are present at [level].'],
      ['Rotator cuff tear', 'A [partial-thickness / full-thickness] tear of the [supraspinatus / infraspinatus / subscapularis] tendon measuring [ ] cm in anteroposterior dimension with [ ] cm of medial retraction.'],
      ['Meniscal tear', 'A [horizontal / vertical / radial / complex] tear involves the [posterior horn / body / anterior horn] of the [medial / lateral] meniscus, extending to the [superior / inferior / both] articular surface.'],
      ['Cruciate ligament', 'The anterior cruciate ligament demonstrates [intact fibers / complete disruption / partial tearing].'],
    ],
  },
  {
    num: '13',
    modality: 'MAGNETIC RESONANCE',
    title: 'Abdomen, Liver and Pelvis',
    col1: 'FINDING / STRUCTURE',
    col2: 'REPORT-READY DESCRIPTION',
    rows: [
      ['Liver normal', 'The liver is normal in size and contour, with homogeneous signal. No focal lesion is identified.'],
      ['Steatosis', 'There is signal loss on opposed-phase imaging, compatible with hepatic steatosis.'],
      ['Cyst', 'A T2-hyperintense, nonenhancing lesion measuring [ ] is present in hepatic segment [ ], compatible with a cyst.'],
      ['Enhancing lesion', 'A lesion measuring [ ] is present in segment [ ], demonstrating [T1/T2 signal, diffusion characteristics and dynamic enhancement pattern].'],
      ['LI-RADS observation', 'Observation [ ] in segment [ ], measuring [ ], demonstrates [major features / ancillary features]. LI-RADS category: [ ]. Apply only to an eligible at-risk population using the current version.'],
      ['Biliary tree', 'No intrahepatic or extrahepatic biliary ductal dilatation.'],
      ['Pancreatic cyst', 'A [ ] mm cystic lesion is present in the [pancreatic head / body / tail], with [communication / no demonstrated communication] with the main pancreatic duct.'],
      ['Adnexal cyst', 'A [simple / hemorrhagic / endometriotic-appearing / complex] cystic lesion measuring [ ] is present in the [right / left] adnexa.'],
      ['Adnexal solid tissue', 'Enhancing solid tissue is present within the [right / left] adnexal lesion, demonstrating [signal and enhancement characteristics].'],
      ['Uterus', 'The uterus measures [ ] × [ ] × [ ] cm, with [myometrial / endometrial / cervical] finding as described.'],
      ['Endometrium', 'The endometrium measures [ ] mm and demonstrates [signal / enhancement / focal lesion].'],
      ['Pelvic nodes', 'No enlarged pelvic or retroperitoneal lymph nodes by size criteria.'],
    ],
  },
  {
    num: '14',
    modality: 'MAGNETIC RESONANCE',
    title: 'Prostate',
    col1: 'FINDING / STRUCTURE',
    col2: 'REPORT-READY DESCRIPTION',
    rows: [
      ['Prostate volume', 'The prostate measures [ ] × [ ] × [ ] cm, with an estimated volume of [ ] mL.'],
      ['BPH', 'Transition-zone nodular hyperplasia is present, with [mild / moderate / marked] enlargement of the gland.'],
      ['Peripheral zone', 'The peripheral zone demonstrates [homogeneous / heterogeneous] T2 signal.'],
      ['Focal lesion', 'A lesion measuring [ ] mm is present in the [zone, side, sector], demonstrating [T2 appearance, diffusion restriction and dynamic enhancement].'],
      ['Capsule', 'The prostatic capsule is intact, without evidence of extraprostatic extension.'],
      ['Extraprostatic extension', 'There is [suspected / definite] extraprostatic extension at the [location], with [neurovascular bundle / seminal vesicle] involvement as described.'],
      ['Seminal vesicles', 'The seminal vesicles are symmetric and unremarkable.'],
      ['Nodes and bones', 'No enlarged pelvic lymph nodes or suspicious focal osseous lesion in the imaged field of view.'],
      ['PI-RADS', 'PI-RADS v[ ] assessment: [ ]. Document the dominant sequence and lesion sector map; use the current PI-RADS version and technical requirements.'],
    ],
  },
  {
    num: '15',
    modality: 'MAGNETIC RESONANCE',
    title: 'Breast',
    col1: 'FINDING / STRUCTURE',
    col2: 'REPORT-READY DESCRIPTION',
    rows: [
      ['Background enhancement', 'Background parenchymal enhancement is [minimal / mild / moderate / marked] and [symmetric / asymmetric].'],
      ['Mass', 'An enhancing mass with [oval / round / irregular] shape and [circumscribed / irregular / spiculated] margins is present in the [right / left] breast at [location], measuring [ ].'],
      ['Mass enhancement', 'The mass demonstrates [homogeneous / heterogeneous / rim] internal enhancement and [persistent / plateau / washout] delayed kinetics.'],
      ['Non-mass enhancement', 'Non-mass enhancement is present in a [focal / linear / segmental / regional / multiple regions / diffuse] distribution in the [breast / location].'],
      ['Focus', 'A focus of enhancement measuring [ ] mm is present in the [breast / location].'],
      ['Diffusion', 'The finding demonstrates [restricted / no convincing restricted] diffusion.'],
      ['Nodes', 'No morphologically suspicious axillary or internal mammary lymph nodes.'],
      ['Implants', 'Bilateral breast implants are present, with [intact appearance / intracapsular rupture / extracapsular silicone].'],
      ['BI-RADS', 'BI-RADS MRI assessment: [ ]. Recommendation: [ ]. Apply the current BI-RADS MRI lexicon and assessment after correlation with mammography and ultrasound as appropriate.'],
    ],
  },
  {
    num: '16',
    modality: 'REPORTING CRAFT',
    title: 'Impression — Refined Reporting Language',
    col1: 'REPORTING PRINCIPLE',
    col2: 'REPORT-READY PHRASING',
    rows: [
      ['Avoid redundant restatement', 'Lead with the dominant diagnosis or clinically important imaging finding rather than repeating every descriptive detail from the Findings.'],
      ['Uncertain etiology', '[Finding] is nonspecific. Differential considerations include [ ] in the appropriate clinical context.'],
      ['Cannot exclude', 'An underlying [process] cannot be excluded on this examination.'],
      ['No evidence of', 'No imaging evidence of [specific target condition] on the current examination.'],
      ['Limited assessment', 'Evaluation of [structure / finding] is limited by [technical factor].'],
      ['Interval change', 'Compared with [prior study / date], [finding] has [increased / decreased / remained stable / resolved / newly developed].'],
      ['Recommend correlation', 'Correlation with [clinical findings / laboratory results / prior imaging] is recommended, as clinically indicated.'],
      ['Further characterization', 'Further characterization with [specific modality / protocol] may be considered if clinically warranted.'],
      ['Critical findings communication', 'These critical findings were directly communicated to [Dr. / Clinician Name] via [telephone / direct conversation] on [date] at [time].'],
      ['Incidental finding follow-up', 'Incidental [finding]; management and follow-up may be guided by current [ACR / Fleischner / society] recommendations in the context of patient risk factors.'],
    ],
  },
];

const GOVERNANCE_BULLETS = [
  'This is an expanded working phrase bank, not an exhaustive list of all possible findings or a substitute for professional judgment.',
  'Select only descriptions supported by the images, acquisition protocol, and clinical context. Do not infer normality for structures that were not adequately assessed.',
  'Classification systems (including BI-RADS, LI-RADS, PI-RADS, TI-RADS, and O-RADS) are version-specific and have eligibility and technical requirements. Verify the current official system before assigning a category.',
  'Recommendations and follow-up intervals require patient-specific context and current guideline review; they are not automatically generated by this phrasebook.',
  'All measurements, laterality, segmental locations, and comparison statements must be verified before report finalization.',
];

// Normalize unicode symbols not in WinAnsi standard PDF fonts
function cleanText(s) {
  return String(s)
    .replace(/×/g, 'x')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/→/g, '->')
    .replace(/—/g, '—')
    .replace(/–/g, '–')
    .replace(/·/g, '·');
}

// Parse text into [{text, isField}] splitting on bracketed editable spans [...]
function splitFields(str) {
  const parts = [];
  const regex = /(\[[^\]]*\])/g;
  let last = 0;
  let m;
  while ((m = regex.exec(str)) !== null) {
    if (m.index > last) parts.push({ text: str.slice(last, m.index), isField: false });
    parts.push({ text: m[1], isField: true });
    last = regex.lastIndex;
  }
  if (last < str.length) parts.push({ text: str.slice(last), isField: false });
  return parts;
}

// Word-wrap rich segments into lines of tokens
function wrapRich(text, fontRegular, fontBold, size, maxWidth) {
  const segments = splitFields(cleanText(text));
  const tokens = [];
  for (const seg of segments) {
    const pieces = seg.text.split(/(\s+)/);
    for (const p of pieces) {
      if (p.length === 0) continue;
      tokens.push({ text: p, isField: seg.isField });
    }
  }

  const lines = [];
  let line = [];
  let lineWidth = 0;

  for (const tok of tokens) {
    const isSpace = /^\s+$/.test(tok.text);
    const font = tok.isField ? fontBold : fontRegular;
    const w = font.widthOfTextAtSize(tok.text, size);

    if (line.length === 0 && isSpace) continue;
    if (lineWidth + w > maxWidth && line.length > 0 && !isSpace) {
      // trim trailing space
      while (line.length > 0 && /^\s+$/.test(line[line.length - 1].text)) line.pop();
      lines.push(line);
      line = [tok];
      lineWidth = w;
    } else {
      line.push(tok);
      lineWidth += w;
    }
  }
  if (line.length > 0) {
    while (line.length > 0 && /^\s+$/.test(line[line.length - 1].text)) line.pop();
    lines.push(line);
  }
  return lines;
}

function wrapPlain(text, font, size, maxWidth) {
  const words = cleanText(text).split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function buildPhrasebook({ previewOnly = false, outputPath }) {
  const doc = await PDFDocument.create();
  doc.setTitle(
    previewOnly
      ? 'The Radiology Reporting Phrasebook — Free Sample Preview'
      : 'The Radiology Reporting Phrasebook — Expanded Clinical Edition',
  );
  doc.setAuthor('Board-Certified Radiologist · The Idea Shelf');
  doc.setSubject('Structured radiology reporting reference across Ultrasound, X-Ray, CT, and MRI.');

  const serif = await doc.embedFont(StandardFonts.TimesRoman);
  const serifBold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const serifItalic = await doc.embedFont(StandardFonts.TimesRomanItalic);
  const sans = await doc.embedFont(StandardFonts.Helvetica);
  const sansBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const W = 612;
  const H = 792;
  const ML = 48;
  const MR = 48;
  const CW = W - ML - MR;
  const COL1_W = 148;
  const COL2_W = CW - COL1_W;

  const paintIvory = (page) => {
    page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: C.ivory });
  };

  const drawFrameRule = (page, y, color = C.goldLight) => {
    page.drawLine({ start: { x: ML, y }, end: { x: W - MR, y }, thickness: 0.65, color });
    page.drawCircle({ x: W / 2, y, size: 1.8, color: C.gold });
  };

  const drawChrome = (page, rightLabel, pageNum, totalPages) => {
    // Top running header
    page.drawText('THE RADIOLOGY REPORTING PHRASEBOOK  ·  EXPANDED CLINICAL EDITION', {
      x: ML,
      y: H - 36,
      size: 6.5,
      font: sansBold,
      color: C.goldDark,
    });
    const rw = sansBold.widthOfTextAtSize(rightLabel, 6.5);
    page.drawText(rightLabel, {
      x: W - MR - rw,
      y: H - 36,
      size: 6.5,
      font: sansBold,
      color: C.muted,
    });
    drawFrameRule(page, H - 44);

    // Bottom running footer
    page.drawLine({ start: { x: ML, y: 40 }, end: { x: W - MR, y: 40 }, thickness: 0.5, color: C.rule });
    page.drawText('Prepared by a board-certified radiologist  ·  The Idea Shelf', {
      x: ML,
      y: 26,
      size: 7.2,
      font: serifItalic,
      color: C.muted,
    });
    const pgLabel = `Page ${pageNum} of ${totalPages}`;
    const pw = sans.widthOfTextAtSize(pgLabel, 7.2);
    page.drawText(pgLabel, {
      x: W - MR - pw,
      y: 26,
      size: 7.2,
      font: sans,
      color: C.muted,
    });
  };

  // --- PAGE 1: EDITORIAL COVER ---
  const cover = doc.addPage([W, H]);
  paintIvory(cover);

  // Full-bleed navy editorial top block (mirrors Philippines in Photographs cover split)
  const splitY = 398;
  cover.drawRectangle({ x: 0, y: splitY, width: W, height: H - splitY, color: C.navy });
  cover.drawLine({ start: { x: 0, y: splitY }, end: { x: W, y: splitY }, thickness: 2.2, color: C.gold });

  // Double gold inner frame inside navy block
  cover.drawRectangle({
    x: 34,
    y: splitY + 26,
    width: W - 68,
    height: H - splitY - 60,
    borderColor: C.gold,
    borderWidth: 0.65,
  });

  const eyebrow = 'CT  ·  MRI  ·  ULTRASOUND  ·  X-RAY  ·  STRUCTURED REPORTING';
  cover.drawText(eyebrow, {
    x: (W - sansBold.widthOfTextAtSize(eyebrow, 7.5)) / 2,
    y: H - 92,
    size: 7.5,
    font: sansBold,
    color: C.goldLight,
  });

  cover.drawLine({ start: { x: W / 2 - 48, y: H - 108 }, end: { x: W / 2 + 48, y: H - 108 }, thickness: 0.6, color: C.gold });

  const t1 = 'The Radiology';
  const t2 = 'Reporting Phrasebook';
  cover.drawText(t1, {
    x: (W - serifBold.widthOfTextAtSize(t1, 44)) / 2,
    y: H - 208,
    size: 44,
    font: serifBold,
    color: C.white,
  });
  cover.drawText(t2, {
    x: (W - serifBold.widthOfTextAtSize(t2, 42)) / 2,
    y: H - 256,
    size: 42,
    font: serifBold,
    color: C.white,
  });

  // Gold diamond divider
  cover.drawLine({ start: { x: W / 2 - 84, y: H - 284 }, end: { x: W / 2 - 8, y: H - 284 }, thickness: 0.6, color: C.gold });
  cover.drawRectangle({ x: W / 2 - 3, y: H - 287, width: 6, height: 6, color: C.gold });
  cover.drawLine({ start: { x: W / 2 + 8, y: H - 284 }, end: { x: W / 2 + 84, y: H - 284 }, thickness: 0.6, color: C.gold });

  const sub1 = 'Expanded Clinical Edition — A Curated Library of Report-Ready Imaging Descriptions';
  cover.drawText(sub1, {
    x: (W - serifItalic.widthOfTextAtSize(sub1, 13)) / 2,
    y: H - 314,
    size: 13,
    font: serifItalic,
    color: C.coverSub,
  });

  const badgeTxt = previewOnly ? 'FREE SAMPLE PREVIEW  ·  FULL EDITION AVAILABLE' : 'PREPARED BY A BOARD-CERTIFIED RADIOLOGIST';
  cover.drawText(badgeTxt, {
    x: (W - sansBold.widthOfTextAtSize(badgeTxt, 7.2)) / 2,
    y: splitY + 46,
    size: 7.2,
    font: sansBold,
    color: C.goldLight,
  });

  // Lower parchment half — concise editorial intro + modality overview table
  const introText =
    'Designed for radiologists, residents, and imaging professionals. Every entry provides concise, standardized, editable wording; bracketed fields ([ ]) must be adapted to the actual examination, technique, and clinical findings.';
  const introLines = wrapPlain(introText, serifItalic, 11, CW - 40);
  let cy = splitY - 46;
  for (const ln of introLines) {
    cover.drawText(ln, {
      x: (W - serifItalic.widthOfTextAtSize(ln, 11)) / 2,
      y: cy,
      size: 11,
      font: serifItalic,
      color: C.ink,
    });
    cy -= 16;
  }

  // Modality overview card
  const ovTop = cy - 18;
  const ovH = 26 + MODALITY_OVERVIEW.length * 36;
  cover.drawRectangle({ x: ML, y: ovTop - ovH, width: CW, height: ovH, color: C.white, borderColor: C.rule, borderWidth: 0.75 });
  cover.drawRectangle({ x: ML, y: ovTop - 24, width: CW, height: 24, color: C.navy });
  cover.drawText('MODALITY', { x: ML + 14, y: ovTop - 15.5, size: 7.2, font: sansBold, color: C.goldLight });
  cover.drawText('SECTIONS', { x: ML + 142, y: ovTop - 15.5, size: 7.2, font: sansBold, color: C.goldLight });
  cover.drawText('INCLUDED CLINICAL AREAS', { x: ML + 206, y: ovTop - 15.5, size: 7.2, font: sansBold, color: C.goldLight });

  MODALITY_OVERVIEW.forEach((m, idx) => {
    const ry = ovTop - 24 - idx * 36;
    if (idx % 2 === 1) {
      cover.drawRectangle({ x: ML + 0.5, y: ry - 36, width: CW - 1, height: 36, color: C.band });
    }
    cover.drawLine({ start: { x: ML, y: ry - 36 }, end: { x: W - MR, y: ry - 36 }, thickness: 0.5, color: C.rule });
    cover.drawText(m.group, { x: ML + 14, y: ry - 21, size: 9, font: sansBold, color: C.navy });
    cover.drawText(m.range, { x: ML + 142, y: ry - 21, size: 8.5, font: sansBold, color: C.goldDark });
    const dLines = wrapPlain(m.detail, sans, 8.2, CW - 220);
    let dy = dLines.length > 1 ? ry - 15 : ry - 21;
    for (const dl of dLines) {
      cover.drawText(dl, { x: ML + 206, y: dy, size: 8.2, font: sans, color: C.ink });
      dy -= 11;
    }
  });

  // Cover footer
  const totalEntries = SECTIONS.reduce((sum, s) => sum + s.rows.length, 0);
  cover.drawLine({ start: { x: ML, y: 54 }, end: { x: W - MR, y: 54 }, thickness: 0.6, color: C.goldLight });
  const cFootLeft = previewOnly
    ? 'Sample Preview  ·  Unlock full 16-section PDF at The Idea Shelf'
    : `16 Clinical Sections  ·  ${totalEntries} Structured Entries  ·  Clinical Governance`;
  cover.drawText(cFootLeft, { x: ML, y: 36, size: 8, font: sans, color: C.muted });
  const cFootRight = 'THE IDEA SHELF  ·  EXPANDED CLINICAL EDITION';
  cover.drawText(cFootRight, {
    x: W - MR - sansBold.widthOfTextAtSize(cFootRight, 7.2),
    y: 36,
    size: 7.2,
    font: sansBold,
    color: C.goldDark,
  });

  // --- PAGE 2: CONTENTS (placeholder drawn after sections so page numbers are exact!) ---
  const tocPage = doc.addPage([W, H]);
  paintIvory(tocPage);

  // --- CONTENT PAGES: SECTIONS 01..16 (or Section 01 only for preview) ---
  const sectionsToRender = previewOnly ? SECTIONS.slice(0, 1) : SECTIONS;
  const tocEntries = [];
  const pageMeta = []; // { page, rightLabel }

  const drawTableHeader = (page, y, col1, col2) => {
    const h = 23;
    page.drawRectangle({ x: ML, y: y - h, width: CW, height: h, color: C.navy });
    page.drawText(col1, { x: ML + 10, y: y - 14.8, size: 7.2, font: sansBold, color: C.goldLight });
    page.drawText(col2, { x: ML + COL1_W + 10, y: y - 14.8, size: 7.2, font: sansBold, color: C.goldLight });
    return y - h;
  };

  const drawSectionHeading = (page, y, sec, continued = false) => {
    page.drawText(`SECTION ${sec.num}  ·  ${sec.modality}${continued ? '  (CONTINUED)' : ''}`, {
      x: ML,
      y: y - 10,
      size: 7.2,
      font: sansBold,
      color: C.goldDark,
    });
    page.drawText(cleanText(sec.title), {
      x: ML,
      y: y - 30,
      size: 19,
      font: serifBold,
      color: C.navy,
    });
    page.drawLine({ start: { x: ML, y: y - 37 }, end: { x: ML + 42, y: y - 37 }, thickness: 1.5, color: C.gold });
    return y - 48;
  };

  const measureRow = (row) => {
    const leftLines = wrapPlain(row[0], sansBold, 8.1, COL1_W - 20);
    const rightLines = wrapRich(row[1], sans, sansBold, 8.1, COL2_W - 20);
    const maxLines = Math.max(leftLines.length, rightLines.length);
    const h = Math.max(21.5, maxLines * 10.6 + 10.5);
    return { leftLines, rightLines, h };
  };

  const drawRow = (page, y, mRow, isAlt) => {
    const { leftLines, rightLines, h } = mRow;
    page.drawRectangle({
      x: ML,
      y: y - h,
      width: CW,
      height: h,
      color: isAlt ? C.band : C.white,
    });
    // vertical divider
    page.drawLine({ start: { x: ML + COL1_W, y }, end: { x: ML + COL1_W, y: y - h }, thickness: 0.45, color: C.rule });
    // outer left/right & bottom borders
    page.drawLine({ start: { x: ML, y }, end: { x: ML, y: y - h }, thickness: 0.45, color: C.rule });
    page.drawLine({ start: { x: W - MR, y }, end: { x: W - MR, y: y - h }, thickness: 0.45, color: C.rule });
    page.drawLine({ start: { x: ML, y: y - h }, end: { x: W - MR, y: y - h }, thickness: 0.45, color: C.rule });

    let ly = y - 12.5;
    for (const ln of leftLines) {
      page.drawText(ln, { x: ML + 10, y: ly, size: 8.1, font: sansBold, color: C.navy });
      ly -= 10.6;
    }

    let ry = y - 12.5;
    for (const lineTokens of rightLines) {
      let rx = ML + COL1_W + 10;
      for (const tok of lineTokens) {
        const font = tok.isField ? sansBold : sans;
        const color = tok.isField ? C.goldDark : C.ink;
        page.drawText(tok.text, { x: rx, y: ry, size: 8.1, font, color });
        rx += font.widthOfTextAtSize(tok.text, 8.1);
      }
      ry -= 10.6;
    }
    return y - h;
  };

  let curPage = null;
  let curY = 0;
  const TOP_Y = H - 58;
  const BOT_Y = 58;

  const newContentPage = (rightLabel) => {
    const p = doc.addPage([W, H]);
    paintIvory(p);
    pageMeta.push({ page: p, rightLabel });
    curPage = p;
    curY = TOP_Y;
    return p;
  };

  for (const sec of sectionsToRender) {
    const measured = sec.rows.map(measureRow);
    const minNeeded = 48 + 23 + (measured[0]?.h || 28) + (measured[1]?.h || 28);

    if (!curPage || curY - minNeeded < BOT_Y) {
      newContentPage(`SECTION ${sec.num}  ·  ${sec.modality}`);
    } else {
      curY -= 20;
    }

    const startPageNum = doc.getPageCount();
    tocEntries.push({
      num: sec.num,
      modality: sec.modality,
      title: sec.title,
      count: sec.rows.length,
      pageNum: startPageNum,
    });

    curY = drawSectionHeading(curPage, curY, sec, false);
    curY = drawTableHeader(curPage, curY, sec.col1, sec.col2);

    measured.forEach((mr, idx) => {
      if (curY - mr.h < BOT_Y) {
        newContentPage(`SECTION ${sec.num}  ·  ${sec.modality}`);
        curY = drawSectionHeading(curPage, curY, sec, true);
        curY = drawTableHeader(curPage, curY, sec.col1, sec.col2);
      }
      curY = drawRow(curPage, curY, mr, idx % 2 === 1);
    });
  }

  // --- FINAL PAGE / BOX: CLINICAL GOVERNANCE & SAFE USE ---
  let govPageNum = 0;
  if (!previewOnly) {
    const govHeight = 250;
    if (!curPage || curY - govHeight - 28 < BOT_Y) {
      newContentPage('GOVERNANCE  ·  SAFE USE');
    } else {
      curY -= 26;
    }
    govPageNum = doc.getPageCount();

    curPage.drawText('CLINICAL GOVERNANCE', { x: ML, y: curY - 10, size: 7.2, font: sansBold, color: C.goldDark });
    curPage.drawText('Use, Limitations and Safe Practice', { x: ML, y: curY - 30, size: 19, font: serifBold, color: C.navy });
    curPage.drawLine({ start: { x: ML, y: curY - 37 }, end: { x: ML + 42, y: curY - 37 }, thickness: 1.5, color: C.gold });
    curY -= 54;

    // Measure box height
    let boxContentH = 26;
    const bulletWrapped = GOVERNANCE_BULLETS.map((b) => wrapPlain(b, sans, 9, CW - 44));
    for (const lines of bulletWrapped) boxContentH += lines.length * 13 + 7;

    curPage.drawRectangle({
      x: ML,
      y: curY - boxContentH,
      width: CW,
      height: boxContentH,
      color: C.band,
      borderColor: C.rule,
      borderWidth: 0.75,
    });
    curPage.drawRectangle({ x: ML, y: curY - boxContentH, width: 3.5, height: boxContentH, color: C.gold });

    let by = curY - 22;
    for (const lines of bulletWrapped) {
      curPage.drawCircle({ x: ML + 18, y: by + 3, size: 2, color: C.goldDark });
      for (const ln of lines) {
        curPage.drawText(ln, { x: ML + 28, y: by, size: 9, font: sans, color: C.ink });
        by -= 13;
      }
      by -= 7;
    }
    curY = curY - boxContentH - 28;

    // Editorial colophon block
    curPage.drawLine({ start: { x: ML, y: curY }, end: { x: W - MR, y: curY }, thickness: 0.6, color: C.goldLight });
    curPage.drawText('About This Edition', { x: ML, y: curY - 22, size: 13, font: serifBold, color: C.navy });
    const aboutText =
      'Prepared by a board-certified radiologist for The Idea Shelf. This Expanded Clinical Edition consolidates 16 structured reporting sections across Ultrasound, X-Ray, CT, and MRI, plus Impression craft principles and clinical governance guidance. Keep a current copy of ACR, Fleischner, and specialty society guidelines alongside every active reading station.';
    let ay = curY - 40;
    for (const ln of wrapPlain(aboutText, serifItalic, 10, CW)) {
      curPage.drawText(ln, { x: ML, y: ay, size: 10, font: serifItalic, color: C.muted });
      ay -= 14.5;
    }
  } else {
    // Preview CTA box at end of Section 01
    if (curY - 120 < BOT_Y) {
      newContentPage('FREE SAMPLE PREVIEW');
    } else {
      curY -= 26;
    }
    const bh = 96;
    curPage.drawRectangle({ x: ML, y: curY - bh, width: CW, height: bh, color: C.navy });
    curPage.drawRectangle({ x: ML, y: curY - bh, width: CW, height: bh, borderColor: C.gold, borderWidth: 0.8 });
    curPage.drawText('END OF FREE SAMPLE PREVIEW', { x: ML + 22, y: curY - 24, size: 7.2, font: sansBold, color: C.goldLight });
    curPage.drawText(`Unlock all 16 clinical sections (${totalEntries} entries)`, { x: ML + 22, y: curY - 44, size: 15, font: serifBold, color: C.white });
    curPage.drawText(
      'Includes Ultrasound (01-05), X-Ray (06-07), CT (08-10), MRI (11-15), Impression Craft (16) & Governance.',
      { x: ML + 22, y: curY - 62, size: 8.6, font: sans, color: C.coverSub },
    );
    curPage.drawText('Prepared by a board-certified radiologist  ·  Available on The Idea Shelf (PHP 100, one-time via QR Ph).', {
      x: ML + 22,
      y: curY - 78,
      size: 8.2,
      font: sansBold,
      color: C.goldLight,
    });
  }

  // --- POPULATE TOC PAGE (PAGE 2) WITH EXACT PAGE NUMBERS ---
  let ty = H - 72;
  tocPage.drawText('CONTENTS', { x: ML, y: ty, size: 7.5, font: sansBold, color: C.goldDark });
  tocPage.drawText('Inside this volume', { x: ML, y: ty - 28, size: 28, font: serifBold, color: C.navy });
  tocPage.drawText(
    previewOnly
      ? 'Free sample excerpt — showing Section 01. Full edition includes all 16 sections across four modalities.'
      : 'Sixteen clinical sections, four modalities — standardized, report-ready phrasing arranged for quick reference.',
    { x: ML, y: ty - 48, size: 10.2, font: serifItalic, color: C.muted },
  );
  tocPage.drawLine({ start: { x: ML, y: ty - 59 }, end: { x: W - MR, y: ty - 59 }, thickness: 0.7, color: C.goldLight });

  ty -= 82;
  const displayToc = previewOnly
    ? SECTIONS.map((s) => ({
        num: s.num,
        modality: s.modality,
        title: s.title,
        count: s.rows.length,
        pageNum: s.num === '01' ? tocEntries[0].pageNum : null,
      }))
    : tocEntries;

  for (const e of displayToc) {
    tocPage.drawText(e.num, { x: ML, y: ty, size: 11.5, font: serifItalic, color: C.goldDark });
    tocPage.drawText(cleanText(e.title), { x: ML + 34, y: ty + 1, size: 10.2, font: serifBold, color: C.navy });
    tocPage.drawText(`${e.modality}  ·  ${e.count} entries`, { x: ML + 292, y: ty + 1, size: 7.4, font: sans, color: C.muted });
    const rightTxt = e.pageNum ? String(e.pageNum).padStart(2, '0') : 'Full ed.';
    const rw = serifItalic.widthOfTextAtSize(rightTxt, 9.5);
    tocPage.drawText(rightTxt, { x: W - MR - rw, y: ty + 1, size: 9.5, font: serifItalic, color: e.pageNum ? C.goldDark : C.muted });
    tocPage.drawLine({ start: { x: ML, y: ty - 9 }, end: { x: W - MR, y: ty - 9 }, thickness: 0.4, color: C.rule });
    ty -= 28;
  }

  if (!previewOnly && govPageNum > 0) {
    tocPage.drawText('—', { x: ML, y: ty, size: 11.5, font: serifItalic, color: C.goldDark });
    tocPage.drawText('Use, Limitations & Clinical Governance', { x: ML + 34, y: ty + 1, size: 10.2, font: serifBold, color: C.navy });
    tocPage.drawText('SAFE USE  ·  ABOUT THIS EDITION', { x: ML + 292, y: ty + 1, size: 7.4, font: sans, color: C.muted });
    const gTxt = String(govPageNum).padStart(2, '0');
    const gw = serifItalic.widthOfTextAtSize(gTxt, 9.5);
    tocPage.drawText(gTxt, { x: W - MR - gw, y: ty + 1, size: 9.5, font: serifItalic, color: C.goldDark });
    tocPage.drawLine({ start: { x: ML, y: ty - 9 }, end: { x: W - MR, y: ty - 9 }, thickness: 0.4, color: C.rule });
    ty -= 28;
  }

  // "How to use this phrasebook" callout box at bottom of Contents
  const tipH = 66;
  const tipY = Math.max(76, ty - 14);
  tocPage.drawRectangle({ x: ML, y: tipY - tipH, width: CW, height: tipH, color: C.band, borderColor: C.rule, borderWidth: 0.65 });
  tocPage.drawRectangle({ x: ML, y: tipY - tipH, width: 3, height: tipH, color: C.gold });
  tocPage.drawText('HOW TO USE THIS PHRASEBOOK', { x: ML + 14, y: tipY - 17, size: 7.2, font: sansBold, color: C.goldDark });
  const tipLines = wrapPlain(
    'Every gold-highlighted bracketed field ([ ]) is an editable placeholder. Confirm measurements, laterality, segmental locations, and current ACR/society classification versions before finalizing any clinical report.',
    sans,
    8.5,
    CW - 28,
  );
  let tipLy = tipY - 32;
  for (const ln of tipLines) {
    tocPage.drawText(ln, { x: ML + 14, y: tipLy, size: 8.5, font: sans, color: C.ink });
    tipLy -= 12.5;
  }

  // --- APPLY RUNNING CHROME TO ALL INTERIOR PAGES ---
  const totalPages = doc.getPageCount();
  drawChrome(tocPage, 'CONTENTS', 2, totalPages);
  pageMeta.forEach((meta, i) => {
    drawChrome(meta.page, meta.rightLabel, 3 + i, totalPages);
  });

  const pdfBytes = await doc.save();
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, pdfBytes);
  console.log(`Generated ${outputPath} (${totalPages} pages, ${(pdfBytes.length / 1024).toFixed(1)} KB)`);
}

await buildPhrasebook({
  previewOnly: false,
  outputPath: path.resolve('private/books/The-Radiology-Reporting-Phrasebook.pdf'),
});

await buildPhrasebook({
  previewOnly: true,
  outputPath: path.resolve('public/previews/The-Radiology-Reporting-Phrasebook-Sample.pdf'),
});
