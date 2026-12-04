import csv
import io
import json
from fpdf import FPDF

def to_json(rows: list[dict]) -> str:
    return json.dumps(rows, indent=2)

def to_csv(rows: list[dict]) -> str:
    output = io.StringIO()
    if not rows:
        return ""
    writer = csv.DictWriter(output, fieldnames=rows[0].keys())
    writer.writeheader()
    writer.writerows(rows)
    return output.getvalue()

def to_pdf(rows: list[dict]) -> bytes:
    pdf = FPDF()
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 14)
    pdf.cell(0, 10, "Saved Weather Records Report", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "", 10)
    pdf.ln(4)

    for r in rows:
        line = (
            f"#{r['id']} | {r['resolved_name']} ({r['start_date']} to {r['end_date']}) | "
            f"Min: {r['avg_temp_min']}C, Max: {r['avg_temp_max']}C | Notes: {r['notes']}"
        )
        pdf.multi_cell(0, 7, line)
        pdf.ln(1)

    return bytes(pdf.output())