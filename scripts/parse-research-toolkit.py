"""Parse IB_Research_Toolkit.xlsx → src/lib/researchToolkit.ts"""
import openpyxl, json

wb = openpyxl.load_workbook("docs/IB_Research_Toolkit.xlsx", data_only=True)
ws = wb[wb.sheetnames[0]]

entries = []
for row in ws.iter_rows(min_row=2, max_row=ws.max_row, values_only=True):
    cat = row[1]
    tool = row[2]
    desc = row[3]
    access = row[4]
    link = row[5]
    if not cat or cat == "Category" or not tool:
        continue
    entries.append({
        "category": cat.strip(),
        "name": tool.strip(),
        "description": desc.strip() if desc else "",
        "access": str(access).strip() if access else "Free",
        "link": link.strip() if link else "",
    })

wb.close()

# Build category ordering by first appearance
cat_order = []
seen = set()
for e in entries:
    if e["category"] not in seen:
        cat_order.append(e["category"])
        seen.add(e["category"])

lines = [
    "// Auto-generated from docs/IB_Research_Toolkit.xlsx",
    "// Regenerate: python scripts/parse-research-toolkit.py",
    "",
    "export interface ToolkitEntry {",
    "  category: string;",
    "  name: string;",
    "  description: string;",
    "  access: string;",
    "  link: string;",
    "}",
    "",
    f"export const TOOLKIT_ENTRIES: ToolkitEntry[] = {json.dumps(entries, indent=2, ensure_ascii=False)};",
    "",
    f"export const TOOLKIT_CATEGORIES: string[] = {json.dumps(cat_order)};",
    "",
    "export const ACCESS_TYPES = [\"All\", \"Free\", \"Freemium\", \"Free/Paid\", \"Paid\"];",
    "",
]

with open("src/lib/researchToolkit.ts", "w", encoding="utf-8") as f:
    f.write("\n".join(lines))

print(f"Generated {len(entries)} entries across {len(cat_order)} categories")
