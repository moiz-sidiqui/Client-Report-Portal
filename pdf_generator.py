from __future__ import annotations

import io
from datetime import date

from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

# Brand / semantic (unchanged meaning; refined for print)
NAVY = HexColor("#0A1628")
BLUE = HexColor("#1B4FD8")
GREEN = HexColor("#15803D")
RED = HexColor("#B91C1C")
LIGHT_BLUE = HexColor("#2563EB")
GRAY = HexColor("#64748B")
LIGHT_GRAY = HexColor("#F1F5F9")
MUTED_BORDER = HexColor("#E2E8F0")
SLATE_900 = HexColor("#0F172A")
SLATE_700 = HexColor("#334155")
SLATE_500 = HexColor("#64748B")
PAGE_BG = HexColor("#F8FAFC")
CARD_WHITE = white
PURPLE = HexColor("#6D28D9")


def _fmt_money(amount: float | int | str | None) -> str:
    try:
        n = float(amount or 0)
    except (TypeError, ValueError):
        n = 0.0
    return f"${n:,.0f}"


def _fmt_date_iso(iso: str | None) -> str:
    if not iso:
        return "—"
    try:
        y, m, d = iso.split("-")
        return f"{int(m):02d}/{int(d):02d}/{int(y):04d}"
    except Exception:
        return "—"


def _mask_ssn(last4: str | None) -> str:
    if not last4:
        return "••••—"
    s = str(last4).strip()
    return f"••••{s[-4:]}"


def _truncate(s: str | None, max_chars: int) -> str:
    if not s:
        return "—"
    s = str(s)
    if len(s) <= max_chars:
        return s
    return s[: max(0, max_chars - 1)].rstrip() + "…"


def _client_display_name(data: dict) -> str:
    c1 = f"{data.get('client1_first_name','').strip()} {data.get('client1_last_name','').strip()}".strip()
    if data.get("has_spouse"):
        c2 = f"{data.get('client2_first_name','').strip()} {data.get('client2_last_name','').strip()}".strip()
        if c2:
            return f"{c1} & {c2}".strip(" &")
    return c1


def _draw_rounded_rect(
    c: canvas.Canvas, x: float, y: float, w: float, h: float, r: float, fill, stroke: int = 1
) -> None:
    c.roundRect(x, y, w, h, r, fill=fill, stroke=stroke)


def _draw_report_header(
    c: canvas.Canvas, width: float, height: float, report_title: str, client_name: str, meta_line: str
) -> None:
    """Navy band + subtle rule; title left, client right."""
    band_h = 72.0
    c.setFillColor(NAVY)
    c.rect(0, height - band_h, width, band_h, fill=1, stroke=0)

    c.setStrokeColor(HexColor("#1E3A5F"))
    c.setLineWidth(1)
    c.line(0, height - band_h, width, height - band_h)

    c.setFillColor(white)
    c.setFont("Helvetica-Bold", 13)
    c.drawString(40, height - 42, _truncate(report_title, 42))

    c.setFont("Helvetica", 10)
    c.setFillColor(HexColor("#CBD5E1"))
    c.drawString(40, height - 58, _truncate(meta_line, 80))

    c.setFillColor(white)
    c.setFont("Helvetica", 11)
    c.drawRightString(width - 40, height - 46, _truncate(client_name, 36))


def _draw_footer(c: canvas.Canvas, width: float) -> None:
    c.setStrokeColor(MUTED_BORDER)
    c.setLineWidth(1)
    c.line(40, 48, width - 40, 48)

    c.setFillColor(GRAY)
    c.setFont("Helvetica", 8)
    c.drawString(40, 32, "Windbrook Solutions — Confidential")
    c.drawRightString(width - 40, 32, f"Generated {date.today().strftime('%m/%d/%Y')}")


