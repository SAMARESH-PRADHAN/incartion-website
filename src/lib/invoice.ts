import type { jsPDF as PdfDoc } from "jspdf";
import { format } from "date-fns";
import { gstRateFor } from "@/lib/pricing";
import type { Order, SessionUser } from "@/store";

/* ------------------------------------------------------------------ */
/* 1. YOUR COMPANY DETAILS. Edit only this part.                       */
/*    A line left as "" is not printed on the invoice.                 */
/* ------------------------------------------------------------------ */
const SELLER = {
  name: "ASELUS ENTERPRISES PVT. LTD.",
  address: ["Plot No. 192/944 (A), Ananta Vihar, Pokhariput", "Bhubaneswar, Odisha - 751020"],
  state: "Odisha",
  phone: "+91 93489 21991",
  email: "aseluspvtltd@gmail.com",
  gstin: "21AAPCA9069D1ZM",
  pan: "",
  cin: "",
  hsn: "",
};
const BANK = { accountName: "", bankName: "", accountNo: "", ifsc: "" };
const TERMS = [
  "Goods once customised are non-returnable.",
  "Disputes are subject to Bhubaneswar jurisdiction.",
  "This is a computer-generated invoice and does not require a signature.",
];
/* Both files are in the public folder. */
const ASELUS_LOGO = "./src/assets/aselus-logo.png";
const INCARNATION_LOGO = "./src/assets/incarnation-logo-light.png";

/* ------------------------------------------------------------------ */
/* 2. INVOICE DESIGN. No need to edit below this line.                 */
/* ------------------------------------------------------------------ */
type RGB = [number, number, number];
const BLACK: RGB = [15, 15, 16];
const CHARCOAL: RGB = [38, 37, 36];
const LIGHT_GOLD: RGB = [232, 190, 92];
const GOLD: RGB = [196, 150, 44];
const INK: RGB = [38, 38, 42];
const GREY: RGB = [112, 112, 120];
const LINE: RGB = [222, 218, 208];
const CREAM: RGB = [251, 248, 240];
const LEFT = 14;
const RIGHT = 196;
const BOTTOM_TOP = 260; // where the terms and signature start

const amount = (n: number) =>
  n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (n: number) => "Rs. " + amount(n);
const round2 = (n: number) => Math.round(n * 100) / 100;
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

const ONES =
  "Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen".split(
    " ",
  );
const TENS = "- - Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety".split(" ");
function words(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "");
  for (const [size, label] of [
    [10000000, "Crore"],
    [100000, "Lakh"],
    [1000, "Thousand"],
    [100, "Hundred"],
  ] as const) {
    if (n >= size)
      return `${words(Math.floor(n / size))} ${label}${n % size ? " " + words(n % size) : ""}`;
  }
  return "";
}
function amountInWords(total: number) {
  const paise = Math.round(total * 100);
  const p = paise % 100;
  return `Rupees ${words(Math.floor(paise / 100))}${p ? ` and ${words(p)} Paise` : ""} Only`;
}

/** One line for each GST rate, such as "5%: CGST 269.35 + SGST 269.35". Other states get IGST. */
function gstLines(o: Order, taxable: number) {
  const { subtotal, gst } = o.bill;
  const byRate = new Map<number, number>();
  for (const it of o.items) {
    const rate = gstRateFor(it.unit);
    byRate.set(
      rate,
      (byRate.get(rate) ?? 0) + (subtotal ? (it.subtotal * rate * taxable) / subtotal / 100 : 0),
    );
  }
  const groups = [...byRate].map(([rate, tax]) => ({ rate, tax: round2(tax) }));
  const difference = round2(gst - groups.reduce((sum, g) => sum + g.tax, 0));
  // If the rates do not add up to the GST that was charged, show only the split.
  const matches = groups.length > 0 && Math.abs(difference) <= 1;
  if (matches) groups[groups.length - 1].tax = round2(groups[groups.length - 1].tax + difference);
  const sameState = !o.address.state || same(o.address.state, SELLER.state);
  return (matches ? groups : [{ rate: 0, tax: gst }]).map(({ rate, tax }) => {
    const cgst = round2(tax / 2);
    const split = sameState
      ? `CGST ${amount(cgst)} + SGST ${amount(round2(tax - cgst))}`
      : `IGST ${amount(tax)}`;
    return rate ? `${rate}%: ${split}` : split;
  });
}

