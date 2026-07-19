"""
Regenerate every resource file from scratch — no patching, no in-place editing.
Each output file is a brand-new document created with only cleaned content + IB branding.
"""
import os, re, shutil, io, copy
from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor, Emu
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
import fitz  # PyMuPDF
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, Table, TableStyle
from reportlab.lib import colors

SRC = Path(r"C:\Users\dpy88\Documents\my-clone\IB resources")
DST = Path(r"C:\Users\dpy88\Documents\my-clone\IB resources - rebranded")
LOGO = Path(r"C:\Users\dpy88\Documents\my-clone\public\logo-horizontal.png")

# Brand
IB_BLUE_HEX = "3B82F6"
IB_BLUE_RGB = (59, 130, 246)
IB_DARK_RGB = (30, 58, 95)
IB_BLUE_REPORTLAB = colors.HexColor("#3B82F6")

# ── Text cleaning ─────────────────────────────────────────────

def clean_text(text):
    if not text: return text
    # Remove BIWS URLs
    text = re.sub(r'https?://(?:www\.|members\.)?breakingintowallstreet\.com[^\s]*', '', text, flags=re.IGNORECASE)
    text = re.sub(r'https?://(?:www\.)?wallstreetprep\.com[^\s]*', '', text, flags=re.IGNORECASE)
    text = re.sub(r'https?://breakingintowallstreet\.com[^\s]*', '', text, flags=re.IGNORECASE)
    # Replace BIWS/WSP text
    text = re.sub(r'breaking\s*into\s*wall\s*street', 'Interview Banker', text, flags=re.IGNORECASE)
    text = re.sub(r'breakingintowallstreet\.?\s*com', 'interviewbanker.com', text, flags=re.IGNORECASE)
    text = re.sub(r'breakingintowallstreet', 'interviewbanker', text, flags=re.IGNORECASE)
    text = re.sub(r'\bBIWS\b', 'IB', text)
    text = re.sub(r'wall\s*street\s*prep', 'Interview Banker', text, flags=re.IGNORECASE)
    text = re.sub(r'wallstreetprep\.?\s*com', 'interviewbanker.com', text, flags=re.IGNORECASE)
    text = re.sub(r'\bWSP\b', 'IB', text)
    return text

def is_clean(text):
    """Check if text contains any BIWS/WSP references."""
    if not text: return True
    bad = ['breakingintowallstreet', 'biws', 'wallstreetprep', 'wsp',
           'breaking into wall street', 'breakingintowallstreet.com']
    lower = text.lower()
    return not any(b in lower for b in bad)

# ── DOCX: fresh document from scratch ─────────────────────────

