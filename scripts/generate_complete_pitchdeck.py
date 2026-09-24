import os
import sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

def build_deck(output_pptx="HajjTrack_Ecosystem_Pitch_Deck_DSC17.pptx"):
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6]

    # Theme colors
    C_DARK_BG      = RGBColor(11, 25, 44)    # #0B192C Deep Navy
    C_DARK_CARD    = RGBColor(22, 37, 61)    # #16253D Slate Navy Card
    C_LIGHT_BG     = RGBColor(248, 250, 252) # #F8FAFC Off-white
    C_WHITE        = RGBColor(255, 255, 255) # #FFFFFF
    C_GOLD         = RGBColor(212, 175, 55)  # #D4AF37 Prestige Gold
    C_EMERALD      = RGBColor(13, 148, 136)  # #0D9488 Islamic Tech Emerald
    C_EMERALD_DARK = RGBColor(8, 77, 64)     # #084D40 Deep Emerald
    C_DARK_TEXT    = RGBColor(15, 23, 42)    # #0F172A Slate 900
    C_MUTED        = RGBColor(100, 116, 139) # #64748B Slate 500
    C_LIGHT_CARD   = RGBColor(255, 255, 255) # White card
    C_BORDER       = RGBColor(226, 232, 240) # #E2E8F0
    C_RED          = RGBColor(225, 29, 72)   # #E11D48 Rose Red Alert
    C_ACCENT_BG    = RGBColor(241, 245, 249) # #F1F5F9 Slate 100

    FONT_FAMILY = "Segoe UI"

    def set_slide_bg(slide, color):
        bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(13.333), Inches(7.5))
        bg.fill.solid()
        bg.fill.fore_color.rgb = color
        bg.line.fill.background()
        slide.shapes._spTree.remove(bg._element)
        slide.shapes._spTree.insert(2, bg._element)
        return bg

    def add_header(slide, step_num, step_title, category_tag="DSC SEASON 17 PITCH DECK", is_dark=False):
        tag_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.4), Inches(11.7), Inches(0.3))
        tf_tag = tag_box.text_frame
        tf_tag.margin_left = tf_tag.margin_top = tf_tag.margin_right = tf_tag.margin_bottom = 0
        p_tag = tf_tag.paragraphs[0]
        p_tag.text = f"{step_num}. {category_tag}".upper()
        p_tag.font.name = FONT_FAMILY
        p_tag.font.size = Pt(10)
        p_tag.font.bold = True
        p_tag.font.color.rgb = C_GOLD if is_dark else C_EMERALD

        title_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.72), Inches(11.7), Inches(0.55))
        tf_title = title_box.text_frame
        tf_title.margin_left = tf_title.margin_top = tf_title.margin_right = tf_title.margin_bottom = 0
        p_title = tf_title.paragraphs[0]
        p_title.text = step_title
        p_title.font.name = FONT_FAMILY
        p_title.font.size = Pt(22)
        p_title.font.bold = True
        p_title.font.color.rgb = C_WHITE if is_dark else C_DARK_TEXT

    def create_card(slide, left, top, width, height, bg_color, border_color=None):
        card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
        card.fill.solid()
        card.fill.fore_color.rgb = bg_color
        if border_color:
            card.line.color.rgb = border_color
            card.line.width = Pt(1.5)
        else:
            card.line.fill.background()
        return card

    # ==========================================
    # SLIDE 1: COVER OPENING (Dark Theme)
    # ==========================================
    s1 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s1, C_DARK_BG)

    accent_bar = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), Inches(1.1), Inches(0.08), Inches(5.2))
    accent_bar.fill.solid()
    accent_bar.fill.fore_color.rgb = C_GOLD
    accent_bar.line.fill.background()

    left_box = s1.shapes.add_textbox(Inches(1.2), Inches(1.1), Inches(6.8), Inches(5.2))
    tf1 = left_box.text_frame
    tf1.word_wrap = True
    tf1.margin_left = tf1.margin_top = tf1.margin_right = tf1.margin_bottom = 0

    p_badge = tf1.paragraphs[0]
    p_badge.text = "DIPLOMAT SUCCESS CHALLENGE (DSC) SEASON 17"
    p_badge.font.name = FONT_FAMILY
    p_badge.font.size = Pt(11)
    p_badge.font.bold = True
    p_badge.font.color.rgb = C_GOLD
    p_badge.space_after = Pt(14)

    p_name = tf1.add_paragraph()
    p_name.text = "HajjTrack Ecosystem"
    p_name.font.name = FONT_FAMILY
    p_name.font.size = Pt(38)
    p_name.font.bold = True
    p_name.font.color.rgb = C_WHITE
    p_name.space_after = Pt(8)

    p_sub = tf1.add_paragraph()
    p_sub.text = "Digital Operating System Terpadu untuk Operasional Haji & Umrah Modern"
    p_sub.font.name = FONT_FAMILY
    p_sub.font.size = Pt(16)
    p_sub.font.bold = True
    p_sub.font.color.rgb = C_EMERALD
    p_sub.space_after = Pt(18)

    p_tag = tf1.add_paragraph()
    p_tag.text = "“Zero Missing Pilgrims. Zero Manual Operations.”"
    p_tag.font.name = FONT_FAMILY
    p_tag.font.size = Pt(15)
    p_tag.font.italic = True
    p_tag.font.color.rgb = C_WHITE
    p_tag.space_after = Pt(28)

    p_cat = tf1.add_paragraph()
    p_cat.text = "Kategori: Bisnis Sudah Berjalan (Scale-Up Technology) • PT Vidhara Tekno Solusindo"
    p_cat.font.name = FONT_FAMILY
    p_cat.font.size = Pt(12)
    p_cat.font.bold = True
    p_cat.font.color.rgb = C_MUTED
    p_cat.space_after = Pt(6)

    p_author = tf1.add_paragraph()
    p_author.text = "Inisiator: Eka Prasetyo (Lead System Architect & Founder) • September 2026"
    p_author.font.name = FONT_FAMILY
    p_author.font.size = Pt(11)
    p_author.font.color.rgb = C_MUTED

    create_card(s1, Inches(8.3), Inches(1.1), Inches(4.2), Inches(5.2), C_DARK_CARD, C_GOLD)
    if os.path.exists("pitchdeck_assets/logo_hajjtrack.png"):
        s1.shapes.add_picture("pitchdeck_assets/logo_hajjtrack.png", Inches(8.6), Inches(1.3), width=Inches(3.6))
    if os.path.exists("pitchdeck_assets/iot_wristband.png"):
        s1.shapes.add_picture("pitchdeck_assets/iot_wristband.png", Inches(8.9), Inches(3.2), width=Inches(3.0))

    # ==========================================
    # SLIDE 2: BUSINESS OVERVIEW (Light Theme)
    # ==========================================
    s2 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s2, C_LIGHT_BG)
    add_header(s2, "02", "Business Overview: Ekosistem Digital 3 Pilar Terintegrasi", "BUSINESS OVERVIEW")

    banner = create_card(s2, Inches(0.8), Inches(1.4), Inches(11.73), Inches(0.9), C_EMERALD_DARK)
    b_box = s2.shapes.add_textbox(Inches(1.0), Inches(1.5), Inches(11.33), Inches(0.7))
    tf_b = b_box.text_frame
    tf_b.word_wrap = True
    p_b1 = tf_b.paragraphs[0]
    p_b1.text = "MISI INTI: Transformasi Operasional Haji dari Reaktif-Manual Menjadi Proaktif-Digital"
    p_b1.font.name = FONT_FAMILY
    p_b1.font.size = Pt(13)
    p_b1.font.bold = True
    p_b1.font.color.rgb = C_GOLD
    p_b2 = tf_b.add_paragraph()
    p_b2.text = "Satu platform terpadu yang menghubungkan Jamaah, Keluarga, Biro Travel/KBIH, dan Command Center secara real-time."
    p_b2.font.name = FONT_FAMILY
    p_b2.font.size = Pt(11)
    p_b2.font.color.rgb = C_WHITE

    pillars = [
        ("PILAR 1: HAJJTRACK CORE", "Mobile App Jamaah (Flutter)",
         "• Checklist persiapan dokumen & vaksinasi\n• Modul manasik digital interaktif\n• Jadwal & itinerary pergerakan kloter\n• Panic Button SOS satu sentuhan",
         C_EMERALD),
        ("PILAR 2: HAJJCARE-LINK", "Smart IoT Layer (FastAPI & MQTT)",
         "• Gelang pintar BLE/GPS anti-hilang\n• Sensor deteksi kelelahan & suhu ekstrem\n• Geofencing otomatis zona aman\n• Baterai tahan 14 hari di Tanah Suci",
         C_GOLD),
        ("PILAR 3: LOGISHAJJ", "B2B Command Center (Next.js)",
         "• Monitoring live lokasi ribuan jamaah\n• Dasbor logistik bus & armada kloter\n• Tiket insiden otomatis saat darurat\n• Rekap kesehatan & kesiapan jamaah",
         C_DARK_TEXT)
    ]

    card_w = Inches(3.75)
    for i, (p_title, p_sub, p_desc, p_accent) in enumerate(pillars):
        c_left = Inches(0.8 + i * 4.0)
        create_card(s2, c_left, Inches(2.55), card_w, Inches(4.3), C_LIGHT_CARD, C_BORDER)
        
        c_box = s2.shapes.add_textbox(c_left + Inches(0.25), Inches(2.75), card_w - Inches(0.5), Inches(3.9))
        tf_c = c_box.text_frame
        tf_c.word_wrap = True
        
        p_t = tf_c.paragraphs[0]
        p_t.text = p_title
        p_t.font.name = FONT_FAMILY
        p_t.font.size = Pt(11)
        p_t.font.bold = True
        p_t.font.color.rgb = p_accent
        p_t.space_after = Pt(4)

        p_s = tf_c.add_paragraph()
        p_s.text = p_sub
        p_s.font.name = FONT_FAMILY
        p_s.font.size = Pt(13)
        p_s.font.bold = True
        p_s.font.color.rgb = C_DARK_TEXT
        p_s.space_after = Pt(14)

        p_d = tf_c.add_paragraph()
        p_d.text = p_desc
        p_d.font.name = FONT_FAMILY
        p_d.font.size = Pt(11)
        p_d.font.color.rgb = C_DARK_TEXT
        p_d.space_before = Pt(4)

    # ==========================================
    # SLIDE 3: PROBLEM & OPPORTUNITY (Light Theme)
    # ==========================================
    s3 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s3, C_LIGHT_BG)
    add_header(s3, "03", "Problem & Opportunity: Mengapa Solusi Ini Sangat Mendesak?", "PROBLEM & OPPORTUNITY")

    prob_w = Inches(3.6)
    prob_h = Inches(2.4)
    problems = [
        ("240.000+", "Jamaah Haji / Tahun", "Indonesia memberangkatkan delegasi terbesar di dunia. 25% adalah jamaah lansia yang rentan disorientasi.", C_RED),
        ("45°C", "Suhu Ekstrem Tanah Suci", "Risiko dehidrasi parah & heatstroke saat wukuf Arafah dan lempar jumrah di Mina.", C_RED),
        ("100% Manual", "Koordinasi Konvensional", "Pencarian jamaah hilang masih mengandalkan WhatsApp & HT tanpa visibilitas koordinat real-time.", C_DARK_TEXT),
        ("Keluarga Cemas", "Tanpa Visibilitas", "Keluarga di tanah air tidak memiliki akses informasi keselamatan orang tua/keluarga secara langsung.", C_DARK_TEXT)
    ]

    for idx, (num, lbl, desc, col) in enumerate(problems):
        row = idx // 2
        col_idx = idx % 2
        c_x = Inches(0.8 + col_idx * 3.85)
        c_y = Inches(1.5 + row * 2.65)
        create_card(s3, c_x, c_y, prob_w, prob_h, C_LIGHT_CARD, C_BORDER)

        tbox = s3.shapes.add_textbox(c_x + Inches(0.2), c_y + Inches(0.15), prob_w - Inches(0.4), prob_h - Inches(0.3))
        tf_p = tbox.text_frame
        tf_p.word_wrap = True
        
        p1 = tf_p.paragraphs[0]
        p1.text = num
        p1.font.name = FONT_FAMILY
        p1.font.size = Pt(26)
        p1.font.bold = True
        p1.font.color.rgb = col

        p2 = tf_p.add_paragraph()
        p2.text = lbl
        p2.font.name = FONT_FAMILY
        p2.font.size = Pt(12)
        p2.font.bold = True
        p2.font.color.rgb = C_DARK_TEXT
        p2.space_after = Pt(6)

        p3 = tf_p.add_paragraph()
        p3.text = desc
        p3.font.name = FONT_FAMILY
        p3.font.size = Pt(10)
        p3.font.color.rgb = C_MUTED

    create_card(s3, Inches(8.7), Inches(1.5), Inches(3.83), Inches(5.05), C_DARK_CARD, C_GOLD)
    opp_box = s3.shapes.add_textbox(Inches(9.0), Inches(1.8), Inches(3.23), Inches(4.5))
    tf_opp = opp_box.text_frame
    tf_opp.word_wrap = True

    po_tag = tf_opp.paragraphs[0]
    po_tag.text = "MOMENTUM BESAR"
    po_tag.font.name = FONT_FAMILY
    po_tag.font.size = Pt(11)
    po_tag.font.bold = True
    po_tag.font.color.rgb = C_GOLD
    po_tag.space_after = Pt(8)

    po_title = tf_opp.add_paragraph()
    po_title.text = "Peluang Emas Digitalisasi Nasional"
    po_title.font.name = FONT_FAMILY
    po_title.font.size = Pt(18)
    po_title.font.bold = True
    po_title.font.color.rgb = C_WHITE
    po_title.space_after = Pt(14)

    po_desc = tf_opp.add_paragraph()
    po_desc.text = (
        "1. Pembentukan Kementerian Haji & Umrah RI yang baru memandatkan modernisasi operasional terpadu.\n\n"
        "2. Inisiatif BPKH Digital Entrepreneurship Challenge membuka pintu kolaborasi resmi dengan pemangku kepentingan nasional.\n\n"
        "3. Ketersediaan Kawal Haji Open API siap diintegrasikan dengan arsitektur multi-tenant HajjTrack."
    )
    po_desc.font.name = FONT_FAMILY
    po_desc.font.size = Pt(11)
    po_desc.font.color.rgb = C_WHITE

    # ==========================================
    # SLIDE 4: SOLUTION & PRODUCT (Light Theme)
    # ==========================================
    s4 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s4, C_LIGHT_BG)
    add_header(s4, "04", "Solution & Product: Bukti Produk Nyata & Fungsional", "SOLUTION / PRODUCT / SERVICE")

    create_card(s4, Inches(0.8), Inches(1.4), Inches(5.6), Inches(5.4), C_LIGHT_CARD, C_BORDER)
    l_box = s4.shapes.add_textbox(Inches(1.1), Inches(1.5), Inches(5.0), Inches(0.5))
    p_app = l_box.text_frame.paragraphs[0]
    p_app.text = "Antarmuka Aplikasi Jamaah & Keluarga (Flutter)"
    p_app.font.name = FONT_FAMILY
    p_app.font.size = Pt(12)
    p_app.font.bold = True
    p_app.font.color.rgb = C_DARK_TEXT

    if os.path.exists("pitchdeck_assets/mobile_showcase_3screens.png"):
        s4.shapes.add_picture("pitchdeck_assets/mobile_showcase_3screens.png", Inches(1.1), Inches(2.1), width=Inches(5.0))

    create_card(s4, Inches(6.7), Inches(1.4), Inches(5.83), Inches(5.4), C_LIGHT_CARD, C_BORDER)
    r_box = s4.shapes.add_textbox(Inches(7.0), Inches(1.5), Inches(5.2), Inches(0.5))
    p_iot = r_box.text_frame.paragraphs[0]
    p_iot.text = "Perangkat Keras IoT & Command Center B2B"
    p_iot.font.name = FONT_FAMILY
    p_iot.font.size = Pt(12)
    p_iot.font.bold = True
    p_iot.font.color.rgb = C_DARK_TEXT

    if os.path.exists("pitchdeck_assets/iot_wristband.png"):
        s4.shapes.add_picture("pitchdeck_assets/iot_wristband.png", Inches(7.0), Inches(2.1), width=Inches(2.5))
    if os.path.exists("pitchdeck_assets/command_center.png"):
        s4.shapes.add_picture("pitchdeck_assets/command_center.png", Inches(9.7), Inches(2.1), width=Inches(2.6))

    desc_box = s4.shapes.add_textbox(Inches(7.0), Inches(5.0), Inches(5.2), Inches(1.6))
    tf_d = desc_box.text_frame
    tf_d.word_wrap = True
    pd1 = tf_d.paragraphs[0]
    pd1.text = "• Gelang HajjCare: Tahan air IP67, tombol SOS fisik, baterai 14 hari."
    pd1.font.name = FONT_FAMILY
    pd1.font.size = Pt(10.5)
    pd1.font.color.rgb = C_DARK_TEXT
    pd2 = tf_d.add_paragraph()
    pd2.text = "• Command Center: Live mapping, manajemen manifest bus, tiket darurat otomatis."
    pd2.font.name = FONT_FAMILY
    pd2.font.size = Pt(10.5)
    pd2.font.color.rgb = C_DARK_TEXT

    # ==========================================
    # SLIDE 5: MARKET SIZE & TARGET MARKET
    # ==========================================
    s5 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s5, C_LIGHT_BG)
    add_header(s5, "05", "Market Size & Target Market: Valuasi Pasar Triliunan Rupiah", "MARKET SIZE & TARGET MARKET")

    create_card(s5, Inches(0.8), Inches(1.4), Inches(7.2), Inches(5.4), C_LIGHT_CARD, C_BORDER)
    if os.path.exists("pitchdeck_assets/market_tam_sam_som.png"):
        s5.shapes.add_picture("pitchdeck_assets/market_tam_sam_som.png", Inches(1.0), Inches(1.6), width=Inches(6.8))

    create_card(s5, Inches(8.3), Inches(1.4), Inches(4.23), Inches(5.4), C_LIGHT_CARD, C_BORDER)
    cp_box = s5.shapes.add_textbox(Inches(8.6), Inches(1.6), Inches(3.63), Inches(4.9))
    tf_cp = cp_box.text_frame
    tf_cp.word_wrap = True

    pcp1 = tf_cp.paragraphs[0]
    pcp1.text = "TARGET CUSTOMER SEGMENTS"
    pcp1.font.name = FONT_FAMILY
    pcp1.font.size = Pt(11)
    pcp1.font.bold = True
    pcp1.font.color.rgb = C_EMERALD
    pcp1.space_after = Pt(10)

    pcp2 = tf_cp.add_paragraph()
    pcp2.text = "1. B2B: KBIHU & Biro Travel Haji/Umrah"
    pcp2.font.name = FONT_FAMILY
    pcp2.font.size = Pt(12)
    pcp2.font.bold = True
    pcp2.font.color.rgb = C_DARK_TEXT
    pcp2_sub = tf_cp.add_paragraph()
    pcp2_sub.text = "3.000 KBIH & 1.500 biro travel membutuhkan sistem kepastian jamaah utuh, efisiensi bus, dan nilai jual premium."
    pcp2_sub.font.name = FONT_FAMILY
    pcp2_sub.font.size = Pt(10)
    pcp2_sub.font.color.rgb = C_MUTED
    pcp2_sub.space_after = Pt(12)

    pcp3 = tf_cp.add_paragraph()
    pcp3.text = "2. B2C: Jamaah & Keluarga"
    pcp3.font.name = FONT_FAMILY
    pcp3.font.size = Pt(12)
    pcp3.font.bold = True
    pcp3.font.color.rgb = C_DARK_TEXT
    pcp3_sub = tf_cp.add_paragraph()
    pcp3_sub.text = "Rela membayar premi pengamanan untuk ketenangan batin orang tua lansia selama beribadah."
    pcp3_sub.font.name = FONT_FAMILY
    pcp3_sub.font.size = Pt(10)
    pcp3_sub.font.color.rgb = C_MUTED
    pcp3_sub.space_after = Pt(12)

    pcp4 = tf_cp.add_paragraph()
    pcp4.text = "3. B2G: Kemenhaj & BPKH"
    pcp4.font.name = FONT_FAMILY
    pcp4.font.size = Pt(12)
    pcp4.font.bold = True
    pcp4.font.color.rgb = C_DARK_TEXT
    pcp4_sub = tf_cp.add_paragraph()
    pcp4_sub.text = "Standar keselamatan nasional & integrasi big data terpusat."
    pcp4_sub.font.name = FONT_FAMILY
    pcp4_sub.font.size = Pt(10)
    pcp4_sub.font.color.rgb = C_MUTED

    # ==========================================
    # SLIDE 6: BUSINESS MODEL & REVENUE STREAMS
    # ==========================================
    s6 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s6, C_LIGHT_BG)
    add_header(s6, "06", "Business Model: Multi-Revenue Stream Berkelanjutan", "BUSINESS MODEL & REVENUE STREAMS")

    rev_streams = [
        ("B2B SaaS Subscription", "Biaya Lisensi KBIH/Travel", "Rp 15 Juta – Rp 35 Juta / musim", "Akses penuh Command Center, live tracking armada bus, rekap analitik kesehatan jamaah."),
        ("Hardware Sales & Leasing", "Gelang IoT & Mobile Gateway", "Rp 75k – Rp 180k / jamaah", "Pengadaan gelang cerdas anti-hilang BLE/GPS dan sewa gateway bus untuk petugas kloter."),
        ("B2G Enterprise License", "Integrasi Siskohat / BPKH", "Kontrak Multi-Tahun", "Lisensi platform skala nasional untuk pemantauan seluruh kuota haji reguler Indonesia."),
        ("Premium Family Services", "Akses Pelacakan Keluarga", "Freemium + Add-on", "Layanan live lokasi real-time dan notifikasi langsung ke smartphone keluarga di tanah air.")
    ]

    card_w6 = Inches(2.75)
    for i, (title, sub, price, desc) in enumerate(rev_streams):
        c_x = Inches(0.8 + i * 2.98)
        create_card(s6, c_x, Inches(1.5), card_w6, Inches(3.6), C_LIGHT_CARD, C_BORDER)
        
        tbox = s6.shapes.add_textbox(c_x + Inches(0.18), Inches(1.7), card_w6 - Inches(0.36), Inches(3.2))
        tf = tbox.text_frame
        tf.word_wrap = True
        
        p1 = tf.paragraphs[0]
        p1.text = title
        p1.font.name = FONT_FAMILY
        p1.font.size = Pt(12)
        p1.font.bold = True
        p1.font.color.rgb = C_EMERALD

        p2 = tf.add_paragraph()
        p2.text = sub
        p2.font.name = FONT_FAMILY
        p2.font.size = Pt(11)
        p2.font.bold = True
        p2.font.color.rgb = C_DARK_TEXT
        p2.space_after = Pt(6)

        p_pr = tf.add_paragraph()
        p_pr.text = price
        p_pr.font.name = FONT_FAMILY
        p_pr.font.size = Pt(11)
        p_pr.font.bold = True
        p_pr.font.color.rgb = C_GOLD
        p_pr.space_after = Pt(10)

        p3 = tf.add_paragraph()
        p3.text = desc
        p3.font.name = FONT_FAMILY
        p3.font.size = Pt(10)
        p3.font.color.rgb = C_MUTED

    ue_card = create_card(s6, Inches(0.8), Inches(5.35), Inches(11.73), Inches(1.5), C_DARK_CARD, C_GOLD)
    ue_box = s6.shapes.add_textbox(Inches(1.1), Inches(5.45), Inches(11.13), Inches(1.3))
    tf_ue = ue_box.text_frame
    tf_ue.word_wrap = True

    p_ue1 = tf_ue.paragraphs[0]
    p_ue1.text = "UNIT ECONOMICS & EFISIENSI FINANSIAL:"
    p_ue1.font.name = FONT_FAMILY
    p_ue1.font.size = Pt(12)
    p_ue1.font.bold = True
    p_ue1.font.color.rgb = C_GOLD

    p_ue2 = tf_ue.add_paragraph()
    p_ue2.text = (
        "• Investasi Hardware HajjTrack: ~Rp 180.000 / jamaah (hanya 0,3% dari total Bipih haji).\n"
        "• Penghematan Biaya Lapangan: Menghilangkan biaya operasional SAR pencarian jamaah tersesat (Rp 2,5 jt+/kasus) & inefisiensi BBM bus tersesat.\n"
        "• ROI KBIH: Langsung positif sejak musim pertama berkat penghematan staf lapangan dan lonjakan pendaftar baru."
    )
    p_ue2.font.name = FONT_FAMILY
    p_ue2.font.size = Pt(10.5)
    p_ue2.font.color.rgb = C_WHITE

    # ==========================================
    # SLIDE 7: TRACTION & VALIDATION
    # ==========================================
    s7 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s7, C_LIGHT_BG)
    add_header(s7, "07", "Traction & Validasi: Capaian Nyata Pasca-Seed Funding", "TRACTION / VALIDATION")

    tractions = [
        ("70+ Commits", "Monorepo Produksi", "Bukan sekadar desain Figma; arsitektur kode lengkap di Flutter, FastAPI, Next.js, dan Supabase.", C_EMERALD),
        ("Release APK", "Siap Rilis Android", "Aplikasi pendamping jamaah telah ter-compile dalam format release dan siap instalasi.", C_GOLD),
        ("Live Cloud", "Command Center Aktif", "Web Admin KBIH terdeploy live di Vercel dengan database PostgreSQL multi-tenant RLS.", C_EMERALD),
        ("Stress-Tested", "Protokol IoT MQTT", "Backend IoT Bridge berhasil diuji mengirimkan telemetri GPS dan SOS darurat tanpa latency.", C_GOLD)
    ]

    card_w7 = Inches(2.75)
    for i, (stat, title, desc, col) in enumerate(tractions):
        c_x = Inches(0.8 + i * 2.98)
        create_card(s7, c_x, Inches(1.5), card_w7, Inches(2.7), C_LIGHT_CARD, C_BORDER)
        
        tbox = s7.shapes.add_textbox(c_x + Inches(0.18), Inches(1.7), card_w7 - Inches(0.36), Inches(2.3))
        tf = tbox.text_frame
        tf.word_wrap = True
        
        p1 = tf.paragraphs[0]
        p1.text = stat
        p1.font.name = FONT_FAMILY
        p1.font.size = Pt(22)
        p1.font.bold = True
        p1.font.color.rgb = col
        p1.space_after = Pt(4)

        p2 = tf.add_paragraph()
        p2.text = title
        p2.font.name = FONT_FAMILY
        p2.font.size = Pt(11)
        p2.font.bold = True
        p2.font.color.rgb = C_DARK_TEXT
        p2.space_after = Pt(6)

        p3 = tf.add_paragraph()
        p3.text = desc
        p3.font.name = FONT_FAMILY
        p3.font.size = Pt(10)
        p3.font.color.rgb = C_MUTED

    vp_card = create_card(s7, Inches(0.8), Inches(4.45), Inches(11.73), Inches(2.35), C_LIGHT_CARD, C_BORDER)
    vp_box = s7.shapes.add_textbox(Inches(1.1), Inches(4.6), Inches(11.13), Inches(2.05))
    tf_vp = vp_box.text_frame
    tf_vp.word_wrap = True

    pv1 = tf_vp.paragraphs[0]
    pv1.text = "VALIDASI PASAR & KESIAPAN EKSEKUSI:"
    pv1.font.name = FONT_FAMILY
    pv1.font.size = Pt(12)
    pv1.font.bold = True
    pv1.font.color.rgb = C_EMERALD

    pv2 = tf_vp.add_paragraph()
    pv2.text = (
        "• Kemitraan Awal Pilot Project: Dalam proses MoU dengan 2 KBIH mitra di Jakarta & Jawa Barat untuk uji coba kloter Umrah.\n"
        "• Kepatuhan & Keamanan: Audit keamanan internal telah menutup celah demo-mode gate, mengaktifkan Row-Level Security (RLS), dan enkripsi data pribadi sesuai UU PDP.\n"
        "• Dokumentasi Komprehensif: Dilengkapi Standard Operating Procedure (SOP) operasional lapangan di Makkah-Madinah, buku panduan petugas KBIH, dan threat model mitigasi risiko."
    )
    pv2.font.name = FONT_FAMILY
    pv2.font.size = Pt(10.5)
    pv2.font.color.rgb = C_DARK_TEXT

    # ==========================================
    # SLIDE 8: GTM STRATEGY
    # ==========================================
    s8 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s8, C_LIGHT_BG)
    add_header(s8, "08", "Go-To-Market Strategy: Penetrasi Pasar 3 Fase Terstruktur", "MARKETING & GO-TO-MARKET STRATEGY")

    phases = [
        ("FASE 1: TAHUN 1", "Pilot Umrah Premium (PoC)",
         "• Sasaran: 50-100 jamaah/kloter via biro travel Umrah Premium & Haji Plus.\n"
         "• Kanal: Kemitraan asosiasi AMPHURI & HIMPUH.\n"
         "• Output: Membuktikan sistem bekerja 100% tanpa kendala di Makkah & Madinah.\n"
         "• Monetisasi: Bundling 'Fasilitas Pengamanan Premium'.",
         C_EMERALD),
        ("FASE 2: TAHUN 2", "Ekspansi KBIHU & Haji Khusus",
         "• Sasaran: Penetrasi ke 300 KBIH & travel haji khusus (ONH Plus).\n"
         "• Nilai Jual: Keunggulan kompetitif travel dengan fitur Family Tracker real-time.\n"
         "• Output: 100.000 jamaah aktif dan pembentukan reputasi pasar yang solid.\n"
         "• Monetisasi: B2B SaaS license tahunan.",
         C_GOLD),
        ("FASE 3: TAHUN 3", "Integrasi Nasional B2G",
         "• Sasaran: Kementerian Agama RI (Haji Reguler) & BPKH.\n"
         "• Dasar: Data empiris 2 tahun keberhasilan menekan angka jamaah hilang hingga nol.\n"
         "• Output: Menjadi sistem operasi standar nasional terintegrasi Siskohat.\n"
         "• Monetisasi: Pengadaan hardware massal & big data.",
         C_DARK_TEXT)
    ]

    card_w8 = Inches(3.75)
    for i, (p_tag, p_head, p_body, p_col) in enumerate(phases):
        c_x = Inches(0.8 + i * 4.0)
        create_card(s8, c_x, Inches(1.5), card_w8, Inches(5.3), C_LIGHT_CARD, C_BORDER)
        
        tbox = s8.shapes.add_textbox(c_x + Inches(0.25), Inches(1.8), card_w8 - Inches(0.5), Inches(4.7))
        tf = tbox.text_frame
        tf.word_wrap = True
        
        p1 = tf.paragraphs[0]
        p1.text = p_tag
        p1.font.name = FONT_FAMILY
        p1.font.size = Pt(11)
        p1.font.bold = True
        p1.font.color.rgb = p_col
        p1.space_after = Pt(4)

        p2 = tf.add_paragraph()
        p2.text = p_head
        p2.font.name = FONT_FAMILY
        p2.font.size = Pt(13)
        p2.font.bold = True
        p2.font.color.rgb = C_DARK_TEXT
        p2.space_after = Pt(14)

        p3 = tf.add_paragraph()
        p3.text = p_body
        p3.font.name = FONT_FAMILY
        p3.font.size = Pt(11)
        p3.font.color.rgb = C_DARK_TEXT

    # ==========================================
    # SLIDE 9: ESG / SDGS / IMPACT (Dark Theme)
    # ==========================================
    s9 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s9, C_DARK_BG)
    add_header(s9, "09", "ESG & SDGs Impact: Bertumbuh dengan Tanggung Jawab Insani", "ESG / SDGS / IMPACT", is_dark=True)

    if os.path.exists("pitchdeck_assets/esg_impact_cards.png"):
        s9.shapes.add_picture("pitchdeck_assets/esg_impact_cards.png", Inches(1.2), Inches(1.4), width=Inches(10.9))

    imp_card = create_card(s9, Inches(1.2), Inches(5.2), Inches(10.93), Inches(1.6), C_DARK_CARD, C_GOLD)
    imp_box = s9.shapes.add_textbox(Inches(1.5), Inches(5.3), Inches(10.33), Inches(1.4))
    tf_imp = imp_box.text_frame
    tf_imp.word_wrap = True

    pi1 = tf_imp.paragraphs[0]
    pi1.text = "INDIKATOR DAMPAK TERUKUR (IMPACT KPIS):"
    pi1.font.name = FONT_FAMILY
    pi1.font.size = Pt(11)
    pi1.font.bold = True
    pi1.font.color.rgb = C_GOLD

    pi2 = tf_imp.add_paragraph()
    pi2.text = (
        "• Target Keselamatan: Zero Missing Pilgrims (0 kasus jamaah hilang tak ditemukan) di setiap kloter mitra.\n"
        "• Waktu Respon Darurat (SLA): Pemangkasan waktu penanganan insiden darurat dari rata-rata 45 menit menjadi < 3 menit.\n"
        "• Tata Kelola Data (Governance): Kepatuhan penuh UU No. 27/2022 tentang Perlindungan Data Pribadi (UU PDP) dengan un-pair otomatis pasca-ibadah."
    )
    pi2.font.name = FONT_FAMILY
    pi2.font.size = Pt(10.5)
    pi2.font.color.rgb = C_WHITE

    # ==========================================
    # SLIDE 10: FINANCIAL OVERVIEW
    # ==========================================
    s10 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s10, C_LIGHT_BG)
    add_header(s10, "10", "Financial Overview: Proyeksi Pertumbuhan & Kelayakan Bisnis", "FINANCIAL OVERVIEW")

    create_card(s10, Inches(0.8), Inches(1.4), Inches(7.2), Inches(5.4), C_LIGHT_CARD, C_BORDER)
    if os.path.exists("pitchdeck_assets/revenue_projection.png"):
        s10.shapes.add_picture("pitchdeck_assets/revenue_projection.png", Inches(1.0), Inches(1.6), width=Inches(6.8))

    create_card(s10, Inches(8.3), Inches(1.4), Inches(4.23), Inches(5.4), C_LIGHT_CARD, C_BORDER)
    fin_box = s10.shapes.add_textbox(Inches(8.6), Inches(1.6), Inches(3.63), Inches(4.9))
    tf_fin = fin_box.text_frame
    tf_fin.word_wrap = True

    pfn1 = tf_fin.paragraphs[0]
    pfn1.text = "PROYEKSI 3 TAHUN (2026–2028)"
    pfn1.font.name = FONT_FAMILY
    pfn1.font.size = Pt(11)
    pfn1.font.bold = True
    pfn1.font.color.rgb = C_EMERALD
    pfn1.space_after = Pt(10)

    fin_milestones = [
        ("Tahun 2026 (Launch & Pilot)", "50 KBIH • 10.000 Jamaah", "ARR: Rp 120 Jt – Rp 300 Jt", "Fokus validasi teknis lapangan dan pembentukan mitra rujukan."),
        ("Tahun 2027 (Growth)", "300 KBIH • 100.000 Jamaah", "ARR: Rp 1,5 M – Rp 3,0 M", "Ekspansi B2B ONH Plus, margin kotor 65%, margin bersih 28%."),
        ("Tahun 2028 (Scale B2G)", "1.000 KBIH • 500.000 Jamaah", "ARR: Rp 8,0 M – Rp 20,0 M", "Integrasi sistemik kuota reguler nasional, margin bersih 42%.")
    ]

    for y_title, y_sub, y_arr, y_desc in fin_milestones:
        p_yt = tf_fin.add_paragraph()
        p_yt.text = y_title
        p_yt.font.name = FONT_FAMILY
        p_yt.font.size = Pt(11.5)
        p_yt.font.bold = True
        p_yt.font.color.rgb = C_DARK_TEXT

        p_ys = tf_fin.add_paragraph()
        p_ys.text = y_sub
        p_ys.font.name = FONT_FAMILY
        p_ys.font.size = Pt(10)
        p_ys.font.color.rgb = C_MUTED

        p_ya = tf_fin.add_paragraph()
        p_ya.text = y_arr
        p_ya.font.name = FONT_FAMILY
        p_ya.font.size = Pt(10.5)
        p_ya.font.bold = True
        p_ya.font.color.rgb = C_GOLD

        p_yd = tf_fin.add_paragraph()
        p_yd.text = y_desc
        p_yd.font.name = FONT_FAMILY
        p_yd.font.size = Pt(9.5)
        p_yd.font.color.rgb = C_MUTED
        p_yd.space_after = Pt(8)

    # ==========================================
    # SLIDE 11: FUNDING NEEDS & USE OF FUNDS
    # ==========================================
    s11 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s11, C_LIGHT_BG)
    add_header(s11, "11", "Funding Needs & Use of Funds: Kebutuhan Rp 1,8 Miliar", "FUNDING NEEDS & USE OF FUNDS")

    create_card(s11, Inches(0.8), Inches(1.4), Inches(6.8), Inches(5.4), C_LIGHT_CARD, C_BORDER)
    if os.path.exists("pitchdeck_assets/funding_donut.png"):
        s11.shapes.add_picture("pitchdeck_assets/funding_donut.png", Inches(1.0), Inches(1.6), width=Inches(6.4))

    create_card(s11, Inches(7.9), Inches(1.4), Inches(4.63), Inches(5.4), C_LIGHT_CARD, C_BORDER)
    u_box = s11.shapes.add_textbox(Inches(8.2), Inches(1.6), Inches(4.03), Inches(4.9))
    tf_u = u_box.text_frame
    tf_u.word_wrap = True

    pu1 = tf_u.paragraphs[0]
    pu1.text = "RINCIAN ALOKASI (RUNWAY 12 BULAN)"
    pu1.font.name = FONT_FAMILY
    pu1.font.size = Pt(11)
    pu1.font.bold = True
    pu1.font.color.rgb = C_GOLD
    pu1.space_after = Pt(10)

    allocs = [
        ("1. Platform & Skalabilitas (40%)", "Rp 720 Juta", "Cloud HA, Server MQTT berkapasitas tinggi, audit pen-test keamanan data & gaji tim engineer inti."),
        ("2. Pengadaan Hardware IoT (30%)", "Rp 540 Juta", "Produksi batch 1.000 Smartband tahan banting/air, Mobile Bus Gateways, & sertifikasi SDPPI."),
        ("3. Eksekusi Pilot Lapangan (15%)", "Rp 270 Juta", "Operasional tim di Makkah-Madinah, Bimtek petugas KBIH, & pusat bantuan dedicated 24/7."),
        ("4. Legalitas & B2B Sales (10%)", "Rp 180 Juta", "Pendaftaran paten/HAKI, PSE Kominfo, roadshow asosiasi travel haji (AMPHURI/HIMPUH)."),
        ("5. Dana Cadangan (5%)", "Rp 90 Juta", "Mitigasi fluktuasi kurs hardware (USD) & lonjakan server.")
    ]

    for a_title, a_val, a_desc in allocs:
        pa_t = tf_u.add_paragraph()
        pa_t.text = f"{a_title} — {a_val}"
        pa_t.font.name = FONT_FAMILY
        pa_t.font.size = Pt(10.5)
        pa_t.font.bold = True
        pa_t.font.color.rgb = C_DARK_TEXT

        pa_d = tf_u.add_paragraph()
        pa_d.text = a_desc
        pa_d.font.name = FONT_FAMILY
        pa_d.font.size = Pt(9.5)
        pa_d.font.color.rgb = C_MUTED
        pa_d.space_after = Pt(6)

    # ==========================================
    # SLIDE 12: TEAM
    # ==========================================
    s12 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s12, C_LIGHT_BG)
    add_header(s12, "12", "Team: Sinergi Keahlian Teknologi, IoT, & Lapangan", "TEAM")

    team_members = [
        ("Eka Prasetyo", "Founder & Lead System Architect", "Fullstack & Cloud Specialist",
         "10+ tahun pengalaman rekayasa perangkat lunak; arsitek monorepo Flutter, Next.js, FastAPI & Supabase di HajjTrack Ecosystem."),
        ("IoT Firmware Specialist", "Hardware & Embedded Lead", "BLE, LoRa & Sensor Optimization",
         "Spesialis integrasi sensor telemetri, efisiensi daya baterai mikro, dan kehandalan komunikasi radio di lingkungan ekstrem."),
        ("Hajj Operations Specialist", "Field Operations & KBIH Liaison", "Eks Petugas Haji & Muthawif",
         "Memahami alur rute Arafah-Muzdalifah-Mina, psikologi jamaah lansia, dan regulasi Penyelenggara Ibadah Haji Khusus (PIHK)."),
        ("B2B Business Development", "Partnership & Regulatory Lead", "AMPHURI & HIMPUH Network",
         "Berpengalaman dalam negosiasi B2B biro travel umrah/haji, perizinan PSE Kominfo, dan kemitraan strategis B2G.")
    ]

    card_w12 = Inches(2.75)
    for i, (name, role, skill, desc) in enumerate(team_members):
        c_x = Inches(0.8 + i * 2.98)
        create_card(s12, c_x, Inches(1.5), card_w12, Inches(5.3), C_LIGHT_CARD, C_BORDER)
        
        tbox = s12.shapes.add_textbox(c_x + Inches(0.2), Inches(1.8), card_w12 - Inches(0.4), Inches(4.7))
        tf = tbox.text_frame
        tf.word_wrap = True
        
        p1 = tf.paragraphs[0]
        p1.text = name
        p1.font.name = FONT_FAMILY
        p1.font.size = Pt(13)
        p1.font.bold = True
        p1.font.color.rgb = C_EMERALD
        p1.space_after = Pt(4)

        p2 = tf.add_paragraph()
        p2.text = role
        p2.font.name = FONT_FAMILY
        p2.font.size = Pt(11)
        p2.font.bold = True
        p2.font.color.rgb = C_DARK_TEXT

        p3 = tf.add_paragraph()
        p3.text = skill
        p3.font.name = FONT_FAMILY
        p3.font.size = Pt(10)
        p3.font.bold = True
        p3.font.color.rgb = C_GOLD
        p3.space_after = Pt(14)

        p4 = tf.add_paragraph()
        p4.text = desc
        p4.font.name = FONT_FAMILY
        p4.font.size = Pt(10)
        p4.font.color.rgb = C_MUTED

    # ==========================================
    # SLIDE 13: MILESTONE & GROWTH ROADMAP
    # ==========================================
    s13 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s13, C_LIGHT_BG)
    add_header(s13, "13", "Milestone & Roadmap: Eksekusi Terukur 12 Bulan ke Depan", "MILESTONE & GROWTH ROADMAP")

    quarters = [
        ("BULAN 1 – 4", "Fase 1: Kesiapan Produk V1.0",
         "• Finalisasi integrasi Mobile, Web, & IoT Bridge\n"
         "• Kedatangan & pengujian 1.000 smartband batch 1\n"
         "• Penandatanganan MoU dengan 2 KBIH mitra pilot\n"
         "• Sertifikasi Postel / SDPPI untuk perangkat IoT"),
        ("BULAN 5 – 8", "Fase 2: Uji Coba Lapangan (Pilot)",
         "• Pelaksanaan pilot run pada musim Umrah Premium\n"
         "• Pengujian respons darurat (SLA) di bawah 3 menit\n"
         "• 100% visibilitas jamaah dan armada bus di Tanah Suci\n"
         "• Pengumpulan testimoni KBIH & feedback pengguna"),
        ("BULAN 9 – 12", "Fase 3: Komersialisasi & Skala",
         "• Evaluasi data empiris & rilis firmware V1.1\n"
         "• Penandatanganan kontrak komersial 10+ KBIH/Travel\n"
         "• Pengajuan integrasi resmi ke Siskohat Kemenag\n"
         "• Pencapaian Break-Even Point operasional platform")
    ]

    card_w13 = Inches(3.75)
    for i, (q_time, q_title, q_desc) in enumerate(quarters):
        c_x = Inches(0.8 + i * 4.0)
        create_card(s13, c_x, Inches(1.5), card_w13, Inches(5.3), C_LIGHT_CARD, C_BORDER)
        
        tbox = s13.shapes.add_textbox(c_x + Inches(0.25), Inches(1.8), card_w13 - Inches(0.5), Inches(4.7))
        tf = tbox.text_frame
        tf.word_wrap = True
        
        p1 = tf.paragraphs[0]
        p1.text = q_time
        p1.font.name = FONT_FAMILY
        p1.font.size = Pt(12)
        p1.font.bold = True
        p1.font.color.rgb = C_GOLD
        p1.space_after = Pt(4)

        p2 = tf.add_paragraph()
        p2.text = q_title
        p2.font.name = FONT_FAMILY
        p2.font.size = Pt(13)
        p2.font.bold = True
        p2.font.color.rgb = C_DARK_TEXT
        p2.space_after = Pt(14)

        p3 = tf.add_paragraph()
        p3.text = q_desc
        p3.font.name = FONT_FAMILY
        p3.font.size = Pt(11)
        p3.font.color.rgb = C_DARK_TEXT

    # ==========================================
    # SLIDE 14: CLOSING (Dark Theme)
    # ==========================================
    s14 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s14, C_DARK_BG)
    add_header(s14, "14", "Closing: Satu Alasan Kuat Mendukung HajjTrack", "CLOSING", is_dark=True)

    c_close = create_card(s14, Inches(0.8), Inches(1.4), Inches(7.5), Inches(5.4), C_DARK_CARD, C_GOLD)
    cl_box = s14.shapes.add_textbox(Inches(1.2), Inches(1.8), Inches(6.7), Inches(4.6))
    tf_cl = cl_box.text_frame
    tf_cl.word_wrap = True

    pc1 = tf_cl.paragraphs[0]
    pc1.text = "RINGKASAN EKSEKUTIF"
    pc1.font.name = FONT_FAMILY
    pc1.font.size = Pt(11)
    pc1.font.bold = True
    pc1.font.color.rgb = C_GOLD
    pc1.space_after = Pt(8)

    pc2 = tf_cl.add_paragraph()
    pc2.text = "“Zero Missing Pilgrims. Zero Manual Operations.”"
    pc2.font.name = FONT_FAMILY
    pc2.font.size = Pt(22)
    pc2.font.bold = True
    pc2.font.color.rgb = C_WHITE
    pc2.space_after = Pt(14)

    pc3 = tf_cl.add_paragraph()
    pc3.text = (
        "HajjTrack bukan sekadar ide atau konsep aplikasi, melainkan sebuah infrastruktur operasi digital yang telah terbangun nyata (production-ready). "
        "Kami siap membawa perubahan fundamental bagi keselamatan dan kenyamanan ratusan ribu jamaah haji Indonesia di Tanah Suci.\n\n"
        "Dengan dukungan pendanaan dan bimbingan DSC Season 17, kami berkomitmen mengeksekusi pilot project pertama dan membuktikan bahwa teknologi anak bangsa mampu menjadi standar dunia dalam pelayanan ibadah haji."
    )
    pc3.font.name = FONT_FAMILY
    pc3.font.size = Pt(11.5)
    pc3.font.color.rgb = C_WHITE

    create_card(s14, Inches(8.6), Inches(1.4), Inches(3.93), Inches(5.4), C_DARK_CARD, C_EMERALD)
    cta_box = s14.shapes.add_textbox(Inches(8.9), Inches(1.8), Inches(3.33), Inches(4.6))
    tf_cta = cta_box.text_frame
    tf_cta.word_wrap = True

    pcta1 = tf_cta.paragraphs[0]
    pcta1.text = "HUBUNGI KAMI"
    pcta1.font.name = FONT_FAMILY
    pcta1.font.size = Pt(11)
    pcta1.font.bold = True
    pcta1.font.color.rgb = C_GOLD
    pcta1.space_after = Pt(8)

    pcta2 = tf_cta.add_paragraph()
    pcta2.text = "PT Vidhara Tekno Solusindo"
    pcta2.font.name = FONT_FAMILY
    pcta2.font.size = Pt(15)
    pcta2.font.bold = True
    pcta2.font.color.rgb = C_WHITE
    pcta2.space_after = Pt(14)

    pcta3 = tf_cta.add_paragraph()
    pcta3.text = (
        "• Kontak Founder: Eka Prasetyo\n"
        "• Email: info@vidhara.co.id\n"
        "• Email Teknis: eka0789@gmail.com\n"
        "• Lokasi: Jakarta, Indonesia\n\n"
        "“Mari Bersama Wujudkan Perjalanan Ibadah yang Lebih Aman, Cerdas, dan Bermartabat.”"
    )
    pcta3.font.name = FONT_FAMILY
    pcta3.font.size = Pt(11)
    pcta3.font.color.rgb = C_WHITE

    # ==========================================
    # SLIDE 15: APPENDIX / TECHNICAL ARCHITECTURE
    # ==========================================
    s15 = prs.slides.add_slide(blank_layout)
    set_slide_bg(s15, C_DARK_BG)
    add_header(s15, "15", "Appendix: Arsitektur IoT Terpadu & Keamanan Data (UU PDP)", "APPENDIX / DATA SUPPORT", is_dark=True)

    if os.path.exists("pitchdeck_assets/iot_infra.png"):
        s15.shapes.add_picture("pitchdeck_assets/iot_infra.png", Inches(1.2), Inches(1.4), width=Inches(6.8))

    create_card(s15, Inches(8.3), Inches(1.4), Inches(4.23), Inches(5.4), C_DARK_CARD, C_BORDER)
    app_box = s15.shapes.add_textbox(Inches(8.6), Inches(1.6), Inches(3.63), Inches(4.9))
    tf_app = app_box.text_frame
    tf_app.word_wrap = True

    pa1 = tf_app.paragraphs[0]
    pa1.text = "KEUNGGULAN ARSITEKTUR TEKNIS"
    pa1.font.name = FONT_FAMILY
    pa1.font.size = Pt(11)
    pa1.font.bold = True
    pa1.font.color.rgb = C_GOLD
    pa1.space_after = Pt(10)

    pa2 = tf_app.add_paragraph()
    pa2.text = (
        "1. Multi-Tenant Enterprise:\n"
        "Setiap KBIH memiliki isolasi data mandiri via Row Level Security (RLS) PostgreSQL.\n\n"
        "2. Hybrid Connectivity:\n"
        "Dukungan dual-mode BLE + GPS/Cellular memastikan pelacakan tetap berjalan saat sinyal seluler padat.\n\n"
        "3. Kepatuhan UU PDP No. 27/2022:\n"
        "Enkripsi TLS 1.3 in-transit dan AES-256 at-rest. Fitur un-pair otomatis menghapus riwayat identitas pasca musim haji."
    )
    pa2.font.name = FONT_FAMILY
    pa2.font.size = Pt(10.5)
    pa2.font.color.rgb = C_WHITE

    prs.save(output_pptx)
    print(f"Presentation saved successfully to: {output_pptx}")
    print(f"Total slides generated: {len(prs.slides)}")

if __name__ == "__main__":
    build_deck()
