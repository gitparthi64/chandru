import { Document, Packer, Paragraph, TextRun } from "docx";

/**
 * Parses plain text containing headings, dates, list items, and standard paragraphs,
 * and compiles it into an elegant, properly styled Microsoft Word (.docx) document.
 */
export async function exportToWord(rawText: string, fileName: string = "Proofread_Letter") {
  try {
    // Standard paragraphs split by double newlines
    const sections = rawText.split(/\n\n+/);
    
    const docParagraphs: Paragraph[] = [];

    for (const section of sections) {
      const trimmedSec = section.trim();
      if (!trimmedSec) continue;

      // Check if this section represents individual lines (e.g., date, addresses, sender details)
      // Usually these have brief single-spaced line breaks.
      const lines = trimmedSec.split(/\n/);
      
      if (lines.length > 2 && lines.every(l => l.length < 80)) {
        // Render as tighter single-spaced lines (as addresses or dates are)
        for (const line of lines) {
          if (!line.trim()) continue;
          
          docParagraphs.push(
            new Paragraph({
              spacing: { before: 40, after: 40 }, // tight spacing for headers/dates
              children: [
                new TextRun({
                  text: line.trim(),
                  font: "Arial",
                  size: 22, // 11pt Arial
                }),
              ],
            })
          );
        }
      } else {
        // Standard body paragraph or multiple combined elements
        const childrenRuns: TextRun[] = [];
        
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (i > 0) {
            // Add a break to simulate the single newline in a single paragraph
            childrenRuns.push(new TextRun({ text: "", break: 1 }));
          }
          
          childrenRuns.push(
            new TextRun({
              text: line,
              font: "Arial",
              size: 22, // 11pt
            })
          );
        }

        docParagraphs.push(
          new Paragraph({
            spacing: { before: 120, after: 120, line: 276 }, // Line spacing 1.15, 6pt space after
            children: childrenRuns,
          })
        );
      }
    }

    // Create Document
    const doc = new Document({
      sections: [
        {
          properties: {},
          children: docParagraphs,
        },
      ],
    });

    // Pack document to Blob
    const blob = await Packer.toBlob(doc);
    
    // Create browser download link
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName.replace(/\s+/g, "_")}.docx`;
    document.body.appendChild(a);
    a.click();
    
    // Cleanup
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    return true;
  } catch (error) {
    console.error("Failed to generate Word document:", error);
    throw error;
  }
}
