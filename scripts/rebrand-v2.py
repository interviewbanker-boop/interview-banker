"""
Comprehensive rebranding v2:
1. Remove all BIWS/WSP logo images from headers/footers/body
2. Remove/replace all BIWS/WSP hyperlinks and URLs
3. Strip all external hyperlinks except legitimate reference URLs (SEC, Reuters, etc.)
4. Add Interview Banker logo + branding footer
5. Clean all metadata
"""
import os, re, shutil, io
from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from openpyxl import load_workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from PyPDF2 import PdfReader, PdfWriter
from reportlab.pdfgen import canvas
import fitz  # PyMuPDF

SRC = Path(r"C:\Users\dpy88\Documents\my-clone\IB resources")
DST = Path(r"C:\Users\dpy88\Documents\my-clone\IB resources - rebranded")
LOGO = Path(r"C:\Users\dpy88\Documents\my-clone\public\logo-horizontal.png")

# Brand colors
IB_BLUE = "3B82F6"
IB_BLUE_RGB = (59, 130, 246)
IB_DARK_RGB = (30, 58, 95)
IB_LIGHT_BG = "F0F5FF"

# Patterns to remove/replace
BIWS_URL_PATTERNS = [
    (re.compile(r'https?://(?:www\.)?breakingintowallstreet\.com[^\s\'"<>)\]]*', re.IGNORECASE), ''),
    (re.compile(r'https?://(?:www\.)?wallstreetprep\.com[^\s\'"<>)\]]*', re.IGNORECASE), ''),
    (re.compile(r'https?://members\.breakingintowallstreet\.com[^\s\'"<>)\]]*', re.IGNORECASE), ''),
]

BIWS_TEXT_PATTERNS = [
    (re.compile(r"breaking\s*into\s*wall\s*street", re.IGNORECASE), "Interview Banker"),
    (re.compile(r"breakingintowallstreet\.?\s*com", re.IGNORECASE), "interviewbanker.com"),
    (re.compile(r"breakingintowallstreet", re.IGNORECASE), "interviewbanker"),
    (re.compile(r"\bBIWS\b", re.IGNORECASE), "IB"),
    (re.compile(r"wall\s*street\s*prep", re.IGNORECASE), "Interview Banker"),
    (re.compile(r"wallstreetprep\.?\s*com", re.IGNORECASE), "interviewbanker.com"),
    (re.compile(r"\bWSP\b", re.IGNORECASE), "IB"),
]

# Legitimate reference domains to keep
KEEP_DOMAINS = [
    'sec.gov', 'reuters.com', 'nytimes.com', 'bloomberg.com', 'wsj.com',
    'ft.com', 'cnbc.com', 'ics-shipping.org', 'wikipedia.org', 'investopedia.com',
    'fred.stlouisfed.org', 'bea.gov', 'bls.gov', 'imf.org', 'worldbank.org',
    'edgar.sec.gov', 'finance.yahoo.com', 'google.com/finance',
]

def should_keep_url(url):
    """Check if a URL is a legitimate reference that should be preserved."""
    for domain in KEEP_DOMAINS:
        if domain in url.lower():
            return True
    return False

def clean_text(text):
    if not text: return text
    for pattern, replacement in BIWS_URL_PATTERNS:
        text = pattern.sub(replacement, text)
    for pattern, replacement in BIWS_TEXT_PATTERNS:
        text = pattern.sub(replacement, text)
    return text

# ── DOCX processing ──────────────────────────────────────────