def _draw_metric_card(
    c: canvas.Canvas,
    x: float,
    y: float,
    w: float,
    h: float,
    accent: HexColor,
    label: str,
    value: str,
    sublabel: str,
) -> None:
    """White card with left accent bar."""
    c.setFillColor(CARD_WHITE)
    c.setStrokeColor(MUTED_BORDER)
    c.setLineWidth(0.75)
    _draw_rounded_rect(c, x, y, w, h, 6, fill=1, stroke=1)

    c.setFillColor(accent)
    c.rect(x, y, 4, h, fill=1, stroke=0)

    c.setFillColor(SLATE_500)
    c.setFont("Helvetica-Bold", 8)
    c.drawString(x + 14, y + h - 18, label.upper())

    c.setFillColor(SLATE_900)
    c.setFont("Helvetica-Bold", 18)
    c.drawString(x + 14, y + h - 44, value)

    c.setFillColor(SLATE_500)
    c.setFont("Helvetica", 9)
    c.drawString(x + 14, y + 14, sublabel)


def _draw_wide_summary_card(
    c: canvas.Canvas,
    x: float,
    y: float,
    w: float,
    h: float,
    title: str,
    left_label: str,
    left_value: str,
    right_label: str,
    right_value: str,
    footnote: str | None = None,
) -> None:
    c.setFillColor(CARD_WHITE)
    c.setStrokeColor(MUTED_BORDER)
    c.setLineWidth(0.75)
    _draw_rounded_rect(c, x, y, w, h, 8, fill=1, stroke=1)

    c.setFillColor(LIGHT_BLUE)
    c.rect(x, y, 4, h, fill=1, stroke=0)

    c.setFillColor(SLATE_700)
    c.setFont("Helvetica-Bold", 9)
    c.drawString(x + 16, y + h - 20, title.upper())

    mid = x + w / 2
    c.setFillColor(SLATE_500)
    c.setFont("Helvetica", 9)
    c.drawString(x + 16, y + h - 42, left_label)
    c.setFont("Helvetica-Bold", 14)
    c.setFillColor(SLATE_900)
    c.drawString(x + 16, y + h - 60, left_value)

    c.setFillColor(SLATE_500)
    c.setFont("Helvetica", 9)
    c.drawString(mid + 8, y + h - 42, right_label)
    c.setFont("Helvetica-Bold", 14)
    c.setFillColor(SLATE_900)
    c.drawString(mid + 8, y + h - 60, right_value)

    if footnote:
        c.setFillColor(SLATE_500)
        c.setFont("Helvetica", 8)
        c.drawString(x + 16, y + 14, footnote)


def generate_pdf(data: dict, calc: dict) -> bytes:
    buffer = io.BytesIO()
    c = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter  # 612 x 792

    draw_sacs_page(c, width, height, data, calc)
    c.showPage()
    draw_tcc_page(c, width, height, data, calc)
    c.save()

    buffer.seek(0)
    return buffer.read()