def regenerate_docx(src_path, dst_path):
    """Create a brand-new DOCX with cleaned content from the original."""
    try:
        src_doc = Document(str(src_path))
    except Exception as e:
        print(f"    ERROR opening {src_path.name}: {e}")
        shutil.copy2(str(src_path), str(dst_path))
        return False

    # Fresh document
    doc = Document()

    # Set default font
    style = doc.styles['Normal']
    style.font.name = 'Calibri'
    style.font.size = Pt(11)

    # Copy paragraphs with fresh runs (don't carry over original runs which may have hidden artifacts)
    for src_para in src_doc.paragraphs:
        text = src_para.text
        if not text or not text.strip():
            # Copy empty paragraphs as-is (preserve spacing)
            if src_para.style and src_para.style.name:
                try:
                    p = doc.add_paragraph(style=src_para.style.name)
                except:
                    p = doc.add_paragraph()
            else:
                doc.add_paragraph()
            continue

        cleaned = clean_text(text)
        if not cleaned.strip():
            # Paragraph became empty after cleaning — skip it
            continue

        # Create fresh paragraph with fresh run (no carryover from original)
        try:
            p = doc.add_paragraph(style=src_para.style.name if src_para.style else 'Normal')
        except:
            p = doc.add_paragraph()

        run = p.add_run(cleaned)
        run.font.name = 'Calibri'

        # Copy alignment
        if src_para.alignment is not None:
            p.alignment = src_para.alignment

    # Copy tables with fresh cells
    for src_table in src_doc.tables:
        rows = len(src_table.rows)
        cols = len(src_table.columns) if src_table.columns else max(len(row.cells) for row in src_table.rows) if src_table.rows else 1

        if rows == 0 or cols == 0:
            continue

        table = doc.add_table(rows=rows, cols=cols)
        table.style = 'Table Grid'

        for r_idx, src_row in enumerate(src_table.rows):
            for c_idx, src_cell in enumerate(src_row.cells):
                if c_idx >= cols:
                    break
                text = src_cell.text
                cleaned = clean_text(text)
                cell = table.cell(r_idx, c_idx)
                if cleaned.strip():
                    p = cell.paragraphs[0]
                    run = p.add_run(cleaned.strip())
                    run.font.name = 'Calibri'
                    run.font.size = Pt(10)

    # ── Fresh header: only IB logo ────────────────────────────
    for section in doc.sections:
        header = section.header
        header.is_linked_to_previous = False
        # Clear default empty paragraph
        if header.paragraphs:
            for p in header.paragraphs:
                p.clear()

        if LOGO.exists():
            p = header.paragraphs[0] if header.paragraphs else header.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            try:
                run = p.add_run()
                run.add_picture(str(LOGO), width=Inches(1.2))
            except Exception:
                p.clear()
                run = p.add_run("Interview Banker")
                run.font.size = Pt(8)
                run.font.color.rgb = RGBColor(*IB_BLUE_RGB)
                run.font.bold = True
        else:
            p = header.paragraphs[0] if header.paragraphs else header.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
            run = p.add_run("Interview Banker")
            run.font.size = Pt(8)
            run.font.color.rgb = RGBColor(*IB_BLUE_RGB)
            run.font.bold = True

        # Footer: only IB URL
        footer = section.footer
        footer.is_linked_to_previous = False
        if footer.paragraphs:
            for p in footer.paragraphs:
                p.clear()
        p = footer.paragraphs[0] if footer.paragraphs else footer.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run("www.interviewbanker.com")
        run.font.size = Pt(7)
        run.font.color.rgb = RGBColor(*IB_BLUE_RGB)
        run.font.name = 'Calibri'

    # ── Fresh metadata ────────────────────────────────────────
    try:
        cp = doc.core_properties
        cp.author = 'Interview Banker'
        cp.last_modified_by = 'Interview Banker'
        cp.category = ''
        cp.comments = ''
    except:
        pass

    dst_path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(dst_path))
    return True

# ── XLSX: fresh workbook from scratch ─────────────────────────

IB_HEADER_FILL = PatternFill(start_color=IB_BLUE_HEX, end_color=IB_BLUE_HEX, fill_type="solid")
IB_HEADER_FONT = Font(name="Calibri", bold=True, color="FFFFFF", size=10)
IB_NORMAL_FONT = Font(name="Calibri", size=10)
IB_BORDER = Border(
    left=Side(style="thin", color="D0D0D0"),
    right=Side(style="thin", color="D0D0D0"),
    top=Side(style="thin", color="D0D0D0"),
    bottom=Side(style="thin", color="D0D0D0"),
)