def process_docx(src_path, dst_path):
    doc = Document(str(src_path))

    # 1. Clean all paragraph text (including hyperlinks)
    for para in doc.paragraphs:
        # Clean each run's text
        for run in para.runs:
            if run.text:
                run.text = clean_text(run.text)

    # 2. Clean tables
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                for para in cell.paragraphs:
                    for run in para.runs:
                        if run.text:
                            run.text = clean_text(run.text)

    # 3. CRITICAL: Remove BIWS hyperlinks by removing their relationship targets
    # and replacing link URLs with plain text
    rels_to_remove = []
    for rel_id, rel in doc.part.rels.items():
        if 'hyperlink' in str(rel.reltype):
            target = (rel.target_ref or '').strip()
            if target and 'interviewbanker.com' not in target:
                if should_keep_url(target):
                    continue  # Keep legitimate reference links
                rels_to_remove.append(rel_id)
    for rid in rels_to_remove:
        try:
            doc.part.drop_rel(rid)
        except:
            pass

    # 4. Process headers/footers: remove BIWS images, clean text, add IB branding
    for section in doc.sections:
        for hf_label, hf_obj in [
            ('header', section.header),
            ('footer', section.footer),
            ('first_header', section.first_page_header),
            ('first_footer', section.first_page_footer),
        ]:
            if not hf_obj: continue

            # Remove ALL embedded images from headers/footers (BIWS logos)
            img_rels = []
            for rel_id, rel in hf_obj.part.rels.items():
                if 'image' in str(rel.reltype):
                    img_rels.append(rel_id)
            for rid in img_rels:
                try:
                    hf_obj.part.drop_rel(rid)
                except:
                    pass

            # Remove hyperlinks from headers/footers
            link_rels = []
            for rel_id, rel in hf_obj.part.rels.items():
                if 'hyperlink' in str(rel.reltype):
                    target = (rel.target_ref or '').strip()
                    if 'interviewbanker.com' not in target:
                        link_rels.append(rel_id)
            for rid in link_rels:
                try:
                    hf_obj.part.drop_rel(rid)
                except:
                    pass

            # Clean text in header/footer paragraphs
            for para in hf_obj.paragraphs:
                for run in para.runs:
                    if run.text:
                        run.text = clean_text(run.text)

        # Add IB logo to header (as embedded image)
        header = section.header
        # Clear existing header content first
        if LOGO.exists():
            # Add logo image to header
            p = header.paragraphs[0] if header.paragraphs else header.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            # Clear any existing runs
            for run in p.runs:
                run.text = ""
            try:
                run = p.add_run()
                run.add_picture(str(LOGO), width=Inches(1.2))
                p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            except:
                # Fall back to text if image fails
                pass
        else:
            # Text-only branding
            p = header.paragraphs[0] if header.paragraphs else header.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            run = p.add_run("Interview Banker")
            run.font.size = Pt(8)
            run.font.color.rgb = RGBColor(*IB_BLUE_RGB)
            run.font.bold = True

        # Footer: clean and add branding text
        footer = section.footer
        if footer.paragraphs:
            for para in footer.paragraphs:
                for run in para.runs:
                    run.text = ""
            p = footer.paragraphs[0]
        else:
            p = footer.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run("www.interviewbanker.com")
        run.font.size = Pt(7)
        run.font.color.rgb = RGBColor(*IB_BLUE_RGB)
        run.font.name = "Calibri"

    # 5. Clean body images (remove BIWS logos from document body)
    body_img_rels = []
    for rel_id, rel in doc.part.rels.items():
        if 'image' in str(rel.reltype):
            body_img_rels.append(rel_id)
    for rid in body_img_rels:
        try:
            doc.part.drop_rel(rid)
        except:
            pass

    # 6. Clean metadata
    try:
        cp = doc.core_properties
        for attr in ['author', 'last_modified_by', 'category', 'comments', 'subject', 'title']:
            val = getattr(cp, attr, None)
            if val and isinstance(val, str):
                new_val = clean_text(val)
                if new_val != val:
                    try:
                        setattr(cp, attr, new_val)
                    except:
                        pass
        cp.author = cp.author or 'Interview Banker'
        cp.last_modified_by = 'Interview Banker'
    except:
        pass

    dst_path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(dst_path))
    return True

# ── XLSX processing ──────────────────────────────────────────

IB_HEADER_FILL = PatternFill(start_color=IB_BLUE, end_color=IB_BLUE, fill_type="solid")
IB_HEADER_FONT = Font(name="Calibri", bold=True, color="FFFFFF", size=10)
IB_THIN_BORDER = Border(
    left=Side(style="thin", color="D0D0D0"),
    right=Side(style="thin", color="D0D0D0"),
    top=Side(style="thin", color="D0D0D0"),
    bottom=Side(style="thin", color="D0D0D0"),
)

