import type { ToolContent } from "./tool-content";
import type { UtilityId } from "./utility-tools";

export const UTILITY_CONTENT: Record<UtilityId, ToolContent> = {
  "image-resizer": {
    dropHint: "Choose images", inputs: "Still JPEG, PNG and WebP images", outputs: ["JPEG", "PNG", "WebP", "ZIP"],
    whatHeading: "What the image resizer does",
    intro: "Set dimensions in pixels or as a percentage of the original. For print dimensions, specify a DPI to convert centimetres, millimetres or inches to pixels. An optional byte range checks the actual encoded result against a form’s minimum and maximum.",
    privacy: "The browser corrects supported image orientations and re-encodes the pixels locally. The export excludes source EXIF, including GPS and camera details.",
    steps: [
      { title: "Choose images", body: "Add one photo, a set of signatures or a batch of product images." },
      { title: "Set dimensions and format", body: "Pick a preset or enter your own size. Choose fit for the whole image, fill for a padded canvas, crop for an edge-to-edge result or stretch for an exact box." },
      { title: "Check and save", body: "Compare the original and export. Check the actual dimensions and byte count, then download individually or as a ZIP." },
    ],
    useCases: [
      { title: "Photo under 50 KB", body: "Choose JPEG and the 50 KB preset. Leave dimension reduction off when the application specifies exact pixels." },
      { title: "Print at 300 DPI", body: "A 2 × 2 inch photo at 300 DPI is 600 × 600 pixels. JPEG and PNG store the selected print density. Check that the print dialog uses the desired size." },
      { title: "Signature with transparency", body: "Use PNG or WebP to preserve transparent pixels. PNG has no lossy quality control." },
    ],
    faq: [
      { q: "What if the output is too large?", a: "Try a lower quality, a lossy format or a smaller pixel count. Automatic dimension reduction runs only if you enable it. The result shows any missed limit." },
      { q: "How are KB and MB calculated?", a: "One KB is 1,000 bytes, and one MB is 1,000,000 bytes. Check the portal’s exact byte limits if it uses a different definition." },
      { q: "Why is the output smaller than my specified dimensions?", a: "Fit treats width and height as maximum bounds. Use Fill with padding or Crop to fill to produce an exact box without stretching the image." },
    ],
  },
  "compress-pdf": {
    dropHint: "Choose PDF files", inputs: "Unencrypted, unsigned PDF files", outputs: ["PDF", "ZIP"],
    whatHeading: "What PDF compression can preserve",
    intro: "Structure optimization rewrites PDF objects without flattening pages. The optional image mode can recompress compatible embedded JPEGs while retaining searchable text. Image-heavy scans generally have more room to shrink than compact text documents.",
    privacy: "The browser reads and optimizes each document in memory. Files and page text stay on your device.",
    steps: [
      { title: "Add one or more PDFs", body: "Add ordinary unsigned documents and preview the first page before processing." },
      { title: "Choose how to compress", body: "Start with structure optimization. Enable JPEG recompression if the file contains photos and a quality change is acceptable." },
      { title: "Check the target", body: "Select 100, 200 or 500 KB, 1 or 2 MB, or enter a custom target. Compare the actual bytes and reduction before saving." },
    ],
    useCases: [
      { title: "Scan for an application form", body: "Test the requested size and check that small print is still legible in the result." },
      { title: "Text document for email", body: "Try structure optimization first. Compact PDFs may already be smaller than a rewritten copy." },
    ],
    faq: [
      { q: "Can every PDF fit under 100 KB?", a: "No. Document structure, fonts and page content can exceed the budget. Split the document or regenerate a scan at a lower resolution if JPEG recompression cannot reach your target." },
      { q: "Can I compress a signed or encrypted PDF?", a: "This workspace refuses protected and signed files. Rewriting a signed PDF would invalidate the signature." },
      { q: "Why are some scanned pages still large?", a: "Only compatible JPEG streams are recompressed. Images with masks, special color settings or other encodings stay intact. Rescan at a lower resolution if those pages dominate the file." },
    ],
  },
  "jpg-to-pdf": {
    dropHint: "Choose JPG, PNG or WebP images", inputs: "Still JPEG, PNG and WebP images", outputs: ["PDF"],
    whatHeading: "What the JPG to PDF converter does",
    intro: "Each image becomes a separate page. Review thumbnails, drag pages into order or use the move buttons, and rotate sideways images. Choose A4, A3, Letter, a custom page or a page sized to the original image.",
    privacy: "Photo conversion and optional OCR run in your browser. OCR may download language assets, and sends no page images or extracted text.",
    steps: [
      { title: "Choose and arrange images", body: "Add an image for each page, then rotate or move pages into the final order." },
      { title: "Set the layout", body: "Choose a paper size, orientation, margins and image fitting. Keep margins clear of important text." },
      { title: "Export the document", body: "Download the PDF or open the result directly in Compress PDF." },
    ],
    useCases: [
      { title: "Scan a paper form", body: "Put the front and back in order on separate pages and choose a readable image quality." },
      { title: "Build a photo handout", body: "Choose landscape Letter and a small margin for a simple one-image-per-page document." },
    ],
    faq: [
      { q: "How do I turn a long screenshot into pages?", a: "Use Screenshot to PDF for smart page breaks across one long image. The JPG to PDF workspace puts each image on its own page." },
      { q: "Is the text searchable?", a: "Enable OCR when the images contain text you need to search. Check the result because OCR accuracy depends on the image and language." },
      { q: "Why did my photo get clipped at the edges?", a: "Fill and crop covers the page’s content area and trims the edges. Choose Fit whole image when you need every part of the image." },
    ],
    nextStep: { before: "For long stitched captures, use ", href: "/screenshot-to-pdf", label: "Screenshot to PDF", after: " to review page breaks." },
  },
  "merge-pdf": {
    dropHint: "Choose PDF documents", inputs: "Unencrypted, unsigned PDFs without forms", outputs: ["PDF"],
    whatHeading: "What the PDF merger copies",
    intro: "Add PDFs, review the page previews, and remove or move individual pages before building one document. Pages are copied as PDF content, keeping embedded text and vector drawings where supported.",
    privacy: "Page previews and merging run in your browser. The transfer to Compress PDF passes a file in tab memory.",
    steps: [
      { title: "Add PDFs", body: "Choose the documents that contain the pages you need." },
      { title: "Arrange pages", body: "Drag thumbnails or use the move buttons. Remove blank or duplicate pages before exporting." },
      { title: "Merge and save", body: "Download the merged file or open it in the PDF compressor." },
    ],
    useCases: [
      { title: "Assemble an application", body: "Put the application cover first, then insert supporting pages in the order requested." },
      { title: "Combine reports", body: "Remove duplicate title pages and arrange the remaining content into one searchable document." },
    ],
    faq: [
      { q: "What happens to forms and signatures?", a: "The merger refuses signed documents and PDFs with interactive forms. Document-level outlines and navigation can change when pages move." },
      { q: "How do I move pages on a phone?", a: "Use the earlier and later arrow buttons on each page. The order in the page list is the order in the exported PDF." },
      { q: "Why is the merged PDF larger than expected?", a: "Each document can bring its own fonts and image resources. Review unused pages and try Compress PDF after exporting." },
    ],
  },
  "qr-code-generator": {
    dropHint: "Choose the type of QR code", inputs: "Links, text, Wi-Fi, email, phone, SMS, WhatsApp, contact cards, UPI or CSV", outputs: ["PNG", "SVG", "PDF", "ZIP"],
    whatHeading: "What a static QR code contains",
    intro: "A static QR code contains the data you enter. A website code points to the website directly and a Wi-Fi code contains its network credentials. The workspace checks the exact visual preview before it enables downloads.",
    privacy: "Payloads and logos stay in your browser. Anyone holding the finished code can read the data it contains.",
    steps: [
      { title: "Choose what to encode", body: "Select website, Wi-Fi, contact or another payload type and fill in the relevant fields." },
      { title: "Style and check", body: "Choose colors, a module style and an optional logo. Use the scan result to check the design before printing." },
      { title: "Download", body: "Use PNG for screens, SVG for scalable layouts or PDF for print. Use CSV to generate a ZIP or a printable sheet of multiple codes." },
    ],
    useCases: [
      { title: "Guest Wi-Fi", body: "Encode the network name and password and reserve a clear white border on the printed card." },
      { title: "Labels for multiple links", body: "Use a CSV with name and payload columns. Quote cells that contain commas." },
    ],
    faq: [
      { q: "Does the QR code expire?", a: "The pattern is static and has no Shotexa-hosted redirect. It keeps the same data, and URLs still depend on their destination being available." },
      { q: "Why did the design fail the scan check?", a: "Increase contrast, switch to square modules or remove the logo. Scan a physical proof at the intended distance before printing a large batch." },
      { q: "Can I put a logo on a dense code?", a: "Dense codes can have an alignment pattern at the center. Shorten the payload or remove the logo when the editor reports a conflict." },
    ],
  },
  "qr-code-scanner": {
    dropHint: "Choose an image", inputs: "JPEG, PNG, WebP or a browser-supported camera", outputs: ["Decoded text"],
    whatHeading: "What the scanner shows after reading a code",
    intro: "Choose a screenshot or photograph, or start the camera with your permission. The scanner shows the decoded value as text and identifies the hostname of HTTP and HTTPS links.",
    privacy: "Images and frames are decoded on your device. The camera starts only on request and stops after a scan, when stopped or when you leave.",
    steps: [
      { title: "Choose a source", body: "Select a photo or screenshot, or choose Start camera and allow access." },
      { title: "Read the value", body: "Review the full decoded text. Keep the entire code and its clear border visible." },
      { title: "Copy if needed", body: "Copy the content after checking it. Decoded links, payment requests and phone numbers never run automatically." },
    ],
    useCases: [
      { title: "Read a code in a screenshot", body: "Choose the screenshot itself so you can scan it without a second device." },
      { title: "Check a printed code", body: "Use the camera under even light and move back if the entire border is outside the frame." },
    ],
    faq: [
      { q: "Why can’t the scanner find my code?", a: "Try a sharper crop with the entire quiet zone, a straight angle and better contrast. Large photos may benefit from cropping around the code first." },
      { q: "What should I check in a scanned link?", a: "Inspect the hostname and full URL. A printed label can describe a different domain from the one in the pattern." },
      { q: "Can I scan without giving camera access?", a: "Yes. Choose a supported image or screenshot. The browser only requests the camera after you choose Start camera." },
    ],
  },
  "heic-to-jpg": {
    dropHint: "Choose HEIC or HEIF files", inputs: "Supported SDR HEIC still images on browsers with native HEIC decoding", outputs: ["JPEG", "PNG", "WebP", "ZIP"],
    whatHeading: "What native HEIC conversion supports",
    intro: "Shotexa uses your browser’s HEIC decoder on supported Apple devices. Choose JPEG for common photo workflows, PNG for lossless output or WebP for web use when browser encoding is available. Each result displays its actual dimensions and size.",
    privacy: "Your browser decodes the HEIC file on your device. The export uses decoded pixels and omits source EXIF metadata, including location.",
    steps: [
      { title: "Choose HEIC photos", body: "Open supported still images in Safari on iPhone, iPad or Mac. Your browser and operating system determine codec support." },
      { title: "Choose the output", body: "Select JPEG, PNG or WebP and set quality for lossy formats." },
      { title: "Review and download", body: "Check the orientation and actual size. Save single results or download the successful conversions as a ZIP." },
    ],
    useCases: [
      { title: "Send a photo as JPG", body: "Choose JPEG for an attachment or form that rejects the original HEIC." },
      { title: "Prepare photos for a PDF", body: "Convert the images first, then add the results to JPG to PDF." },
    ],
    faq: [
      { q: "Can I convert HEIC in Chrome or Firefox?", a: "Most Chrome and Firefox configurations lack native HEIC image decoding. Use a device with a supported native decoder, or export a JPEG from the operating system photo app." },
      { q: "What happens to colours and HDR?", a: "Standard iPhone photos keep their Display P3 colours, and the colour profile is saved in the exported file. If your browser cannot do that, the photo is converted to sRGB and the result says so. Exports use the photo’s standard version, without its extra HDR brightness." },
      { q: "How large can a photo be?", a: "Up to 24 MP and 25 MB. For a 48 MP photo, export a smaller JPEG from Photos first." },
      { q: "Why is WebP missing from the format list?", a: "Safari cannot create WebP files, so the list offers JPEG and PNG there." },
      { q: "What if my phone saves a Live Photo?", a: "Export a single SDR still from your photo app first. Motion components and sequence containers cannot be converted here." },
    ],
  },
};