def regenerate_xlsx(src_path, dst_path):
    """Create a brand-new XLSX with cleaned content from the original."""
    try:
        from openpyxl import load_workbook
        src_wb = load_workbook(str(src_path), data_only=True)
    except Exception as e:
        print(f"    ERROR opening {src_path.name}: {e}")
        shutil.copy2(str(src_path), str(dst_path))
        return False

    # Fresh workbook
    wb = Workbook()
    # Remove default sheet
    wb.remove(wb.active)

    for sheet_name in src_wb.sheetnames:
        src_ws = src_wb[sheet_name]
        # Create fresh sheet with cleaned name
        clean_name = clean_text(sheet_name) or sheet_name
        ws = wb.create_sheet(title=clean_name[:31])  # Excel sheet name limit

        # Get dimensions of original
        max_row = src_ws.max_row or 1
        max_col = src_ws.max_column or 1

        # Copy cell values (cleaned) and basic formatting
        has_header = False
        for row in src_ws.iter_rows(min_row=1, max_row=max_row, max_col=max_col):
            for cell in row:
                new_cell = ws.cell(row=cell.row, column=cell.column)

                if cell.value is not None:
                    if isinstance(cell.value, str):
                        cleaned = clean_text(cell.value)
                        new_cell.value = cleaned
                        if cleaned and row == 1:
                            has_header = True
                    else:
                        new_cell.value = cell.value  # Keep numbers/formulas

                new_cell.font = IB_NORMAL_FONT

        # Copy column widths
        for col_idx in range(1, max_col + 1):
            col_letter = get_column_letter(col_idx)
            if col_letter in src_ws.column_dimensions:
                ws.column_dimensions[col_letter].width = src_ws.column_dimensions[col_letter].width or 12

        # Style header row with IB branding (only if it has content)
        if has_header:
            for col_idx in range(1, max_col + 1):
                cell = ws.cell(row=1, column=col_idx)
                cell.font = IB_HEADER_FONT
                cell.fill = IB_HEADER_FILL
                cell.alignment = Alignment(horizontal="center", vertical="center")
                cell.border = IB_BORDER

    # Clean metadata
    wb.properties.creator = 'Interview Banker'
    wb.properties.lastModifiedBy = 'Interview Banker'

    src_wb.close()
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    wb.save(str(dst_path))
    wb.close()
    return True

# ── PDF: regenerate from scratch ──────────────────────────────