def process_xlsx(src_path, dst_path):
    wb = load_workbook(str(src_path))

    for sheet_name in wb.sheetnames:
        ws = wb[sheet_name]

        # Clean cell content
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

        # Remove external hyperlinks that point to BIWS/WSP
        if ws._hyperlinks:
            for hl in list(ws._hyperlinks):
                target = str(hl.target or '')
                if target and 'interviewbanker.com' not in target:
                    if not should_keep_url(target):
                        hl.target = ''

        # Style header row with brand colors
        first_row = list(ws.iter_rows(min_row=1, max_row=1))
        if first_row:
            has_content = any(cell.value for cell in first_row[0])
            if has_content:
                for cell in first_row[0]:
                    cell.font = IB_HEADER_FONT
                    cell.fill = IB_HEADER_FILL
                    cell.alignment = Alignment(horizontal="center", vertical="center")
                    cell.border = IB_THIN_BORDER

    # Clean metadata
    if wb.properties:
        try:
            for attr in ['creator', 'lastModifiedBy', 'description', 'title', 'subject']:
                val = getattr(wb.properties, attr, None)
                if val and isinstance(val, str):
                    new_val = clean_text(val)
                    if new_val != val:
                        try: setattr(wb.properties, attr, new_val)
                        except: pass
            wb.properties.creator = 'Interview Banker'
            wb.properties.lastModifiedBy = 'Interview Banker'
        except:
            pass

    dst_path.parent.mkdir(parents=True, exist_ok=True)
    wb.save(str(dst_path))
    wb.close()
    return True

# ── PDF processing ───────────────────────────────────────────

def process_pdf(src_path, dst_path):
    """Redact BIWS text/link/images, add IB branding using PyMuPDF."""
    doc = fitz.open(str(src_path))

    for page_num in range(len(doc)):
        page = doc[page_num]
        rect = page.rect

        # Redact BIWS/WSP text
        search_terms = [
            "breakingintowallstreet", "BreakingIntoWallStreet",
            "breaking into wall street", "Breaking Into Wall Street",
            "BIWS", "biws.com", "wallstreetprep", "Wall Street Prep",
            "wallstreetprep.com", "WSP"
        ]
        for term in search_terms:
            found = page.search_for(term, quads=False)
            for inst in found:
                r = fitz.Rect(inst.x0 - 2, inst.y0 - 1, inst.x1 + 2, inst.y1 + 1)
                page.add_redact_annot(r, fill=(1, 1, 1))

        page.apply_redactions()

        # Remove external links that aren't legitimate references
        links = page.get_links()
        for link in links:
            uri = link.get('uri', '')
            if uri and 'interviewbanker.com' not in uri:
                if not should_keep_url(uri):
                    page.delete_link(link)

        # Add IB branding footer
        footer_rect = fitz.Rect(0, rect.height - 28, rect.width, rect.height)
        page.draw_rect(footer_rect, fill=(1, 1, 1), color=None)

        page.insert_text(
            fitz.Point(30, rect.height - 12),
            "Interview Banker — Investment Banking Interview Guide",
            fontname="helv", fontsize=7,
            color=(IB_BLUE_RGB[0]/255, IB_BLUE_RGB[1]/255, IB_BLUE_RGB[2]/255)
        )
        page.insert_text(
            fitz.Point(30, rect.height - 4),
            "www.interviewbanker.com",
            fontname="helv", fontsize=6, color=(0.6, 0.6, 0.6)
        )

    # Clean metadata
    meta = doc.metadata
    meta['author'] = 'Interview Banker'
    meta['creator'] = 'Interview Banker'
    doc.set_metadata(meta)

    dst_path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(dst_path))
    doc.close()
    return True

# ── Main ────────────────────────────────────────────────────

def main():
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
                stats["errors"].append(f"{rel_dir / f}: {e}")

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
