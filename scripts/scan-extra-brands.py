"""
Scan for: other logo images, external hyperlinks, Wall Street Prep references,
and any remaining third-party branding in the original IB resources folder.
"""
import os, re
from pathlib import Path
from docx import Document
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from openpyxl import load_workbook
import pdfplumber
import fitz  # PyMuPDF

SRC = Path(r"C:\Users\dpy88\Documents\my-clone\IB resources - rebranded")

# Patterns to find
WSP_PATTERNS = [
    re.compile(r"wall\s*street\s*prep", re.IGNORECASE),
    re.compile(r"\bWSP\b"),
    re.compile(r"wallstreetprep\.com", re.IGNORECASE),
    re.compile(r"wallstreetprep", re.IGNORECASE),
]

EXTERNAL_URLS = re.compile(r'https?://(?!interviewbanker\.com)[^\s\'"<>)]+', re.IGNORECASE)

hits = []

def log(source, kind, detail):
    hits.append(f"  [{kind}] {source}: {detail}")

# ── DOCX scan ────────────────────────────────
def scan_docx(path):
    try:
        doc = Document(str(path))
        rel_path = str(path.relative_to(SRC))

        # Check all paragraph text
        for i, para in enumerate(doc.paragraphs):
            text = para.text
            for p in WSP_PATTERNS:
                for m in p.finditer(text):
                    log(rel_path, "WSP-text", f"para {i}: {m.group()!r}")
            urls = EXTERNAL_URLS.findall(text)
            for u in urls:
                log(rel_path, "EXT-URL", f"para {i}: {u}")

            # Check for hyperlinks in runs
            for run in para.runs:
                if run._element.xml:
                    if 'w:hyperlink' in run._element.xml or 'r:id' in run._element.xml:
                        # Check if there's an external link
                        for rel_id, rel in doc.part.rels.items():
                            if rel_id in run._element.xml and 'hyperlink' in str(rel.reltype):
                                target = rel.target_ref or ''
                                if 'interviewbanker.com' not in target:
                                    log(rel_path, "LINK", f"para {i}: hyperlink -> {rel.target_ref}")

        # Check tables
        for ti, table in enumerate(doc.tables):
            for ri, row in enumerate(table.rows):
                for ci, cell in enumerate(row.cells):
                    text = cell.text
                    for p in WSP_PATTERNS:
                        for m in p.finditer(text):
                            log(rel_path, "WSP-text", f"table {ti},{ri},{ci}: {m.group()!r}")

        # Check headers/footers
        for si, section in enumerate(doc.sections):
            for hname, hf in [('header', section.header), ('footer', section.footer)]:
                if not hf: continue
                for pi, para in enumerate(hf.paragraphs):
                    text = para.text
                    for p in WSP_PATTERNS:
                        for m in p.finditer(text):
                            log(rel_path, f"WSP-{hname}", f"sec{si} para{pi}: {m.group()!r}")
                    urls = EXTERNAL_URLS.findall(text)
                    for u in urls:
                        log(rel_path, f"EXT-{hname}", f"sec{si} para{pi}: {u}")

        # Check for embedded images (non-IB logos)
        for rel_id, rel in doc.part.rels.items():
            if 'image' in str(rel.reltype):
                img_name = rel.target_ref or rel_id
                # Can't easily check if it's IB logo, but flag all images
                log(rel_path, "IMAGE", f"embedded image: {img_name}")

        # Check ALL relationships for external hyperlinks
        for rel_id, rel in doc.part.rels.items():
            if 'hyperlink' in str(rel.reltype) or 'external' in str(rel.reltype).lower():
                target = rel.target_ref or ''
                if target and 'interviewbanker.com' not in target:
                    log(rel_path, "EXT-REL", f"external link: {target}")

        # Check headers/footers for images and links
        for si, section in enumerate(doc.sections):
            for hname, hf in [('header', section.header), ('footer', section.footer)]:
                if not hf: continue
                for rel_id, rel in hf.part.rels.items():
                    if 'image' in str(rel.reltype):
                        log(rel_path, f"IMAGE-{hname}", f"sec{si}: {rel.target_ref}")
                    if 'hyperlink' in str(rel.reltype):
                        target = rel.target_ref or ''
                        if 'interviewbanker.com' not in target:
                            log(rel_path, f"LINK-{hname}", f"sec{si}: {target}")

    except Exception as e:
        log(str(path.relative_to(SRC)), "ERROR", str(e))

