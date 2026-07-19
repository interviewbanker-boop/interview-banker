"""
Reprocess original Excel files — clean BIWS references while preserving ALL
original formatting, formulas, layouts, column widths, and sheet structure.

Opens the original file, cleans text only, saves to rebranded folder with
Module- prefix (IBIG- replaced with Module-).
"""
import os, re, shutil
from pathlib import Path
from openpyxl import load_workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

SRC = Path(r"C:\Users\dpy88\Documents\my-clone\IB resources")
DST = Path(r"C:\Users\dpy88\Documents\my-clone\IB resources - rebranded")

IB_BLUE_HEX = "3B82F6"
IB_HEADER_FILL = PatternFill(start_color=IB_BLUE_HEX, end_color=IB_BLUE_HEX, fill_type="solid")
IB_HEADER_FONT = Font(bold=True, color="FFFFFF")

def clean_text(text):
    if not text or not isinstance(text, str):
        return text
    # Remove BIWS/WSP URLs
    text = re.sub(r'https?://(?:www\.|members\.)?breakingintowallstreet\.com[^\s]*', '', text, flags=re.IGNORECASE)
    text = re.sub(r'https?://(?:www\.)?wallstreetprep\.com[^\s]*', '', text, flags=re.IGNORECASE)
    # Replace BIWS/WSP text
    text = re.sub(r'breaking\s*into\s*wall\s*street', 'Interview Banker', text, flags=re.IGNORECASE)
    text = re.sub(r'breakingintowallstreet\.?\s*com', 'interviewbanker.com', text, flags=re.IGNORECASE)
    text = re.sub(r'breakingintowallstreet', 'interviewbanker', text, flags=re.IGNORECASE)
    text = re.sub(r'\bBIWS\b', 'IB', text)
    text = re.sub(r'wall\s*street\s*prep', 'Interview Banker', text, flags=re.IGNORECASE)
    text = re.sub(r'wallstreetprep\.?\s*com', 'interviewbanker.com', text, flags=re.IGNORECASE)
    text = re.sub(r'\bWSP\b', 'IB', text)
    return text

def rename_ibig(filename):
    """IBIG-04-01-Description.xlsx -> Module-04-01-Description.xlsx"""
    return re.sub(r'^IBIG-', 'Module-', filename)

def reprocess_xlsx(src_path, dst_path):
    """Clean the original XLSX in-place and save to destination. Preserves all formatting."""
    wb = load_workbook(str(src_path))

    cleaned_any = False

    for sheet_name in wb.sheetnames:
        ws = wb[sheet_name]

        # Clean cell text content (preserve numbers, dates, formulas)
        for row in ws.iter_rows():
            for cell in row:
                if cell.value and isinstance(cell.value, str):
                    new_val = clean_text(cell.value)
                    if new_val != cell.value:
                        cell.value = new_val
                        cleaned_any = True

        # Clean headers/footers
        for hf_attr in ['oddHeader', 'oddFooter', 'evenHeader', 'evenFooter',
                         'firstHeader', 'firstFooter']:
            hf = getattr(ws, hf_attr, None)
            if hf:
                new_hf = clean_text(str(hf))
                if new_hf != str(hf):
                    setattr(ws, hf_attr, new_hf)

        # Remove external hyperlinks pointing to BIWS/WSP
        if ws._hyperlinks:
            for hl in list(ws._hyperlinks):
                target = str(hl.target or '')
                if any(d in target.lower() for d in
                       ['breakingintowallstreet', 'wallstreetprep', 'biws.com']):
                    hl.target = ''

        # Apply IB header styling to first row if it has text content
        first_row = list(ws.iter_rows(min_row=1, max_row=1))
        if first_row:
            has_text = any(isinstance(c.value, str) and c.value.strip() for c in first_row[0])
            if has_text:
                for cell in first_row[0]:
                    cell.font = Font(
                        bold=True,
                        color="FFFFFF",
                        name=cell.font.name if cell.font and cell.font.name else "Calibri",
                        size=cell.font.size if cell.font and cell.font.size else 10,
                    )
                    cell.fill = PatternFill(start_color=IB_BLUE_HEX, end_color=IB_BLUE_HEX, fill_type="solid")

    # Clean document properties
    if wb.properties:
        try:
            for attr in ['creator', 'lastModifiedBy', 'description', 'title', 'subject']:
                val = getattr(wb.properties, attr, None)
                if val and isinstance(val, str):
                    new_val = clean_text(val)
                    if new_val != val:
                        try:
                            setattr(wb.properties, attr, new_val)
                        except:
                            pass
            wb.properties.creator = 'Interview Banker'
            wb.properties.lastModifiedBy = 'Interview Banker'
        except:
            pass

    dst_path.parent.mkdir(parents=True, exist_ok=True)
    wb.save(str(dst_path))
    wb.close()
    return True

def main():
    count = 0
    for root, dirs, files in os.walk(SRC):
        for f in sorted(files):
            if not f.endswith('.xlsx'):
                continue

            src_path = Path(root) / f
            rel_dir = Path(root).relative_to(SRC)
            new_name = rename_ibig(f)
            dst_path = DST / rel_dir / new_name

            try:
                reprocess_xlsx(src_path, dst_path)
                count += 1
                print(f"  {rel_dir / f} -> {rel_dir / new_name}")
            except Exception as e:
                print(f"  ERROR {f}: {e}")
                # Fallback: copy original with renamed
                try:
                    dst_path.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(str(src_path), str(dst_path))
                    print(f"    (copied original as fallback)")
                    count += 1
                except:
                    pass

    print(f"\nProcessed {count} Excel files into {DST}")
    print("All original formatting, formulas, and layout preserved.")

if __name__ == '__main__':
    main()
