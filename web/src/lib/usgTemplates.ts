import type { UsgScanType, UsgSection } from "./types";

/**
 * Built-in default templates per scan type. Each section ships with editable
 * "normal" text the radiologist can keep or overwrite, plus optional numeric
 * measurement fields. Hospitals can override these via the Templates admin
 * (stored in `usg_templates`); these are the fallback defaults.
 */
export const DEFAULT_TEMPLATES: Record<UsgScanType, UsgSection[]> = {
  abdomen_pelvis: [
    { key: "liver", label: "Liver", normalText: "Normal in size and echotexture. No focal lesion. Intrahepatic biliary radicles are not dilated.", measurements: [{ key: "span", label: "Span", unit: "cm" }] },
    { key: "gallbladder", label: "Gallbladder", normalText: "Well distended. Wall thickness normal. No calculus or polyp." },
    { key: "cbd", label: "CBD", normalText: "Not dilated.", measurements: [{ key: "diameter", label: "Diameter", unit: "mm" }] },
    { key: "pancreas", label: "Pancreas", normalText: "Normal in size and echotexture. No focal lesion or peripancreatic collection." },
    { key: "spleen", label: "Spleen", normalText: "Normal in size and echotexture. No focal lesion.", measurements: [{ key: "size", label: "Size", unit: "cm" }] },
    { key: "rt_kidney", label: "Right Kidney", normalText: "Normal in size, position and cortical thickness. No calculus, hydronephrosis or mass.", measurements: [{ key: "size", label: "Size", unit: "cm" }] },
    { key: "lt_kidney", label: "Left Kidney", normalText: "Normal in size, position and cortical thickness. No calculus, hydronephrosis or mass.", measurements: [{ key: "size", label: "Size", unit: "cm" }] },
    { key: "aorta", label: "Aorta / IVC", normalText: "Normal in calibre. No para-aortic lymphadenopathy." },
    { key: "bladder", label: "Urinary Bladder", normalText: "Well distended, normal wall thickness. No calculus or mass." },
    { key: "pelvis", label: "Pelvic Organs", normalText: "Uterus / prostate normal. No adnexal mass or free fluid." },
    { key: "free_fluid", label: "Free Fluid", normalText: "No free fluid in the abdomen or pelvis." },
  ],
  obstetric: [
    { key: "uterus", label: "Uterus / Gestation", normalText: "Single live intrauterine gestation." },
    { key: "fetal_cardiac", label: "Fetal Cardiac Activity", normalText: "Present and regular.", measurements: [{ key: "fhr", label: "FHR", unit: "bpm" }] },
    { key: "biometry", label: "Fetal Biometry", normalText: "Biometry consistent with gestational age.", measurements: [
      { key: "bpd", label: "BPD", unit: "mm" },
      { key: "hc", label: "HC", unit: "mm" },
      { key: "ac", label: "AC", unit: "mm" },
      { key: "fl", label: "FL", unit: "mm" },
    ] },
    { key: "placenta", label: "Placenta", normalText: "Anterior/posterior, upper segment. Grade appropriate for gestation. No previa." },
    { key: "liquor", label: "Liquor", normalText: "Adequate.", measurements: [{ key: "afi", label: "AFI", unit: "cm" }] },
    { key: "presentation", label: "Presentation", normalText: "Cephalic." },
    { key: "cord", label: "Umbilical Cord", normalText: "Three vessels seen. No abnormality." },
    { key: "maternal", label: "Maternal Adnexa", normalText: "Both adnexa appear normal. No free fluid." },
  ],
  pelvis_tvs: [
    { key: "uterus", label: "Uterus", normalText: "Anteverted, normal in size and echotexture. No myometrial mass.", measurements: [{ key: "size", label: "Size", unit: "cm" }] },
    { key: "endometrium", label: "Endometrium", normalText: "Normal thickness and echotexture, midline.", measurements: [{ key: "thickness", label: "ET", unit: "mm" }] },
    { key: "cervix", label: "Cervix", normalText: "Normal. No nabothian cyst or mass." },
    { key: "rt_ovary", label: "Right Ovary", normalText: "Normal in size with follicles. No mass.", measurements: [{ key: "vol", label: "Volume", unit: "cc" }] },
    { key: "lt_ovary", label: "Left Ovary", normalText: "Normal in size with follicles. No mass.", measurements: [{ key: "vol", label: "Volume", unit: "cc" }] },
    { key: "pod", label: "Pouch of Douglas", normalText: "No free fluid or mass." },
  ],
  kub: [
    { key: "rt_kidney", label: "Right Kidney", normalText: "Normal in size, position and cortical thickness. No calculus or hydronephrosis.", measurements: [{ key: "size", label: "Size", unit: "cm" }] },
    { key: "lt_kidney", label: "Left Kidney", normalText: "Normal in size, position and cortical thickness. No calculus or hydronephrosis.", measurements: [{ key: "size", label: "Size", unit: "cm" }] },
    { key: "ureters", label: "Ureters", normalText: "Not dilated. No visualised calculus." },
    { key: "bladder", label: "Urinary Bladder", normalText: "Well distended, normal wall. No calculus or mass.", measurements: [{ key: "pvr", label: "PVR", unit: "ml" }] },
    { key: "prostate", label: "Prostate / Uterus", normalText: "Normal in size and echotexture.", measurements: [{ key: "vol", label: "Volume", unit: "cc" }] },
  ],
  thyroid: [
    { key: "rt_lobe", label: "Right Lobe", normalText: "Normal in size and echotexture. No nodule.", measurements: [{ key: "size", label: "Size", unit: "cm" }] },
    { key: "lt_lobe", label: "Left Lobe", normalText: "Normal in size and echotexture. No nodule.", measurements: [{ key: "size", label: "Size", unit: "cm" }] },
    { key: "isthmus", label: "Isthmus", normalText: "Normal in thickness.", measurements: [{ key: "thickness", label: "Thickness", unit: "mm" }] },
    { key: "nodes", label: "Cervical Lymph Nodes", normalText: "No significant cervical lymphadenopathy." },
  ],
  generic: [
    { key: "findings", label: "Findings", normalText: "" },
  ],
};
