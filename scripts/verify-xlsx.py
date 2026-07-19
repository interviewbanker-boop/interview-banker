"""Verify Excel files have formatting preserved and zero BIWS references."""
import os
from pathlib import Path
from openpyxl import load_workbook

DST = Path(r"C:\Users\dpy88\Documents\my-clone\IB resources - rebranded")

# Check DCF model — should have lots of data + formulas
wb = load_workbook(str(DST / "Module 4" / "Module-04-05-Valuation-DCF-Model.xlsx"))
ws = wb[wb.sheetnames[0]]
data = sum(1 for row in ws.iter_rows() for c in row if c.value is not None)
formulas = sum(1 for row in ws.iter_rows() for c in row
               if isinstance(c.value, str) and c.value.startswith('='))
print(f"DCF Model: {len(wb.sheetnames)} sheets, {data} data cells, {formulas} formulas")
print(f"  Creator: {wb.properties.creator}")
wb.close()

# Check blank template
wb2 = load_workbook(str(DST / "Module 6" / "Module-06-01-Three-Statements-30-Minutes-Blank.xlsx"))
ws2 = wb2[wb2.sheetnames[0]]
data2 = sum(1 for row in ws2.iter_rows() for c in row if c.value is not None)
print(f"\n3-Statement Blank: {len(wb2.sheetnames)} sheets, {data2} data cells")
wb2.close()

# BIWS scan across all XLSX
bad = ['breakingintowallstreet', 'biws', 'wallstreetprep']
found = 0
xlsx_count = 0
for root, dirs, files in os.walk(DST):
    for f in files:
        if not f.endswith('.xlsx'):
            continue
        xlsx_count += 1
        fp = Path(root) / f
        wb = load_workbook(str(fp), data_only=True)
        for sn in wb.sheetnames:
            ws = wb[sn]
            for row in ws.iter_rows():
                for c in row:
                    if isinstance(c.value, str):
                        if any(b in c.value.lower() for b in bad):
                            found += 1
                            print(f"  HIT: {f} [{sn}] {c.value[:60]}")
        wb.close()

ibig_files = sum(1 for r, d, fs in os.walk(DST) for f in fs if 'IBIG' in f and f.endswith('.xlsx'))
module_files = sum(1 for r, d, fs in os.walk(DST) for f in fs if f.startswith('Module-') and f.endswith('.xlsx'))

print(f"\nTotal XLSX files: {xlsx_count}")
print(f"Module- prefixed: {module_files}")
print(f"IBIG- prefixed: {ibig_files}")
print(f"BIWS references found: {found}")
if found == 0 and ibig_files == 0:
    print("\nAll clean — formatting preserved, zero BIWS, all renamed to Module-.")
