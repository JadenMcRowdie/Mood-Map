import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return new Response(
        JSON.stringify({ error: "No file provided" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const fileName = file.name.toLowerCase();
    let extractedText = "";

    if (fileName.endsWith(".pdf")) {
      // Parse PDF - extract text from PDF structure
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      const text = new TextDecoder('utf-8', { fatal: false }).decode(uint8Array);
      
      // Extract text from PDF - look for text between parentheses and other patterns
      const textSegments: string[] = [];
      
      // Method 1: Extract from parentheses (common PDF text format)
      const parenthesesMatches = text.match(/\(([^)]+)\)/g);
      if (parenthesesMatches) {
        textSegments.push(...parenthesesMatches.map(m => m.slice(1, -1)));
      }
      
      // Method 2: Extract readable ASCII text
      const asciiText = text.replace(/[^\x20-\x7E\n\r]/g, ' ');
      const words = asciiText.match(/[a-zA-Z]{3,}/g);
      if (words && words.length > 10) {
        textSegments.push(words.join(' '));
      }
      
      extractedText = textSegments
        .join(' ')
        .replace(/\\n/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    } else if (fileName.endsWith(".docx") || fileName.endsWith(".doc")) {
      // Parse Word documents
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      
      if (fileName.endsWith(".docx")) {
        // DOCX files contain XML, try to extract text patterns
        const text = new TextDecoder('utf-8', { fatal: false }).decode(uint8Array);
        
        // Look for text in XML structure
        const xmlMatches = text.match(/<w:t[^>]*>([^<]+)<\/w:t>/g);
        if (xmlMatches) {
          extractedText = xmlMatches
            .map(m => m.replace(/<[^>]+>/g, ''))
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim();
        }
        
        // Fallback: extract readable text
        if (!extractedText || extractedText.length < 20) {
          const readableText = text.replace(/[^\x20-\x7E\n\r]/g, ' ');
          const words = readableText.match(/[a-zA-Z]{3,}/g);
          if (words) {
            extractedText = words.join(' ').replace(/\s+/g, ' ').trim();
          }
        }
      } else {
        // .doc files - extract readable ASCII text
        const text = new TextDecoder('utf-8', { fatal: false }).decode(uint8Array);
        const words = text.match(/[a-zA-Z]{3,}/g);
        if (words) {
          extractedText = words.join(' ').replace(/\s+/g, ' ').trim();
        }
      }
    } else {
      return new Response(
        JSON.stringify({ error: "Unsupported file type. Please upload PDF or Word documents." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!extractedText || extractedText.length < 10) {
      return new Response(
        JSON.stringify({ 
          error: "Could not extract readable text from document. The file may be empty, image-based, or corrupted." 
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Limit text length to prevent excessive processing
    const maxLength = 50000;
    if (extractedText.length > maxLength) {
      extractedText = extractedText.substring(0, maxLength);
    }

    return new Response(
      JSON.stringify({
        success: true,
        text: extractedText,
        fileName: file.name,
        fileSize: file.size,
        extractedLength: extractedText.length,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error parsing document:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Failed to parse document",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
