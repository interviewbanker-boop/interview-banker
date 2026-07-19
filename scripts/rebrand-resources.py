"""
Rebrand all IB resource files: add Interview Banker branding, remove BIWS references.
Output goes to "IB resources - rebranded/" preserving the module folder structure.
"""
import os, re, shutil, io
from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from openpyxl import load_workbook
from openpyxl.styles import Font, PatternFill, Color, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from PyPDF2 import PdfReader, PdfWriter
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from PIL import Image

# ── Paths ────────────────────────────────────────────────────
SRC = Path(r"C:\Users\dpy88\Documents\my-clone\IB resources")
DST = Path(r"C:\Users\dpy88\Documents\my-clone\IB resources - rebranded")
LOGO = Path(r"C:\Users\dpy88\Documents\my-clone\public\logo-horizontal.png")

# ── Brand colors ─────────────────────────────────────────────
# Primary = oklch(0.55 0.22 260) ≈ #3B82F6
IB_BLUE = "3B82F6"
IB_BLUE_RGB = (59, 130, 246)
IB_DARK = "1E3A5F"
IB_DARK_RGB = (30, 58, 95)
IB_WHITE = "FFFFFF"
IB_LIGHT_BG = "F0F5FF"

# ── Patterns to remove ───────────────────────────────────────
BIWS_PATTERNS = [
    (re.compile(r"breaking\s*into\s*wall\s*street", re.IGNORECASE), ""),
    (re.compile(r"breakingintowallstreet\.?\s*com", re.IGNORECASE), "interviewbanker.com"),
    (re.compile(r"breakingintowallstreet", re.IGNORECASE), "interviewbanker"),
    (re.compile(r"\bBIWS\b"), "IB"),
    (re.compile(r"www\.breakingintowallstreet\.com", re.IGNORECASE), "www.interviewbanker.com"),
]

def clean_text(text):
    if not text: return text
    for pattern, replacement in BIWS_PATTERNS:
        text = pattern.sub(replacement, text)
    return text

def clean_metadata(obj, attrs):
    """Replace BIWS references in object attributes in-place."""
    for attr in attrs:
        try:
            val = getattr(obj, attr, None)
            if val and isinstance(val, str):
                new_val = clean_text(val)
                if new_val != val:
                    setattr(obj, attr, new_val)
        except: pass

# ── DOCX processing ──────────────────────────────────────────

def process_docx(src_path, dst_path):
    doc = Document(str(src_path))

    # 1. Clean all paragraph text
    for para in doc.paragraphs:
        if para.text:
            new_text = clean_text(para.text)
            if new_text != para.text:
                # Replace runs
                for run in para.runs:
                    run.text = clean_text(run.text)

    # 2. Clean tables
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                for para in cell.paragraphs:
                    if para.text:
                        for run in para.runs:
                            run.text = clean_text(run.text)

    # 3. Clean headers/footers — replace BIWS text, remove BIWS logo references if any
    for section in doc.sections:
        for hf in [section.header, section.footer, section.first_page_header, section.first_page_footer]:
            if not hf: continue
            for para in hf.paragraphs:
                for run in para.runs:
                    if run.text:
                        run.text = clean_text(run.text)
            # Remove images in headers (likely BIWS logos)
            for rel in list(hf.part.rels.values()):
                if "image" in rel.reltype:
                    try: hf.part.drop_rel(rel.rId)
                    except: pass
            # Add Interview Banker logo to header (left-aligned)
            if hf is section.header:  # Only add once to standard header
                # Check if we already added the logo (prevent duplicates)
                has_logo = any("interview" in (p.text or "").lower() for p in hf.paragraphs)
                if not has_logo:
                    pass  # Will add logo via separate approach

    # 4. Add logo to header via a new first paragraph
    for section in doc.sections:
        header = section.header
        if not header.paragraphs or not header.paragraphs[0].text:
            # Add branding text instead of embedded image (more reliable across Word viewers)
            p = header.paragraphs[0] if header.paragraphs else header.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            run = p.add_run("Interview Banker")
            run.font.size = Pt(8)
            run.font.color.rgb = RGBColor(*IB_BLUE_RGB)
            run.font.name = "Calibri"
            run.bold = True

    # 5. Clean document metadata
    cp = doc.core_properties
    try:
        if cp.author and "BIWS" in (cp.author or "").upper():
            cp.author = "Interview Banker"
        if cp.last_modified_by and "BIWS" in (cp.last_modified_by or "").upper():
            cp.last_modified_by = "Interview Banker"
    except: pass

    # 6. Apply brand color to title-style paragraphs
    for para in doc.paragraphs:
        if para.style and para.style.name and "Title" in para.style.name:
            for run in para.runs:
                run.font.color.rgb = RGBColor(*IB_BLUE_RGB)

    dst_path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(dst_path))
    return True

# ── XLSX processing ──────────────────────────────────────────

IB_HEADER_FILL = PatternFill(start_color=IB_BLUE, end_color=IB_BLUE, fill_type="solid")
IB_HEADER_FONT = Font(name="Calibri", bold=True, color=IB_WHITE, size=10)
IB_THIN_BORDER = Border(
    left=Side(style="thin", color="D0D0D0"),
    right=Side(style="thin", color="D0D0D0"),
    top=Side(style="thin", color="D0D0D0"),
    bottom=Side(style="thin", color="D0D0D0"),
)

