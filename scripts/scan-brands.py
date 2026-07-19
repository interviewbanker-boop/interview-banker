"""Scan all IB resource files for BIWS/Breaking Into Wall Street references."""
import os, sys, re, zipfile
from pathlib import Path
from docx import Document
from openpyxl import load_workbook
import pdfplumber

RESOURCES = Path(r"C:\Users\dpy88\Documents\my-clone\IB resources")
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
        # Body text
        for para in doc.paragraphs:
            search_text(para.text, path.name)
        # Tables
        for table in doc.tables:
            for row in table.rows:
                for cell in row.cells:
                    search_text(cell.text, path.name)
        # Headers/footers
        for section in doc.sections:
            for h in [section.header, section.footer]:
                if h:
                    for para in h.paragraphs:
                        search_text(para.text, f"{path.name} [header/footer]")
        # Document properties
        props = doc.core_properties
        for attr in ['author', 'last_modified_by', 'category', 'comments']:
            val = getattr(props, attr, None)
            if val:
                search_text(str(val), f"{path.name} [meta:{attr}]")
        # Check for images (can't read embedded images easily, flag for manual check)
        for rel in doc.part.rels.values():
            if "image" in rel.reltype:
                # Can't extract image content, but flag it
                pass
    except Exception as e:
        print(f"  ERROR scanning {path.name}: {e}")

def scan_xlsx(path):
    try:
        wb = load_workbook(str(path), data_only=True)
        for sheet_name in wb.sheetnames:
            ws = wb[sheet_name]
            for row in ws.iter_rows():
                for cell in row:
                    if cell.value and isinstance(cell.value, str):
                        search_text(cell.value, f"{path.name} [{sheet_name}]")
            # Check header/footer
            for section in [ws.oddHeader, ws.oddFooter, ws.evenHeader, ws.evenFooter]:
                if section:
                    search_text(str(section), f"{path.name} [{sheet_name} header/footer]")
        # Document properties
        if wb.properties:
            for attr in ['creator', 'lastModifiedBy', 'description']:
                val = getattr(wb.properties, attr, None)
                if val:
                    search_text(str(val), f"{path.name} [meta:{attr}]")
        wb.close()
    except Exception as e:
        print(f"  ERROR scanning {path.name}: {e}")

def scan_pdf(path):
    try:
        with pdfplumber.open(str(path)) as pdf:
            for i, page in enumerate(pdf.pages):
                text = page.extract_text()
                if text:
                    search_text(text, f"{path.name} [page {i+1}]")
            # PDF metadata
            meta = pdf.metadata
            if meta:
                for key, val in meta.items():
                    if val:
                        search_text(str(val), f"{path.name} [meta:{key}]")
    except Exception as e:
        print(f"  ERROR scanning {path.name}: {e}")

def main():
    total = 0
    for root, dirs, files in os.walk(RESOURCES):
        for f in sorted(files):
            fp = Path(root) / f
            if f.endswith('.docx'):
                total += 1
                scan_docx(fp)
            elif f.endswith('.xlsx'):
                total += 1
                scan_xlsx(fp)
            elif f.endswith('.pdf'):
                total += 1
                scan_pdf(fp)
    print(f"\nScanned {total} files.")

if __name__ == '__main__':
    main()
