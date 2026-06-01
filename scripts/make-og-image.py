# OG 이미지 생성 (1200x630, 애플 톤) — public/og-image.png
from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
BG = (251, 251, 253)       # 애플 라이트 그레이
INK = (29, 29, 31)
BLUE = (0, 113, 227)
MUTED = (134, 134, 139)

img = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(img)

bold = lambda s: ImageFont.truetype("C:/Windows/Fonts/malgunbd.ttf", s)
reg = lambda s: ImageFont.truetype("C:/Windows/Fonts/malgun.ttf", s)

# 상단 작은 라벨
d.text((90, 110), "EPUB STUDIO", font=bold(34), fill=BLUE)

# 메인 타이틀 (한글)
d.text((90, 188), "PDF·워드 전자책을", font=bold(96), fill=INK)
d.text((90, 300), "EPUB으로", font=bold(96), fill=INK)
# 'EPUB으로' 뒤에 점 강조
w1 = d.textlength("EPUB으로", font=bold(96))
d.text((90 + w1 + 8, 300), ".", font=bold(96), fill=BLUE)

# 서브 카피
d.text((90, 440), "브라우저에서 바로 변환하고 편집하세요", font=reg(40), fill=MUTED)

# 하단 브랜드
d.text((90, 540), "KAEA & AICLab", font=bold(30), fill=INK)

# 우측 액센트 둥근 사각형 모티프
d.rounded_rectangle([960, 150, 1110, 360], radius=28, fill=(0, 113, 227))
d.rounded_rectangle([930, 220, 1080, 430], radius=28, outline=(0, 113, 227), width=6)

img.save("public/og-image.png", "PNG")
print("public/og-image.png 생성:", img.size)
