"""Re-scan rebranded output to verify zero BIWS references remain."""
import os, re
from pathlib import Path
from docx import Document
from openpyxl import load_workbook
import pdfplumber

RESOURCES = Path(r"C:\Users\dpy88\Documents\my-clone\IB resources - rebranded")
PATTERNS = [
    re.compile(r"breaking\s*into\s*wall\s*street", re.IGNORECASE),
    re.compile(r"\bBIWS\b"),
    re.compile(r"breakingintowallstreet", re.IGNORECASE),
    re.compile(r"biws\.com", re.IGNORECASE),
]

def search_text(text, source):
    for p in PATTERNS:
        for m in p.finditer(text):
            print(f"  [{source}] {m.group()!r}")

def scan_docx(path):
    try:
        doc = Document(str(path))
        for para in doc.paragraphs:
            search_text(para.text, path.name)
        for table in doc.tables:
            for row in table.rows:
                for cell in row.cells:
                    search_text(cell.text, path.name)
        for section in doc.sections:
            for h in [section.header, section.footer]:
                if h:
                    for para in h.paragraphs:
                        search_text(para.text, f"{path.name} [h/f]")
        cp = doc.core_properties
        for attr in ['author', 'last_modified_by', 'category', 'comments']:
            val = getattr(cp, attr, None)
            if val: search_text(str(val), f"{path.name} [meta:{attr}]")
    except Exception as e:
        print(f"  ERROR {path.name}: {e}")

def scan_xlsx(path):
    try:
        wb = load_workbook(str(path), data_only=True)
        for sn in wb.sheetnames:
            ws = wb[sn]
            for row in ws.iter_rows():
                for cell in row:
                    if cell.value and isinstance(cell.value, str):
                        search_text(cell.value, f"{path.name} [{sn}]")
            for ha in ['oddHeader','oddFooter']:
                hv = getattr(ws, ha, None)
                if hv: search_text(str(hv), f"{path.name} [{sn} {ha}]")
        if wb.properties:
            for attr in ['creator', 'lastModifiedBy']:
                val = getattr(wb.properties, attr, None)
                if val: search_text(str(val), f"{path.name} [meta:{attr}]")
        wb.close()
    except Exception as e:
        print(f"  ERROR {path.name}: {e}")

def scan_pdf(path):
    try:
        with pdfplumber.open(str(path)) as pdf:
            for i, page in enumerate(pdf.pages):
                text = page.extract_text()
                if text: search_text(text, f"{path.name} [p{i+1}]")
            meta = pdf.metadata
            if meta:
                for k, v in meta.items():
                    if v: search_text(str(v), f"{path.name} [meta:{k}]")
    except Exception as e:
        print(f"  ERROR {path.name}: {e}")

def main():
    total = 0; hits = 0
    for root, dirs, files in os.walk(RESOURCES):
        for f in sorted(files):
            fp = Path(root) / f
            if f.endswith('.docx'): total+=1; scan_docx(fp)
            elif f.endswith('.xlsx'): total+=1; scan_xlsx(fp)
            elif f.endswith('.pdf'): total+=1; scan_pdf(fp)
    # Count print hits
    print(f"\nScanned {total} files.")

if __name__ == '__main__':
    main()