type Picture = { data: string; ratio: number };

function toPicture(canvas: HTMLCanvasElement): Picture {
  return { data: canvas.toDataURL("image/png"), ratio: canvas.width / canvas.height };
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function logoPicture(img: HTMLImageElement | null): Picture | null {
  if (!img) return null;
  const scale = Math.min(1, 700 / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return toPicture(canvas);
}

/** The Incarnation logo in black, tilted and very faint. */
function watermarkPicture(img: HTMLImageElement | null): Picture | null {
  if (!img) return null;
  const w = 1000;
  const h = Math.round((w * img.naturalHeight) / img.naturalWidth);
  const logo = document.createElement("canvas");
  logo.width = w;
  logo.height = h;
  const l = logo.getContext("2d")!;
  l.drawImage(img, 0, 0, w, h);
  l.globalCompositeOperation = "source-in";
  l.fillStyle = "#000";
  l.fillRect(0, 0, w, h);

  const angle = -Math.PI / 5;
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(w * Math.cos(angle) + h * Math.abs(Math.sin(angle)));
  canvas.height = Math.ceil(w * Math.abs(Math.sin(angle)) + h * Math.cos(angle));
  const c = canvas.getContext("2d")!;
  c.globalAlpha = 0.055;
  c.translate(canvas.width / 2, canvas.height / 2);
  c.rotate(angle);
  c.drawImage(logo, -w / 2, -h / 2);
  return toPicture(canvas);
}

function drawWatermark(doc: PdfDoc, mark: Picture | null) {
  if (!mark) return;
  const w = 170;
  const h = w / mark.ratio;
  doc.addImage(mark.data, "PNG", 105 - w / 2, 160 - h / 2, w, h, "watermark", "FAST");
}

/** Draws a filled shape through the given points. */
function shape(doc: PdfDoc, color: RGB, points: [number, number][]) {
  const [[x, y], ...rest] = points;
  let [px, py] = [x, y];
  const steps = rest.map(([nx, ny]) => {
    const step = [nx - px, ny - py];
    [px, py] = [nx, ny];
    return step;
  });
  doc.setFillColor(...color).lines(steps, x, y, [1, 1], "F", true);
}

/** Writes one line, making the letters smaller if the text is too wide. */
function fitText(doc: PdfDoc, text: string, x: number, y: number, width: number, size: number) {
  doc.setFontSize(size);
  while (size > 5.5 && doc.getTextWidth(text) > width) doc.setFontSize((size -= 0.25));
  doc.text(text, x, y);
}

function label(doc: PdfDoc, text: string, x: number, y: number, color: RGB = GOLD) {
  doc
    .setFont("helvetica", "bold")
    .setFontSize(7)
    .setTextColor(...color);
  doc.text(text, x, y, { charSpace: 0.35 });
}

function drawHeader(doc: PdfDoc, aselus: Picture | null, incarnation: Picture | null) {
  doc.setFillColor(...BLACK).rect(0, 0, 210, 34, "F");
  shape(doc, CHARCOAL, [
    [146, 0],
    [210, 0],
    [210, 34],
    [132, 34],
  ]);
  shape(doc, GOLD, [
    [143, 0],
    [146, 0],
    [132, 34],
    [129, 34],
  ]);
  shape(doc, LIGHT_GOLD, [
    [140.5, 0],
    [141.3, 0],
    [127.3, 34],
    [126.5, 34],
  ]);
  doc.setFillColor(...GOLD).rect(0, 34, 210, 1, "F");

  let x = LEFT;
  if (aselus) {
    const w = Math.min(32, 22 * aselus.ratio);
    const h = w / aselus.ratio;
    doc.addImage(aselus.data, "PNG", LEFT, 17 - h / 2, w, h, "aselus", "FAST");
    x += w + 5;
  }
  const ids = [
    SELLER.gstin && `GSTIN: ${SELLER.gstin}`,
    SELLER.pan && `PAN: ${SELLER.pan}`,
    SELLER.cin && `CIN: ${SELLER.cin}`,
  ].filter(Boolean) as string[];
  const width = 126 - x;
  let y = 18 - ids.length * 2.2;
  doc.setTextColor(255, 255, 255).setFont("helvetica", "bold");
  fitText(doc, SELLER.name, x, y, width, 13);
  doc.setTextColor(205, 205, 210).setFont("helvetica", "normal");
  fitText(doc, `${SELLER.phone}  |  ${SELLER.email}`, x, (y += 5.5), width, 8);
  doc.setTextColor(...LIGHT_GOLD).setFont("helvetica", "bold");
  ids.forEach((id) => fitText(doc, id, x, (y += 4.2), width, 7.5));

  if (incarnation) {
    const w = 46;
    doc.addImage(
      incarnation.data,
      "PNG",
      RIGHT - w,
      12,
      w,
      w / incarnation.ratio,
      "incarnation",
      "FAST",
    );
    doc.setFont("helvetica", "normal").setFontSize(7).setTextColor(205, 205, 210);
    doc.text("A brand of Aselus Enterprises Pvt. Ltd.", RIGHT, 22, { align: "right" });
  }
}

type Party = { title: string; name: string; lines: string[] };

/** Bill from, bill to and ship to, side by side. Returns where the cards end. */
function drawParties(doc: PdfDoc, top: number, parties: Party[]) {
  const w = 58;
  doc.setFont("helvetica", "normal").setFontSize(7.5);
  const texts = parties.map((p) =>
    p.lines.filter(Boolean).flatMap((l) => doc.splitTextToSize(l, w - 8) as string[]),
  );
  const h = 19 + Math.max(...texts.map((t) => t.length)) * 3.7;
  parties.forEach((p, i) => {
    const x = LEFT + i * (w + 4);
    doc
      .setFillColor(...CREAM)
      .setDrawColor(...LINE)
      .setLineWidth(0.25)
      .roundedRect(x, top, w, h, 1.5, 1.5, "FD");
    doc.setFillColor(...BLACK).roundedRect(x, top, w, 7.5, 1.5, 1.5, "F");
    doc.rect(x, top + 4, w, 3.5, "F");
    doc.setFillColor(...GOLD).rect(x, top + 7.5, w, 0.7, "F");
    label(doc, p.title, x + 4, top + 5, LIGHT_GOLD);
    doc.setFont("helvetica", "bold").setTextColor(...INK);
    fitText(doc, p.name, x + 4, top + 14, w - 8, 9.5);
    doc
      .setFont("helvetica", "normal")
      .setFontSize(7.5)
      .setTextColor(...GREY);
    doc.text(texts[i], x + 4, top + 18.8, { lineHeightFactor: 1.4 });
  });
  return top + h;
}

/** Terms on the left and the signature on the right, always at the bottom of the last page. */
function drawBottom(doc: PdfDoc) {
  doc
    .setDrawColor(...LINE)
    .setLineWidth(0.3)
    .line(LEFT, BOTTOM_TOP, RIGHT, BOTTOM_TOP);
  label(doc, "TERMS AND CONDITIONS", LEFT, BOTTOM_TOP + 6);
  doc
    .setFont("helvetica", "normal")
    .setFontSize(7.5)
    .setTextColor(...GREY);
  const terms = TERMS.flatMap((t, i) => doc.splitTextToSize(`${i + 1}. ${t}`, 105) as string[]);
  doc.text(terms, LEFT, BOTTOM_TOP + 11, { lineHeightFactor: 1.5 });

  doc
    .setFont("helvetica", "bold")
    .setFontSize(8)
    .setTextColor(...INK);
  doc.text(`For ${SELLER.name}`, RIGHT, BOTTOM_TOP + 6, { align: "right" });
  doc
    .setDrawColor(...GOLD)
    .setLineWidth(0.4)
    .line(144, BOTTOM_TOP + 18.5, RIGHT, BOTTOM_TOP + 18.5);
  doc
    .setFont("helvetica", "normal")
    .setFontSize(7.5)
    .setTextColor(...GREY);
  doc.text("Authorised signatory", RIGHT, BOTTOM_TOP + 22.5, { align: "right" });
}

/** The watermark, bottom bar and page number on every page. */
function finishPages(doc: PdfDoc, mark: Picture | null) {
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    drawWatermark(doc, mark);
    doc.setFillColor(...BLACK).rect(0, 287, 210, 10, "F");
    doc.setFillColor(...GOLD).rect(0, 286.2, 210, 0.8, "F");
    shape(doc, GOLD, [
      [176, 287],
      [178, 287],
      [174, 297],
      [172, 297],
    ]);
    doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(225, 225, 228);
    doc.text("Thank you for choosing Incarnation.", LEFT, 293);
    doc.text(`Page ${p} of ${pages}`, RIGHT, 293, { align: "right" });
  }
}

export async function downloadInvoice(o: Order, user: SessionUser) {
  const [{ jsPDF }, { default: autoTable }, aselusImg, incarnationImg] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
    loadImage(ASELUS_LOGO),
    loadImage(INCARNATION_LOGO),
  ]);
  const doc = new jsPDF({ compress: true });
  const mark = watermarkPicture(incarnationImg);
  const a = o.address;
  const b = o.bill;

  drawHeader(doc, logoPicture(aselusImg), logoPicture(incarnationImg));

  // Title and invoice details
  doc
    .setFont("helvetica", "bold")
    .setFontSize(20)
    .setTextColor(...INK)
    .text("TAX INVOICE", LEFT, 46);
  doc.setFillColor(...GOLD).rect(LEFT, 48.5, 18, 0.9, "F");
  doc
    .setFont("helvetica", "normal")
    .setFontSize(8)
    .setTextColor(...GREY);
  doc.text("Original for recipient", RIGHT, 46, { align: "right" });
  const details: [string, string, number, number][] = [
    ["INVOICE NO.", `INV-${o.id}`, 14, 52],
    ["ORDER NO.", o.id, 72, 44],
    ["DATE", format(new Date(o.createdAt), "dd MMM yyyy"), 122, 26],
    ["PLACE OF SUPPLY", a.state || SELLER.state, 156, 40],
  ];
  details.forEach(([title, value, x, width], i) => {
    if (i)
      doc
        .setDrawColor(...GOLD)
        .setLineWidth(0.3)
        .line(x - 4, 54, x - 4, 63);
    label(doc, title, x, 56.5);
    doc.setFont("helvetica", "bold").setTextColor(...INK);
    fitText(doc, value, x, 62, width, 9);
  });

  // Bill from, bill to and ship to
  const address = [
    [a.address, a.locality].filter(Boolean).join(", "),
    `${[a.city, a.state].filter(Boolean).join(", ")}${a.pincode ? ` - ${a.pincode}` : ""}`,
  ];
  const partiesEnd = drawParties(doc, 68, [
    {
      title: "BILL FROM",
      name: SELLER.name,
      lines: [
        ...SELLER.address,
        `Phone: ${SELLER.phone}`,
        SELLER.email,
        SELLER.gstin && `GSTIN: ${SELLER.gstin}`,
        SELLER.hsn && `HSN: ${SELLER.hsn}`,
      ],
    },
    { title: "BILL TO", name: user.name, lines: [...address, `Phone: ${a.mobile}`, user.email] },
    { title: "SHIP TO", name: a.name || user.name, lines: [...address, `Phone: ${a.mobile}`] },
  ]);

  // Items
  const taxable = round2(b.subtotal - b.couponDiscount);
  const print = round2(b.printCharges ?? 0);
  const twoTone = new Map<unknown, string[]>();
  autoTable(doc, {
    startY: partiesEnd + 5,
    margin: { left: LEFT, right: LEFT, top: 18, bottom: 22 },
    theme: "plain",
    head: [
      [
        "Sl No.",
        "Item description",
        "Qty",
        "Rate\nper piece",
        "Discount\non MRP",
        "Total\nMRP",
        "Print\ncharges",
        "Final\namount",
      ],
    ],
    body: o.items.map((it, i) => {
      const sizes = Object.entries(it.sizes)
        .filter(([, v]) => v)
        .map(([k, v]) => `${k} x ${v}`)
        .join(", ");
      const ids = [it.code && `Code: ${it.code}`, SELLER.hsn && `HSN: ${SELLER.hsn}`]
        .filter(Boolean)
        .join("  |  ");
      // Orders placed before the MRP was saved have no MRP, so they show no discount.
      const mrp = Math.max(it.mrp ?? 0, it.unit);
      const off = round2((mrp - it.unit) * it.qty);
      const itemPrint = it.printCharges ?? 0;
      return [
        String(i + 1),
        [it.name, ids, sizes && `Sizes: ${sizes}`].filter(Boolean).join("\n"),
        String(it.qty),
        off ? `${amount(it.unit)}\nMRP ${amount(mrp)}` : amount(it.unit),
        off ? `${amount(off)}\n(${Math.round((1 - it.unit / mrp) * 100)}% off)` : "-",
        amount(mrp * it.qty),
        itemPrint ? amount(itemPrint) : "-",
        amount(it.subtotal + itemPrint),
      ];
    }),
    styles: {
      fontSize: 8,
      textColor: INK,
      cellPadding: { top: 2.6, bottom: 2.6, left: 2, right: 2 },
      valign: "middle",
      halign: "right",
    },
    headStyles: { fillColor: BLACK, textColor: LIGHT_GOLD, fontStyle: "bold", fontSize: 7.5 },
    alternateRowStyles: { fillColor: CREAM },
    bodyStyles: { lineColor: LINE, lineWidth: { bottom: 0.25 } },
    columnStyles: {
      0: { cellWidth: 8, halign: "left" },
      1: { halign: "left", fontStyle: "bold" },
      2: { cellWidth: 12 },
      3: { cellWidth: 25 },
      4: { cellWidth: 21 },
      5: { cellWidth: 22 },
      6: { cellWidth: 19 },
      7: { cellWidth: 23, fontStyle: "bold" },
    },
    rowPageBreak: "avoid",
    didParseCell: ({ cell, column, section }) => {
      if (section === "head" && column.index < 2) cell.styles.halign = "left";
    },
    // The first line of a cell is dark. The code, sizes, MRP and "% off" lines are small and grey.
    willDrawCell: ({ cell, column, section }) => {
      if (section === "body" && [1, 3, 4].includes(column.index)) {
        twoTone.set(cell, cell.text);
        cell.text = [];
      }
    },
    didDrawCell: ({ cell, column, section }) => {
      const lines = section === "body" ? twoTone.get(cell) : undefined;
      if (!lines) return;
      const left = column.index === 1;
      const small = lines.findIndex((l) => /^(Code:|HSN:|Sizes:|MRP |\()/.test(l));
      const step = 3.3;
      const x = left ? cell.x + 2 : cell.x + cell.width - 2;
      let y = cell.y + cell.height / 2 - ((lines.length - 1) * step) / 2 + 1;
      lines.forEach((line, i) => {
        const grey = small >= 0 && i >= small;
        doc.setFont("helvetica", left && !grey ? "bold" : "normal").setFontSize(grey ? 7 : 8);
        doc
          .setTextColor(...(grey ? GREY : INK))
          .text(line, x, y, { align: left ? "left" : "right" });
        y += step;
      });
    },
  });

  // Totals. The delivery charge is whatever is left after the other amounts.
  const delivery = Math.max(0, round2(b.total - taxable - b.gst - print));
  const rows: [string, string][] = [
    ["Subtotal", money(b.subtotal + print)],
    [
      `Coupon discount${o.coupon ? ` (${o.coupon})` : ""}`,
      b.couponDiscount ? `- ${money(b.couponDiscount)}` : "-",
    ],
    ["Taxable value", money(taxable)],
    ...(print
      ? ([["Taxable value does not include print charges", ""]] as [string, string][])
      : []),
    ["GST", money(b.gst)],
    ...gstLines(o, taxable).map((line): [string, string] => [line, ""]),
    ...(print ? ([["Print charges (no GST added)", money(print)]] as [string, string][]) : []),
    ["Delivery", delivery ? money(delivery) : "FREE"],
  ];
  const bank = [
    BANK.accountName && `Account name: ${BANK.accountName}`,
    BANK.bankName && `Bank: ${BANK.bankName}`,
    BANK.accountNo && `Account no: ${BANK.accountNo}`,
    BANK.ifsc && `IFSC: ${BANK.ifsc}`,
  ].filter(Boolean) as string[];

  const inWords = doc
    .setFont("helvetica", "bold")
    .setFontSize(8)
    .splitTextToSize(amountInWords(b.total), 76) as string[];

  const rowsHeight = rows.reduce((sum, [, value]) => sum + (value ? 5.6 : 3.8), 0);
  const totalsHeight = rowsHeight + 27 + inWords.length * 3.8;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let top = (doc as any).lastAutoTable.finalY + 6;
  if (top + totalsHeight > BOTTOM_TOP - 3) {
    doc.addPage();
    top = 20;
  }

  // Right side: totals, grand total and the amount in words
  const boxX = 112;
  const boxW = RIGHT - boxX;
  doc
    .setFillColor(...CREAM)
    .setDrawColor(...LINE)
    .setLineWidth(0.25);
  doc.roundedRect(boxX, top, boxW, totalsHeight, 1.5, 1.5, "FD");
  let y = top + 6.5;
  rows.forEach(([text, value]) => {
    doc.setFont("helvetica", "normal").setTextColor(...GREY);
    if (!value) {
      doc.setFontSize(7).text(text, boxX + 4, y - 1.8);
      y += 3.8;
      return;
    }
    doc.setFontSize(8.5).text(text, boxX + 4, y);
    doc.setTextColor(...INK).text(value, RIGHT - 4, y, { align: "right" });
    y += 5.6;
  });
  y -= 1.5;
  doc.setFillColor(...BLACK).rect(boxX, y, boxW, 12, "F");
  doc.setFillColor(...GOLD).rect(boxX, y, 1.6, 12, "F");
  doc
    .setFont("helvetica", "bold")
    .setFontSize(10)
    .setTextColor(255, 255, 255)
    .text("GRAND TOTAL", boxX + 5, y + 7.4);
  doc
    .setFontSize(13)
    .setTextColor(...LIGHT_GOLD)
    .text(money(b.total), RIGHT - 4, y + 7.7, { align: "right" });
  label(doc, "AMOUNT IN WORDS", boxX + 4, y + 17);
  doc
    .setFont("helvetica", "bold")
    .setFontSize(8)
    .setTextColor(...INK);
  doc.text(inWords, boxX + 4, y + 21.5, { lineHeightFactor: 1.35 });

  // Left side: order summary and bank details
  const saved = round2(
    b.couponDiscount +
      o.items.reduce((sum, it) => sum + (Math.max(it.mrp ?? 0, it.unit) - it.unit) * it.qty, 0),
  );
  const pieces = o.items.reduce((sum, it) => sum + it.qty, 0);
  label(doc, "ORDER SUMMARY", LEFT, top + 6.5);
  doc
    .setFont("helvetica", "normal")
    .setFontSize(8.5)
    .setTextColor(...INK);
  doc.text(
    `${o.items.length} ${o.items.length === 1 ? "product" : "products"}, ${pieces} ${pieces === 1 ? "piece" : "pieces"}`,
    LEFT,
    top + 12,
  );
  let ly = top + 17;
  if (saved > 0) {
    doc
      .setDrawColor(...GOLD)
      .setLineWidth(0.4)
      .setLineDashPattern([1.4, 1], 0);
    doc.roundedRect(LEFT, ly, 78, 14, 1.5, 1.5, "S").setLineDashPattern([], 0);
    doc
      .setFont("helvetica", "normal")
      .setFontSize(8)
      .setTextColor(...GREY);
    doc.text("You saved on this order", LEFT + 4, ly + 8.3);
    doc
      .setFont("helvetica", "bold")
      .setFontSize(11)
      .setTextColor(...GOLD);
    doc.text(money(saved), LEFT + 74, ly + 8.6, { align: "right" });
    ly += 20;
  }
  if (bank.length) {
    label(doc, "BANK DETAILS", LEFT, ly + 3);
    doc
      .setFont("helvetica", "normal")
      .setFontSize(8)
      .setTextColor(...INK);
    doc.text(bank, LEFT, ly + 8, { lineHeightFactor: 1.5 });
  }

  drawBottom(doc);
  finishPages(doc, mark);
  doc.save(`Aselus-Invoice-${o.id}.pdf`);
}