# ── XLSX scan ────────────────────────────────
def scan_xlsx(path):
    try:
        wb = load_workbook(str(path), data_only=True)
        rel_path = str(path.relative_to(SRC))

        for sn in wb.sheetnames:
            ws = wb[sn]
            for row in ws.iter_rows():
                for cell in row:
                    if cell.value and isinstance(cell.value, str):
                        val = cell.value
                        for p in WSP_PATTERNS:
                            for m in p.finditer(val):
                                log(rel_path, f"WSP-cell", f"{sn}!{cell.coordinate}: {m.group()!r}")
                        urls = EXTERNAL_URLS.findall(val)
                        for u in urls:
                            log(rel_path, f"EXT-URL", f"{sn}!{cell.coordinate}: {u}")

            # Check hyperlinks
            if ws._hyperlinks:
                for hl in ws._hyperlinks:
                    target = str(hl.target or '')
                    if target and 'interviewbanker.com' not in target:
                        log(rel_path, "XL-LINK", f"{sn}: hyperlink -> {target}")

            # Check headers/footers
            for hf_attr in ['oddHeader', 'oddFooter', 'evenHeader', 'evenFooter']:
                hf = getattr(ws, hf_attr, None)
                if hf:
                    text = str(hf)
                    for p in WSP_PATTERNS:
                        for m in p.finditer(text):
                            log(rel_path, f"WSP-{hf_attr}", f"{sn}: {m.group()!r}")

            # Check images
            if ws._images:
                for img in ws._images:
                    log(rel_path, "XL-IMAGE", f"{sn}: image at {img.anchor}")

        wb.close()
    except Exception as e:
        log(str(path.relative_to(SRC)), "ERROR", str(e))

# ── PDF scan ──────────────────────────────────
def scan_pdf(path):
    try:
        doc = fitz.open(str(path))
        rel_path = str(path.relative_to(SRC))

        for page_num in range(len(doc)):
            page = doc[page_num]
            # Text
            text = page.get_text()
            for p in WSP_PATTERNS:
                for m in p.finditer(text):
                    log(rel_path, f"WSP-text", f"page {page_num+1}: {m.group()!r}")
            urls = EXTERNAL_URLS.findall(text)
            for u in urls:
                log(rel_path, f"EXT-URL", f"page {page_num+1}: {u}")

            # Links
            links = page.get_links()
            for link in links:
                uri = link.get('uri', '')
                if uri and 'interviewbanker.com' not in uri:
                    log(rel_path, "PDF-LINK", f"page {page_num+1}: {uri}")

            # Images
            images = page.get_images()
            for img in images:
                log(rel_path, "PDF-IMAGE", f"page {page_num+1}: image xref={img[0]} size={img[2]}x{img[3]}")

        doc.close()
    except Exception as e:
        log(str(path.relative_to(SRC)), "ERROR", str(e))

# ── Main ─────────────────────────────────────
def main():
    for root, dirs, files in os.walk(SRC):
        for f in sorted(files):
            fp = Path(root) / f
            if f.endswith('.docx'):
                scan_docx(fp)
            elif f.endswith('.xlsx'):
                scan_xlsx(fp)
            elif f.endswith('.pdf'):
                scan_pdf(fp)

    if hits:
        print(f"Found {len(hits)} issues:")
        for h in hits:
            print(h)
    else:
        print("No issues found — all clean!")

if __name__ == '__main__':
    main()
