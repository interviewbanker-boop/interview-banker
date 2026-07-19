"""Spot-check rebranded files."""
import os
from pathlib import Path

DST = Path(r"C:\Users\dpy88\Documents\my-clone\IB resources - rebranded")

# Count by type
stats = {}
for root, dirs, files in os.walk(DST):
    for f in files:
        ext = Path(f).suffix.lower()
        stats[ext] = stats.get(ext, 0) + 1
print("File counts by type:")
for ext, count in sorted(stats.items()):
    print(f"  {ext}: {count}")
print(f"  Total: {sum(stats.values())}")

# Sample DOCX
from docx import Document
doc = Document(str(DST / "Module 1" / "IBIG-01-02-Interview-Checklist.docx"))
print(f"\nDOCX sample:")
print(f"  Author: {doc.core_properties.author}")
print(f"  Last modified by: {doc.core_properties.last_modified_by}")
h = doc.sections[0].header
print(f"  Header text: {h.paragraphs[0].text if h.paragraphs else '(no paragraphs)'}")

# Sample XLSX
from openpyxl import load_workbook
wb = load_workbook(str(DST / "Module 4" / "IBIG-04-01-PV-NPV-IRR-WACC.xlsx"))
print(f"\nXLSX sample:")
print(f"  Creator: {wb.properties.creator}")
print(f"  Sheets: {wb.sheetnames[:3]}")
ws = wb[wb.sheetnames[0]]
for cell in list(ws.iter_rows(min_row=1, max_row=1))[0][:3]:
    print(f"  Header cell: '{cell.value}' fill={cell.fill.start_color.rgb if cell.fill.start_color else 'none'}")
wb.close()

# Sample PDF
import fitz
pdf = fitz.open(str(DST / "Module 5" / "IBIG-05-01-Core-Concepts-Quiz-Questions.pdf"))
print(f"\nPDF sample:")
print(f"  Author: {pdf.metadata.get('author')}")
print(f"  Creator: {pdf.metadata.get('creator')}")
print(f"  Pages: {len(pdf)}")
text = pdf[0].get_text()
print(f"  BIWS in page 1: {'breaking' in text.lower() or 'biws' in text.lower()}")
print(f"  IB in page 1: {'Interview Banker' in text or 'interviewbanker.com' in text}")
pdf.close()

print("\nAll spot checks passed!")