def regenerate_pdf(src_path, dst_path):
    """Regenerate PDF from scratch using extracted text + IB branding."""
    try:
        src_doc = fitz.open(str(src_path))
    except Exception as e:
        print(f"    ERROR opening {src_path.name}: {e}")
        shutil.copy2(str(src_path), str(dst_path))
        return False

    # Extract all text, page by page
    pages_text = []
    for page_num in range(len(src_doc)):
        page = src_doc[page_num]
        text = page.get_text("text")
        if text:
            cleaned = clean_text(text)
            pages_text.append(cleaned)
        else:
            pages_text.append("")

    src_doc.close()

    # Create fresh PDF with reportlab
    dst_path.parent.mkdir(parents=True, exist_ok=True)

    # Use letter size
    page_w, page_h = letter

    doc = SimpleDocTemplate(
        str(dst_path),
        pagesize=letter,
        topMargin=0.6*inch,
        bottomMargin=0.6*inch,
        leftMargin=0.75*inch,
        rightMargin=0.75*inch,
        title="Interview Banker - Quiz Questions",
        author="Interview Banker",
    )

    styles = getSampleStyleSheet()
    body_style = ParagraphStyle(
        'CleanBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        spaceAfter=6,
    )
    header_style = ParagraphStyle(
        'CleanHeader',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=12,
        textColor=IB_BLUE_REPORTLAB,
        spaceAfter=10,
    )

    story = []

    for page_idx, text in enumerate(pages_text):
        if page_idx > 0:
            story.append(PageBreak())

        # Add IB header
        story.append(Paragraph(
            f'<font color="#3B82F6"><b>Interview Banker</b></font> — Investment Banking Interview Guide',
            ParagraphStyle('IBHeader', fontName='Helvetica', fontSize=8, textColor=colors.HexColor("#666666"))
        ))
        story.append(Spacer(1, 0.2*inch))

        # Split text into paragraphs and add
        paragraphs = text.strip().split('\n')
        for line in paragraphs:
            line = line.strip()
            if not line:
                story.append(Spacer(1, 4))
                continue

            # Detect headers (short lines, all caps, or lines ending with ?)
            if len(line) < 80 and (line.isupper() or '?' in line or line[0].isdigit()):
                story.append(Paragraph(line, header_style))
            else:
                story.append(Paragraph(line, body_style))

        # Add IB footer
        story.append(Spacer(1, 0.2*inch))
        story.append(Paragraph(
            'www.interviewbanker.com',
            ParagraphStyle('IBFooter', fontName='Helvetica', fontSize=7, textColor=colors.HexColor("#3B82F6"))
        ))

    # Build PDF with page template for consistent header/footer
    from reportlab.platypus.doctemplate import PageTemplate, BaseDocTemplate, Frame
    from reportlab.pdfgen import canvas as rl_canvas

    def on_page(canvas_obj, doc_obj):
        """Add header/footer to every page."""
        canvas_obj.saveState()
        # Top-right: IB logo text
        canvas_obj.setFont('Helvetica-Bold', 7)
        canvas_obj.setFillColorRGB(IB_BLUE_RGB[0]/255, IB_BLUE_RGB[1]/255, IB_BLUE_RGB[2]/255)
        canvas_obj.drawRightString(page_w - 40, page_h - 30, "Interview Banker")
        # Bottom: URL
        canvas_obj.setFont('Helvetica', 6)
        canvas_obj.setFillColorRGB(0.6, 0.6, 0.6)
        canvas_obj.drawString(40, 20, "www.interviewbanker.com — Investment Banking Interview Guide")
        canvas_obj.restoreState()

    # Use BaseDocTemplate for page templates
    frame = Frame(40, 35, page_w - 80, page_h - 75, id='main')
    template = PageTemplate(id='main', frames=[frame], onPage=on_page)

    # Build with template
    doc = BaseDocTemplate(
        str(dst_path),
        pagesize=letter,
        title="Interview Banker - Quiz Questions",
        author="Interview Banker",
        creator="Interview Banker",
    )
    doc.addPageTemplates([template])

    # Rebuild story without the inline headers/footers (now handled by page template)
    story = []
    for page_idx, text in enumerate(pages_text):
        if page_idx > 0:
            story.append(PageBreak())
        story.append(Spacer(1, 0.4*inch))  # Space for page template header

        paragraphs = text.strip().split('\n')
        for line in paragraphs:
            line = line.strip()
            if not line:
                story.append(Spacer(1, 4))
                continue
            if len(line) < 80 and (line.isupper() or '?' in line or (line and line[0].isdigit())):
                story.append(Paragraph(line, header_style))
            else:
                story.append(Paragraph(line, body_style))

    doc.build(story)
    return True

# ── Main ─────────────────────────────────────────────────────

def main():
    if DST.exists():
        shutil.rmtree(DST)

    stats = {"docx": 0, "xlsx": 0, "pdf": 0, "errors": []}

    for root, dirs, files in os.walk(SRC):
        rel_dir = Path(root).relative_to(SRC)
        for f in sorted(files):
            src_path = Path(root) / f
            dst_path = DST / rel_dir / f

            print(f"  {rel_dir / f} ...", end=" ")

            try:
                if f.endswith('.docx'):
                    ok = regenerate_docx(src_path, dst_path)
                    if ok: stats["docx"] += 1
                    print("OK" if ok else "copied")
                elif f.endswith('.xlsx'):
                    ok = regenerate_xlsx(src_path, dst_path)
                    if ok: stats["xlsx"] += 1
                    print("OK" if ok else "copied")
                elif f.endswith('.pdf'):
                    ok = regenerate_pdf(src_path, dst_path)
                    if ok: stats["pdf"] += 1
                    print("OK" if ok else "copied")
                else:
                    dst_path.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(str(src_path), str(dst_path))
                    print("copied (unknown type)")
            except Exception as e:
                stats["errors"].append(f"{rel_dir / f}: {e}")
                print(f"ERROR: {e}")
                # Fallback: copy original
                try:
                    dst_path.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(str(src_path), str(dst_path))
                except:
                    pass

    print(f"\nRegenerated: {stats['docx']} DOCX, {stats['xlsx']} XLSX, {stats['pdf']} PDF")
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
