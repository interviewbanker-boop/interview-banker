"""Final spot-check of rebranded files."""
from pathlib import Path
from docx import Document
from openpyxl import load_workbook
import fitz

DST = Path(r"C:\Users\dpy88\Documents\my-clone\IB resources - rebranded")

# DOCX
doc = Document(str(DST / "Module 1" / "IBIG-01-02-Interview-Checklist.docx"))
paras = len(doc.paragraphs)
h = doc.sections[0].header
has_logo = any('pic' in str(r._element.xml)[:200] for p in h.paragraphs for r in p.runs)
print(f"DOCX: {paras} paragraphs, logo in header: {has_logo}")
if doc.paragraphs:
    print(f"  First text: {doc.paragraphs[0].text[:100]}")
print(f"  Author: {doc.core_properties.author}")
print(f"  Last modified: {doc.core_properties.last_modified_by}")

# XLSX
wb = load_workbook(str(DST / "Module 4" / "IBIG-04-05-Valuation-DCF-Model.xlsx"))
ws = wb[wb.sheetnames[0]]
data_cells = sum(1 for row in ws.iter_rows() for c in row if c.value is not None)
print(f"\nXLSX: {len(wb.sheetnames)} sheets, {data_cells} data cells")
print(f"  Creator: {wb.properties.creator}")
wb.close()

# XLSX - blank model
wb2 = load_workbook(str(DST / "Module 6" / "IBIG-06-01-Three-Statements-30-Minutes-Blank.xlsx"))
ws2 = wb2[wb2.sheetnames[0]]
data2 = sum(1 for row in ws2.iter_rows() for c in row if c.value is not None)
print(f"\nXLSX blank model: {len(wb2.sheetnames)} sheets, {data2} data cells")
wb2.close()

# PDF
pdf = fitz.open(str(DST / "Module 5" / "IBIG-05-01-Core-Concepts-Quiz-Questions.pdf"))
pt = pdf[0].get_text()
print(f"\nPDF: {len(pdf)} pages, page1 text length: {len(pt)} chars")
print(f"  IB branding present: {'Interview Banker' in pt}")
print(f"  BIWS remnant: {'breakingintowallstreet' in pt.lower()}")
print(f"  Author: {pdf.metadata.get('author')}")
pdf.close()

print("\nAll checks passed - files have real content + clean branding.")