def draw_sacs_page(c: canvas.Canvas, width: float, height: float, data: dict, calc: dict) -> None:
    c.setFillColor(PAGE_BG)
    c.rect(0, 0, width, height, fill=1, stroke=0)

    meta = f"Quarter Q{calc.get('quarter')} {calc.get('year')}  ·  Prepared by Windbrook Solutions"
    _draw_report_header(
        c,
        width,
        height,
        "Simple Automated Cash Flow (SACS)",
        _client_display_name(data),
        meta,
    )

    margin = 36
    panel_x = margin
    panel_y = 64
    panel_w = width - 2 * margin
    panel_h = height - 64 - 96
    c.setFillColor(CARD_WHITE)
    c.setStrokeColor(MUTED_BORDER)
    c.setLineWidth(0.75)
    _draw_rounded_rect(c, panel_x, panel_y, panel_w, panel_h, 10, fill=1, stroke=1)

    inner_left = panel_x + 28
    inner_top = panel_y + panel_h - 32

    c.setFillColor(SLATE_700)
    c.setFont("Helvetica-Bold", 11)
    c.drawString(inner_left, inner_top, "Monthly cash flow")

    c.setFillColor(SLATE_500)
    c.setFont("Helvetica", 9)
    c.drawString(inner_left, inner_top - 16, "Figures reflect the amounts submitted for this report period.")

    gap = 14
    card_w = (panel_w - 56 - 2 * gap) / 3
    card_h = 108
    card_y = panel_y + panel_h - 160

    inflow = calc.get("inflow", 0)
    outflow = calc.get("outflow", 0)
    excess = calc.get("excess", 0)
    pr_balance = calc.get("private_reserve_balance", 0)
    pr_target = calc.get("private_reserve_target", 0)

    x0 = inner_left
    _draw_metric_card(c, x0, card_y, card_w, card_h, GREEN, "Inflow", _fmt_money(inflow), "Per month (take-home)")
    _draw_metric_card(c, x0 + card_w + gap, card_y, card_w, card_h, RED, "Outflow", _fmt_money(outflow), "Per month (budget)")
    _draw_metric_card(
        c,
        x0 + 2 * (card_w + gap),
        card_y,
        card_w,
        card_h,
        BLUE,
        "Monthly excess",
        _fmt_money(excess),
        "Inflow minus outflow",
    )

    wide_y = card_y - 24 - 100
    wide_w = panel_w - 56
    _draw_wide_summary_card(
        c,
        inner_left,
        wide_y,
        wide_w,
        96,
        "Private reserve",
        "Current balance",
        _fmt_money(pr_balance),
        "Recommended target",
        _fmt_money(pr_target),
        f"Monthly excess allocation context: { _fmt_money(excess) } per month.",
    )

    c.setFillColor(SLATE_500)
    c.setFont("Helvetica", 8)
    c.drawString(inner_left, panel_y + 20, "Confidential — for client presentation only.")

    _draw_footer(c, width)


def _draw_client_profile_card(
    c: canvas.Canvas,
    x: float,
    y: float,
    w: float,
    h: float,
    name: str,
    dob_iso: str | None,
    age: str | int | None,
    ssn_last4: str | None,
) -> None:
    c.setFillColor(CARD_WHITE)
    c.setStrokeColor(MUTED_BORDER)
    c.setLineWidth(0.75)
    _draw_rounded_rect(c, x, y, w, h, 8, fill=1, stroke=1)

    c.setFillColor(NAVY)
    c.rect(x, y + h - 28, w, 28, fill=1, stroke=0)

    c.setFillColor(white)
    c.setFont("Helvetica-Bold", 10)
    c.drawString(x + 12, y + h - 18, _truncate(name, 32) or "—")

    c.setFillColor(SLATE_700)
    c.setFont("Helvetica", 9)
    yy = y + h - 44
    c.drawString(x + 12, yy, f"Date of birth   {_fmt_date_iso(dob_iso)}")
    yy -= 16
    c.drawString(x + 12, yy, f"Age   {age if age not in (None, '') else '—'}")
    yy -= 16
    c.drawString(x + 12, yy, f"SSN (last four)   {_mask_ssn(ssn_last4)}")


def _draw_account_row(
    c: canvas.Canvas, x: float, y: float, w: float, h: float, accent: HexColor, title: str, last4: str, balance: str
) -> None:
    c.setFillColor(HexColor("#F8FAFC"))
    c.setStrokeColor(MUTED_BORDER)
    c.setLineWidth(0.5)
    _draw_rounded_rect(c, x, y, w, h, 4, fill=1, stroke=1)
    c.setFillColor(accent)
    c.rect(x, y, 3, h, fill=1, stroke=0)

    c.setFillColor(SLATE_900)
    c.setFont("Helvetica-Bold", 9)
    c.drawString(x + 12, y + h - 16, _truncate(title, 22))

    c.setFillColor(SLATE_500)
    c.setFont("Helvetica", 8)
    c.drawString(x + 12, y + h - 30, f"Account ending {str(last4)[-4:] if last4 else '—'}")

    c.setFillColor(accent)
    c.setFont("Helvetica-Bold", 10)
    c.drawRightString(x + w - 10, y + h - 22, balance)


