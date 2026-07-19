"""
Fix PDF branding by directly patching content streams.
Replaces BIWS text in raw PDF operators and adds IB footer overlay.
"""
import os, re, io, zlib, shutil
from pathlib import Path
from PyPDF2 import PdfReader, PdfWriter
from reportlab.pdfgen import canvas

SRC_DIR = Path(r"C:\Users\dpy88\Documents\my-clone\IB resources - rebranded")
IB_BLUE_RGB = (59, 130, 246)

REPLACEMENTS = [
    (b"breakingintowallstreet.com", b"interviewbanker.com     "),
    (b"BreakingIntoWallStreet.com", b"InterviewBanker.com     "),
    (b"breakingintowallstreet", b"interviewbanker      "),
    (b"Breaking Into Wall Street", b"Interview Banker       "),
]

def patch_content_stream(page):
    """Replace BIWS text in the page's content stream(s)."""
    try:
        contents = page.get_contents()
        if not contents:
            return False

        if isinstance(contents, list):
            streams = contents
        else:
            streams = [contents]

        for content_obj in streams:
            try:
                raw = content_obj.get_data()
            except Exception:
                continue

            # Try decompressing (most PDF content is FlateDecode compressed)
            try:
                decompressed = zlib.decompress(raw)
                is_compressed = True
            except zlib.error:
                decompressed = raw
                is_compressed = False

            # Apply replacements
            modified = decompressed
            for old, new in REPLACEMENTS:
                modified = modified.replace(old, new)

            if modified != decompressed:
                if is_compressed:
                    content_obj.set_data(zlib.compress(modified))
                else:
                    content_obj.set_data(modified)
                return True
    except Exception:
        pass
    return False

def add_branding_overlay(page, width, height):
    """Add IB branding footer overlay to a page."""
    packet = io.BytesIO()
    c = canvas.Canvas(packet, pagesize=(width, height))

    # White bar across bottom
    c.setFillColorRGB(1, 1, 1)
    c.rect(0, 0, width, 28, fill=1, stroke=0)

    # IB branding
    c.setFont("Helvetica-Bold", 7)
    c.setFillColorRGB(*[x/255 for x in IB_BLUE_RGB])
    c.drawString(30, 18, "Interview Banker — Investment Banking Interview Guide")
    c.setFont("Helvetica", 6)
    c.setFillColorRGB(0.6, 0.6, 0.6)
    c.drawString(30, 8, "www.interviewbanker.com")
    c.save()
    packet.seek(0)

    try:
        overlay = PdfReader(packet).pages[0]
        page.merge_page(overlay)
    except Exception:
        pass

def process_pdf(src_path):
    """Process a single PDF in-place."""
    reader = PdfReader(str(src_path))
    writer = PdfWriter()

    page_count = len(reader.pages)
    if page_count == 0:
        return False

    width = float(reader.pages[0].mediabox.width) or 612
    height = float(reader.pages[0].mediabox.height) or 792

    for page_num in range(page_count):
        page = reader.pages[page_num]
        patch_content_stream(page)
        add_branding_overlay(page, width, height)
        writer.add_page(page)

    # Clean metadata
    new_meta = {}
    for key, val in (reader.metadata or {}).items():
        val_str = str(val) if val else ""
        if 'BIWS' in val_str.upper():
            new_meta[key] = val_str.replace('BIWS', 'IB').replace('Breaking Into Wall Street', 'Interview Banker')
        else:
            new_meta[key] = val
    new_meta['/Author'] = 'Interview Banker'
    new_meta['/Creator'] = 'Interview Banker'

    try:
        writer.add_metadata(new_meta)
    except Exception:
        pass

    # Write to temp then rename
    tmp = str(src_path) + ".tmp"
    with open(tmp, 'wb') as f:
        writer.write(f)
    os.replace(tmp, str(src_path))
    return True

def main():
    count = 0
    for root, dirs, files in os.walk(SRC_DIR):
        for f in files:
            if f.endswith('.pdf'):
                fp = Path(root) / f
                print(f"  Processing {f}...")
                try:
                    process_pdf(fp)
                    count += 1
                except Exception as e:
                    print(f"    ERROR: {e}")
    print(f"Fixed {count} PDFs")

if __name__ == '__main__':
    main()
