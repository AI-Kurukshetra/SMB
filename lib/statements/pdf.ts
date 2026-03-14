type StatementTransaction = {
  amountCents: number;
  categoryName: string | null;
  date: string;
  description: string;
  direction: "inflow" | "outflow";
  pending: boolean;
};

type StatementPdfInput = {
  accountLabel: string;
  businessName: string;
  closingBalanceCents: number;
  monthLabel: string;
  openingBalanceCents: number;
  transactions: StatementTransaction[];
};

function formatCurrency(cents: number) {
  return new Intl.NumberFormat("en-US", {
    currency: "USD",
    minimumFractionDigits: 2,
    style: "currency",
  }).format(cents / 100);
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function escapePdfText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function buildPages(lines: string[], maxLinesPerPage = 44) {
  const pages: string[][] = [];
  for (let index = 0; index < lines.length; index += maxLinesPerPage) {
    pages.push(lines.slice(index, index + maxLinesPerPage));
  }
  return pages.length > 0 ? pages : [[]];
}

function buildTextStream(lines: string[]) {
  const topY = 790;
  const lineHeight = 16;
  return lines
    .map((line, index) => {
      const y = topY - index * lineHeight;
      return `BT /F1 11 Tf 52 ${y} Td (${escapePdfText(line)}) Tj ET`;
    })
    .join("\n");
}

function buildPdfFromPages(pages: string[][]) {
  const objects: string[] = [];
  const catalogObjectNumber = 1;
  const pagesObjectNumber = 2;
  const fontObjectNumber = 3;

  const pageObjectNumbers: number[] = [];
  const contentObjectNumbers: number[] = [];
  let nextObjectNumber = 4;

  for (let i = 0; i < pages.length; i += 1) {
    pageObjectNumbers.push(nextObjectNumber);
    nextObjectNumber += 1;
    contentObjectNumbers.push(nextObjectNumber);
    nextObjectNumber += 1;
  }

  objects[catalogObjectNumber] = `<< /Type /Catalog /Pages ${pagesObjectNumber} 0 R >>`;
  objects[pagesObjectNumber] = `<< /Type /Pages /Kids [${pageObjectNumbers
    .map((value) => `${value} 0 R`)
    .join(" ")}] /Count ${pageObjectNumbers.length} >>`;
  objects[fontObjectNumber] = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`;

  for (let i = 0; i < pages.length; i += 1) {
    const pageObject = pageObjectNumbers[i];
    const contentObject = contentObjectNumbers[i];
    const stream = buildTextStream(pages[i]);
    const streamLength = Buffer.byteLength(stream, "utf8");

    objects[pageObject] =
      `<< /Type /Page /Parent ${pagesObjectNumber} 0 R /MediaBox [0 0 612 792] ` +
      `/Resources << /Font << /F1 ${fontObjectNumber} 0 R >> >> ` +
      `/Contents ${contentObject} 0 R >>`;
    objects[contentObject] = `<< /Length ${streamLength} >>\nstream\n${stream}\nendstream`;
  }

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];

  for (let objectNumber = 1; objectNumber < objects.length; objectNumber += 1) {
    const objectBody = objects[objectNumber];
    if (!objectBody) continue;
    offsets[objectNumber] = Buffer.byteLength(pdf, "utf8");
    pdf += `${objectNumber} 0 obj\n${objectBody}\nendobj\n`;
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  const objectCount = objects.length;
  pdf += `xref\n0 ${objectCount}\n`;
  pdf += "0000000000 65535 f \n";

  for (let objectNumber = 1; objectNumber < objectCount; objectNumber += 1) {
    const offset = offsets[objectNumber] ?? 0;
    pdf += `${offset.toString().padStart(10, "0")} 00000 n \n`;
  }

  pdf +=
    `trailer\n<< /Size ${objectCount} /Root ${catalogObjectNumber} 0 R >>\n` +
    `startxref\n${xrefOffset}\n%%EOF`;

  return Buffer.from(pdf, "utf8");
}

export function generateStatementPdf(input: StatementPdfInput) {
  const lines: string[] = [];
  lines.push("SMB BANKING - MONTHLY ACCOUNT STATEMENT");
  lines.push("");
  lines.push(`Business: ${input.businessName}`);
  lines.push(`Statement Period: ${input.monthLabel}`);
  lines.push(`Account: ${input.accountLabel}`);
  lines.push("");
  lines.push(`Opening Balance: ${formatCurrency(input.openingBalanceCents)}`);
  lines.push(`Closing Balance: ${formatCurrency(input.closingBalanceCents)}`);
  lines.push("");
  lines.push("Transactions");
  lines.push("Date | Description | Amount");
  lines.push("------------------------------------------------------------");

  if (input.transactions.length === 0) {
    lines.push("No transactions for this statement period.");
  } else {
    for (const transaction of input.transactions) {
      const amount =
        transaction.direction === "inflow"
          ? `+${formatCurrency(Math.abs(transaction.amountCents))}`
          : `-${formatCurrency(Math.abs(transaction.amountCents))}`;
      const baseDescription = transaction.description.trim() || "Transaction";
      const description = transaction.categoryName
        ? `${baseDescription} - ${transaction.categoryName}`
        : baseDescription;
      const pendingSuffix = transaction.pending ? " (Pending)" : "";
      lines.push(`${formatDate(transaction.date)} | ${description}${pendingSuffix} | ${amount}`);
    }
  }

  lines.push("");
  lines.push("Generated by SMB Banking");
  lines.push(`Generated at: ${new Date().toLocaleString("en-US")}`);

  const pages = buildPages(lines);
  return buildPdfFromPages(pages);
}