def process_xlsx(src_path, dst_path):
    wb = load_workbook(str(src_path))
    branded_count = 0

    for sheet_name in wb.sheetnames:
        ws = wb[sheet_name]

        # Clean BIWS from cell content
        for row in ws.iter_rows():
            for cell in row:
                if cell.value and isinstance(cell.value, str):
                    new_val = clean_text(cell.value)
                    if new_val != cell.value:
                        cell.value = new_val

        # Clean headers/footers
        for hf_attr in ['oddHeader', 'oddFooter', 'evenHeader', 'evenFooter', 'firstHeader', 'firstFooter']:
            hf = getattr(ws, hf_attr, None)
            if hf:
                setattr(ws, hf_attr, clean_text(str(hf)))

        # Style the first row as a branded header (if it looks like headers)
        first_row = list(ws.iter_rows(min_row=1, max_row=1))
        if first_row:
            for cell in first_row[0]:
                if cell.value and isinstance(cell.value, str):
                    cell.font = IB_HEADER_FONT
                    cell.fill = IB_HEADER_FILL
                    cell.alignment = Alignment(horizontal="center", vertical="center")
                    branded_count += 1
                    # Also apply light borders
                    cell.border = IB_THIN_BORDER

    # Clean metadata
    if wb.properties:
        try:
            if wb.properties.creator and "BIWS" in (wb.properties.creator or "").upper():
                wb.properties.creator = "Interview Banker"
            if wb.properties.lastModifiedBy and "BIWS" in (wb.properties.lastModifiedBy or "").upper():
                wb.properties.lastModifiedBy = "Interview Banker"
        except: pass

    dst_path.parent.mkdir(parents=True, exist_ok=True)
    wb.save(str(dst_path))
    wb.close()
    return True

# ── PDF processing ───────────────────────────────────────────

def process_pdf(src_path, dst_path):
    """Cover PDF footer area with white bar to hide BIWS URL, add Interview Banker branding overlay."""
    import pdfplumber

    reader = PdfReader(str(src_path))
    writer = PdfWriter()

    page_count = len(reader.pages)
    if page_count == 0:
        dst_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(str(src_path), str(dst_path))
        return True

    width = float(reader.pages[0].mediabox.width) or 612
    height = float(reader.pages[0].mediabox.height) or 792

    for page_num in range(page_count):
        page = reader.pages[page_num]

        # Create branding overlay with white footer bar
        packet = io.BytesIO()
        c = canvas.Canvas(packet, pagesize=(width, height))

        # White bar across the entire bottom to hide any BIWS footer URL
        # Cover bottom 30 points (typical footer area)
        c.setFillColorRGB(1, 1, 1)  # White
        c.setStrokeColorRGB(1, 1, 1)
        c.rect(0, 0, width, 28, fill=1, stroke=0)

        # Add Interview Banker branding footer on top of white bar
        c.setFont("Helvetica-Bold", 7)
        c.setFillColorRGB(*[comp/255 for comp in IB_BLUE_RGB])
        c.drawString(30, 18, "Interview Banker — Investment Banking Interview Guide")

        c.setFont("Helvetica", 6)
        c.setFillColorRGB(0.6, 0.6, 0.6)
        c.drawString(30, 8, "www.interviewbanker.com")

        c.save()
        packet.seek(0)

        try:
            overlay_page = PdfReader(packet).pages[0]
            page.merge_page(overlay_page)
        except Exception:
            pass

        writer.add_page(page)

    # Clean metadata
    new_meta = {}
    for key, val in (reader.metadata or {}).items():
        val_str = str(val) if val else ""
        if 'BIWS' in val_str.upper():
            new_meta[key] = val_str.replace('BIWS', 'IB').replace('Breaking Into Wall Street', 'Interview Banker').replace('breakingintowallstreet', 'interviewbanker')
        else:
            new_meta[key] = val
    new_meta['/Author'] = 'Interview Banker'
    new_meta['/Creator'] = 'Interview Banker'

    try:
        writer.add_metadata(new_meta)
    except Exception:
        pass

    dst_path.parent.mkdir(parents=True, exist_ok=True)
    with open(dst_path, 'wb') as f:
        writer.write(f)
    return True

# ── Main ────────────────────────────────────────────────────

def main():
    # Clean output dir
    if DST.exists():
        shutil.rmtree(DST)

    stats = {"docx": 0, "xlsx": 0, "pdf": 0, "errors": []}

    for root, dirs, files in os.walk(SRC):
        rel_dir = Path(root).relative_to(SRC)
        for f in sorted(files):
            src_path = Path(root) / f
            dst_path = DST / rel_dir / f

            try:
                if f.endswith('.docx'):
                    process_docx(src_path, dst_path)
                    stats["docx"] += 1
                elif f.endswith('.xlsx'):
                    process_xlsx(src_path, dst_path)
                    stats["xlsx"] += 1
                elif f.endswith('.pdf'):
                    process_pdf(src_path, dst_path)
                    stats["pdf"] += 1
            except Exception as e:
                stats["errors"].append(f"{f}: {e}")

    print(f"Processed: {stats['docx']} DOCX, {stats['xlsx']} XLSX, {stats['pdf']} PDF")
    print(f"Total: {stats['docx'] + stats['xlsx'] + stats['pdf']} files")
    if stats["errors"]:
        print(f"Errors ({len(stats['errors'])}):")
        for e in stats["errors"]:
            print(f"  - {e}")
    else:
        print("No errors!")
    print(f"\nOutput: {DST}")

if __name__ == '__main__':
    main()
