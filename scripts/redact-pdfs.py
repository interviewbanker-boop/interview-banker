"""
Redact BIWS references from PDFs using PyMuPDF (fitz) proper text redaction.
Processes PDFs in-place in the rebranded output directory.
"""
import os, fitz  # fitz = PyMuPDF
from pathlib import Path

SRC_DIR = Path(r"C:\Users\dpy88\Documents\my-clone\IB resources - rebranded")

SEARCH_TERMS = [
    "breakingintowallstreet",
    "BreakingIntoWallStreet",
    "breaking into wall street",
    "Breaking Into Wall Street",
    "BIWS",
    "www.biws.com",
    "biws.com",
]

IB_BLUE = (59/255, 130/255, 246/255)

def redact_pdf(filepath):
    doc = fitz.open(str(filepath))
    modified = False

    for page_num in range(len(doc)):
        page = doc[page_num]
        rect = page.rect

        # Search for each BIWS term and redact
        for term in SEARCH_TERMS:
            found = page.search_for(term, quads=False)
            for inst in found:
                # Slightly expand the redaction area
                r = fitz.Rect(inst.x0 - 2, inst.y0 - 1, inst.x1 + 2, inst.y1 + 1)
                page.add_redact_annot(r, fill=(1, 1, 1))  # White fill
                modified = True

        # Apply redactions if any were added
        if modified:
            page.apply_redactions()

        # Add Interview Banker branding text at the bottom of each page
        # Insert a white rectangle at the very bottom to cover any remaining footer
        footer_rect = fitz.Rect(0, rect.height - 28, rect.width, rect.height)
        page.draw_rect(footer_rect, fill=(1, 1, 1), color=None)

        # Add IB text
        page.insert_text(
            fitz.Point(30, rect.height - 12),
            "Interview Banker — Investment Banking Interview Guide",
            fontname="helv", fontsize=7, color=IB_BLUE
        )
        page.insert_text(
            fitz.Point(30, rect.height - 4),
            "www.interviewbanker.com",
            fontname="helv", fontsize=6, color=(0.6, 0.6, 0.6)
        )

    # Clean metadata
    meta = doc.metadata
    if meta.get('author') and 'BIWS' in str(meta.get('author', '')).upper():
        meta['author'] = 'Interview Banker'
    meta['author'] = 'Interview Banker'
    meta['creator'] = 'Interview Banker'
    doc.set_metadata(meta)

    # Save in-place with incremental save for efficiency
    doc.save(str(filepath), incremental=True, encryption=0)
    doc.close()
    return modified

def main():
    count = 0
    for root, dirs, files in os.walk(SRC_DIR):
        for f in sorted(files):
            if f.endswith('.pdf'):
                fp = Path(root) / f
                print(f"  Redacting {f}...", end=" ")
                try:
                    changed = redact_pdf(fp)
                    print("OK" if changed else "no BIWS found")
                    count += 1
                except Exception as e:
                    print(f"ERROR: {e}")
    print(f"\nProcessed {count} PDFs")

if __name__ == '__main__':
    main()
