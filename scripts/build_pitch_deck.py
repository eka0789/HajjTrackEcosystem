import os
import sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

# 1. Initialize Presentation
prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)

blank_layout = prs.slide_layouts[6] # completely blank

# Colors
C_DARK_BG    = RGBColor(11, 25, 44)    # #0B192C Deep Navy
C_DARK_CARD  = RGBColor(22, 37, 61)    # #16253D Slate Navy Card
C_LIGHT_BG   = RGBColor(248, 250, 252) # #F8FAFC Off-white
C_WHITE      = RGBColor(255, 255, 255) # #FFFFFF
C_GOLD       = RGBColor(212, 175, 55)  # #D4AF37 Prestige Gold
C_EMERALD    = RGBColor(13, 148, 136)  # #0D9488 Islamic Tech Emerald
C_EMERALD_DARK = RGBColor(8, 77, 64)   # #084D40 Deep Emerald
C_DARK_TEXT  = RGBColor(15, 23, 42)    # #0F172A Slate 900
C_MUTED      = RGBColor(100, 116, 139) # #64748B Slate 500
C_LIGHT_CARD = RGBColor(255, 255, 255) # White card
C_BORDER     = RGBColor(226, 232, 240) # #E2E8F0
C_RED        = RGBColor(225, 29, 72)   # #E11D48 Rose Red Alert

FONT_HEADING = "Segoe UI"
FONT_BODY    = "Segoe UI"

def set_slide_bg(slide, color):
    bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(13.333), Inches(7.5))
    bg.fill.solid()
    bg.fill.fore_color.rgb = color
    bg.line.fill.background()
    # send to back via XML
    slide.shapes._spTree.remove(bg._element)
    slide.shapes._spTree.insert(2, bg._element)
    return bg

def add_header(slide, step_num, step_title, category_tag="DSC SEASON 17 PITCH DECK", is_dark=False):
    # Header tag
    tag_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.4), Inches(11.7), Inches(0.35))
    tf_tag = tag_box.text_frame
    tf_tag.margin_left = tf_tag.margin_top = tf_tag.margin_right = tf_tag.margin_bottom = 0
    tf_tag.word_wrap = True
    p_tag = tf_tag.paragraphs[0]
    p_tag.text = f"{step_num}. {category_tag}".upper()
    p_tag.font.name = FONT_HEADING
    p_tag.font.size = Pt(10)
    p_tag.font.bold = True
    p_tag.font.color.rgb = C_GOLD if is_dark else C_EMERALD

    # Slide Title
    title_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.75), Inches(11.7), Inches(0.65))
    tf_title = title_box.text_frame
    tf_title.margin_left = tf_title.margin_top = tf_title.margin_right = tf_title.margin_bottom = 0
    tf_title.word_wrap = True
    p_title = tf_title.paragraphs[0]
    p_title.text = step_title
    p_title.font.name = FONT_HEADING
    p_title.font.size = Pt(24)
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

print("Helper functions initialized.")