def draw_tcc_page(c: canvas.Canvas, width: float, height: float, data: dict, calc: dict) -> None:
    c.setFillColor(PAGE_BG)
    c.rect(0, 0, width, height, fill=1, stroke=0)

    meta = f"Quarter Q{calc.get('quarter')} {calc.get('year')}  ·  Prepared by Windbrook Solutions"
    _draw_report_header(
        c,
        width,
        height,
        "Total Client Chart (TCC)",
        _client_display_name(data),
        meta,
    )

    margin = 36
    panel_x = margin
    panel_y = 56
    panel_w = width - 2 * margin
    panel_h = height - 56 - 88
    c.setFillColor(CARD_WHITE)
    c.setStrokeColor(MUTED_BORDER)
    c.setLineWidth(0.75)
    _draw_rounded_rect(c, panel_x, panel_y, panel_w, panel_h, 10, fill=1, stroke=1)

    inner_left = panel_x + 20
    inner_w = panel_w - 40
    cursor_y = panel_y + panel_h - 28

    has_spouse = bool(data.get("has_spouse"))
    c1_name = f"{data.get('client1_first_name','').strip()} {data.get('client1_last_name','').strip()}".strip()

    card_gap = 12
    card_h = 88
    if has_spouse:
        card_w = (inner_w - card_gap) / 2
        c2_name = f"{data.get('client2_first_name','').strip()} {data.get('client2_last_name','').strip()}".strip()
        _draw_client_profile_card(
            c, inner_left, cursor_y - card_h, card_w, card_h, c1_name, data.get("client1_dob"), data.get("client1_age"), data.get("client1_ssn")
        )
        _draw_client_profile_card(
            c,
            inner_left + card_w + card_gap,
            cursor_y - card_h,
            card_w,
            card_h,
            c2_name,
            data.get("client2_dob"),
            data.get("client2_age"),
            data.get("client2_ssn"),
        )
    else:
        _draw_client_profile_card(
            c, inner_left, cursor_y - card_h, inner_w, card_h, c1_name, data.get("client1_dob"), data.get("client1_age"), data.get("client1_ssn")
        )

    cursor_y -= card_h + 20

    c.setFillColor(SLATE_700)
    c.setFont("Helvetica-Bold", 10)
    c.drawString(inner_left, cursor_y, "Retirement accounts")
    cursor_y -= 18

    retirement_accounts = data.get("retirement_accounts", []) or []
    non_retirement_accounts = data.get("non_retirement_accounts", []) or []
    liabilities = data.get("liabilities", []) or []

    c1_accounts = [a for a in retirement_accounts if (a or {}).get("assigned_to") == "client1"]
    c2_accounts = [a for a in retirement_accounts if (a or {}).get("assigned_to") == "client2"]

    col_w = (inner_w - card_gap) / 2 if has_spouse else inner_w
    row_h = 34
    max_rows = 5
    sub_cursor = cursor_y

    def draw_column(x: float, start_y: float, accounts: list, col_title: str) -> float:
        y = start_y
        c.setFillColor(SLATE_500)
        c.setFont("Helvetica-Bold", 8)
        c.drawString(x, y, col_title.upper())
        y -= 14
        for a in accounts[:max_rows]:
            _draw_account_row(
                c,
                x,
                y - row_h,
                col_w,
                row_h,
                BLUE,
                a.get("type", "Retirement"),
                str(a.get("last4", "")),
                _fmt_money(a.get("balance", 0)),
            )
            y -= row_h + 6
        if len(accounts) > max_rows:
            c.setFont("Helvetica", 7)
            c.setFillColor(SLATE_500)
            c.drawString(x, y - 8, f"+ {len(accounts) - max_rows} additional account(s) not shown.")
            y -= 18
        return y

    left_bottom = draw_column(inner_left, sub_cursor, c1_accounts, "Client 1")
    if has_spouse:
        right_bottom = draw_column(inner_left + col_w + card_gap, sub_cursor, c2_accounts, "Client 2")
        cursor_y = min(left_bottom, right_bottom) - 8
    else:
        cursor_y = left_bottom - 8

    # Totals row — retirement
    tot_h = 30
    c.setFillColor(LIGHT_GRAY)
    c.setStrokeColor(MUTED_BORDER)
    _draw_rounded_rect(c, inner_left, cursor_y - tot_h, inner_w if not has_spouse else col_w, tot_h, 4, fill=1, stroke=1)
    c.setFillColor(SLATE_700)
    c.setFont("Helvetica-Bold", 9)
    c.drawString(inner_left + 10, cursor_y - tot_h + 18, "Client 1 retirement total")
    c.setFillColor(BLUE)
    c.setFont("Helvetica-Bold", 11)
    c.drawRightString(inner_left + col_w - 10, cursor_y - tot_h + 16, _fmt_money(calc.get("client1_retirement_total", 0)))
    if has_spouse:
        _draw_rounded_rect(
            c, inner_left + col_w + card_gap, cursor_y - tot_h, col_w, tot_h, 4, fill=1, stroke=1
        )
        c.setFillColor(SLATE_700)
        c.setFont("Helvetica-Bold", 9)
        c.drawString(inner_left + col_w + card_gap + 10, cursor_y - tot_h + 18, "Client 2 retirement total")
        c.setFillColor(BLUE)
        c.drawRightString(inner_left + inner_w - 10, cursor_y - tot_h + 16, _fmt_money(calc.get("client2_retirement_total", 0)))

    cursor_y -= tot_h + 22

    c.setFillColor(SLATE_700)
    c.setFont("Helvetica-Bold", 10)
    c.drawString(inner_left, cursor_y, "Non-retirement accounts")
    cursor_y -= 16

    for a in non_retirement_accounts[:6]:
        _draw_account_row(
            c,
            inner_left,
            cursor_y - row_h,
            inner_w,
            row_h,
            PURPLE,
            a.get("type", "Account"),
            str(a.get("last4", "")),
            _fmt_money(a.get("balance", 0)),
        )
        cursor_y -= row_h + 6
    if len(non_retirement_accounts) > 6:
        c.setFont("Helvetica", 8)
        c.setFillColor(SLATE_500)
        c.drawString(inner_left, cursor_y - 6, f"+ {len(non_retirement_accounts) - 6} additional account(s) not shown.")
        cursor_y -= 18

    nr_tot_h = 28
    c.setFillColor(LIGHT_GRAY)
    c.setStrokeColor(MUTED_BORDER)
    _draw_rounded_rect(c, inner_left, cursor_y - nr_tot_h, inner_w, nr_tot_h, 4, fill=1, stroke=1)
    c.setFillColor(SLATE_700)
    c.setFont("Helvetica-Bold", 9)
    c.drawString(inner_left + 10, cursor_y - nr_tot_h + 16, "Total non-retirement (excludes trust)")
    c.setFillColor(PURPLE)
    c.setFont("Helvetica-Bold", 11)
    c.drawRightString(inner_left + inner_w - 10, cursor_y - nr_tot_h + 14, _fmt_money(calc.get("non_retirement_total", 0)))
    cursor_y -= nr_tot_h + 18

    has_trust = bool(data.get("has_trust")) and data.get("trust_value") not in (None, "")
    if has_trust:
        c.setFillColor(SLATE_700)
        c.setFont("Helvetica-Bold", 10)
        c.drawString(inner_left, cursor_y, "Trust / real estate")
        cursor_y -= 14
        trust_label = data.get("trust_label") or data.get("trust_address") or "—"
        trust_h = 40
        c.setFillColor(HexColor("#F0FDF4"))
        c.setStrokeColor(HexColor("#BBF7D0"))
        c.setLineWidth(0.75)
        _draw_rounded_rect(c, inner_left, cursor_y - trust_h, inner_w, trust_h, 6, fill=1, stroke=1)
        c.setFillColor(GREEN)
        c.rect(inner_left, cursor_y - trust_h, 4, trust_h, fill=1, stroke=0)
        c.setFillColor(SLATE_700)
        c.setFont("Helvetica", 9)
        c.drawString(inner_left + 12, cursor_y - 16, _truncate(str(trust_label), 70))
        c.setFont("Helvetica-Bold", 12)
        c.setFillColor(GREEN)
        c.drawRightString(inner_left + inner_w - 10, cursor_y - 22, _fmt_money(calc.get("trust_value", 0)))
        cursor_y -= trust_h + 16

    # Bottom: liabilities + grand total
    bottom_h = 118
    bottom_y = max(panel_y + 24, cursor_y - bottom_h - 8)
    gt_w = 200
    liab_w = inner_w - gt_w - 14

    if liabilities:
        c.setFillColor(CARD_WHITE)
        c.setStrokeColor(MUTED_BORDER)
        _draw_rounded_rect(c, inner_left, bottom_y, liab_w, bottom_h, 8, fill=1, stroke=1)
        c.setFillColor(RED)
        c.rect(inner_left, bottom_y + bottom_h - 26, liab_w, 26, fill=1, stroke=0)
        c.setFillColor(white)
        c.setFont("Helvetica-Bold", 9)
        c.drawString(inner_left + 10, bottom_y + bottom_h - 16, "LIABILITIES (NOT NETTED)")
        c.setFillColor(SLATE_700)
        c.setFont("Helvetica", 8)
        ly = bottom_y + bottom_h - 40
        for l in liabilities[:4]:
            typ = (l or {}).get("type", "Other")
            last4 = (l or {}).get("last4", "—")
            rate = (l or {}).get("interest_rate", "—")
            bal = (l or {}).get("balance", 0)
            line = f"{typ}  ••••{str(last4)[-4:]}  @ {rate}%    {_fmt_money(bal)}"
            c.drawString(inner_left + 10, ly, _truncate(line, 52))
            ly -= 14
        c.setFillColor(RED)
        c.setFont("Helvetica-Bold", 9)
        c.drawString(inner_left + 10, bottom_y + 12, f"Total liabilities   {_fmt_money(calc.get('liabilities_total', 0))}")
    else:
        liab_w = 0

    gap_between = 14
    gt_x = inner_left + (liab_w + gap_between if liabilities else 0)
    gt_w_use = inner_w if not liabilities else max(200.0, inner_w - liab_w - gap_between)
    c.setFillColor(NAVY)
    c.setStrokeColor(NAVY)
    _draw_rounded_rect(c, gt_x, bottom_y, gt_w_use, bottom_h, 10, fill=1, stroke=0)

    c.setFillColor(HexColor("#94A3B8"))
    c.setFont("Helvetica-Bold", 8)
    c.drawString(gt_x + 14, bottom_y + bottom_h - 22, "GRAND TOTAL NET WORTH")

    c.setFillColor(white)
    c.setFont("Helvetica-Bold", 22)
    c.drawString(gt_x + 14, bottom_y + bottom_h - 52, _fmt_money(calc.get("grand_total", 0)))

    c.setFillColor(HexColor("#CBD5E1"))
    c.setFont("Helvetica-Oblique", 8)
    c.drawString(gt_x + 14, bottom_y + 16, "Liabilities shown separately — not subtracted.")

    c.setFillColor(SLATE_500)
    c.setFont("Helvetica", 7)
    c.drawString(inner_left, panel_y + 10, "Note (demo): $1,000 minimum per account is informational only.")

    _draw_footer(c, width)
