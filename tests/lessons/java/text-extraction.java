public void check() throws Exception {
  var f = File.createTempFile("lesson", ".pdf"); try (var pdf = new PDDocument()) { for (var text : List.of("WF-2041 means that the task assignee is disabled in the system.", "")) { var page = new org.apache.pdfbox.pdmodel.PDPage(); pdf.addPage(page); if (!text.isEmpty()) try (var c = new org.apache.pdfbox.pdmodel.PDPageContentStream(pdf, page)) { c.beginText(); c.setFont(new org.apache.pdfbox.pdmodel.font.PDType1Font(org.apache.pdfbox.pdmodel.font.Standard14Fonts.FontName.HELVETICA), 10); c.newLineAtOffset(50, 700); c.showText(text); c.endText(); } } pdf.save(f); }
  var pages = extract(f); f.delete(); same(2, pages.size()); yes(pages.get(0).text().startsWith("WF-2041 means"), pages.get(0).text()); same("", pages.get(1).text());
}
