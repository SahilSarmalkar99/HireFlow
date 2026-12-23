from io import BytesIO
from pypdf import PdfReader
from docx import Document

def extract_text(filename: str, content: bytes) -> str:
    name = filename.lower()
    if name.endswith(".pdf") or content[:5] == b"%PDF-":
        reader = PdfReader(BytesIO(content))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    if name.endswith(".docx") or content[:2] == b"PK":
        doc = Document(BytesIO(content))
        chunks = [p.text for p in doc.paragraphs]
        for table in doc.tables:
            for row in table.rows:
                chunks.extend(cell.text for cell in row.cells)
        return "\n".join(chunks)
    raise ValueError("Only PDF and DOCX text extraction is supported by the agent.")
