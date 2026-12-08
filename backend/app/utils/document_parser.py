import io

import docx
import fitz  # PyMuPDF


MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB


def extract_text_from_pdf(content: bytes) -> str:
    if len(content) > MAX_FILE_BYTES:
        raise ValueError("PDF exceeds 10 MB limit")
    doc = fitz.open(stream=content, filetype="pdf")
    try:
        pages = [page.get_text("text") for page in doc]
    finally:
        doc.close()
    text = "\n".join(pages).strip()
    if not text:
        raise ValueError("No readable text found in PDF")
    return text


def extract_text_from_docx(content: bytes) -> str:
    if len(content) > MAX_FILE_BYTES:
        raise ValueError("DOCX exceeds 10 MB limit")
    document = docx.Document(io.BytesIO(content))
    parts: list[str] = [p.text for p in document.paragraphs if p.text.strip()]
    for table in document.tables:
        for row in table.rows:
            row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
            if row_text:
                parts.append(row_text)
    text = "\n".join(parts).strip()
    if not text:
        raise ValueError("No readable text found in DOCX")
    return text


def extract_resume_text(filename: str, content: bytes) -> tuple[str, str]:
    lower = filename.lower()
    if lower.endswith(".pdf"):
        return extract_text_from_pdf(content), "pdf"
    if lower.endswith(".docx"):
        return extract_text_from_docx(content), "docx"
    raise ValueError("Unsupported file format. Please upload a PDF or DOCX file.")
